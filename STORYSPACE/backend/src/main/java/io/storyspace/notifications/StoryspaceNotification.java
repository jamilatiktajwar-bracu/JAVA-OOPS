package io.storyspace.notifications;

import io.storyspace.accounts.Account;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "account_notifications")
public class StoryspaceNotification {
    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "recipient_id")
    private Account recipient;

    @Column(nullable = false, length = 32)
    private String type;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, length = 360)
    private String message;

    @Column(name = "resource_type", length = 24)
    private String resourceType;

    @Column(name = "resource_id")
    private UUID resourceId;

    @Column(name = "read_at")
    private Instant readAt;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected StoryspaceNotification() {}

    public StoryspaceNotification(Account recipient, String type, String title, String message, String resourceType, UUID resourceId) {
        this.recipient = recipient;
        this.type = type;
        this.title = title;
        this.message = message;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
    }

    public UUID getId() { return id; }
    public Account getRecipient() { return recipient; }
    public String getType() { return type; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public String getResourceType() { return resourceType; }
    public UUID getResourceId() { return resourceId; }
    public Instant getReadAt() { return readAt; }
    public Instant getCreatedAt() { return createdAt; }
    public boolean isRead() { return readAt != null; }

    public void markRead() {
        if (readAt == null) readAt = Instant.now();
    }
}
