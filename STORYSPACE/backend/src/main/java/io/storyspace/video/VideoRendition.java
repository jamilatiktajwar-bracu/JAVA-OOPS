package io.storyspace.video;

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
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;
import java.util.UUID;

/**
 * One quality rung of a {@link VideoAsset}'s adaptive ladder (e.g. 360p,
 * 720p, 1080p). The transcoding pipeline creates these; playback picks among
 * the READY ones.
 */
@Entity
@Table(name = "video_renditions",
        uniqueConstraints = @UniqueConstraint(name = "uq_video_rendition_quality",
                columnNames = {"video_asset_id", "quality_label"}))
public class VideoRendition {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset videoAsset;

    @Column(name = "quality_label", nullable = false, length = 20)
    private String qualityLabel;

    @Column(nullable = false)
    private int width;

    @Column(nullable = false)
    private int height;

    @Column(name = "bitrate_kbps", nullable = false)
    private int bitrateKbps;

    /** Storage key of this rendition's HLS manifest; null until transcoded. */
    @Column(name = "manifest_object_key", length = 512)
    private String manifestObjectKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RenditionStatus status = RenditionStatus.PENDING;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected VideoRendition() {
    }

    public VideoRendition(VideoAsset videoAsset, String qualityLabel, int width, int height, int bitrateKbps) {
        if (width <= 0 || height <= 0 || bitrateKbps <= 0) {
            throw new IllegalArgumentException("Rendition dimensions and bitrate must be positive");
        }
        this.videoAsset = videoAsset;
        this.qualityLabel = qualityLabel;
        this.width = width;
        this.height = height;
        this.bitrateKbps = bitrateKbps;
    }

    public void markProcessing() {
        if (status != RenditionStatus.PENDING && status != RenditionStatus.FAILED) {
            throw new IllegalStateException("Cannot start transcoding rendition from " + status);
        }
        status = RenditionStatus.PROCESSING;
        touch();
    }

    public void markReady(String manifestObjectKey) {
        if (status != RenditionStatus.PROCESSING) {
            throw new IllegalStateException("Rendition cannot become READY from " + status);
        }
        if (manifestObjectKey == null || manifestObjectKey.isBlank()) {
            throw new IllegalArgumentException("manifestObjectKey is required");
        }
        this.manifestObjectKey = manifestObjectKey;
        status = RenditionStatus.READY;
        touch();
    }

    public void markFailed() {
        if (status == RenditionStatus.READY) {
            throw new IllegalStateException("A READY rendition cannot fail");
        }
        status = RenditionStatus.FAILED;
        touch();
    }

    private void touch() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VideoAsset getVideoAsset() { return videoAsset; }
    public String getQualityLabel() { return qualityLabel; }
    public int getWidth() { return width; }
    public int getHeight() { return height; }
    public int getBitrateKbps() { return bitrateKbps; }
    public String getManifestObjectKey() { return manifestObjectKey; }
    public RenditionStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
