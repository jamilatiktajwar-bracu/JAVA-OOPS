package io.storyspace.analytics;

import io.storyspace.accounts.Account;
import io.storyspace.analytics.AnalyticsDtos.DailyPoint;
import io.storyspace.analytics.AnalyticsDtos.DashboardDto;
import io.storyspace.analytics.AnalyticsDtos.RetentionPoint;
import io.storyspace.analytics.AnalyticsDtos.TrafficSourceDto;
import io.storyspace.analytics.AnalyticsDtos.VideoAnalyticsDto;
import io.storyspace.analytics.AnalyticsDtos.VideoStatsDto;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.channels.ChannelSubscriptionRepository;
import io.storyspace.engagement.VideoComment;
import io.storyspace.engagement.VideoCommentRepository;
import io.storyspace.engagement.VideoReaction;
import io.storyspace.engagement.VideoReactionRepository;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Creator analytics from measured playback: a view is recorded when a
 * playback session is granted (repeat sessions by the same viewer inside
 * {@link #VIEW_DEDUPE_WINDOW} refresh the same view), watch time accrues
 * from player heartbeats with seeks excluded, and owner/admin playback is
 * never counted. Only the video owner (or an admin) can read stats;
 * strangers get 404 so private catalogues leak nothing.
 */
@Service
public class AnalyticsService {

    static final Duration VIEW_DEDUPE_WINDOW = Duration.ofMinutes(30);
    /** Heartbeats attach to a view started within this window. */
    static final Duration HEARTBEAT_ATTACH_WINDOW = Duration.ofHours(6);
    static final int MAX_PERIOD_DAYS = 365;

    private final VideoViewEventRepository views;
    private final VideoAssetRepository videos;
    private final ChannelRepository channels;
    private final ChannelSubscriptionRepository subscriptions;
    private final VideoReactionRepository reactions;
    private final VideoCommentRepository comments;

    public AnalyticsService(VideoViewEventRepository views, VideoAssetRepository videos,
                            ChannelRepository channels,
                            ChannelSubscriptionRepository subscriptions,
                            VideoReactionRepository reactions,
                            VideoCommentRepository comments) {
        this.views = views;
        this.videos = videos;
        this.channels = channels;
        this.subscriptions = subscriptions;
        this.reactions = reactions;
        this.comments = comments;
    }

    /** Records (or refreshes) the view behind a granted playback session. */
    @Transactional
    public void recordView(Account viewer, VideoAsset asset, double resumePositionSeconds) {
        recordView(viewer, asset, resumePositionSeconds, TrafficSource.UNKNOWN);
    }

    /**
     * Records a view with its traffic source. A repeat session inside the
     * dedupe window refreshes the same view and keeps the source the view
     * first started from (first touch), never overwriting it.
     */
    @Transactional
    public void recordView(Account viewer, VideoAsset asset, double resumePositionSeconds,
                           TrafficSource source) {
        if (isOwnerOrAdmin(viewer, asset)) return;
        Instant now = Instant.now();
        views.findTopByViewer_IdAndVideo_IdOrderByStartedAtDesc(viewer.getId(), asset.getId())
                .filter(event -> event.getStartedAt().isAfter(now.minus(VIEW_DEDUPE_WINDOW)))
                .ifPresentOrElse(
                        event -> {
                            event.touch(resumePositionSeconds);
                            views.save(event);
                        },
                        () -> views.save(new VideoViewEvent(asset, viewer,
                                resumePositionSeconds, source)));
    }

    /** Folds a progress heartbeat into the viewer's current view, if any. */
    @Transactional
    public void recordHeartbeat(Account viewer, VideoAsset asset,
                                double positionSeconds, boolean completed) {
        if (isOwnerOrAdmin(viewer, asset)) return;
        Instant now = Instant.now();
        VideoViewEvent event = views
                .findTopByViewer_IdAndVideo_IdOrderByStartedAtDesc(viewer.getId(), asset.getId())
                .filter(e -> e.getLastSeenAt().isAfter(now.minus(HEARTBEAT_ATTACH_WINDOW)))
                .orElseGet(() -> new VideoViewEvent(asset, viewer, positionSeconds));
        event.recordHeartbeat(positionSeconds, completed);
        views.save(event);
    }

    /** Per-video stats + zero-filled daily series for the owner/admin. */
    @Transactional(readOnly = true)
    public VideoAnalyticsDto videoAnalytics(Account requester, UUID videoId, int days) {
        int period = requireValidPeriod(days);
        VideoAsset asset = videos.findById(videoId)
                .filter(v -> isOwnerOrAdmin(requester, v))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Video not found."));
        Instant from = periodStart(period);
        List<VideoViewEvent> events =
                views.findByVideo_IdAndStartedAtGreaterThanEqual(asset.getId(), from);
        List<RetentionPoint> retention = retentionCurve(asset, events);
        return new VideoAnalyticsDto(period, statsFor(asset, events),
                dailySeries(events, period),
                retention.isEmpty() ? 0 : events.size(), retention,
                trafficSources(events));
    }

    /**
     * Audience retention in 10% steps (0, 10, …, 100): for each step, the
     * measured views whose furthest position reached at least that share of
     * the video. A completed view counts as reaching the end even though
     * completion triggers at 95%/last-10s. Seeking ahead counts as reaching
     * the furthest point seen — watch time (which excludes seeks) is the
     * separate honest figure. Empty when the duration is unknown, so the
     * client never renders an invented curve.
     */
    private List<RetentionPoint> retentionCurve(VideoAsset asset,
                                                List<VideoViewEvent> events) {
        Double duration = asset.getDurationSeconds();
        if (duration == null || duration <= 0) return List.of();
        List<RetentionPoint> points = new ArrayList<>();
        for (int percent = 0; percent <= 100; percent += 10) {
            double threshold = percent / 100.0;
            long reached = events.stream()
                    .filter(event -> reachedFraction(event, duration) >= threshold)
                    .count();
            points.add(new RetentionPoint(percent, reached,
                    events.isEmpty() ? 0 : round4((double) reached / events.size())));
        }
        return points;
    }

    private double reachedFraction(VideoViewEvent event, double durationSeconds) {
        if (event.isCompleted()) return 1.0;
        return Math.min(1.0, event.getMaxPositionSeconds() / durationSeconds);
    }

    /** Creator dashboard: channel totals, daily series, per-video ranking. */
    @Transactional(readOnly = true)
    public DashboardDto dashboard(Account creator, int days) {
        int period = requireValidPeriod(days);
        Instant from = periodStart(period);
        List<VideoAsset> own = videos.findByOwner_IdOrderByCreatedAtDesc(creator.getId());
        List<UUID> ids = own.stream().map(VideoAsset::getId).toList();
        List<VideoViewEvent> events = ids.isEmpty() ? List.of()
                : views.findByVideo_IdInAndStartedAtGreaterThanEqual(ids, from);

        Map<UUID, List<VideoViewEvent>> byVideo = new HashMap<>();
        for (VideoViewEvent event : events) {
            byVideo.computeIfAbsent(event.getVideo().getId(), k -> new ArrayList<>()).add(event);
        }
        List<VideoStatsDto> perVideo = own.stream()
                .map(asset -> statsFor(asset, byVideo.getOrDefault(asset.getId(), List.of())))
                .sorted(Comparator.comparingLong(VideoStatsDto::views).reversed()
                        .thenComparing(Comparator.comparingDouble(
                                VideoStatsDto::watchSeconds).reversed()))
                .toList();

        Channel channel = channels.findByOwner_Id(creator.getId()).orElse(null);
        long totalViews = events.size();
        double watchSeconds = events.stream().mapToDouble(VideoViewEvent::getWatchSeconds).sum();
        long completedViews = events.stream().filter(VideoViewEvent::isCompleted).count();
        Set<UUID> uniqueViewers = new HashSet<>();
        events.forEach(e -> uniqueViewers.add(e.getViewer().getId()));

        return new DashboardDto(
                period,
                channel == null ? null : channel.getHandle(),
                channel == null ? null : channel.getDisplayName(),
                channel == null ? 0 : subscriptions.countByChannel_Id(channel.getId()),
                own.size(),
                totalViews,
                uniqueViewers.size(),
                round2(watchSeconds),
                totalViews == 0 ? 0 : round2(watchSeconds / totalViews),
                completedViews,
                totalViews == 0 ? 0 : round4((double) completedViews / totalViews),
                perVideo.stream().mapToLong(VideoStatsDto::likeCount).sum(),
                perVideo.stream().mapToLong(VideoStatsDto::dislikeCount).sum(),
                perVideo.stream().mapToLong(VideoStatsDto::commentCount).sum(),
                dailySeries(events, period),
                perVideo,
                trafficSources(events));
    }

    /** Measured views by traffic source, busiest first; empty = no views. */
    private List<TrafficSourceDto> trafficSources(List<VideoViewEvent> events) {
        Map<TrafficSource, long[]> counts = new HashMap<>();
        Map<TrafficSource, Double> watch = new HashMap<>();
        for (VideoViewEvent event : events) {
            TrafficSource source = event.getSource() == null
                    ? TrafficSource.UNKNOWN : event.getSource();
            counts.computeIfAbsent(source, k -> new long[1])[0]++;
            watch.merge(source, event.getWatchSeconds(), Double::sum);
        }
        return counts.entrySet().stream()
                .map(e -> new TrafficSourceDto(e.getKey().name(), e.getValue()[0],
                        events.isEmpty() ? 0
                                : round4((double) e.getValue()[0] / events.size()),
                        round2(watch.getOrDefault(e.getKey(), 0.0))))
                .sorted(Comparator.comparingLong(TrafficSourceDto::views).reversed()
                        .thenComparing(TrafficSourceDto::source))
                .toList();
    }

    // --- internals ---------------------------------------------------------

    private VideoStatsDto statsFor(VideoAsset asset, List<VideoViewEvent> events) {
        long viewCount = events.size();
        double watchSeconds = events.stream().mapToDouble(VideoViewEvent::getWatchSeconds).sum();
        long completedViews = events.stream().filter(VideoViewEvent::isCompleted).count();
        Set<UUID> uniqueViewers = new HashSet<>();
        events.forEach(e -> uniqueViewers.add(e.getViewer().getId()));
        return new VideoStatsDto(
                asset.getId(), asset.getTitle(), asset.getStatus().name(),
                asset.getVisibility().name(), asset.getCategory().name(),
                asset.getDurationSeconds(),
                viewCount, uniqueViewers.size(), round2(watchSeconds),
                viewCount == 0 ? 0 : round2(watchSeconds / viewCount),
                completedViews,
                viewCount == 0 ? 0 : round4((double) completedViews / viewCount),
                reactions.countByVideo_IdAndReaction(asset.getId(), VideoReaction.Kind.LIKE),
                reactions.countByVideo_IdAndReaction(asset.getId(), VideoReaction.Kind.DISLIKE),
                comments.countByVideo_IdAndStatus(asset.getId(), VideoComment.Status.VISIBLE));
    }

    /** One point per UTC day in the period, zero-filled, oldest first. */
    private List<DailyPoint> dailySeries(List<VideoViewEvent> events, int periodDays) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Map<LocalDate, long[]> counts = new HashMap<>();
        Map<LocalDate, Double> watch = new HashMap<>();
        for (VideoViewEvent event : events) {
            LocalDate day = event.getStartedAt().atZone(ZoneOffset.UTC).toLocalDate();
            counts.computeIfAbsent(day, k -> new long[1])[0]++;
            watch.merge(day, event.getWatchSeconds(), Double::sum);
        }
        List<DailyPoint> series = new ArrayList<>();
        for (int i = periodDays - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            long[] count = counts.get(day);
            series.add(new DailyPoint(day, count == null ? 0 : count[0],
                    round2(watch.getOrDefault(day, 0.0))));
        }
        return series;
    }

    private Instant periodStart(int periodDays) {
        return LocalDate.now(ZoneOffset.UTC).minusDays(periodDays - 1L)
                .atStartOfDay(ZoneOffset.UTC).toInstant();
    }

    private int requireValidPeriod(int days) {
        if (days < 1 || days > MAX_PERIOD_DAYS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "days must be between 1 and " + MAX_PERIOD_DAYS + ".");
        }
        return days;
    }

    private boolean isOwnerOrAdmin(Account account, VideoAsset asset) {
        return asset.getOwner().getId().equals(account.getId())
                || "ADMIN".equals(account.getRole());
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private double round4(double value) {
        return Math.round(value * 10000.0) / 10000.0;
    }
}
