package io.storyspace.api;

import io.storyspace.catalog.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/catalog")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final TitleRepository titles;

    public AdminController(TitleRepository titles) {
        this.titles = titles;
    }

    public record CreateTitle(
            @NotBlank @Size(max = 255) String slug,
            @NotBlank @Size(max = 160) String name,
            @NotBlank @Size(max = 2500) String synopsis,
            @NotBlank @Size(max = 500) String genres,
            @NotBlank @Size(max = 500) String moods,
            @NotBlank @Size(max = 60) String language,
            @Min(1900) @Max(2100) int releaseYear,
            @NotBlank @Size(max = 255) String ageRating,
            @NotBlank @Size(max = 255) String format,
            @DecimalMin("0") @DecimalMax("10") double score,
            @Size(max = 1000) String posterUrl,
            @Size(max = 1000) String backdropUrl,
            boolean featured,
            boolean original
    ) {}

    public record PublicationRequest(boolean published) {}

    public record AdminTitleDto(
            UUID id, String slug, String name, String synopsis,
            List<String> genres, List<String> moods, String language,
            int releaseYear, String ageRating, String format, double score,
            String posterUrl, String backdropUrl, boolean featured,
            boolean original, boolean published
    ) {}

    @GetMapping
    public List<AdminTitleDto> all() {
        return titles.findAllByOrderByNameAsc().stream().map(this::dto).toList();
    }

    @PostMapping
    public AdminTitleDto create(@Valid @RequestBody CreateTitle request) {
        if (titles.existsBySlug(request.slug().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug is already in use.");
        }
        Title created = new Title(request.slug().trim(), request.name().trim(),
                request.synopsis().trim(), request.genres().trim(), request.moods().trim(),
                request.language().trim(), request.releaseYear(), request.ageRating().trim(),
                request.format().trim(), request.score(), safeUrl(request.posterUrl()),
                safeUrl(request.backdropUrl()), request.featured(), request.original());
        return dto(titles.save(created));
    }

    @PutMapping("/{id}")
    public AdminTitleDto update(@PathVariable UUID id, @Valid @RequestBody CreateTitle request) {
        Title title = requireTitle(id);
        String slug = request.slug().trim();
        if (titles.existsBySlugAndIdNot(slug, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug is already in use.");
        }
        title.updateMetadata(slug, request.name().trim(), request.synopsis().trim(),
                request.genres().trim(), request.moods().trim(), request.language().trim(),
                request.releaseYear(), request.ageRating().trim(), request.format().trim(),
                request.score(), safeUrl(request.posterUrl()), safeUrl(request.backdropUrl()),
                request.featured(), request.original());
        return dto(titles.save(title));
    }

    @PatchMapping("/{id}/publication")
    public AdminTitleDto publication(@PathVariable UUID id, @Valid @RequestBody PublicationRequest request) {
        Title title = requireTitle(id);
        title.setPublished(request.published());
        return dto(titles.save(title));
    }

    @DeleteMapping("/{id}")
    public void archive(@PathVariable UUID id) {
        Title title = requireTitle(id);
        title.setPublished(false);
        titles.save(title);
    }

    private Title requireTitle(UUID id) {
        return titles.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catalogue title not found."));
    }

    private AdminTitleDto dto(Title title) {
        return new AdminTitleDto(title.getId(), title.getSlug(), title.getName(), title.getSynopsis(),
                split(title.getGenres()), split(title.getMoods()), title.getLanguage(),
                title.getReleaseYear(), title.getAgeRating(), title.getFormat(),
                title.getCommunityScore(), title.getPosterUrl(), title.getBackdropUrl(),
                title.isFeatured(), title.isOriginal(), title.isPublished());
    }

    private List<String> split(String value) {
        if (value == null || value.isBlank()) return List.of();
        return Arrays.stream(value.split(",")).map(String::trim).filter(part -> !part.isBlank()).toList();
    }

    private String safeUrl(String value) {
        if (value == null || value.isBlank()) return "";
        String trimmed = value.trim();
        try {
            java.net.URI uri = java.net.URI.create(trimmed);
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null) {
                throw new IllegalArgumentException();
            }
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Poster and backdrop URLs must use HTTPS.");
        }
        return trimmed;
    }
}
