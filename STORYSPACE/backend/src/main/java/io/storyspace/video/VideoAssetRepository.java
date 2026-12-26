package io.storyspace.video;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VideoAssetRepository extends JpaRepository<VideoAsset, UUID> {
    List<VideoAsset> findByOwner_IdOrderByCreatedAtDesc(UUID ownerId);
    List<VideoAsset> findByStatusOrderByCreatedAtAsc(VideoStatus status);
}
