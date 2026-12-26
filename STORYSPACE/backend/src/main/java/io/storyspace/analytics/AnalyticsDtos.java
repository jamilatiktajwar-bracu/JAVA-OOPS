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

    public record VideoAnalyticsDto(
            int periodDays,
            VideoStatsDto stats,
            List<DailyPoint> daily) {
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
