package io.storyspace.api;

import io.storyspace.observability.RequestMetrics;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin-only request metrics (roadmap #19 observability): per-route
 * counts, status classes and latency histogram summary for this process.
 * Route templates only — no raw URLs, ids or tokens ever appear here.
 */
@RestController
public class RequestMetricsController {

    private static final int MAX_ROUTES_RETURNED = 50;

    private final RequestMetrics metrics;

    public RequestMetricsController(RequestMetrics metrics) {
        this.metrics = metrics;
    }

    @GetMapping("/api/admin/metrics/requests")
    @PreAuthorize("hasRole('ADMIN')")
    public RequestMetrics.Snapshot requests() {
        return metrics.snapshot(MAX_ROUTES_RETURNED);
    }
}
