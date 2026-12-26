package io.storyspace.api;

import io.storyspace.recommendations.RecommendationDtos.RecommendedVideoDto;
import io.storyspace.recommendations.RecommendationDtos.RecommendationsDto;
import io.storyspace.recommendations.VideoRecommendationService;
import io.storyspace.service.CurrentAccount;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Personalized home shelves (authenticated) and public up-next related
 * videos under the permit-all discovery surface. Every item carries its
 * score and explanation reasons.
 */
@RestController
public class RecommendationController {

    private final VideoRecommendationService recommendations;
    private final CurrentAccount currentAccount;

    public RecommendationController(VideoRecommendationService recommendations,
                                    CurrentAccount currentAccount) {
        this.recommendations = recommendations;
        this.currentAccount = currentAccount;
    }

    @GetMapping("/api/recommendations")
    public RecommendationsDto home(
            @RequestParam(defaultValue = "20") int limit) {
        return recommendations.forUser(currentAccount.require(), limit);
    }

    @GetMapping("/api/discover/videos/{id}/related")
    public List<RecommendedVideoDto> related(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "20") int limit) {
        return recommendations.related(id, limit);
    }
}
