package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.catalog.Episode;
import io.storyspace.catalog.EpisodeRepository;
import io.storyspace.playback.EpisodeProgress;
import io.storyspace.playback.EpisodeProgressRepository;
import io.storyspace.service.CurrentAccount;
import io.storyspace.service.SubscriptionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Cross-device episode resume. Writing progress requires the same paid
 * entitlement as episode playback (progress implies watching); reading your
 * own progress only needs sign-in, so the shelf survives a lapsed plan while
 * playback itself stays gated. Unpublished episodes/titles are 404, exactly
 * like the playback grant. Duration comes from the episode runtime on the
 * server — the client only reports its position.
 */
@RestController
@RequestMapping("/api/episodes")
public class EpisodeProgressController {
    private final CurrentAccount current;
    private final EpisodeRepository episodes;
    private final EpisodeProgressRepository progress;
    private final SubscriptionService subscriptions;

    public EpisodeProgressController(CurrentAccount current, EpisodeRepository episodes,
            EpisodeProgressRepository progress, SubscriptionService subscriptions) {
        this.current = current;
        this.episodes = episodes;
        this.progress = progress;
        this.subscriptions = subscriptions;
    }

    public record ProgressRequest(@NotNull @Min(0) Double positionSeconds) {}

    public record EpisodeProgressDto(UUID episodeId, UUID titleId, int seasonNumber,
            int episodeNumber, double positionSeconds, Double durationSeconds,
            boolean completed, double resumePositionSeconds, Instant updatedAt) {
        static EpisodeProgressDto from(EpisodeProgress p) {
            Episode e = p.getEpisode();
            return new EpisodeProgressDto(e.getId(), e.getTitle().getId(),
                    e.getSeasonNumber(), e.getEpisodeNumber(), p.getPositionSeconds(),
                    p.getDurationSeconds(), p.isCompleted(), p.resumePositionSeconds(),
                    p.getUpdatedAt());
        }
    }

    public record EpisodeContinueWatchingDto(UUID episodeId, UUID titleId, String titleName,
            int seasonNumber, int episodeNumber, String episodeName,
            double positionSeconds, Double durationSeconds, double percentWatched,
            Instant updatedAt) {
        static EpisodeContinueWatchingDto from(EpisodeProgress p) {
            Episode e = p.getEpisode();
            double duration = p.getDurationSeconds() == null ? 0 : p.getDurationSeconds();
            double percent = duration > 0
                    ? Math.min(100.0, p.getPositionSeconds() * 100.0 / duration) : 0;
            return new EpisodeContinueWatchingDto(e.getId(), e.getTitle().getId(),
                    e.getTitle().getName(), e.getSeasonNumber(), e.getEpisodeNumber(),
                    e.getName(), p.getPositionSeconds(), p.getDurationSeconds(),
                    percent, p.getUpdatedAt());
        }
    }

    @PutMapping("/{episodeId}/progress")
    @Transactional
    public EpisodeProgressDto save(@PathVariable UUID episodeId,
            @Valid @RequestBody ProgressRequest request) {
        Account viewer = current.require();
        Episode episode = requirePublishedEpisode(episodeId);
        if (!subscriptions.hasPaidAccess(viewer)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "An active paid playback entitlement is required.");
        }
        double position = request.positionSeconds();
        if (Double.isNaN(position) || Double.isInfinite(position)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "positionSeconds must be a finite number.");
        }
        Double duration = episode.getRuntimeSeconds() == null
                ? null : episode.getRuntimeSeconds().doubleValue();
        if (duration != null && position > duration + 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "positionSeconds exceeds the episode duration.");
        }
        EpisodeProgress row = progress
                .findByAccount_IdAndEpisode_Id(viewer.getId(), episode.getId())
                .orElseGet(() -> new EpisodeProgress(viewer, episode));
        row.record(position, duration);
        return EpisodeProgressDto.from(progress.save(row));
    }

    @GetMapping("/{episodeId}/progress")
    @Transactional(readOnly = true)
    public EpisodeProgressDto get(@PathVariable UUID episodeId) {
        Account viewer = current.require();
        Episode episode = requirePublishedEpisode(episodeId);
        return progress.findByAccount_IdAndEpisode_Id(viewer.getId(), episode.getId())
                .map(EpisodeProgressDto::from)
                .orElseGet(() -> new EpisodeProgressDto(episode.getId(),
                        episode.getTitle().getId(), episode.getSeasonNumber(),
                        episode.getEpisodeNumber(), 0,
                        episode.getRuntimeSeconds() == null
                                ? null : episode.getRuntimeSeconds().doubleValue(),
                        false, 0, null));
    }

    /** Unfinished, started episodes of still-published series, newest first. */
    @GetMapping("/continue-watching")
    @Transactional(readOnly = true)
    public List<EpisodeContinueWatchingDto> continueWatching() {
        Account viewer = current.require();
        return progress.findByAccount_IdAndCompletedFalseOrderByUpdatedAtDesc(viewer.getId())
                .stream()
                .filter(p -> p.getPositionSeconds() > 5)
                .filter(p -> p.getEpisode().isPublished()
                        && p.getEpisode().getTitle().isPublished())
                .map(EpisodeContinueWatchingDto::from)
                .toList();
    }

    private Episode requirePublishedEpisode(UUID episodeId) {
        Episode episode = episodes.findById(episodeId).filter(Episode::isPublished)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Episode not found."));
        if (!episode.getTitle().isPublished()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Episode not found.");
        }
        return episode;
    }
}
