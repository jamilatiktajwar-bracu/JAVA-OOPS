package io.storyspace.engagement;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Spring Data repositories for the engagement package. */
final class EngagementRepositories {
    private EngagementRepositories() {
    }
}

interface VideoReactionRepository extends JpaRepository<VideoReaction, UUID> {
    Optional<VideoReaction> findByVideo_IdAndAccount_Id(UUID videoId, UUID accountId);
    long countByVideo_IdAndReaction(UUID videoId, VideoReaction.Kind reaction);
    void deleteByVideo_IdAndAccount_Id(UUID videoId, UUID accountId);
}

interface VideoCommentRepository extends JpaRepository<VideoComment, UUID> {
    List<VideoComment> findByVideo_IdAndStatusOrderByCreatedAtDesc(
            UUID videoId, VideoComment.Status status);
    long countByVideo_IdAndStatus(UUID videoId, VideoComment.Status status);
}

interface VideoCommentReportRepository extends JpaRepository<VideoCommentReport, UUID> {
    Optional<VideoCommentReport> findByComment_IdAndReporter_Id(UUID commentId, UUID reporterId);
    List<VideoCommentReport> findTop100ByStatusOrderByCreatedAtAsc(VideoCommentReport.Status status);
    void deleteByComment_Id(UUID commentId);
}

interface PlaylistRepository extends JpaRepository<Playlist, UUID> {
    List<Playlist> findByOwner_IdOrderByWatchLaterDescCreatedAtAsc(UUID ownerId);
    Optional<Playlist> findFirstByOwner_IdAndWatchLaterTrue(UUID ownerId);
    long countByOwner_Id(UUID ownerId);
}

interface PlaylistItemRepository extends JpaRepository<PlaylistItem, UUID> {
    List<PlaylistItem> findByPlaylist_IdOrderByPositionAscAddedAtAsc(UUID playlistId);
    Optional<PlaylistItem> findByPlaylist_IdAndVideo_Id(UUID playlistId, UUID videoId);
    long countByPlaylist_Id(UUID playlistId);
    void deleteByPlaylist_IdAndVideo_Id(UUID playlistId, UUID videoId);
    void deleteByPlaylist_Id(UUID playlistId);
}
