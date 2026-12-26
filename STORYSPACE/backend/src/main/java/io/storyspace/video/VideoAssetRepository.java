package io.storyspace.video;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VideoAssetRepository extends JpaRepository<VideoAsset, UUID> {
    List<VideoAsset> findByOwner_IdOrderByCreatedAtDesc(UUID ownerId);
    List<VideoAsset> findByStatusOrderByCreatedAtAsc(VideoStatus status);
    /** Public discovery candidate set: only READY + PUBLIC ever list. */
    List<VideoAsset> findByStatusAndVisibilityOrderByCreatedAtDesc(
            VideoStatus status, VideoVisibility visibility);
    /** Public channel page: only READY + PUBLIC videos ever list. */
    List<VideoAsset> findByChannel_IdAndStatusAndVisibilityOrderByCreatedAtDesc(
            UUID channelId, VideoStatus status, VideoVisibility visibility);
}
