package io.storyspace.api;

import io.storyspace.catalog.Episode;
import io.storyspace.catalog.EpisodeRepository;
import io.storyspace.catalog.Title;
import io.storyspace.catalog.TitleRepository;
import io.storyspace.catalog.EpisodeTrackMetadataValidator;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/catalog/titles/{titleId}/episodes")
@PreAuthorize("hasRole('ADMIN')")
public class AdminEpisodeController {
    private final TitleRepository titles;
    private final EpisodeRepository episodes;
    private final ObjectMapper objectMapper;

    public AdminEpisodeController(TitleRepository titles, EpisodeRepository episodes) {
        this.titles = titles;
        this.episodes = episodes;
    }

    public record EpisodeRequest(
            @Min(1) @Max(500) int seasonNumber,
            @Min(1) @Max(1000) int episodeNumber,
            @NotBlank @Size(max = 160) String name,
            @Size(max = 2500) String synopsis,
            @Min(1) @Max(86400) Integer runtimeSeconds,
            LocalDate releaseDate,
            @Size(max = 1000) String thumbnailUrl,
            @Size(max = 8000) String subtitlesJson,
            @Size(max = 4000) String audioTracksJson,
            boolean published
    ) {}

    public record EpisodeDto(UUID id, UUID titleId, int seasonNumber, int episodeNumber,
            String name, String synopsis, Integer runtimeSeconds, LocalDate releaseDate,
            String thumbnailUrl, String subtitlesJson, String audioTracksJson,
            boolean published, Instant createdAt, Instant updatedAt) {}

    @GetMapping
    public List<EpisodeDto> list(@PathVariable UUID titleId) {
        requireTitle(titleId);
        return episodes.findByTitle_IdOrderBySeasonNumberAscEpisodeNumberAsc(titleId)
                .stream().map(this::dto).toList();
    }

    @PutMapping("/{episodeId}")
    public EpisodeDto update(@PathVariable UUID titleId, @PathVariable UUID episodeId,
                             @Valid @RequestBody EpisodeRequest request) {
        requireTitle(titleId);
        Episode episode = episodes.findByIdAndTitle_Id(episodeId, titleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Episode not found."));
        apply(episode, request);
        return dto(episodes.save(episode));
    }

    @PostMapping
    public EpisodeDto create(@PathVariable UUID titleId, @Valid @RequestBody EpisodeRequest request) {
        Title title = requireTitle(titleId);
        Episode episode = new Episode(title, request.seasonNumber(), request.episodeNumber(),
                request.name().trim(), request.synopsis(), request.runtimeSeconds(),
                request.releaseDate(), request.thumbnailUrl(), request.subtitlesJson(),
                request.audioTracksJson(), request.published());
        return dto(episodes.save(episode));
    }

    @DeleteMapping("/{episodeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID titleId, @PathVariable UUID episodeId) {
        requireTitle(titleId);
        Episode episode = episodes.findByIdAndTitle_Id(episodeId, titleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Episode not found."));
        episodes.delete(episode);
    }

    private void validateTracks(EpisodeRequest request) {\n        try {\n            EpisodeTrackMetadataValidator.validate(objectMapper, request.subtitlesJson(), true);\n            EpisodeTrackMetadataValidator.validate(objectMapper, request.audioTracksJson(), false);\n        } catch (IllegalArgumentException ex) {\n            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage());\n        }\n    }\n\n    private Title requireTitle(UUID id) {
        return titles.findById(id).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Title not found."));
    }

    private void apply(Episode episode, EpisodeRequest request) {
        episode.update(request.seasonNumber(), request.episodeNumber(), request.name().trim(),
                request.synopsis(), request.runtimeSeconds(), request.releaseDate(),
                request.thumbnailUrl(), request.subtitlesJson(), request.audioTracksJson(),
                request.published());
    }

    private EpisodeDto dto(Episode e) {
        return new EpisodeDto(e.getId(), e.getTitle().getId(), e.getSeasonNumber(),
                e.getEpisodeNumber(), e.getName(), e.getSynopsis(), e.getRuntimeSeconds(),
                e.getReleaseDate(), e.getThumbnailUrl(), e.getSubtitlesJson(),
                e.getAudioTracksJson(), e.isPublished(), e.getCreatedAt(), e.getUpdatedAt());
    }
}