package io.storyspace.engagement;

import io.storyspace.video.VideoVisibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Request/response shapes for engagement. No storage keys ever appear here. */
public final class EngagementDtos {

    private EngagementDtos() {
    }

    public record ReactionRequest(@NotNull VideoReaction.Kind reaction) {
    }

    /** canModerate: the viewer owns the video (or is admin) — pin/hide UI. */
    public record EngagementSummaryDto(UUID videoId, long likeCount, long dislikeCount,
                                       long commentCount, String myReaction,
                                       boolean canModerate) {
    }

    /** parentId set = reply to that (top-level) comment on the same video. */
    public record CreateCommentRequest(
            @NotBlank @Size(max = 1000) String body, UUID parentId) {
    }

    public record CommentDto(UUID id, UUID videoId, UUID authorId, String authorName,
                             String body, String status, Instant createdAt,
                             UUID parentId, long replyCount, boolean pinned) {
        static CommentDto from(VideoComment comment) {
            return from(comment, 0);
        }

        static CommentDto from(VideoComment comment, long replyCount) {
            return new CommentDto(comment.getId(), comment.getVideo().getId(),
                    comment.getAuthor().getId(), comment.getAuthor().getDisplayName(),
                    comment.getBody(), comment.getStatus().name(), comment.getCreatedAt(),
                    comment.getParent() == null ? null : comment.getParent().getId(),
                    replyCount, comment.isPinned());
        }
    }

    public record CommentPageDto(List<CommentDto> items, int page, int size,
                                 long totalItems, int totalPages) {
    }

    public record HideCommentRequest(boolean hidden) {
    }

    public record PinCommentRequest(boolean pinned) {
    }

    public record ReportCommentRequest(
            @NotBlank @Size(max = 500) String reason) {
    }

    public record CommentReportDto(UUID id, UUID commentId, UUID videoId, String commentBody,
                                   String commentStatus, String reason, String status,
                                   Instant createdAt) {
        static CommentReportDto from(VideoCommentReport report) {
            VideoComment comment = report.getComment();
            return new CommentReportDto(report.getId(), comment.getId(),
                    comment.getVideo().getId(), comment.getBody(),
                    comment.getStatus().name(), report.getReason(),
                    report.getStatus().name(), report.getCreatedAt());
        }
    }

    public record ModerateReportRequest(@NotBlank String action) {
    }

    public record PlaylistRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 500) String description,
            VideoVisibility visibility) {
    }

    public record PlaylistDto(UUID id, String name, String description, String visibility,
                              boolean watchLater, long itemCount,
                              Instant createdAt, Instant updatedAt) {
        static PlaylistDto from(Playlist playlist, long itemCount) {
            return new PlaylistDto(playlist.getId(), playlist.getName(),
                    playlist.getDescription(), playlist.getVisibility().name(),
                    playlist.isWatchLater(), itemCount,
                    playlist.getCreatedAt(), playlist.getUpdatedAt());
        }
    }

    public record PlaylistItemDto(UUID videoId, String title, String description,
                                  Double durationSeconds, String accessTier,
                                  String channelHandle, boolean hasThumbnail,
                                  int position, Instant addedAt) {
    }

    public record PlaylistDetailDto(PlaylistDto playlist, List<PlaylistItemDto> items) {
    }

    public record AddPlaylistItemRequest(@NotNull UUID videoId) {
    }

    public record ReorderPlaylistRequest(@NotNull List<UUID> videoIds) {
    }
}
