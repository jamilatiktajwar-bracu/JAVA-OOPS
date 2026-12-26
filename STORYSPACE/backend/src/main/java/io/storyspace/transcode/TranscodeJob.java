package io.storyspace.transcode;

import io.storyspace.video.VideoAsset;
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

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * One transcoding run for a {@link VideoAsset}, stored in the database so
 * the queue survives restarts and multiple worker processes can share it.
 * Claiming is guarded by optimistic locking ({@link Version}): two workers
 * racing for the same job, exactly one wins. A claimed job carries a lease;
 * if the worker dies, the lease expires and another worker reclaims it.
 */
@Entity
@Table(name = "transcode_jobs")
public class TranscodeJob {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset videoAsset;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TranscodeJobStatus status = TranscodeJobStatus.QUEUED;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "max_attempts", nullable = false)
    private int maxAttempts;

    /** Earliest time a QUEUED job may be claimed (retry backoff). */
    @Column(name = "available_at", nullable = false)
    private Instant availableAt = Instant.now();

    @Column(name = "lease_expires_at")
    private Instant leaseExpiresAt;

    @Column(name = "worker_id", length = 120)
    private String workerId;

    @Column(name = "last_error", length = 1000)
    private String lastError;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    private long version;

    protected TranscodeJob() {
    }

    public TranscodeJob(VideoAsset videoAsset, int maxAttempts) {
        if (maxAttempts <= 0) throw new IllegalArgumentException("maxAttempts must be positive");
        this.videoAsset = videoAsset;
        this.maxAttempts = maxAttempts;
    }

    /** Claimable when queued-and-due, or running under an expired lease. */
    public boolean isClaimable(Instant now) {
        return switch (status) {
            case QUEUED -> !availableAt.isAfter(now);
            case RUNNING -> leaseExpiresAt != null && leaseExpiresAt.isBefore(now);
            case SUCCEEDED, FAILED -> false;
        };
    }

    public boolean isActive() {
        return status == TranscodeJobStatus.QUEUED || status == TranscodeJobStatus.RUNNING;
    }

    /** Takes the lease and counts the attempt. Caller must flush to win races. */
    public void claim(String workerId, Instant now, Duration lease) {
        if (!isClaimable(now)) {
            throw new IllegalStateException("Job is not claimable in state " + status);
        }
        status = TranscodeJobStatus.RUNNING;
        this.workerId = workerId;
        leaseExpiresAt = now.plus(lease);
        attempts++;
        touch();
    }

    public void succeed() {
        if (status != TranscodeJobStatus.RUNNING) {
            throw new IllegalStateException("Only a RUNNING job can succeed, not " + status);
        }
        status = TranscodeJobStatus.SUCCEEDED;
        leaseExpiresAt = null;
        lastError = null;
        touch();
    }

    /**
     * Records a failure. Returns true when the job was re-queued for another
     * attempt after {@code backoff}; false when attempts are exhausted and
     * the job is terminally FAILED.
     */
    public boolean fail(String error, Instant now, Duration backoff) {
        if (status != TranscodeJobStatus.RUNNING) {
            throw new IllegalStateException("Only a RUNNING job can fail, not " + status);
        }
        lastError = error == null || error.isBlank() ? "Transcoding failed"
                : error.substring(0, Math.min(error.length(), 1000));
        leaseExpiresAt = null;
        workerId = null;
        if (attempts < maxAttempts) {
            status = TranscodeJobStatus.QUEUED;
            availableAt = now.plus(backoff);
            touch();
            return true;
        }
        status = TranscodeJobStatus.FAILED;
        touch();
        return false;
    }

    private void touch() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VideoAsset getVideoAsset() { return videoAsset; }
    public TranscodeJobStatus getStatus() { return status; }
    public int getAttempts() { return attempts; }
    public int getMaxAttempts() { return maxAttempts; }
    public Instant getAvailableAt() { return availableAt; }
    public Instant getLeaseExpiresAt() { return leaseExpiresAt; }
    public String getWorkerId() { return workerId; }
    public String getLastError() { return lastError; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
