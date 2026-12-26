package io.storyspace.video;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VideoRenditionRepository extends JpaRepository<VideoRendition, UUID> {
    List<VideoRendition> findByVideoAsset_IdOrderByBitrateKbpsAsc(UUID videoAssetId);
    List<VideoRendition> findByVideoAsset_IdAndStatusOrderByBitrateKbpsAsc(UUID videoAssetId, RenditionStatus status);
}
