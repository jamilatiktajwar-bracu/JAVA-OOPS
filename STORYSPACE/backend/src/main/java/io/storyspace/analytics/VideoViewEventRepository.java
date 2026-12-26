package io.storyspace.analytics;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VideoViewEventRepository extends JpaRepository<VideoViewEvent, UUID> {
    /** Most recent view of one video by one viewer (dedupe/heartbeat target). */
    Optional<VideoViewEvent> findTopByViewer_IdAndVideo_IdOrderByStartedAtDesc(
            UUID viewerId, UUID videoId);

    List<VideoViewEvent> findByVideo_IdAndStartedAtGreaterThanEqual(UUID videoId, Instant from);

    List<VideoViewEvent> findByVideo_IdInAndStartedAtGreaterThanEqual(
            Collection<UUID> videoIds, Instant from);
}
