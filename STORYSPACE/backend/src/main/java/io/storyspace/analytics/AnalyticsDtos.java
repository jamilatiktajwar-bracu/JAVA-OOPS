package io.storyspace.analytics;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Creator analytics payloads. View/watch figures cover the requested period
 * and are measured from playback sessions + heartbeats (owner/admin views
 * excluded); like/dislike/comment counts are all-time totals.
 */
public final class AnalyticsDtos {
    private AnalyticsDtos() {
    }

    public record DailyPoint(LocalDate date, long views, double watchSeconds) {
    }

    public record VideoStatsDto(
            UUID videoId,
            String title,
            String status,
            String visibility,
            String category,
            Double durationSeconds,
            long views,
            long uniqueViewers,
            double watchSeconds,
            double averageViewDurationSeconds,
            long completedViews,
            double completionRate,
            long likeCount,
            long dislikeCount,
            long commentCount) {
    }

    /**
     * One audience-retention point: of the measured views in the period,
     * how many reached at least {@code percent}% of the video (furthest
     * position seen; a completed view counts as reaching 100%).
     * {@code share} is views / retentionMeasuredViews, 0..1.
     */
    public record RetentionPoint(int percent, long views, double share) {
    }

    public record VideoAnalyticsDto(
            int periodDays,
            VideoStatsDto stats,
            List<DailyPoint> daily,
            long retentionMeasuredViews,
            List<RetentionPoint> retention) {
    }

    public record DashboardDto(
            int periodDays,
            String channelHandle,
            String channelDisplayName,
            long subscriberCount,
            long totalVideos,
            long views,
            long uniqueViewers,
            double watchSeconds,
            double averageViewDurationSeconds,
            long completedViews,
            double completionRate,
            long likeCount,
            long dislikeCount,
            long commentCount,
            List<DailyPoint> daily,
            List<VideoStatsDto> videos) {
    }
}
