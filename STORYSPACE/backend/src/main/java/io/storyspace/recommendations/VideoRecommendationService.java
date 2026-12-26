package io.storyspace.recommendations;

import io.storyspace.accounts.Account;
import io.storyspace.channels.ChannelSubscriptionRepository;
import io.storyspace.discovery.DiscoveryDtos.PublicVideoDto;
import io.storyspace.playback.PlaybackProgress;
import io.storyspace.playback.PlaybackProgressRepository;
import io.storyspace.recommendations.RecommendationDtos.RecommendedVideoDto;
import io.storyspace.recommendations.RecommendationDtos.RecommendationsDto;
import io.storyspace.recommendations.RecommendationDtos.ShelfDto;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoCategory;
import io.storyspace.video.VideoStatus;
import io.storyspace.video.VideoVisibility;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Recommendations v2 over creator videos: explainable scoring from real
 * watch-history signals (completion depth + 30-day recency decay), channel
 * subscriptions, freshness and measured popularity (completed watches),
 * then diversity re-ranking so one channel/category cannot flood the shelf.
 * Cold-start accounts (no history, no subscriptions) get honest trending +
 * new-upload shelves instead of fake personalization. Only READY + PUBLIC
 * videos inside their rights window are ever recommended; the viewer's own
 * videos and anything already started/finished are excluded. No ML and no
 * invented signals — view counts arrive with creator analytics.
 */
@Service
public class VideoRecommendationService {

    private final VideoAssetRepository assets;
    private final PlaybackProgressRepository progress;
    private final ChannelSubscriptionRepository subscriptions;

    public VideoRecommendationService(VideoAssetRepository assets,
                                      PlaybackProgressRepository progress,
                                      ChannelSubscriptionRepository subscriptions) {
        this.assets = assets;
        this.progress = progress;
        this.subscriptions = subscriptions;
    }

    @Transactional(readOnly = true)
    public RecommendationsDto forUser(Account viewer, int limit) {
        if (limit < 1 || limit > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "limit must be between 1 and 50.");
        }
        Instant now = Instant.now();
        List<PlaybackProgress> history =
                progress.findByAccount_IdOrderByUpdatedAtDesc(viewer.getId());
        Set<UUID> subscribedChannelIds = new HashSet<>();
        subscriptions.findBySubscriber_Id(viewer.getId())
                .forEach(s -> subscribedChannelIds.add(s.getChannel().getId()));
        boolean personalized = !history.isEmpty() || !subscribedChannelIds.isEmpty();

        Set<UUID> seenVideoIds = new HashSet<>();
        history.forEach(p -> seenVideoIds.add(p.getVideoAsset().getId()));
        Map<UUID, Long> completions = completionCounts();

        List<VideoAsset> candidates = publicCandidates(now).stream()
                .filter(v -> !v.getOwner().getId().equals(viewer.getId()))
                .filter(v -> !seenVideoIds.contains(v.getId()))
                .toList();

        List<ShelfDto> shelves = new ArrayList<>();
        if (!personalized) {
            shelves.add(new ShelfDto("trending", "Trending now",
                    rank(candidates, v -> trendingScore(v, completions, now),
                            v -> trendingReasons(v, completions, now), limit)));
            shelves.add(new ShelfDto("new-uploads", "New uploads",
                    newest(candidates, completions, now, limit)));
            return new RecommendationsDto(false, shelves);
        }

        Affinity affinity = Affinity.from(history, now);
        shelves.add(new ShelfDto("for-you", "For you",
                rank(candidates,
                        v -> personalizedScore(v, affinity, subscribedChannelIds,
                                completions, now),
                        v -> personalizedReasons(v, affinity, subscribedChannelIds,
                                completions, now),
                        limit)));
        if (!subscribedChannelIds.isEmpty()) {
            List<VideoAsset> fromSubscriptions = candidates.stream()
                    .filter(v -> v.getChannel() != null
                            && subscribedChannelIds.contains(v.getChannel().getId()))
                    .toList();
            if (!fromSubscriptions.isEmpty()) {
                shelves.add(new ShelfDto("subscriptions", "From your subscriptions",
                        newest(fromSubscriptions, completions, now,
                                Math.min(limit, 10))));
            }
        }
        shelves.add(new ShelfDto("trending", "Trending now",
                rank(candidates, v -> trendingScore(v, completions, now),
                        v -> trendingReasons(v, completions, now),
                        Math.min(limit, 10))));
        return new RecommendationsDto(true, shelves);
    }

    /** Up-next for one public video: same channel/category/shared tags first. */
    @Transactional(readOnly = true)
    public List<RecommendedVideoDto> related(UUID videoId, int limit) {
        if (limit < 1 || limit > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "limit must be between 1 and 50.");
        }
        Instant now = Instant.now();
        VideoAsset seed = assets.findById(videoId)
                .filter(v -> v.getStatus() == VideoStatus.READY
                        && v.getVisibility() == VideoVisibility.PUBLIC
                        && v.withinRightsWindow(now))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Video not found."));
        Map<UUID, Long> completions = completionCounts();
        List<VideoAsset> candidates = publicCandidates(now).stream()
                .filter(v -> !v.getId().equals(seed.getId()))
                .toList();
        return rank(candidates,
                v -> relatedScore(seed, v, completions, now),
                v -> relatedReasons(seed, v, completions, now),
                limit);
    }

    // ---- scoring -------------------------------------------------------

    /** Category/tag/channel taste learned from watch history. */
    record Affinity(Map<VideoCategory, Double> categories,
                    Map<String, Double> tags,
                    Map<UUID, Double> channels) {

        static Affinity from(List<PlaybackProgress> history, Instant now) {
            Map<VideoCategory, Double> categories = new HashMap<>();
            Map<String, Double> tags = new HashMap<>();
            Map<UUID, Double> channels = new HashMap<>();
            for (PlaybackProgress p : history) {
                double weight = signalWeight(p) * recencyDecay(p.getUpdatedAt(), now);
                VideoAsset v = p.getVideoAsset();
                categories.merge(v.getCategory(), weight, Double::sum);
                for (String tag : v.getTagList()) {
                    tags.merge(tag, weight * 0.8, Double::sum);
                }
                if (v.getChannel() != null) {
                    channels.merge(v.getChannel().getId(), weight * 1.2, Double::sum);
                }
            }
            return new Affinity(categories, tags, channels);
        }
    }

    /**
     * Depth of one watch: finishing is the strongest positive, bailing in
     * the first moments is a weak negative. Derived from progress only.
     */
    static double signalWeight(PlaybackProgress p) {
        if (p.isCompleted()) return 3.0;
        Double duration = p.getDurationSeconds();
        if (duration == null || duration <= 0) return 0.3;
        double ratio = p.getPositionSeconds() / duration;
        if (ratio >= 0.5) return 2.0;
        if (ratio >= 0.2) return 1.0;
        if (ratio >= 0.05) return 0.3;
        return -0.5;
    }

    /** 30-day half-life, floored so old taste never fully vanishes. */
    static double recencyDecay(Instant at, Instant now) {
        double ageDays = Math.max(0, Duration.between(at, now).toSeconds() / 86400.0);
        return Math.max(0.1, Math.pow(0.5, ageDays / 30.0));
    }

    private double personalizedScore(VideoAsset v, Affinity affinity,
                                     Set<UUID> subscribedChannelIds,
                                     Map<UUID, Long> completions, Instant now) {
        double score = affinity.categories().getOrDefault(v.getCategory(), 0.0) * 2.0;
        double tagScore = 0;
        for (String tag : v.getTagList()) {
            tagScore += affinity.tags().getOrDefault(tag, 0.0);
        }
        score += clamp(tagScore, -5, 10) * 1.5;
        if (v.getChannel() != null) {
            score += affinity.channels().getOrDefault(v.getChannel().getId(), 0.0) * 2.0;
            if (subscribedChannelIds.contains(v.getChannel().getId())) score += 6.0;
        }
        score += freshness(v, now) + popularity(v, completions);
        return score;
    }

    private List<String> personalizedReasons(VideoAsset v, Affinity affinity,
                                             Set<UUID> subscribedChannelIds,
                                             Map<UUID, Long> completions, Instant now) {
        List<String> reasons = new ArrayList<>();
        if (v.getChannel() != null
                && subscribedChannelIds.contains(v.getChannel().getId())) {
            reasons.add("From a channel you subscribe to");
        }
        if (affinity.categories().getOrDefault(v.getCategory(), 0.0) >= 1.0) {
            reasons.add("You watch a lot of " + v.getCategory().name());
        }
        List<String> likedTags = v.getTagList().stream()
                .filter(t -> affinity.tags().getOrDefault(t, 0.0) >= 1.0)
                .limit(3).toList();
        if (!likedTags.isEmpty()) {
            reasons.add("Matches tags you watch: " + String.join(", ", likedTags));
        }
        if (v.getChannel() != null
                && affinity.channels().getOrDefault(v.getChannel().getId(), 0.0) >= 1.0
                && !subscribedChannelIds.contains(v.getChannel().getId())) {
            reasons.add("More from a channel you watch");
        }
        reasons.addAll(trendingReasons(v, completions, now));
        if (reasons.isEmpty()) reasons.add("New for you to explore");
        return reasons;
    }

    private double relatedScore(VideoAsset seed, VideoAsset v,
                                Map<UUID, Long> completions, Instant now) {
        double score = 0;
        if (seed.getChannel() != null && v.getChannel() != null
                && seed.getChannel().getId().equals(v.getChannel().getId())) score += 5;
        if (v.getCategory() == seed.getCategory()) score += 3;
        long sharedTags = v.getTagList().stream()
                .filter(seed.getTagList()::contains).count();
        score += Math.min(sharedTags, 3) * 2;
        return score + freshness(v, now) + popularity(v, completions);
    }

    private List<String> relatedReasons(VideoAsset seed, VideoAsset v,
                                        Map<UUID, Long> completions, Instant now) {
        List<String> reasons = new ArrayList<>();
        if (seed.getChannel() != null && v.getChannel() != null
                && seed.getChannel().getId().equals(v.getChannel().getId())) {
            reasons.add("More from this channel");
        }
        List<String> shared = v.getTagList().stream()
                .filter(seed.getTagList()::contains).limit(3).toList();
        if (!shared.isEmpty()) {
            reasons.add("Shared tags: " + String.join(", ", shared));
        }
        if (v.getCategory() == seed.getCategory()) {
            reasons.add("Same category: " + v.getCategory().name());
        }
        reasons.addAll(trendingReasons(v, completions, now));
        if (reasons.isEmpty()) reasons.add("You may also like");
        return reasons;
    }

    private double trendingScore(VideoAsset v, Map<UUID, Long> completions, Instant now) {
        return popularity(v, completions) * 2.0 + freshness(v, now) * 2.0;
    }

    private List<String> trendingReasons(VideoAsset v, Map<UUID, Long> completions,
                                         Instant now) {
        List<String> reasons = new ArrayList<>();
        if (completions.getOrDefault(v.getId(), 0L) > 0) {
            reasons.add("Popular with viewers");
        }
        if (ageDays(v, now) <= 7) reasons.add("New upload");
        return reasons;
    }

    private double popularity(VideoAsset v, Map<UUID, Long> completions) {
        return Math.min(6.0, Math.log1p(completions.getOrDefault(v.getId(), 0L)) * 1.5);
    }

    private double freshness(VideoAsset v, Instant now) {
        double age = ageDays(v, now);
        if (age <= 2) return 2.0;
        if (age <= 7) return 1.0;
        if (age <= 30) return 0.3;
        return 0;
    }

    private double ageDays(VideoAsset v, Instant now) {
        return Math.max(0, Duration.between(v.getCreatedAt(), now).toSeconds() / 86400.0);
    }

    // ---- ranking -------------------------------------------------------

    private interface Scorer {
        double score(VideoAsset v);
    }

    private interface Reasoner {
        List<String> reasons(VideoAsset v);
    }

    private record Scored(VideoAsset video, double score) {
    }

    /**
     * Greedy diversity re-ranking: each already-picked video from the same
     * channel (-6) or category (-1.5) penalizes the next pick, so a shelf
     * interleaves creators instead of flooding with one channel.
     */
    private List<RecommendedVideoDto> rank(List<VideoAsset> candidates, Scorer scorer,
                                           Reasoner reasoner, int limit) {
        List<Scored> pool = new ArrayList<>(candidates.stream()
                .map(v -> new Scored(v, scorer.score(v))).toList());
        List<RecommendedVideoDto> picked = new ArrayList<>();
        Map<UUID, Integer> channelPicks = new HashMap<>();
        Map<VideoCategory, Integer> categoryPicks = new HashMap<>();
        while (!pool.isEmpty() && picked.size() < limit) {
            Scored best = pool.stream().max(Comparator
                    .comparingDouble((Scored s) -> s.score()
                            - 6.0 * (s.video().getChannel() == null ? 0
                                    : channelPicks.getOrDefault(
                                            s.video().getChannel().getId(), 0))
                            - 1.5 * categoryPicks.getOrDefault(s.video().getCategory(), 0))
                    .thenComparing(s -> s.video().getCreatedAt())
                    .thenComparing(s -> s.video().getId())).orElseThrow();
            pool.remove(best);
            if (best.video().getChannel() != null) {
                channelPicks.merge(best.video().getChannel().getId(), 1, Integer::sum);
            }
            categoryPicks.merge(best.video().getCategory(), 1, Integer::sum);
            picked.add(new RecommendedVideoDto(PublicVideoDto.from(best.video()),
                    Math.round(best.score() * 100.0) / 100.0,
                    reasoner.reasons(best.video())));
        }
        return picked;
    }

    private List<RecommendedVideoDto> newest(List<VideoAsset> candidates,
                                             Map<UUID, Long> completions,
                                             Instant now, int limit) {
        return candidates.stream()
                .sorted(Comparator.comparing(VideoAsset::getCreatedAt).reversed()
                        .thenComparing(VideoAsset::getId))
                .limit(limit)
                .map(v -> new RecommendedVideoDto(PublicVideoDto.from(v),
                        Math.round(trendingScore(v, completions, now) * 100.0) / 100.0,
                        trendingReasons(v, completions, now).isEmpty()
                                ? List.of("New upload")
                                : trendingReasons(v, completions, now)))
                .toList();
    }

    private List<VideoAsset> publicCandidates(Instant now) {
        return assets.findByStatusAndVisibilityOrderByCreatedAtDesc(
                        VideoStatus.READY, VideoVisibility.PUBLIC).stream()
                .filter(v -> v.withinRightsWindow(now)).toList();
    }

    private Map<UUID, Long> completionCounts() {
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : progress.countCompletedByVideo()) {
            counts.put((UUID) row[0], ((Number) row[1]).longValue());
        }
        return counts;
    }

    private static double clamp(double value, double min, double max) {
        return Math.max(min, Math.min(max, value));
    }
}
