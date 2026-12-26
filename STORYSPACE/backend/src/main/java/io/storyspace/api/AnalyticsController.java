package io.storyspace.api;

import io.storyspace.analytics.AnalyticsDtos.DashboardDto;
import io.storyspace.analytics.AnalyticsDtos.VideoAnalyticsDto;
import io.storyspace.analytics.AnalyticsService;
import io.storyspace.service.CurrentAccount;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Creator analytics surface. Authenticated and owner-scoped: the dashboard
 * covers the caller's own videos/channel, per-video stats answer 404 to
 * anyone but the owner (or an admin). {@code days} defaults to 28.
 */
@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analytics;
    private final CurrentAccount current;

    public AnalyticsController(AnalyticsService analytics, CurrentAccount current) {
        this.analytics = analytics;
        this.current = current;
    }

    @GetMapping("/dashboard")
    public DashboardDto dashboard(@RequestParam(defaultValue = "28") int days) {
        return analytics.dashboard(current.require(), days);
    }

    @GetMapping("/videos/{videoId}")
    public VideoAnalyticsDto video(@PathVariable UUID videoId,
                                   @RequestParam(defaultValue = "28") int days) {
        return analytics.videoAnalytics(current.require(), videoId, days);
    }
}
