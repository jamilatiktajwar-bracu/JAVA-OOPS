package io.storyspace.api;

import io.storyspace.api.ApiDtos.*;
import io.storyspace.notifications.*;
import io.storyspace.service.CurrentAccount;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final CurrentAccount current;
    private final NotificationRepository notifications;

    public NotificationController(CurrentAccount current, NotificationRepository notifications) {
        this.current = current;
        this.notifications = notifications;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public NotificationInboxDto inbox() {
        var me = current.require();
        List<NotificationDto> items = notifications.findTop50ByRecipientIdOrderByCreatedAtDesc(me.getId())
            .stream().map(this::toDto).toList();
        return new NotificationInboxDto(items, notifications.countByRecipientIdAndReadAtIsNull(me.getId()));
    }

    @PostMapping("/{id}/read")
    @Transactional
    public NotificationDto markRead(@PathVariable UUID id) {
        var me = current.require();
        StoryspaceNotification notification = notifications.findByIdAndRecipientId(id, me.getId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found."));
        notification.markRead();
        return toDto(notifications.save(notification));
    }

    @PostMapping("/read-all")
    @Transactional
    public NotificationReadAllDto markAllRead() {
        var me = current.require();
        return new NotificationReadAllDto(notifications.markAllRead(me.getId(), Instant.now()));
    }

    private NotificationDto toDto(StoryspaceNotification notification) {
        return new NotificationDto(
            notification.getId(),
            notification.getType(),
            notification.getTitle(),
            notification.getMessage(),
            notification.getResourceType(),
            notification.getResourceId(),
            notification.isRead(),
            notification.getCreatedAt()
        );
    }
}
