package io.storyspace.playback;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlaybackProgressRepository extends JpaRepository<PlaybackProgress, UUID> {
    Optional<PlaybackProgress> findByAccount_IdAndVideoAsset_Id(UUID accountId, UUID videoAssetId);

    List<PlaybackProgress> findByAccount_IdAndCompletedFalseOrderByUpdatedAtDesc(UUID accountId);
}
