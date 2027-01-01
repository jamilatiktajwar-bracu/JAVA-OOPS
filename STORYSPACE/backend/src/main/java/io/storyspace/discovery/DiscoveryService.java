package io.storyspace.discovery;

import io.storyspace.discovery.DiscoveryDtos.CategoryCountDto;
import io.storyspace.discovery.DiscoveryDtos.TagCountDto;
import io.storyspace.discovery.DiscoveryDtos.PublicVideoDto;
import io.storyspace.discovery.DiscoveryDtos.VideoPageDto;
import io.storyspace.video.AccessTier;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoCategory;
import io.storyspace.video.VideoStatus;
import io.storyspace.video.VideoVisibility;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Public catalog/search v2 over creator videos. Only READY + PUBLIC videos
 * inside their rights window ever list. Ranking is explainable token
 * scoring (exact title > title prefix > title token > tag > channel >
 * description); it runs over the public candidate set in-app, which is
 * honest at current scale — a Postgres full-text index replaces the scan
 * when the catalog outgrows it, behind this same API.
 */
@Service
public class DiscoveryService {

    public enum Sort { RELEVANCE, NEWEST, OLDEST, TITLE, DURATION }

    private final VideoAssetRepository assets;

    public DiscoveryService(VideoAssetRepository assets) {
        this.assets = assets;
    }

    @Transactional(readOnly = true)
    public VideoPageDto search(String query, String category, String tag,
                               String channelHandle, String accessTier,
                               String sort, int page, int size) {
        if (page < 0) throw badRequest("page must be at least 0.");
        if (size < 1 || size > 50) throw badRequest("size must be between 1 and 50.");
        List<String> tokens = tokenize(query);
        VideoCategory wantedCategory = parseCategory(category);
        String wantedTag = normalizeFilterTag(tag);
        String wantedChannel = channelHandle == null ? null
                : channelHandle.trim().toLowerCase(Locale.ROOT);
        AccessTier wantedTier = parseTier(accessTier);
        Sort wantedSort = parseSort(sort, !tokens.isEmpty());

        Instant now = Instant.now();
        List<Scored> matched = new ArrayList<>();
        for (VideoAsset v : publicCandidates(now)) {
            if (wantedCategory != null && v.getCategory() != wantedCategory) continue;
            if (wantedTag != null && !v.getTagList().contains(wantedTag)) continue;
            if (wantedChannel != null && (v.getChannel() == null
                    || !v.getChannel().getHandle().equals(wantedChannel))) continue;
            if (wantedTier != null && v.getAccessTier() != wantedTier) continue;
            int score = score(v, tokens);
            if (!tokens.isEmpty() && score < 0) continue;
            matched.add(new Scored(v, score));
        }
        matched.sort(comparator(wantedSort));

        long total = matched.size();
        int totalPages = total == 0 ? 0 : (int) ((total + size - 1) / size);
        int from = Math.min(page * size, matched.size());
        int to = Math.min(from + size, matched.size());
        List<PublicVideoDto> items = matched.subList(from, to).stream()
                .map(s -> PublicVideoDto.from(s.video())).toList();
        return new VideoPageDto(items, page, size, total, totalPages);
    }

    /** Public detail; anything not READY + PUBLIC + in-rights is a 404. */
    @Transactional(readOnly = true)
    public PublicVideoDto publicVideo(UUID id) {
        VideoAsset v = assets.findById(id)
                .filter(a -> a.getStatus() == VideoStatus.READY
                        && a.getVisibility() == VideoVisibility.PUBLIC
                        && a.withinRightsWindow(Instant.now()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Video not found."));
        return PublicVideoDto.from(v);
    }

    @Transactional(readOnly = true)
    public List<CategoryCountDto> categories() {
        List<VideoAsset> candidates = publicCandidates(Instant.now());
        List<CategoryCountDto> result = new ArrayList<>();
        for (VideoCategory c : VideoCategory.values()) {
            long count = candidates.stream().filter(v -> v.getCategory() == c).count();
            result.add(new CategoryCountDto(c.name(), count));
        }
        return result;
    }

    /**
     * Most-used tags across READY + PUBLIC in-rights videos only, with
     * measured counts (private/processing/out-of-rights tags never leak),
     * busiest first, tag name breaking ties. Limit 1-100.
     */
    @Transactional(readOnly = true)
    public List<TagCountDto> tags(int limit) {
        if (limit < 1 || limit > 100) {
            throw badRequest("limit must be between 1 and 100.");
        }
        Map<String, Long> counts = new HashMap<>();
        for (VideoAsset v : publicCandidates(Instant.now())) {
            for (String tag : v.getTagList()) counts.merge(tag, 1L, Long::sum);
        }
        return counts.entrySet().stream()
                .map(e -> new TagCountDto(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(TagCountDto::videoCount).reversed()
                        .thenComparing(TagCountDto::tag))
                .limit(limit)
                .toList();
    }

    private List<VideoAsset> publicCandidates(Instant now) {
        return assets.findByStatusAndVisibilityOrderByCreatedAtDesc(
                        VideoStatus.READY, VideoVisibility.PUBLIC).stream()
                .filter(v -> v.withinRightsWindow(now)).toList();
    }

    private record Scored(VideoAsset video, int score) {
    }

    /**
     * Every query token must match somewhere (title/tags/channel/description)
     * or the video is excluded (-1). Higher is more relevant.
     */
    static int score(VideoAsset v, List<String> tokens) {
        if (tokens.isEmpty()) return 0;
        String title = v.getTitle().toLowerCase(Locale.ROOT);
        String description = v.getDescription().toLowerCase(Locale.ROOT);
        String channel = v.getChannel() == null ? ""
                : (v.getChannel().getHandle() + " " + v.getChannel().getDisplayName())
                        .toLowerCase(Locale.ROOT);
        String phrase = String.join(" ", tokens);
        int total = 0;
        if (title.equals(phrase)) total += 100;
        else if (title.startsWith(phrase)) total += 60;
        else if (title.contains(phrase)) total += 40;
        for (String token : tokens) {
            int best = 0;
            if (title.contains(token)) best = Math.max(best, 25);
            if (v.getTagList().contains(token)) best = Math.max(best, 20);
            else if (v.getTagList().stream().anyMatch(t -> t.contains(token))) {
                best = Math.max(best, 10);
            }
            if (channel.contains(token)) best = Math.max(best, 8);
            if (description.contains(token)) best = Math.max(best, 5);
            if (best == 0) return -1;
            total += best;
        }
        return total;
    }

    private Comparator<Scored> comparator(Sort sort) {
        Comparator<Scored> byNewest = Comparator
                .comparing((Scored s) -> s.video().getCreatedAt()).reversed()
                .thenComparing(s -> s.video().getId());
        return switch (sort) {
            case RELEVANCE -> Comparator.comparingInt(Scored::score).reversed()
                    .thenComparing(byNewest);
            case NEWEST -> byNewest;
            case OLDEST -> Comparator.comparing((Scored s) -> s.video().getCreatedAt())
                    .thenComparing(s -> s.video().getId());
            case TITLE -> Comparator
                    .comparing((Scored s) -> s.video().getTitle().toLowerCase(Locale.ROOT))
                    .thenComparing(byNewest);
            case DURATION -> Comparator
                    .comparingDouble((Scored s) -> s.video().getDurationSeconds() == null
                            ? 0 : s.video().getDurationSeconds()).reversed()
                    .thenComparing(byNewest);
        };
    }

    private List<String> tokenize(String query) {
        if (query == null || query.isBlank()) return List.of();
        String trimmed = query.trim();
        if (trimmed.length() > 120) {
            throw badRequest("Search query must contain at most 120 characters.");
        }
        List<String> tokens = new ArrayList<>();
        for (String raw : trimmed.toLowerCase(Locale.ROOT).split("[^a-z0-9-]+")) {
            if (!raw.isBlank() && !tokens.contains(raw)) tokens.add(raw);
        }
        if (tokens.size() > 8) throw badRequest("Search query may contain at most 8 words.");
        return tokens;
    }

    private VideoCategory parseCategory(String category) {
        if (category == null || category.isBlank()) return null;
        try {
            return VideoCategory.parse(category);
        } catch (IllegalArgumentException e) {
            throw badRequest(e.getMessage());
        }
    }

    private String normalizeFilterTag(String tag) {
        if (tag == null || tag.isBlank()) return null;
        String normalized = tag.trim().toLowerCase(Locale.ROOT).replace(' ', '-');
        if (!normalized.matches("[a-z0-9][a-z0-9-]{1,29}")) {
            throw badRequest("tag filter is not a valid tag.");
        }
        return normalized;
    }

    private AccessTier parseTier(String accessTier) {
        if (accessTier == null || accessTier.isBlank()) return null;
        try {
            return AccessTier.valueOf(accessTier.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw badRequest("Unknown accessTier: " + accessTier.trim());
        }
    }

    private Sort parseSort(String sort, boolean hasQuery) {
        if (sort == null || sort.isBlank()) {
            return hasQuery ? Sort.RELEVANCE : Sort.NEWEST;
        }
        try {
            return Sort.valueOf(sort.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw badRequest("Unknown sort: " + sort.trim()
                    + " (use relevance, newest, oldest, title or duration).");
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
