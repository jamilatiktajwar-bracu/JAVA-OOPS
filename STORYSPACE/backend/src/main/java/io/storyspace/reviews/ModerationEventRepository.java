package io.storyspace.reviews;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ModerationEventRepository extends JpaRepository<ModerationEvent, UUID> {
    List<ModerationEvent> findTop100ByOrderByCreatedAtDesc();
}