package io.storyspace.observability;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicLongArray;
import java.util.regex.Pattern;

/**
 * In-process request metrics (roadmap #19 observability, second half).
 *
 * Counts, status classes and a latency histogram per route TEMPLATE
 * (e.g. {@code GET /api/discover/videos/{id}}) — never per raw URL, so
 * UUIDs, segment names and stream tokens can neither explode cardinality
 * nor leak into metrics/logs. Unmatched paths are normalized segment by
 * segment (ids become {@code {id}}) and the route table is hard-capped;
 * anything beyond the cap folds into {@code OTHER}. State is per-process
 * and resets on restart: honest at current scale, to be replaced by a
 * real metrics backend (Prometheus/OTel) when hosting exists.
 */
@Component
public class RequestMetrics {

    static final int MAX_ROUTES = 200;
    static final String OTHER_ROUTE = "OTHER";
    /** Histogram bucket upper bounds in ms; last bucket is +infinity. */
    static final long[] BUCKET_BOUNDS_MS =
            {10, 50, 100, 250, 500, 1_000, 2_500, 5_000, 10_000};
    private static final Set<String> METHODS =
            Set.of("GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS");
    private static final Pattern UUID_SEGMENT = Pattern.compile(
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}");
    private static final Pattern NUMERIC_SEGMENT = Pattern.compile("[0-9]+");
    private static final Pattern SAFE_SEGMENT = Pattern.compile("[A-Za-z0-9._~-]{1,48}");

    private final Instant startedAt = Instant.now();
    private final AtomicLong totalRequests = new AtomicLong();
    private final AtomicLongArray statusClasses = new AtomicLongArray(6); // index = class
    private final ConcurrentHashMap<String, RouteStats> routes = new ConcurrentHashMap<>();

    public record RouteSnapshot(String route, long requests, long serverErrors,
            double avgDurationMs, long maxDurationMs, Long p95BucketMs) {
    }

    public record Snapshot(Instant startedAt, long uptimeSeconds, long totalRequests,
            Map<String, Long> statusClasses, List<RouteSnapshot> routes) {
    }

    private static final class RouteStats {
        final AtomicLong requests = new AtomicLong();
        final AtomicLong serverErrors = new AtomicLong();
        final AtomicLong totalDurationMs = new AtomicLong();
        final AtomicLong maxDurationMs = new AtomicLong();
        final AtomicLongArray histogram = new AtomicLongArray(BUCKET_BOUNDS_MS.length + 1);

        void record(int status, long durationMs) {
            requests.incrementAndGet();
            if (status >= 500) {
                serverErrors.incrementAndGet();
            }
            totalDurationMs.addAndGet(durationMs);
            maxDurationMs.accumulateAndGet(durationMs, Math::max);
            int bucket = BUCKET_BOUNDS_MS.length;
            for (int i = 0; i < BUCKET_BOUNDS_MS.length; i++) {
                if (durationMs <= BUCKET_BOUNDS_MS[i]) {
                    bucket = i;
                    break;
                }
            }
            histogram.incrementAndGet(bucket);
        }

        /** Upper bound of the bucket containing p95; null if p95 is beyond 10s. */
        Long p95BucketMs() {
            long count = requests.get();
            if (count == 0) {
                return null;
            }
            long target = (long) Math.ceil(0.95 * count);
            long cumulative = 0;
            for (int i = 0; i < histogram.length(); i++) {
                cumulative += histogram.get(i);
                if (cumulative >= target) {
                    return i < BUCKET_BOUNDS_MS.length ? BUCKET_BOUNDS_MS[i] : null;
                }
            }
            return null;
        }
    }

    /** Route key from a matched pattern when present, else normalized path. */
    static String routeKey(String method, String pattern, String path) {
        String verb = method != null && METHODS.contains(method) ? method : "OTHER";
        String route = pattern != null && !pattern.isBlank() ? pattern : normalizePath(path);
        if (route.length() > 128) {
            route = route.substring(0, 128);
        }
        return verb + " " + route;
    }

    static String normalizePath(String path) {
        if (path == null || path.isBlank() || "/".equals(path)) {
            return "/";
        }
        StringBuilder out = new StringBuilder();
        for (String segment : path.split("/")) {
            if (segment.isEmpty()) {
                continue;
            }
            out.append('/');
            if (UUID_SEGMENT.matcher(segment).matches()
                    || NUMERIC_SEGMENT.matcher(segment).matches()
                    || !SAFE_SEGMENT.matcher(segment).matches()) {
                out.append("{id}");
            } else {
                out.append(segment);
            }
        }
        return out.length() == 0 ? "/" : out.toString();
    }

    public void record(String method, String pattern, String path, int status,
            long durationMs) {
        long duration = Math.max(0, durationMs);
        totalRequests.incrementAndGet();
        int statusClass = status / 100;
        if (statusClass >= 1 && statusClass <= 5) {
            statusClasses.incrementAndGet(statusClass);
        }
        String key = routeKey(method, pattern, path);
        RouteStats stats = routes.get(key);
        if (stats == null) {
            if (routes.size() >= MAX_ROUTES) {
                key = OTHER_ROUTE;
            }
            stats = routes.computeIfAbsent(key, k -> new RouteStats());
        }
        stats.record(status, duration);
    }

    public Snapshot snapshot(int maxRoutes) {
        List<RouteSnapshot> top = routes.entrySet().stream()
                .map(e -> {
                    RouteStats s = e.getValue();
                    long count = s.requests.get();
                    return new RouteSnapshot(e.getKey(), count, s.serverErrors.get(),
                            count == 0 ? 0.0 : (double) s.totalDurationMs.get() / count,
                            s.maxDurationMs.get(), s.p95BucketMs());
                })
                .sorted(Comparator.comparingLong(RouteSnapshot::requests).reversed()
                        .thenComparing(RouteSnapshot::route))
                .limit(Math.max(1, maxRoutes))
                .toList();
        Map<String, Long> classes = Map.of(
                "1xx", statusClasses.get(1),
                "2xx", statusClasses.get(2),
                "3xx", statusClasses.get(3),
                "4xx", statusClasses.get(4),
                "5xx", statusClasses.get(5));
        return new Snapshot(startedAt,
                Duration.between(startedAt, Instant.now()).toSeconds(),
                totalRequests.get(), classes, top);
    }
}
