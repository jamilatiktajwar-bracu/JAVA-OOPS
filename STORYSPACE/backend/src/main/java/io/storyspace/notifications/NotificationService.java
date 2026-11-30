package io.storyspace.notifications;

import io.storyspace.accounts.Account;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class NotificationService {
    private final NotificationRepository notifications;

    public NotificationService(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    @Transactional
    public void create(Account recipient, String type, String title, String message, String resourceType, UUID resourceId) {
        if (recipient == null) return;
        notifications.save(new StoryspaceNotification(
            recipient,
            limit(type, 32),
            limit(title, 100),
            limit(message, 360),
            limitNullable(resourceType, 24),
            resourceId
        ));
    }

    private String limit(String value, int max) {
        String clean = value == null ? "" : value.trim();
        return clean.length() <= max ? clean : clean.substring(0, max);
    }

    private String limitNullable(String value, int max) {
        if (value == null || value.isBlank()) return null;
        return limit(value, max);
    }
}
