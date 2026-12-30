package io.storyspace.observability;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Correlation id + structured request log + metrics feed (roadmap #19).
 *
 * Runs first so even security rejections (401/403) are counted and carry
 * an {@code X-Request-Id}. A client-supplied id is echoed only when it
 * matches a strict shape; anything else is replaced with a fresh UUID
 * (no log/header injection). The log line is key=value structured and
 * deliberately contains only method, route TEMPLATE, status, duration
 * and request id — never the query string (stream tokens live there),
 * never headers, never credentials. Disable the per-request log line
 * with {@code app.observability.request-log-enabled=false}; metrics and
 * the correlation header stay on.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestObservabilityFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-Id";
    static final String MDC_KEY = "requestId";
    private static final Pattern VALID_REQUEST_ID = Pattern.compile("[A-Za-z0-9._-]{8,64}");
    private static final Logger log = LoggerFactory.getLogger(RequestObservabilityFilter.class);

    private final RequestMetrics metrics;
    private final boolean requestLogEnabled;

    public RequestObservabilityFilter(RequestMetrics metrics,
            @Value("${app.observability.request-log-enabled:true}") boolean requestLogEnabled) {
        this.metrics = metrics;
        this.requestLogEnabled = requestLogEnabled;
    }

    static String resolveRequestId(String supplied) {
        return supplied != null && VALID_REQUEST_ID.matcher(supplied).matches()
                ? supplied
                : UUID.randomUUID().toString();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
            HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String requestId = resolveRequestId(request.getHeader(REQUEST_ID_HEADER));
        response.setHeader(REQUEST_ID_HEADER, requestId);
        MDC.put(MDC_KEY, requestId);
        long startedNanos = System.nanoTime();
        try {
            chain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startedNanos) / 1_000_000;
            Object pattern = request.getAttribute(
                    HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
            String routePattern = pattern instanceof String s ? s : null;
            int status = response.getStatus();
            metrics.record(request.getMethod(), routePattern, request.getRequestURI(),
                    status, durationMs);
            if (requestLogEnabled) {
                log.info("request method={} route={} status={} durationMs={} requestId={}",
                        request.getMethod(),
                        RequestMetrics.routeKey(request.getMethod(), routePattern,
                                request.getRequestURI()),
                        status, durationMs, requestId);
            }
            MDC.remove(MDC_KEY);
        }
    }
}
