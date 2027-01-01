package io.storyspace.api;

import io.storyspace.analytics.TrafficSource;
import io.storyspace.playback.PlaybackDtos.ContinueWatchingDto;
import io.storyspace.playback.PlaybackDtos.PlaybackSessionDto;
import io.storyspace.playback.PlaybackDtos.ProgressDto;
import io.storyspace.playback.PlaybackDtos.ProgressRequest;
import io.storyspace.playback.PlaybackDtos.WatchHistoryDto;
import io.storyspace.playback.PlaybackService;
import io.storyspace.service.CurrentAccount;
import jakarta.validation.Valid;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.InputStream;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Playback surface. Session/progress/continue-watching use the normal bearer
 * auth; HLS manifest and segment GETs are authenticated by the short-lived
 * signed stream token in the query string (players cannot set headers on
 * segment requests), with entitlement re-checked on every request.
 */
@RestController
@RequestMapping("/api/playback")
public class PlaybackController {

    private static final MediaType HLS = MediaType.parseMediaType("application/vnd.apple.mpegurl");

    private final PlaybackService playback;
    private final CurrentAccount current;

    public PlaybackController(PlaybackService playback, CurrentAccount current) {
        this.playback = playback;
        this.current = current;
    }

    /** Grants a session: entitlement check + signed stream token + resume point. */
    @PostMapping("/{videoId}/session")
    public PlaybackSessionDto session(@PathVariable UUID videoId,
                                      @RequestParam(required = false) String source) {
        // Allowlisted server-side: unknown/absent values record UNKNOWN.
        return playback.createSession(current.require(), videoId,
                TrafficSource.fromClient(source));
    }

    @GetMapping(value = "/{videoId}/master.m3u8", produces = "application/vnd.apple.mpegurl")
    public ResponseEntity<String> master(@PathVariable UUID videoId,
                                         @RequestParam String token) {
        return ResponseEntity.ok().contentType(HLS)
                .cacheControl(CacheControl.noStore())
                .body(playback.masterPlaylist(videoId, token));
    }

    @GetMapping(value = "/{videoId}/{quality}/index.m3u8",
            produces = "application/vnd.apple.mpegurl")
    public ResponseEntity<String> rendition(@PathVariable UUID videoId,
                                            @PathVariable String quality,
                                            @RequestParam String token) {
        return ResponseEntity.ok().contentType(HLS)
                .cacheControl(CacheControl.noStore())
                .body(playback.renditionPlaylist(videoId, quality, token));
    }

    @GetMapping("/{videoId}/{quality}/{segment}")
    public ResponseEntity<InputStreamResource> segment(@PathVariable UUID videoId,
                                                       @PathVariable String quality,
                                                       @PathVariable String segment,
                                                       @RequestParam String token) {
        InputStream body = playback.segment(videoId, quality, segment, token);
        return ResponseEntity.ok()
                .contentType(segmentContentType(segment))
                .header(HttpHeaders.CACHE_CONTROL,
                        CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate().getHeaderValue())
                .body(new InputStreamResource(body));
    }

    /** Progress heartbeat from the player. */
    @PutMapping("/{videoId}/progress")
    public ProgressDto saveProgress(@PathVariable UUID videoId,
                                    @Valid @RequestBody ProgressRequest request) {
        return playback.saveProgress(current.require(), videoId, request.positionSeconds());
    }

    @GetMapping("/{videoId}/progress")
    public ProgressDto progress(@PathVariable UUID videoId) {
        return playback.getProgress(current.require(), videoId);
    }

    /** Own watch history incl. finished videos, newest first (limit 1-100). */
    @GetMapping("/history")
    public List<WatchHistoryDto> history(
            @RequestParam(defaultValue = "50") int limit) {
        return playback.watchHistory(current.require(), limit);
    }

    @DeleteMapping("/history/{videoId}")
    public ResponseEntity<Void> removeHistoryEntry(@PathVariable UUID videoId) {
        playback.removeHistoryEntry(current.require(), videoId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/history")
    public ResponseEntity<Void> clearHistory() {
        playback.clearHistory(current.require());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/continue-watching")
    public List<ContinueWatchingDto> continueWatching() {
        return playback.continueWatching(current.require());
    }

    private MediaType segmentContentType(String segment) {
        if (segment.endsWith(".ts")) return MediaType.parseMediaType("video/mp2t");
        if (segment.endsWith(".aac")) return MediaType.parseMediaType("audio/aac");
        return MediaType.parseMediaType("video/mp4"); // .m4s / .mp4
    }
}
