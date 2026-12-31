package io.storyspace.video;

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
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

/**
 * One resumable chunked upload of a video original. The client declares the
 * container type, exact total size and chunk size up front, then PUTs parts
 * in any order; {@link UploadPart} rows record what the server already holds
 * so an interrupted upload resumes instead of restarting. Sessions expire —
 * an abandoned upload never holds storage forever.
 */
@Entity
@Table(name = "upload_sessions")
public class UploadSession {

    public enum Status { ACTIVE, COMPLETED, ABORTED, EXPIRED }

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset video;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private Account owner;

    @Column(name = "content_type", nullable = false, length = 120)
    private String contentType;

    @Column(name = "total_bytes", nullable = false)
    private long totalBytes;

    @Column(name = "chunk_bytes", nullable = false)
    private long chunkBytes;

    @Column(name = "total_parts", nullable = false)
    private int totalParts;

    /** Client-declared SHA-256 of the whole file; null = server records its own. */
    @Column(name = "expected_sha256", length = 64)
    private String expectedSha256;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.ACTIVE;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Version
    private long version;

    protected UploadSession() {
    }

    public UploadSession(VideoAsset video, Account owner, String contentType, long totalBytes,
                         long chunkBytes, String expectedSha256, Instant expiresAt) {
        this.video = video;
        this.owner = owner;
        this.contentType = contentType;
        this.totalBytes = totalBytes;
        this.chunkBytes = chunkBytes;
        this.totalParts = (int) ((totalBytes + chunkBytes - 1) / chunkBytes);
        this.expectedSha256 = expectedSha256;
        this.expiresAt = expiresAt;
    }

    /** Exact byte size part {@code partNumber} (1-based) must have. */
    public long expectedPartBytes(int partNumber) {
        if (partNumber < totalParts) return chunkBytes;
        return totalBytes - chunkBytes * (totalParts - 1L);
    }

    public boolean isExpiredAt(Instant now) {
        return status == Status.ACTIVE && !now.isBefore(expiresAt);
    }

    public void markCompleted() {
        status = Status.COMPLETED;
        completedAt = Instant.now();
    }

    public void markAborted() {
        status = Status.ABORTED;
    }

    public void markExpired() {
        status = Status.EXPIRED;
    }

    public UUID getId() { return id; }
    public VideoAsset getVideo() { return video; }
    public Account getOwner() { return owner; }
    public String getContentType() { return contentType; }
    public long getTotalBytes() { return totalBytes; }
    public long getChunkBytes() { return chunkBytes; }
    public int getTotalParts() { return totalParts; }
    public String getExpectedSha256() { return expectedSha256; }
    public Status getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getCompletedAt() { return completedAt; }
}
