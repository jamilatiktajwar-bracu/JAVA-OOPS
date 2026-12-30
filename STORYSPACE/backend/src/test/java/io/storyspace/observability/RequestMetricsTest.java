package io.storyspace.observability;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Route-template keying, cardinality cap and histogram p95 (roadmap #19). */
class RequestMetricsTest {

    @Test
    void routeKeysUseTemplateOrNormalizedPathNeverRawIds() {
        String id = UUID.randomUUID().toString();
        assertEquals("GET /api/discover/videos/{id}",
                RequestMetrics.routeKey("GET", "/api/discover/videos/{id}",
                        "/api/discover/videos/" + id));
        // Unmatched (e.g. security-rejected) paths normalize ids away.
        assertEquals("GET /api/videos/{id}/comments",
                RequestMetrics.routeKey("GET", null, "/api/videos/" + id + "/comments"));
        assertEquals("POST /api/titles/{id}/episodes",
                RequestMetrics.routeKey("POST", null, "/api/titles/42/episodes"));
        // Unsafe/oversized segments never survive into a key.
        assertEquals("GET /x/{id}",
                RequestMetrics.routeKey("GET", null, "/x/" + "a".repeat(80)));
        assertEquals("OTHER /api/health",
                RequestMetrics.routeKey("BREW", "/api/health", "/api/health"));
        assertEquals("GET /", RequestMetrics.routeKey("GET", null, "/"));
    }

    @Test
    void snapshotAggregatesCountsStatusClassesAndP95() {
        RequestMetrics metrics = new RequestMetrics();
        for (int i = 0; i < 19; i++) {
            metrics.record("GET", "/api/health", "/api/health", 200, 5);
        }
        metrics.record("GET", "/api/health", "/api/health", 500, 900);
        metrics.record("GET", null, "/nope/" + UUID.randomUUID(), 404, 3);

        RequestMetrics.Snapshot snapshot = metrics.snapshot(50);
        assertEquals(21, snapshot.totalRequests());
        assertEquals(19L, snapshot.statusClasses().get("2xx"));
        assertEquals(1L, snapshot.statusClasses().get("4xx"));
        assertEquals(1L, snapshot.statusClasses().get("5xx"));

        RequestMetrics.RouteSnapshot health = snapshot.routes().get(0);
        assertEquals("GET /api/health", health.route());
        assertEquals(20, health.requests());
        assertEquals(1, health.serverErrors());
        assertEquals(900, health.maxDurationMs());
        // 19 of 20 at <=10ms, so p95 (19th) lands in the 10ms bucket.
        assertEquals(10L, health.p95BucketMs());
        assertTrue(snapshot.routes().stream()
                .anyMatch(r -> r.route().equals("GET /nope/{id}")));
    }

    @Test
    void routeTableIsCappedAndOverflowFoldsIntoOther() {
        RequestMetrics metrics = new RequestMetrics();
        for (int i = 0; i < RequestMetrics.MAX_ROUTES + 25; i++) {
            metrics.record("GET", "/route-" + i, "/route-" + i, 200, 1);
        }
        RequestMetrics.Snapshot snapshot = metrics.snapshot(500);
        assertTrue(snapshot.routes().size() <= RequestMetrics.MAX_ROUTES + 1);
        assertTrue(snapshot.routes().stream()
                .anyMatch(r -> r.route().equals(RequestMetrics.OTHER_ROUTE)
                        && r.requests() >= 25));
        assertEquals(RequestMetrics.MAX_ROUTES + 25, snapshot.totalRequests());
    }

    @Test
    void p95BeyondSlowestBucketIsNullNotInvented() {
        RequestMetrics metrics = new RequestMetrics();
        metrics.record("GET", "/slow", "/slow", 200, 60_000);
        assertNull(metrics.snapshot(10).routes().get(0).p95BucketMs());
    }

    @Test
    void requestIdsAreValidatedBeforeEchoing() {
        assertEquals("abc-123_XYZ.9",
                RequestObservabilityFilter.resolveRequestId("abc-123_XYZ.9"));
        String generated = RequestObservabilityFilter.resolveRequestId("bad id\ninjected");
        assertEquals(generated, UUID.fromString(generated).toString());
        String missing = RequestObservabilityFilter.resolveRequestId(null);
        assertEquals(missing, UUID.fromString(missing).toString());
    }
}
