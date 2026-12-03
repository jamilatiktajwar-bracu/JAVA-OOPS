package io.storyspace.api;

import io.storyspace.catalog.EpisodeRepository;
import io.storyspace.catalog.TitleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/titles/{titleId}/episodes")
public class EpisodeCatalogueController {
    private final TitleRepository titles;
    private final EpisodeRepository episodes;

    public EpisodeCatalogueController(TitleRepository titles, EpisodeRepository episodes) {
        this.titles = titles;
        this.episodes = episodes;
    }

    public record EpisodeSummary(UUID id, int seasonNumber, int episodeNumber,
            String name, String synopsis, Integer runtimeSeconds, LocalDate releaseDate,
            String thumbnailUrl, String subtitlesJson, String audioTracksJson) {}

    @GetMapping
    public List<EpisodeSummary> listPublished(@PathVariable UUID titleId) {
        titles.findById(titleId).filter(title -> title.isPublished())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Title not found."));
        return episodes.findByTitle_IdAndPublishedTrueOrderBySeasonNumberAscEpisodeNumberAsc(titleId)
                .stream()
                .map(e -> new EpisodeSummary(e.getId(), e.getSeasonNumber(), e.getEpisodeNumber(),
                        e.getName(), e.getSynopsis(), e.getRuntimeSeconds(), e.getReleaseDate(),
                        e.getThumbnailUrl(), e.getSubtitlesJson(), e.getAudioTracksJson()))
                .toList();
    }
}