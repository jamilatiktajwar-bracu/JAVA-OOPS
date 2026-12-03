package io.storyspace.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EpisodeRepository extends JpaRepository<Episode, UUID> {
    List<Episode> findByTitle_IdAndPublishedTrueOrderBySeasonNumberAscEpisodeNumberAsc(UUID titleId);
    List<Episode> findByTitle_IdOrderBySeasonNumberAscEpisodeNumberAsc(UUID titleId);
    Optional<Episode> findByIdAndTitle_Id(UUID episodeId, UUID titleId);
}