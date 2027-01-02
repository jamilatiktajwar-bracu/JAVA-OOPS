package io.storyspace.playback;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class PlaybackDtos {

    private PlaybackDtos() {
    }

    public record RenditionOption(String qualityLabel, int width, int height, int bitrateKbps) {
    }

    /**
     * A granted playback session. The player loads {@code masterPlaylistUrl}
     * (token already embedded) and refreshes the session before
     * {@code expiresAt}; storage keys are never exposed.
     */
    public record PlaybackSessionDto(UUID videoId, String title, Double durationSeconds,
                                     String accessTier, double resumePositionSeconds,
                                     String streamToken, Instant expiresAt,
                                     String masterPlaylistUrl,
                                     List<RenditionOption> renditions) {
    }

    public record ProgressRequest(
            @NotNull @Min(0) Double positionSeconds) {
    }

    public record ProgressDto(UUID videoId, double positionSeconds, Double durationSeconds,
                              boolean completed, double resumePositionSeconds, Instant updatedAt) {
        static ProgressDto from(PlaybackProgress p) {
            return new ProgressDto(p.getVideoAsset().getId(), p.getPositionSeconds(),
                    p.getDurationSeconds(), p.isCompleted(), p.resumePositionSeconds(),
                    p.getUpdatedAt());
        }
    }

    /**
     * One watch-history entry: like continue-watching but finished videos
     * stay listed (marked {@code completed}) until the viewer removes them.
     */
    public record WatchHistoryDto(UUID videoId, String title, Double durationSeconds,
                                  double positionSeconds, double percentWatched,
                                  boolean completed, boolean hasThumbnail,
                                  Instant updatedAt) {
        static WatchHistoryDto from(PlaybackProgress p) {
            double duration = p.getDurationSeconds() == null ? 0 : p.getDurationSeconds();
            double percent = duration > 0
                    ? Math.min(100.0, p.getPositionSeconds() * 100.0 / duration) : 0;
            return new WatchHistoryDto(p.getVideoAsset().getId(),
                    p.getVideoAsset().getTitle(), p.getDurationSeconds(),
                    p.getPositionSeconds(), percent, p.isCompleted(),
                    p.getVideoAsset().hasPublicThumbnail(),
                    p.getUpdatedAt());
        }
    }

    public record ContinueWatchingDto(UUID videoId, String title, Double durationSeconds,
                                      double positionSeconds, double percentWatched,
                                      boolean hasThumbnail, Instant updatedAt) {
        static ContinueWatchingDto from(PlaybackProgress p) {
            double duration = p.getDurationSeconds() == null ? 0 : p.getDurationSeconds();
            double percent = duration > 0
                    ? Math.min(100.0, p.getPositionSeconds() * 100.0 / duration) : 0;
            return new ContinueWatchingDto(p.getVideoAsset().getId(),
                    p.getVideoAsset().getTitle(), p.getDurationSeconds(),
                    p.getPositionSeconds(), percent,
                    p.getVideoAsset().hasPublicThumbnail(), p.getUpdatedAt());
        }
    }
}
