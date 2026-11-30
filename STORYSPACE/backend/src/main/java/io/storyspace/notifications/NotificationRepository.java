package io.storyspace.notifications;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<StoryspaceNotification, UUID> {
    List<StoryspaceNotification> findTop50ByRecipientIdOrderByCreatedAtDesc(UUID recipientId);
    List<StoryspaceNotification> findByRecipientIdOrderByCreatedAtDesc(UUID recipientId);
    long countByRecipientIdAndReadAtIsNull(UUID recipientId);
    Optional<StoryspaceNotification> findByIdAndRecipientId(UUID id, UUID recipientId);

    @Modifying
    @Query("update StoryspaceNotification n set n.readAt = :readAt where n.recipient.id = :recipientId and n.readAt is null")
    int markAllRead(@Param("recipientId") UUID recipientId, @Param("readAt") Instant readAt);
}
