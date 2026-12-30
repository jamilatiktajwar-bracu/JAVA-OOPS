package io.storyspace.observability;

import io.storyspace.accounts.Account;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * One measured playback quality-of-experience event reported by a player:
 * how long startup took, a rebuffer stall, a playback error, or a quality
 * switch. Values are client-measured, so the ingest endpoint range-checks
 * every field and caps events per account; aggregates are operational
 * signals, never billing or entitlement inputs.
 */
@Entity
@Table(name = "playback_qoe_events")
public class PlaybackQoeEvent {

    public enum ContentType { VIDEO, EPISODE, TITLE }

    public enum EventType { STARTUP, REBUFFER, ERROR, QUALITY_SWITCH }

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @Enumerated(EnumType.STRING)
    @Column(name = "content_type", nullable = false, length = 16)
    private ContentType contentType;

    /** Video/episode/title id; no FK because the target table varies. */
    @Column(name = "content_id", nullable = false)
    private UUID contentId;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 24)
    private EventType eventType;

    @Column(name = "startup_ms")
    private Long startupMs;

    @Column(name = "rebuffer_ms")
    private Long rebufferMs;

    @Column(name = "error_code", length = 64)
    private String errorCode;

    @Column(length = 32)
    private String quality;

    @Column(name = "position_seconds")
    private Double positionSeconds;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected PlaybackQoeEvent() {
    }

    public PlaybackQoeEvent(Account account, ContentType contentType, UUID contentId,
            EventType eventType, Long startupMs, Long rebufferMs, String errorCode,
            String quality, Double positionSeconds) {
        this.account = account;
        this.contentType = contentType;
        this.contentId = contentId;
        this.eventType = eventType;
        this.startupMs = startupMs;
        this.rebufferMs = rebufferMs;
        this.errorCode = errorCode;
        this.quality = quality;
        this.positionSeconds = positionSeconds;
    }

    public UUID getId() { return id; }
    public Account getAccount() { return account; }
    public ContentType getContentType() { return contentType; }
    public UUID getContentId() { return contentId; }
    public EventType getEventType() { return eventType; }
    public Long getStartupMs() { return startupMs; }
    public Long getRebufferMs() { return rebufferMs; }
    public String getErrorCode() { return errorCode; }
    public String getQuality() { return quality; }
    public Double getPositionSeconds() { return positionSeconds; }
    public Instant getCreatedAt() { return createdAt; }
}
