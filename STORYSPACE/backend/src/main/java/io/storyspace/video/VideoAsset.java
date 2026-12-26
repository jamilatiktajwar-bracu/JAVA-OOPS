package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.channels.Channel;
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
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

/**
 * A creator/admin-owned video and its processing state. This is the domain
 * core of the streaming platform: upload/ingest registers the original file,
 * the transcoding pipeline produces {@link VideoRendition}s, and playback is
 * only ever allowed once the asset is {@link VideoStatus#READY}.
 */
@Entity
@Table(name = "video_assets")
public class VideoAsset {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private Account owner;

    /** Creator channel this video belongs to; null until assigned. */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "channel_id")
    private Channel channel;

    /** Public-surface visibility; PRIVATE by default (fail-closed). */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VideoVisibility visibility = VideoVisibility.PRIVATE;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 2500)
    private String description = "";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VideoStatus status = VideoStatus.UPLOADED;

    /** Storage key of the uploaded original; null until ingest completes. */
    @Column(name = "original_object_key", length = 512)
    private String originalObjectKey;

    @Column(name = "content_type", length = 120)
    private String contentType;

    /** Hex SHA-256 of the original bytes, recorded at ingest. */
    @Column(name = "original_sha256", length = 64)
    private String originalSha256;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    @Column(name = "duration_seconds")
    private Double durationSeconds;

    /** Storage key of the generated thumbnail; null until transcoded. */
    @Column(name = "thumbnail_object_key", length = 512)
    private String thumbnailObjectKey;

    @Column(name = "failure_reason", length = 500)
    private String failureReason;

    /** Playback entitlement tier; PLUS by default (fail-closed). */
    @Enumerated(EnumType.STRING)
    @Column(name = "access_tier", nullable = false, length = 10)
    private AccessTier accessTier = AccessTier.PLUS;

    /** Optional rights window; null bounds mean unbounded on that side. */
    @Column(name = "rights_start")
    private Instant rightsStart;

    @Column(name = "rights_end")
    private Instant rightsEnd;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    private long version;

    protected VideoAsset() {
    }

    public VideoAsset(Account owner, String title, String description) {
        this.owner = owner;
        this.title = title;
        this.description = description == null ? "" : description;
    }

    /** Records the stored original after ingest; only before processing starts. */
    public void attachOriginal(String objectKey, String contentType, long sizeBytes) {
        attachOriginal(objectKey, contentType, sizeBytes, null);
    }

    /** Records the stored original plus its SHA-256 after ingest. */
    public void attachOriginal(String objectKey, String contentType, long sizeBytes, String sha256Hex) {
        if (status != VideoStatus.UPLOADED) {
            throw new IllegalStateException("Original can only be attached while UPLOADED, not " + status);
        }
        if (originalObjectKey != null) {
            throw new IllegalStateException("Original is already attached; create a new video to replace it");
        }
        if (objectKey == null || objectKey.isBlank()) throw new IllegalArgumentException("objectKey is required");
        if (sizeBytes <= 0) throw new IllegalArgumentException("sizeBytes must be positive");
        this.originalObjectKey = objectKey;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.originalSha256 = sha256Hex;
        touch();
    }

    public void markProcessing() {
        if (status != VideoStatus.UPLOADED && status != VideoStatus.FAILED) {
            throw new IllegalStateException("Cannot start processing from " + status);
        }
        if (originalObjectKey == null) {
            throw new IllegalStateException("Cannot process before the original is uploaded");
        }
        status = VideoStatus.PROCESSING;
        failureReason = null;
        touch();
    }

    public void markReady(double durationSeconds) {
        if (status != VideoStatus.PROCESSING) {
            throw new IllegalStateException("Cannot become READY from " + status);
        }
        if (durationSeconds <= 0) throw new IllegalArgumentException("durationSeconds must be positive");
        this.durationSeconds = durationSeconds;
        status = VideoStatus.READY;
        failureReason = null;
        touch();
    }

    public void markFailed(String reason) {
        if (status == VideoStatus.READY) {
            throw new IllegalStateException("A READY asset cannot fail; create a new processing run instead");
        }
        status = VideoStatus.FAILED;
        failureReason = reason == null || reason.isBlank() ? "Processing failed"
                : reason.substring(0, Math.min(reason.length(), 500));
        touch();
    }

    /** Records the thumbnail produced by the transcoding pipeline. */
    public void attachThumbnail(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            throw new IllegalArgumentException("thumbnail objectKey is required");
        }
        this.thumbnailObjectKey = objectKey;
        touch();
    }

    public boolean isPlayable() {
        return status == VideoStatus.READY;
    }

    /** Owner/admin playback access configuration (tier + rights window). */
    public void configureAccess(AccessTier tier, Instant rightsStart, Instant rightsEnd) {
        if (tier == null) throw new IllegalArgumentException("accessTier is required");
        if (rightsStart != null && rightsEnd != null && !rightsEnd.isAfter(rightsStart)) {
            throw new IllegalArgumentException("rightsEnd must be after rightsStart");
        }
        this.accessTier = tier;
        this.rightsStart = rightsStart;
        this.rightsEnd = rightsEnd;
        touch();
    }

    /** Assigns (or clears, with null) the creator channel. Ownership is checked by the service. */
    public void assignChannel(Channel channel) {
        this.channel = channel;
        touch();
    }

    public void setVisibility(VideoVisibility visibility) {
        if (visibility == null) throw new IllegalArgumentException("visibility is required");
        this.visibility = visibility;
        touch();
    }

    /** True when {@code now} is inside the rights window (bounds optional). */
    public boolean withinRightsWindow(Instant now) {
        return (rightsStart == null || !now.isBefore(rightsStart))
                && (rightsEnd == null || now.isBefore(rightsEnd));
    }

    private void touch() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public Account getOwner() { return owner; }
    public Channel getChannel() { return channel; }
    public VideoVisibility getVisibility() { return visibility; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public VideoStatus getStatus() { return status; }
    public String getOriginalObjectKey() { return originalObjectKey; }
    public String getContentType() { return contentType; }
    public String getOriginalSha256() { return originalSha256; }
    public Long getSizeBytes() { return sizeBytes; }
    public Double getDurationSeconds() { return durationSeconds; }
    public String getThumbnailObjectKey() { return thumbnailObjectKey; }
    public String getFailureReason() { return failureReason; }
    public AccessTier getAccessTier() { return accessTier; }
    public Instant getRightsStart() { return rightsStart; }
    public Instant getRightsEnd() { return rightsEnd; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
