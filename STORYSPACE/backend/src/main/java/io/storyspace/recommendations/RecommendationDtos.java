package io.storyspace.recommendations;

import io.storyspace.discovery.DiscoveryDtos.PublicVideoDto;

import java.util.List;

/** Recommendation surface DTOs. Scores are explainable, never opaque. */
public final class RecommendationDtos {

    private RecommendationDtos() {
    }

    /** One recommended video with its score and human-readable reasons. */
    public record RecommendedVideoDto(PublicVideoDto video, double score,
                                      List<String> reasons) {
    }

    /** A named row on the home surface (for-you, subscriptions, trending...). */
    public record ShelfDto(String key, String title,
                           List<RecommendedVideoDto> items) {
    }

    /**
     * Home recommendations. {@code personalized} is false on cold start
     * (no watch history and no channel subscriptions yet), when the shelves
     * fall back to trending + new uploads instead of pretending to know taste.
     */
    public record RecommendationsDto(boolean personalized, List<ShelfDto> shelves) {
    }
}
