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

    /** Discovery category; GENERAL until the creator picks one. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private VideoCategory category = VideoCategory.GENERAL;

    /** Normalized comma-separated tags (lowercase, deduplicated); '' = none. */
    @Column(nullable = false, length = 500)
    private String tags = "";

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

    /** Storage key of the thumbnail; null until transcoded or uploaded. */
    @Column(name = "thumbnail_object_key", length = 512)
    private String thumbnailObjectKey;

    /** Image type of the thumbnail (image/png|jpeg|webp); null = none. */
    @Column(name = "thumbnail_content_type", length = 64)
    private String thumbnailContentType;

    /** Hex SHA-256 of a custom thumbnail; null for generated ones. */
    @Column(name = "thumbnail_sha256", length = 64)
    private String thumbnailSha256;

    /** True when the creator uploaded the thumbnail themselves. */
    @Column(name = "thumbnail_custom", nullable = false)
    private boolean thumbnailCustom = false;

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

    /** When channel subscribers were notified about this upload; null = not yet. */
    @Column(name = "upload_notified_at")
    private Instant uploadNotifiedAt;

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

    /**
     * Records the thumbnail produced by the transcoding pipeline. A custom
     * thumbnail the creator uploaded is never overwritten by a transcode
     * run; the generated bytes are simply not adopted in that case.
     */
    public void attachThumbnail(String objectKey) {
        if (objectKey == null || objectKey.isBlank()) {
            throw new IllegalArgumentException("thumbnail objectKey is required");
        }
        if (thumbnailCustom) return;
        this.thumbnailObjectKey = objectKey;
        this.thumbnailContentType = "image/jpeg";
        this.thumbnailSha256 = null;
        touch();
    }

    /** Records a creator-uploaded thumbnail (content-addressed key). */
    public void setCustomThumbnail(String objectKey, String contentType, String sha256Hex) {
        if (objectKey == null || objectKey.isBlank()) {
            throw new IllegalArgumentException("thumbnail objectKey is required");
        }
        this.thumbnailObjectKey = objectKey;
        this.thumbnailContentType = contentType;
        this.thumbnailSha256 = sha256Hex;
        this.thumbnailCustom = true;
        touch();
    }

    /** Removes the thumbnail entirely (generated or custom). */
    public void clearThumbnail() {
        this.thumbnailObjectKey = null;
        this.thumbnailContentType = null;
        this.thumbnailSha256 = null;
        this.thumbnailCustom = false;
        touch();
    }

    public boolean hasThumbnail() {
        return thumbnailObjectKey != null && thumbnailContentType != null;
    }

    /**
     * True only when the thumbnail can actually be rendered by an
     * unauthenticated card image: READY + PUBLIC + in rights window.
     * Private/processing/out-of-rights thumbnails stay owner-only, so
     * playlist/history cards must not advertise them.
     */
    public boolean hasPublicThumbnail() {
        return hasThumbnail() && status == VideoStatus.READY
                && visibility == VideoVisibility.PUBLIC
                && withinRightsWindow(Instant.now());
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

    /**
     * Creator metadata edit (title/description/category/tags). Tags are
     * normalized here so every write path stores the same canonical form:
     * trimmed, lowercased, deduplicated, at most 10 tags of 2-30 chars
     * drawn from [a-z0-9-].
     */
    public void updateMetadata(String title, String description,
                               VideoCategory category, java.util.List<String> rawTags) {
        if (title == null || title.isBlank() || title.trim().length() > 160) {
            throw new IllegalArgumentException("title must contain 1-160 characters");
        }
        if (description != null && description.length() > 2500) {
            throw new IllegalArgumentException("description must contain at most 2500 characters");
        }
        this.title = title.trim();
        this.description = description == null ? "" : description.trim();
        this.category = category == null ? VideoCategory.GENERAL : category;
        this.tags = normalizeTags(rawTags);
        touch();
    }

    static String normalizeTags(java.util.List<String> rawTags) {
        if (rawTags == null || rawTags.isEmpty()) return "";
        java.util.LinkedHashSet<String> normalized = new java.util.LinkedHashSet<>();
        for (String raw : rawTags) {
            if (raw == null) continue;
            String tag = raw.trim().toLowerCase(java.util.Locale.ROOT).replace(' ', '-');
            if (tag.isEmpty()) continue;
            if (!tag.matches("[a-z0-9][a-z0-9-]{1,29}")) {
                throw new IllegalArgumentException(
                        "tags must be 2-30 characters of letters, digits or hyphens: " + raw.trim());
            }
            normalized.add(tag);
        }
        if (normalized.size() > 10) {
            throw new IllegalArgumentException("at most 10 tags are allowed");
        }
        return String.join(",", normalized);
    }

    public java.util.List<String> getTagList() {
        return tags == null || tags.isBlank() ? java.util.List.of()
                : java.util.List.of(tags.split(","));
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
    public VideoCategory getCategory() { return category; }
    public String getTags() { return tags; }
    public VideoStatus getStatus() { return status; }
    public String getOriginalObjectKey() { return originalObjectKey; }
    public String getContentType() { return contentType; }
    public String getOriginalSha256() { return originalSha256; }
    public Long getSizeBytes() { return sizeBytes; }
    public Double getDurationSeconds() { return durationSeconds; }
    public String getThumbnailObjectKey() { return thumbnailObjectKey; }
    public String getThumbnailContentType() { return thumbnailContentType; }
    public String getThumbnailSha256() { return thumbnailSha256; }
    public boolean isThumbnailCustom() { return thumbnailCustom; }
    public String getFailureReason() { return failureReason; }
    public AccessTier getAccessTier() { return accessTier; }
    public Instant getRightsStart() { return rightsStart; }
    public Instant getRightsEnd() { return rightsEnd; }
    public Instant getUploadNotifiedAt() { return uploadNotifiedAt; }

    /** Stamps the one-time subscriber upload notification. */
    public void markUploadNotified() {
        if (uploadNotifiedAt == null) {
            uploadNotifiedAt = Instant.now();
            touch();
        }
    }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
