package io.storyspace.playback;

import io.storyspace.accounts.Account;
import io.storyspace.video.VideoAsset;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
 * One account's resume point in one video. Drives resume-on-play and the
 * continue-watching shelf; a video counts as completed at 95% watched (or
 * within the final 10 seconds) and then leaves the shelf.
 */
@Entity
@Table(name = "playback_progress",
        uniqueConstraints = @UniqueConstraint(name = "uq_playback_progress_account_video",
                columnNames = {"account_id", "video_asset_id"}))
public class PlaybackProgress {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset videoAsset;

    @Column(name = "position_seconds", nullable = false)
    private double positionSeconds;

    @Column(name = "duration_seconds")
    private Double durationSeconds;

    @Column(nullable = false)
    private boolean completed;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected PlaybackProgress() {
    }

    public PlaybackProgress(Account account, VideoAsset videoAsset) {
        this.account = account;
        this.videoAsset = videoAsset;
    }

    /** Records a heartbeat; completion is derived, never client-asserted. */
    public void record(double positionSeconds, Double durationSeconds) {
        if (positionSeconds < 0 || Double.isNaN(positionSeconds)) {
            throw new IllegalArgumentException("positionSeconds must be >= 0");
        }
        this.positionSeconds = positionSeconds;
        if (durationSeconds != null && durationSeconds > 0) {
            this.durationSeconds = durationSeconds;
        }
        double duration = this.durationSeconds == null ? 0 : this.durationSeconds;
        this.completed = duration > 0
                && (positionSeconds >= duration * 0.95 || positionSeconds >= duration - 10);
        this.updatedAt = Instant.now();
    }

    /** Resume point to offer the player; finished videos restart from 0. */
    public double resumePositionSeconds() {
        return completed ? 0 : positionSeconds;
    }

    public UUID getId() { return id; }
    public Account getAccount() { return account; }
    public VideoAsset getVideoAsset() { return videoAsset; }
    public double getPositionSeconds() { return positionSeconds; }
    public Double getDurationSeconds() { return durationSeconds; }
    public boolean isCompleted() { return completed; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
