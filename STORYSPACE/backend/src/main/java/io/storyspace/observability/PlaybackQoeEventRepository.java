package io.storyspace.observability;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface PlaybackQoeEventRepository extends JpaRepository<PlaybackQoeEvent, UUID> {
    long countByAccount_IdAndCreatedAtGreaterThanEqual(UUID accountId, Instant from);

    List<PlaybackQoeEvent> findByCreatedAtGreaterThanEqual(Instant from);
}
