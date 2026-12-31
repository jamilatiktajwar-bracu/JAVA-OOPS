package io.storyspace.playback;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlaybackProgressRepository extends JpaRepository<PlaybackProgress, UUID> {
    Optional<PlaybackProgress> findByAccount_IdAndVideoAsset_Id(UUID accountId, UUID videoAssetId);

    List<PlaybackProgress> findByAccount_IdAndCompletedFalseOrderByUpdatedAtDesc(UUID accountId);

    /** Full watch history (newest first) — the recommendation signal source. */
    List<PlaybackProgress> findByAccount_IdOrderByUpdatedAtDesc(UUID accountId);

    long deleteByAccount_IdAndVideoAsset_Id(UUID accountId, UUID videoAssetId);

    long deleteByAccount_Id(UUID accountId);

    /** Completed-watch counts per video: measured popularity, no invented views. */
    @Query("select p.videoAsset.id, count(p) from PlaybackProgress p "
            + "where p.completed = true group by p.videoAsset.id")
    List<Object[]> countCompletedByVideo();
}
