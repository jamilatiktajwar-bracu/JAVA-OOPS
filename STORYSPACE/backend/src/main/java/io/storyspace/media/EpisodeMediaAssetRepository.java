package io.storyspace.media;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface EpisodeMediaAssetRepository extends JpaRepository<EpisodeMediaAsset, UUID> {
    Optional<EpisodeMediaAsset> findByEpisode_Id(UUID episodeId);
}