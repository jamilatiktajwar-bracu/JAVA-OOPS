package io.storyspace.video;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * One creator-uploaded WebVTT caption track for a video, keyed by
 * language (one track per language; re-uploading replaces it). The
 * storage key is content-addressed and never exposed to clients.
 */
@Entity
@Table(name = "video_captions")
public class VideoCaption {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset video;

    /** Normalized BCP-47-style tag, lowercase (e.g. en, bn, pt-br). */
    @Column(nullable = false, length = 16)
    private String language;

    @Column(nullable = false, length = 80)
    private String label;

    @Column(name = "object_key", nullable = false, length = 512)
    private String objectKey;

    @Column(nullable = false, length = 64)
    private String sha256;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected VideoCaption() {
    }

    public VideoCaption(VideoAsset video, String language, String label,
                        String objectKey, String sha256, long sizeBytes) {
        this.video = video;
        this.language = language;
        this.label = label;
        this.objectKey = objectKey;
        this.sha256 = sha256;
        this.sizeBytes = sizeBytes;
    }

    /** Replaces the stored track in place (same language, new bytes). */
    public void replace(String label, String objectKey, String sha256, long sizeBytes) {
        this.label = label;
        this.objectKey = objectKey;
        this.sha256 = sha256;
        this.sizeBytes = sizeBytes;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VideoAsset getVideo() { return video; }
    public String getLanguage() { return language; }
    public String getLabel() { return label; }
    public String getObjectKey() { return objectKey; }
    public String getSha256() { return sha256; }
    public long getSizeBytes() { return sizeBytes; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
