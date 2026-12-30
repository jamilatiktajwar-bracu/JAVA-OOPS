package io.storyspace.playback;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EpisodeProgressRepository extends JpaRepository<EpisodeProgress, UUID> {
    Optional<EpisodeProgress> findByAccount_IdAndEpisode_Id(UUID accountId, UUID episodeId);

    /** Episode continue-watching shelf, newest first. */
    List<EpisodeProgress> findByAccount_IdAndCompletedFalseOrderByUpdatedAtDesc(UUID accountId);
}
