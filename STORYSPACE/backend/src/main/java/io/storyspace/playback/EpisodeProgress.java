package io.storyspace.playback;

import io.storyspace.accounts.Account;
import io.storyspace.catalog.Episode;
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
 * One account's resume point in one catalogue episode — the episode twin of
 * {@link PlaybackProgress}, so series resume syncs across devices instead of
 * living only in one browser's local history. Completion uses the same rule:
 * 95% watched or within the final 10 seconds.
 */
@Entity
@Table(name = "episode_progress",
        uniqueConstraints = @UniqueConstraint(name = "uq_episode_progress_account_episode",
                columnNames = {"account_id", "episode_id"}))
public class EpisodeProgress {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "episode_id", nullable = false)
    private Episode episode;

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

    protected EpisodeProgress() {
    }

    public EpisodeProgress(Account account, Episode episode) {
        this.account = account;
        this.episode = episode;
    }

    /** Records a heartbeat; duration/completion are server-derived. */
    public void record(double positionSeconds, Double durationSeconds) {
        if (positionSeconds < 0 || Double.isNaN(positionSeconds)
                || Double.isInfinite(positionSeconds)) {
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

    /** Resume point to offer the player; finished episodes restart from 0. */
    public double resumePositionSeconds() {
        return completed ? 0 : positionSeconds;
    }

    public UUID getId() { return id; }
    public Account getAccount() { return account; }
    public Episode getEpisode() { return episode; }
    public double getPositionSeconds() { return positionSeconds; }
    public Double getDurationSeconds() { return durationSeconds; }
    public boolean isCompleted() { return completed; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
