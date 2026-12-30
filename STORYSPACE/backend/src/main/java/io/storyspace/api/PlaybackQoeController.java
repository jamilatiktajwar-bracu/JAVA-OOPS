package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.observability.PlaybackQoeEvent;
import io.storyspace.observability.PlaybackQoeEventRepository;
import io.storyspace.service.CurrentAccount;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Playback QoE ingest + admin summary (roadmap #19 observability).
 *
 * Ingest requires sign-in (anonymous beacons would be unaccountable spam)
 * and every client-measured value is range-checked; a per-account hourly
 * cap keeps a broken or hostile player from flooding the table. The
 * summary is admin-only and aggregates in memory over the requested
 * window — honest at current scale, to be replaced by rollups if event
 * volume outgrows it.
 */
@RestController
public class PlaybackQoeController {

    static final long MAX_EVENTS_PER_ACCOUNT_PER_HOUR = 300;
    static final long MAX_STARTUP_MS = 120_000;
    static final long MAX_REBUFFER_MS = 600_000;
    static final double MAX_POSITION_SECONDS = 86_400;
    private static final Pattern ERROR_CODE = Pattern.compile("[A-Z0-9_.\\-]{1,64}");
    private static final Pattern QUALITY = Pattern.compile("[A-Za-z0-9_.\\-]{1,32}");

    private final CurrentAccount current;
    private final PlaybackQoeEventRepository events;

    public PlaybackQoeController(CurrentAccount current, PlaybackQoeEventRepository events) {
        this.current = current;
        this.events = events;
    }

    public record QoeEventRequest(String contentType, UUID contentId, String eventType,
            Long startupMs, Long rebufferMs, String errorCode, String quality,
            Double positionSeconds) {
    }

    public record QoeEventDto(UUID id, Instant recordedAt) {
    }

    public record ErrorCodeCount(String errorCode, long count) {
    }

    public record QoeSummaryDto(int days, long totalEvents, long startups,
            Double avgStartupMs, Long p95StartupMs, long rebufferEvents,
            Double avgRebufferMs, long errors, Double errorRatePercent,
            long qualitySwitches, Map<String, Long> eventsByContentType,
            List<ErrorCodeCount> topErrorCodes) {
    }

    @PostMapping("/api/qoe/events")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public QoeEventDto record(@RequestBody QoeEventRequest request) {
        Account account = current.require();
        if (request == null || request.contentId() == null) {
            throw badRequest("contentId is required.");
        }
        PlaybackQoeEvent.ContentType contentType = parseEnum(
                PlaybackQoeEvent.ContentType.class, request.contentType(), "contentType");
        PlaybackQoeEvent.EventType eventType = parseEnum(
                PlaybackQoeEvent.EventType.class, request.eventType(), "eventType");

        Long startupMs = null;
        Long rebufferMs = null;
        String errorCode = null;
        String quality = null;
        switch (eventType) {
            case STARTUP -> {
                if (request.startupMs() == null
                        || request.startupMs() < 0 || request.startupMs() > MAX_STARTUP_MS) {
                    throw badRequest("startupMs must be between 0 and " + MAX_STARTUP_MS + ".");
                }
                startupMs = request.startupMs();
            }
            case REBUFFER -> {
                if (request.rebufferMs() == null
                        || request.rebufferMs() < 1 || request.rebufferMs() > MAX_REBUFFER_MS) {
                    throw badRequest("rebufferMs must be between 1 and " + MAX_REBUFFER_MS + ".");
                }
                rebufferMs = request.rebufferMs();
            }
            case ERROR -> {
                if (request.errorCode() == null
                        || !ERROR_CODE.matcher(request.errorCode()).matches()) {
                    throw badRequest("errorCode must match [A-Z0-9_.-]{1,64}.");
                }
                errorCode = request.errorCode();
            }
            case QUALITY_SWITCH -> {
                if (request.quality() == null
                        || !QUALITY.matcher(request.quality()).matches()) {
                    throw badRequest("quality must match [A-Za-z0-9_.-]{1,32}.");
                }
                quality = request.quality();
            }
        }
        Double position = request.positionSeconds();
        if (position != null && (Double.isNaN(position) || Double.isInfinite(position)
                || position < 0 || position > MAX_POSITION_SECONDS)) {
            throw badRequest("positionSeconds is out of range.");
        }

        long recent = events.countByAccount_IdAndCreatedAtGreaterThanEqual(
                account.getId(), Instant.now().minus(Duration.ofHours(1)));
        if (recent >= MAX_EVENTS_PER_ACCOUNT_PER_HOUR) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "QoE event limit reached for this hour.");
        }

        PlaybackQoeEvent saved = events.save(new PlaybackQoeEvent(account, contentType,
                request.contentId(), eventType, startupMs, rebufferMs, errorCode,
                quality, position));
        return new QoeEventDto(saved.getId(), saved.getCreatedAt());
    }

    @GetMapping("/api/admin/qoe/summary")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public QoeSummaryDto summary(@RequestParam(defaultValue = "7") int days) {
        if (days < 1 || days > 90) {
            throw badRequest("days must be between 1 and 90.");
        }
        List<PlaybackQoeEvent> window = events.findByCreatedAtGreaterThanEqual(
                Instant.now().minus(Duration.ofDays(days)));

        List<Long> startups = window.stream()
                .filter(e -> e.getEventType() == PlaybackQoeEvent.EventType.STARTUP)
                .map(PlaybackQoeEvent::getStartupMs)
                .filter(v -> v != null)
                .sorted()
                .toList();
        List<Long> rebuffers = window.stream()
                .filter(e -> e.getEventType() == PlaybackQoeEvent.EventType.REBUFFER)
                .map(PlaybackQoeEvent::getRebufferMs)
                .filter(v -> v != null)
                .toList();
        long errors = window.stream()
                .filter(e -> e.getEventType() == PlaybackQoeEvent.EventType.ERROR)
                .count();
        long qualitySwitches = window.stream()
                .filter(e -> e.getEventType() == PlaybackQoeEvent.EventType.QUALITY_SWITCH)
                .count();

        Map<String, Long> byContentType = new LinkedHashMap<>();
        for (PlaybackQoeEvent.ContentType type : PlaybackQoeEvent.ContentType.values()) {
            byContentType.put(type.name(), window.stream()
                    .filter(e -> e.getContentType() == type).count());
        }
        List<ErrorCodeCount> topErrors = window.stream()
                .filter(e -> e.getEventType() == PlaybackQoeEvent.EventType.ERROR
                        && e.getErrorCode() != null)
                .collect(Collectors.groupingBy(PlaybackQoeEvent::getErrorCode,
                        Collectors.counting()))
                .entrySet().stream()
                .map(e -> new ErrorCodeCount(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(ErrorCodeCount::count).reversed()
                        .thenComparing(ErrorCodeCount::errorCode))
                .limit(5)
                .toList();

        return new QoeSummaryDto(days, window.size(), startups.size(),
                average(startups), percentile95(startups), rebuffers.size(),
                average(rebuffers), errors,
                startups.isEmpty() ? null : errors * 100.0 / startups.size(),
                qualitySwitches, byContentType, topErrors);
    }

    private static Double average(List<Long> values) {
        return values.isEmpty() ? null
                : values.stream().mapToLong(Long::longValue).average().orElse(0);
    }

    private static Long percentile95(List<Long> sorted) {
        if (sorted.isEmpty()) {
            return null;
        }
        int index = (int) Math.ceil(0.95 * sorted.size()) - 1;
        return sorted.get(Math.max(0, Math.min(index, sorted.size() - 1)));
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, String value, String field) {
        if (value != null) {
            try {
                return Enum.valueOf(type, value);
            } catch (IllegalArgumentException ignored) {
                // fall through to the 400 below
            }
        }
        throw badRequest(field + " is not a supported value.");
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
