package io.storyspace.analytics;

import io.storyspace.accounts.Account;
import io.storyspace.video.VideoAsset;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * One measured view of one video by one account. Created when a playback
 * session is granted (the service deduplicates repeat sessions inside a
 * 30-minute window into the same view) and enriched by player heartbeats:
 * watch time only grows by plausible forward playback deltas, so seeking
 * ahead never inflates it. Owner/admin playback is never recorded.
 */
@Entity
@Table(name = "video_view_events")
public class VideoViewEvent {

    /** Largest heartbeat delta counted as watched; bigger jumps are seeks. */
    static final double MAX_HEARTBEAT_DELTA_SECONDS = 60.0;

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset video;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "viewer_id", nullable = false)
    private Account viewer;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt = Instant.now();

    @Column(name = "last_seen_at", nullable = false)
    private Instant lastSeenAt = Instant.now();

    @Column(name = "watch_seconds", nullable = false)
    private double watchSeconds;

    @Column(name = "last_position_seconds", nullable = false)
    private double lastPositionSeconds;

    @Column(name = "max_position_seconds", nullable = false)
    private double maxPositionSeconds;

    @Column(nullable = false)
    private boolean completed;

    /** Where the view started; UNKNOWN for pre-traffic-source rows. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private TrafficSource source = TrafficSource.UNKNOWN;

    protected VideoViewEvent() {
    }

    public VideoViewEvent(VideoAsset video, Account viewer, double resumePositionSeconds) {
        this(video, viewer, resumePositionSeconds, TrafficSource.UNKNOWN);
    }

    public VideoViewEvent(VideoAsset video, Account viewer, double resumePositionSeconds,
                          TrafficSource source) {
        this.video = video;
        this.viewer = viewer;
        this.source = source == null ? TrafficSource.UNKNOWN : source;
        this.lastPositionSeconds = Math.max(0, resumePositionSeconds);
        this.maxPositionSeconds = this.lastPositionSeconds;
    }

    /** A repeat session inside the dedupe window refreshes the same view. */
    public void touch(double resumePositionSeconds) {
        this.lastSeenAt = Instant.now();
        this.lastPositionSeconds = Math.max(0, resumePositionSeconds);
        this.maxPositionSeconds = Math.max(maxPositionSeconds, lastPositionSeconds);
    }

    /**
     * Folds one player heartbeat into the view. Only forward movement of at
     * most {@link #MAX_HEARTBEAT_DELTA_SECONDS} counts as watch time (the
     * player heartbeats every ~10s); seeks and rewinds add nothing.
     */
    public void recordHeartbeat(double positionSeconds, boolean completedNow) {
        double delta = positionSeconds - lastPositionSeconds;
        if (delta > 0 && delta <= MAX_HEARTBEAT_DELTA_SECONDS) {
            watchSeconds += delta;
        }
        lastPositionSeconds = Math.max(0, positionSeconds);
        maxPositionSeconds = Math.max(maxPositionSeconds, lastPositionSeconds);
        completed = completed || completedNow;
        lastSeenAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VideoAsset getVideo() { return video; }
    public Account getViewer() { return viewer; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getLastSeenAt() { return lastSeenAt; }
    public double getWatchSeconds() { return watchSeconds; }
    public double getMaxPositionSeconds() { return maxPositionSeconds; }
    public boolean isCompleted() { return completed; }
    public TrafficSource getSource() { return source; }
}
