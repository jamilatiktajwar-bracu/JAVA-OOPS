package io.storyspace.engagement;

import io.storyspace.accounts.Account;
import io.storyspace.engagement.EngagementDtos.CommentDto;
import io.storyspace.engagement.EngagementDtos.CommentPageDto;
import io.storyspace.engagement.EngagementDtos.CommentReportDto;
import io.storyspace.engagement.EngagementDtos.EngagementSummaryDto;
import io.storyspace.engagement.EngagementDtos.PlaylistDetailDto;
import io.storyspace.engagement.EngagementDtos.PlaylistDto;
import io.storyspace.engagement.EngagementDtos.PlaylistItemDto;
import io.storyspace.engagement.EngagementDtos.PlaylistRequest;
import io.storyspace.notifications.NotificationService;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoStatus;
import io.storyspace.video.VideoVisibility;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Engagement use cases: like/dislike, comments with reporting + moderation,
 * playlists and watch-later. Reactions and comments only ever attach to
 * READY + PUBLIC videos inside their rights window (anything else is a
 * plain 404, so private videos leak nothing). Playlist items follow the
 * same visibility rule per viewer.
 */
@Service
public class EngagementService {

    static final int MAX_PLAYLISTS_PER_USER = 100;
    static final int MAX_ITEMS_PER_PLAYLIST = 500;

    private final VideoAssetRepository videos;
    private final VideoReactionRepository reactions;
    private final VideoCommentRepository comments;
    private final VideoCommentReportRepository reports;
    private final PlaylistRepository playlists;
    private final PlaylistItemRepository items;
    private final NotificationService notifications;

    public EngagementService(VideoAssetRepository videos,
                             VideoReactionRepository reactions,
                             VideoCommentRepository comments,
                             VideoCommentReportRepository reports,
                             PlaylistRepository playlists,
                             PlaylistItemRepository items,
                             NotificationService notifications) {
        this.videos = videos;
        this.reactions = reactions;
        this.comments = comments;
        this.reports = reports;
        this.playlists = playlists;
        this.items = items;
        this.notifications = notifications;
    }

    // ---- reactions -------------------------------------------------------

    @Transactional(readOnly = true)
    public EngagementSummaryDto summary(Account viewer, UUID videoId) {
        VideoAsset video = requirePublicVideo(videoId);
        return summaryOf(viewer, video);
    }

    /** Idempotent set/change of the viewer's reaction. */
    @Transactional
    public EngagementSummaryDto react(Account viewer, UUID videoId, VideoReaction.Kind kind) {
        VideoAsset video = requirePublicVideo(videoId);
        var existing = reactions.findByVideo_IdAndAccount_Id(videoId, viewer.getId());
        boolean becameLike = kind == VideoReaction.Kind.LIKE
                && existing.map(r -> r.getReaction() != VideoReaction.Kind.LIKE)
                        .orElse(true);
        if (existing.isPresent()) {
            existing.get().changeTo(kind);
            reactions.save(existing.get());
        } else {
            try {
                reactions.saveAndFlush(new VideoReaction(video, viewer, kind));
            } catch (DataIntegrityViolationException ignored) {
                // Concurrent duplicate: the other write wins, still success.
                becameLike = false;
            }
        }
        // Notify the creator once per transition into LIKE (a repeat LIKE
        // is idempotent and stays silent; liking your own video too).
        if (becameLike && !video.getOwner().getId().equals(viewer.getId())) {
            notifications.create(video.getOwner(), "VIDEO_LIKE",
                    "New like on your video",
                    viewer.getDisplayName() + " liked \"" + video.getTitle() + "\".",
                    "VIDEO", video.getId());
        }
        return summaryOf(viewer, video);
    }

    /** Idempotent removal of the viewer's reaction. */
    @Transactional
    public EngagementSummaryDto clearReaction(Account viewer, UUID videoId) {
        VideoAsset video = requirePublicVideo(videoId);
        reactions.deleteByVideo_IdAndAccount_Id(videoId, viewer.getId());
        return summaryOf(viewer, video);
    }

    private EngagementSummaryDto summaryOf(Account viewer, VideoAsset video) {
        String mine = viewer == null ? null
                : reactions.findByVideo_IdAndAccount_Id(video.getId(), viewer.getId())
                        .map(r -> r.getReaction().name()).orElse(null);
        return new EngagementSummaryDto(video.getId(),
                reactions.countByVideo_IdAndReaction(video.getId(), VideoReaction.Kind.LIKE),
                reactions.countByVideo_IdAndReaction(video.getId(), VideoReaction.Kind.DISLIKE),
                comments.countByVideo_IdAndStatus(video.getId(), VideoComment.Status.VISIBLE),
                mine,
                viewer != null && (video.getOwner().getId().equals(viewer.getId())
                        || "ADMIN".equals(viewer.getRole())));
    }

    // ---- comments --------------------------------------------------------

    /** Top-level comments only, each with its visible reply count. */
    @Transactional(readOnly = true)
    public CommentPageDto listComments(UUID videoId, int page, int size) {
        requirePublicVideo(videoId);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        List<VideoComment> visible = new ArrayList<>(comments
                .findByVideo_IdAndStatusAndParentIsNullOrderByCreatedAtDesc(
                        videoId, VideoComment.Status.VISIBLE));
        // Pinned comment first, then newest (stable for the rest).
        visible.sort((a, b) -> Boolean.compare(b.isPinned(), a.isPinned()));
        long total = visible.size();
        int from = Math.min(visible.size(), safePage * safeSize);
        int to = Math.min(visible.size(), from + safeSize);
        List<VideoComment> slice = visible.subList(from, to);
        java.util.Map<UUID, Long> replyCounts = new java.util.HashMap<>();
        if (!slice.isEmpty()) {
            for (Object[] row : comments.countRepliesByParentIds(
                    slice.stream().map(VideoComment::getId).toList(),
                    VideoComment.Status.VISIBLE)) {
                replyCounts.put((UUID) row[0], (Long) row[1]);
            }
        }
        return new CommentPageDto(
                slice.stream()
                        .map(c -> CommentDto.from(c, replyCounts.getOrDefault(c.getId(), 0L)))
                        .toList(),
                safePage, safeSize, total,
                (int) Math.ceil((double) total / safeSize));
    }

    /** Visible replies under one visible top-level comment, oldest first. */
    @Transactional(readOnly = true)
    public CommentPageDto listReplies(UUID videoId, UUID commentId, int page, int size) {
        requirePublicVideo(videoId);
        VideoComment parent = requireComment(videoId, commentId);
        if (parent.getStatus() != VideoComment.Status.VISIBLE
                || parent.getParent() != null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found.");
        }
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        List<VideoComment> replies = comments.findByParent_IdAndStatusOrderByCreatedAtAsc(
                commentId, VideoComment.Status.VISIBLE);
        long total = replies.size();
        int from = Math.min(replies.size(), safePage * safeSize);
        int to = Math.min(replies.size(), from + safeSize);
        return new CommentPageDto(
                replies.subList(from, to).stream().map(CommentDto::from).toList(),
                safePage, safeSize, total,
                (int) Math.ceil((double) total / safeSize));
    }

    @Transactional
    public CommentDto addComment(Account author, UUID videoId, String body) {
        return addComment(author, videoId, body, null);
    }

    /**
     * Add a comment, or a reply when parentId is set. The parent must be a
     * visible comment on the same video; replying to a reply flattens onto
     * its top-level parent (one level deep, like YouTube). Replies notify
     * the parent author; top-level comments notify the video owner.
     */
    @Transactional
    public CommentDto addComment(Account author, UUID videoId, String body, UUID parentId) {
        VideoAsset video = requirePublicVideo(videoId);
        VideoComment parent = null;
        if (parentId != null) {
            parent = requireComment(videoId, parentId);
            if (parent.getStatus() != VideoComment.Status.VISIBLE) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found.");
            }
            if (parent.getParent() != null) {
                parent = parent.getParent();
            }
        }
        VideoComment comment;
        try {
            comment = comments.saveAndFlush(new VideoComment(video, author, body, parent));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        if (parent != null) {
            if (!parent.getAuthor().getId().equals(author.getId())) {
                notifications.create(parent.getAuthor(), "COMMENT_REPLY",
                        "New reply to your comment",
                        author.getDisplayName() + " replied to your comment on \""
                                + video.getTitle() + "\".",
                        "VIDEO", video.getId());
            }
        } else if (!video.getOwner().getId().equals(author.getId())) {
            notifications.create(video.getOwner(), "VIDEO_COMMENT",
                    "New comment on your video",
                    author.getDisplayName() + " commented on \"" + video.getTitle() + "\".",
                    "VIDEO", video.getId());
        }
        return CommentDto.from(comment);
    }

    /** Author, video owner, or admin may delete; anyone else gets a 404. */
    @Transactional
    public void deleteComment(Account viewer, UUID videoId, UUID commentId) {
        VideoComment comment = requireComment(videoId, commentId);
        boolean allowed = comment.getAuthor().getId().equals(viewer.getId())
                || comment.getVideo().getOwner().getId().equals(viewer.getId())
                || "ADMIN".equals(viewer.getRole());
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found.");
        }
        // Deleting a top-level comment takes its replies (and their
        // reports) with it; a reply deletes only itself.
        for (VideoComment reply : comments.findByParent_Id(commentId)) {
            reports.deleteByComment_Id(reply.getId());
            comments.delete(reply);
        }
        reports.deleteByComment_Id(commentId);
        comments.delete(comment);
    }

    /** Moderation hook: video owner or admin hides/unhides a comment. */
    @Transactional
    public CommentDto setCommentHidden(Account viewer, UUID videoId, UUID commentId,
                                       boolean hidden) {
        VideoComment comment = requireComment(videoId, commentId);
        boolean allowed = comment.getVideo().getOwner().getId().equals(viewer.getId())
                || "ADMIN".equals(viewer.getRole());
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the video owner or an admin can moderate comments.");
        }
        comment.setHidden(hidden);
        return CommentDto.from(comments.save(comment));
    }

    /**
     * Pin/unpin a top-level comment (video owner or admin only). At most
     * one pinned comment per video: pinning unpins the previous one.
     * Replies and hidden comments cannot be pinned; unpin is idempotent.
     * The author is notified when someone else pins their comment.
     */
    @Transactional
    public CommentDto setCommentPinned(Account viewer, UUID videoId, UUID commentId,
                                       boolean pinned) {
        VideoComment comment = requireComment(videoId, commentId);
        boolean allowed = comment.getVideo().getOwner().getId().equals(viewer.getId())
                || "ADMIN".equals(viewer.getRole());
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the video owner or an admin can pin comments.");
        }
        if (pinned && (comment.getParent() != null
                || comment.getStatus() != VideoComment.Status.VISIBLE)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only a visible top-level comment can be pinned.");
        }
        if (pinned && !comment.isPinned()) {
            for (VideoComment other
                    : comments.findByVideo_IdAndPinnedAtIsNotNull(videoId)) {
                if (!other.getId().equals(commentId)) {
                    other.setPinned(false);
                    comments.save(other);
                }
            }
            comment.setPinned(true);
            if (!comment.getAuthor().getId().equals(viewer.getId())) {
                notifications.create(comment.getAuthor(), "COMMENT_PINNED",
                        "Your comment was pinned",
                        "Your comment on \"" + comment.getVideo().getTitle()
                                + "\" was pinned by the creator.",
                        "VIDEO", comment.getVideo().getId());
            }
        } else if (!pinned && comment.isPinned()) {
            comment.setPinned(false);
        }
        return CommentDto.from(comments.save(comment));
    }

    /** Idempotent report; reporting your own comment is rejected. */
    @Transactional
    public CommentReportDto reportComment(Account reporter, UUID videoId, UUID commentId,
                                          String reason) {
        VideoComment comment = requireComment(videoId, commentId);
        if (comment.getAuthor().getId().equals(reporter.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "You cannot report your own comment.");
        }
        var existing = reports.findByComment_IdAndReporter_Id(commentId, reporter.getId());
        if (existing.isPresent()) {
            return CommentReportDto.from(existing.get());
        }
        try {
            return CommentReportDto.from(
                    reports.saveAndFlush(new VideoCommentReport(comment, reporter, reason)));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (DataIntegrityViolationException e) {
            return reports.findByComment_IdAndReporter_Id(commentId, reporter.getId())
                    .map(CommentReportDto::from)
                    .orElseThrow(() -> e);
        }
    }

    @Transactional(readOnly = true)
    public List<CommentReportDto> openReports() {
        return reports.findTop100ByStatusOrderByCreatedAtAsc(VideoCommentReport.Status.OPEN)
                .stream().map(CommentReportDto::from).toList();
    }

    /** Admin resolution: HIDE_COMMENT hides + resolves, DISMISS only resolves. */
    @Transactional
    public CommentReportDto moderateReport(UUID reportId, String action) {
        VideoCommentReport report = reports.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Report not found."));
        String normalized = action == null ? "" : action.trim().toUpperCase();
        if (!normalized.equals("HIDE_COMMENT") && !normalized.equals("DISMISS")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "action must be HIDE_COMMENT or DISMISS.");
        }
        if (normalized.equals("HIDE_COMMENT")) {
            VideoComment comment = report.getComment();
            comment.setHidden(true);
            comments.save(comment);
            notifications.create(comment.getAuthor(), "COMMENT_HIDDEN",
                    "Your comment was hidden",
                    "A comment you posted on \"" + comment.getVideo().getTitle()
                            + "\" was hidden after a report.",
                    "VIDEO", comment.getVideo().getId());
        }
        report.resolve();
        return CommentReportDto.from(reports.save(report));
    }

    // ---- playlists -------------------------------------------------------

    @Transactional
    public PlaylistDto createPlaylist(Account owner, PlaylistRequest request) {
        if (playlists.countByOwner_Id(owner.getId()) >= MAX_PLAYLISTS_PER_USER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Playlist limit reached.");
        }
        try {
            Playlist playlist = playlists.saveAndFlush(new Playlist(owner, request.name(),
                    request.description(), request.visibility(), false));
            return PlaylistDto.from(playlist, 0);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<PlaylistDto> myPlaylists(Account owner) {
        return playlists.findByOwner_IdOrderByWatchLaterDescCreatedAtAsc(owner.getId())
                .stream()
                .map(p -> PlaylistDto.from(p, items.countByPlaylist_Id(p.getId())))
                .toList();
    }

    /** Owner sees everything; others only PUBLIC playlists (else 404). */
    @Transactional(readOnly = true)
    public PlaylistDetailDto playlistDetail(Account viewer, UUID playlistId) {
        Playlist playlist = playlists.findById(playlistId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Playlist not found."));
        boolean mine = viewer != null && playlist.getOwner().getId().equals(viewer.getId());
        if (!mine && playlist.getVisibility() != VideoVisibility.PUBLIC) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Playlist not found.");
        }
        return detailOf(viewer, playlist);
    }

    @Transactional
    public PlaylistDto updatePlaylist(Account owner, UUID playlistId, PlaylistRequest request) {
        Playlist playlist = requireOwnPlaylist(owner, playlistId);
        if (playlist.isWatchLater()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Watch later cannot be renamed or made public.");
        }
        try {
            playlist.update(request.name(), request.description(), request.visibility());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        return PlaylistDto.from(playlists.save(playlist),
                items.countByPlaylist_Id(playlistId));
    }

    @Transactional
    public void deletePlaylist(Account owner, UUID playlistId) {
        Playlist playlist = requireOwnPlaylist(owner, playlistId);
        if (playlist.isWatchLater()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Watch later cannot be deleted.");
        }
        items.deleteByPlaylist_Id(playlistId);
        playlists.delete(playlist);
    }

    /** Idempotent add; the video must be public-ready or the viewer's own. */
    @Transactional
    public PlaylistDetailDto addItem(Account owner, UUID playlistId, UUID videoId) {
        Playlist playlist = requireOwnPlaylist(owner, playlistId);
        VideoAsset video = requireAddableVideo(owner, videoId);
        addItemInternal(playlist, video);
        return detailOf(owner, playlist);
    }

    @Transactional
    public PlaylistDetailDto removeItem(Account owner, UUID playlistId, UUID videoId) {
        Playlist playlist = requireOwnPlaylist(owner, playlistId);
        items.deleteByPlaylist_IdAndVideo_Id(playlistId, videoId);
        return detailOf(owner, playlist);
    }

    /** Reorders to exactly the given video id sequence (same set required). */
    @Transactional
    public PlaylistDetailDto reorder(Account owner, UUID playlistId, List<UUID> videoIds) {
        Playlist playlist = requireOwnPlaylist(owner, playlistId);
        List<PlaylistItem> current = items
                .findByPlaylist_IdOrderByPositionAscAddedAtAsc(playlistId);
        Set<UUID> currentIds = new HashSet<>();
        current.forEach(i -> currentIds.add(i.getVideo().getId()));
        if (videoIds == null || videoIds.size() != current.size()
                || !currentIds.equals(new HashSet<>(videoIds))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "videoIds must list every playlist item exactly once.");
        }
        for (int index = 0; index < videoIds.size(); index++) {
            UUID videoId = videoIds.get(index);
            int position = index;
            current.stream()
                    .filter(i -> i.getVideo().getId().equals(videoId))
                    .findFirst().ifPresent(item -> item.moveTo(position));
        }
        items.saveAll(current);
        return detailOf(owner, playlist);
    }

    // ---- watch later -----------------------------------------------------

    @Transactional
    public PlaylistDetailDto watchLater(Account owner) {
        return detailOf(owner, watchLaterPlaylist(owner));
    }

    @Transactional
    public PlaylistDetailDto addToWatchLater(Account owner, UUID videoId) {
        Playlist playlist = watchLaterPlaylist(owner);
        addItemInternal(playlist, requireAddableVideo(owner, videoId));
        return detailOf(owner, playlist);
    }

    @Transactional
    public PlaylistDetailDto removeFromWatchLater(Account owner, UUID videoId) {
        Playlist playlist = watchLaterPlaylist(owner);
        items.deleteByPlaylist_IdAndVideo_Id(playlist.getId(), videoId);
        return detailOf(owner, playlist);
    }

    private Playlist watchLaterPlaylist(Account owner) {
        return playlists.findFirstByOwner_IdAndWatchLaterTrue(owner.getId())
                .orElseGet(() -> playlists.saveAndFlush(
                        new Playlist(owner, "Watch later", "", VideoVisibility.PRIVATE, true)));
    }

    private void addItemInternal(Playlist playlist, VideoAsset video) {
        if (items.findByPlaylist_IdAndVideo_Id(playlist.getId(), video.getId()).isPresent()) {
            return;
        }
        long count = items.countByPlaylist_Id(playlist.getId());
        if (count >= MAX_ITEMS_PER_PLAYLIST) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Playlist item limit reached.");
        }
        try {
            items.saveAndFlush(new PlaylistItem(playlist, video, (int) count));
        } catch (DataIntegrityViolationException ignored) {
            // Concurrent duplicate add: already present, still success.
        }
    }

    private PlaylistDetailDto detailOf(Account viewer, Playlist playlist) {
        List<PlaylistItemDto> visible = new ArrayList<>();
        for (PlaylistItem item : items
                .findByPlaylist_IdOrderByPositionAscAddedAtAsc(playlist.getId())) {
            VideoAsset video = item.getVideo();
            boolean own = viewer != null && video.getOwner().getId().equals(viewer.getId());
            if (!own && !isPublicVideo(video)) {
                continue; // Became private/unready/out-of-rights: never leak it.
            }
            visible.add(new PlaylistItemDto(video.getId(), video.getTitle(),
                    video.getDescription(), video.getDurationSeconds(),
                    video.getAccessTier().name(),
                    video.getChannel() == null ? null : video.getChannel().getHandle(),
                    video.hasPublicThumbnail(),
                    item.getPosition(), item.getAddedAt()));
        }
        return new PlaylistDetailDto(
                PlaylistDto.from(playlist, items.countByPlaylist_Id(playlist.getId())),
                visible);
    }

    // ---- helpers ---------------------------------------------------------

    private boolean isPublicVideo(VideoAsset video) {
        return video.getStatus() == VideoStatus.READY
                && video.getVisibility() == VideoVisibility.PUBLIC
                && video.withinRightsWindow(Instant.now());
    }

    private VideoAsset requirePublicVideo(UUID videoId) {
        VideoAsset video = videos.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Video not found."));
        if (!isPublicVideo(video)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        return video;
    }

    private VideoAsset requireAddableVideo(Account viewer, UUID videoId) {
        VideoAsset video = videos.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Video not found."));
        if (!video.getOwner().getId().equals(viewer.getId()) && !isPublicVideo(video)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        return video;
    }

    private VideoComment requireComment(UUID videoId, UUID commentId) {
        VideoComment comment = comments.findById(commentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Comment not found."));
        if (!comment.getVideo().getId().equals(videoId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found.");
        }
        return comment;
    }

    private Playlist requireOwnPlaylist(Account owner, UUID playlistId) {
        Playlist playlist = playlists.findById(playlistId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Playlist not found."));
        if (!playlist.getOwner().getId().equals(owner.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Playlist not found.");
        }
        return playlist;
    }
}
