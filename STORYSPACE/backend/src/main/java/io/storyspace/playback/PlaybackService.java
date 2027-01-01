package io.storyspace.playback;

import io.storyspace.accounts.Account;
import io.storyspace.analytics.AnalyticsService;
import io.storyspace.analytics.TrafficSource;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.playback.PlaybackDtos.ContinueWatchingDto;
import io.storyspace.playback.PlaybackDtos.PlaybackSessionDto;
import io.storyspace.playback.PlaybackDtos.ProgressDto;
import io.storyspace.playback.PlaybackDtos.RenditionOption;
import io.storyspace.playback.PlaybackDtos.WatchHistoryDto;
import io.storyspace.service.SubscriptionService;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.video.AccessTier;
import io.storyspace.video.RenditionStatus;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoRendition;
import io.storyspace.video.VideoRenditionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Playback sessions, entitlement and HLS delivery for local storage.
 *
 * <p>Entitlement, checked when a session is granted <em>and</em> again on
 * every manifest/segment request: the asset must be READY with at least one
 * READY rendition; owner and admin always pass; everyone else must be inside
 * the rights window and, for PLUS videos, hold an active paid subscription.
 * Stream tokens are short-lived, HMAC-signed and bound to asset+account.
 * When CDN storage arrives, the same session/token contract maps to signed
 * CDN URLs behind {@link ObjectStorage}.
 */
@Service
public class PlaybackService {

    /** Segment file names only — no directories, no traversal, HLS media only. */
    private static final Pattern SEGMENT_NAME =
            Pattern.compile("^[A-Za-z0-9][A-Za-z0-9._-]*\\.(ts|m4s|mp4|aac)$");
    private static final Pattern QUALITY_LABEL =
            Pattern.compile("^[A-Za-z0-9][A-Za-z0-9._-]*$");

    private final VideoAssetRepository assets;
    private final VideoRenditionRepository renditions;
    private final PlaybackProgressRepository progress;
    private final AccountRepository accounts;
    private final SubscriptionService subscriptions;
    private final StreamTokenService streamTokens;
    private final ObjectStorage storage;
    private final AnalyticsService analytics;

    public PlaybackService(VideoAssetRepository assets, VideoRenditionRepository renditions,
                           PlaybackProgressRepository progress, AccountRepository accounts,
                           SubscriptionService subscriptions, StreamTokenService streamTokens,
                           ObjectStorage storage, AnalyticsService analytics) {
        this.assets = assets;
        this.renditions = renditions;
        this.progress = progress;
        this.accounts = accounts;
        this.subscriptions = subscriptions;
        this.streamTokens = streamTokens;
        this.storage = storage;
        this.analytics = analytics;
    }

    /** Grants a playback session after the full entitlement check. */
    @Transactional
    public PlaybackSessionDto createSession(Account viewer, UUID videoId) {
        return createSession(viewer, videoId, TrafficSource.UNKNOWN);
    }

    /** Session grant that also records where the view started. */
    @Transactional
    public PlaybackSessionDto createSession(Account viewer, UUID videoId,
                                            TrafficSource source) {
        if (!streamTokens.isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Playback is not configured (stream token secret missing).");
        }
        VideoAsset asset = requireAsset(videoId);
        List<VideoRendition> ready = requireEntitled(viewer, asset);
        StreamTokenService.Issued issued = streamTokens.issue(asset.getId(), viewer.getId());
        double resume = progress.findByAccount_IdAndVideoAsset_Id(viewer.getId(), asset.getId())
                .map(PlaybackProgress::resumePositionSeconds).orElse(0.0);
        analytics.recordView(viewer, asset, resume, source);
        return new PlaybackSessionDto(asset.getId(), asset.getTitle(), asset.getDurationSeconds(),
                asset.getAccessTier().name(), resume, issued.token(), issued.expiresAt(),
                "/api/playback/" + asset.getId() + "/master.m3u8?token=" + issued.token(),
                ready.stream().map(r -> new RenditionOption(r.getQualityLabel(), r.getWidth(),
                        r.getHeight(), r.getBitrateKbps())).toList());
    }

    /** Generated HLS master playlist; variant URIs carry the stream token. */
    @Transactional(readOnly = true)
    public String masterPlaylist(UUID videoId, String token) {
        VideoAsset asset = requireTokenEntitled(videoId, token);
        List<VideoRendition> ready = readyRenditions(asset);
        StringBuilder out = new StringBuilder("#EXTM3U\n#EXT-X-VERSION:3\n");
        for (VideoRendition r : ready) {
            out.append("#EXT-X-STREAM-INF:BANDWIDTH=").append(r.getBitrateKbps() * 1000L)
                    .append(",RESOLUTION=").append(r.getWidth()).append('x').append(r.getHeight())
                    .append(",NAME=\"").append(r.getQualityLabel()).append("\"\n")
                    .append(r.getQualityLabel()).append("/index.m3u8?token=").append(token)
                    .append('\n');
        }
        return out.toString();
    }

    /**
     * One rendition's media playlist, read from storage with the stream token
     * appended to every segment URI. Segment lines that are not plain file
     * names are dropped rather than rewritten (never emit a path a client
     * could use to escape the rendition directory).
     */
    @Transactional(readOnly = true)
    public String renditionPlaylist(UUID videoId, String quality, String token) {
        VideoAsset asset = requireTokenEntitled(videoId, token);
        VideoRendition rendition = requireReadyRendition(asset, quality);
        String manifest;
        try (InputStream in = storage.get(rendition.getManifestObjectKey())) {
            manifest = new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Playlist not available.");
        }
        StringBuilder out = new StringBuilder();
        for (String line : manifest.split("\n")) {
            String trimmed = line.trim();
            if (trimmed.isEmpty() || trimmed.startsWith("#")) {
                out.append(line).append('\n');
            } else if (SEGMENT_NAME.matcher(trimmed).matches() && !trimmed.contains("..")) {
                out.append(trimmed).append("?token=").append(token).append('\n');
            }
            // Anything else (paths, URLs) is omitted: fail closed.
        }
        return out.toString();
    }

    /** Streams one HLS segment after token + entitlement + name validation. */
    @Transactional(readOnly = true)
    public InputStream segment(UUID videoId, String quality, String segment, String token) {
        VideoAsset asset = requireTokenEntitled(videoId, token);
        requireReadyRendition(asset, quality);
        if (segment == null || segment.contains("..")
                || !SEGMENT_NAME.matcher(segment).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid segment name.");
        }
        String key = "videos/" + asset.getId() + "/hls/" + quality + "/" + segment;
        try {
            if (!storage.exists(key)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Segment not found.");
            }
            return storage.get(key);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Segment not found.");
        }
    }

    /** Saves a progress heartbeat; entitlement is required to write progress. */
    @Transactional
    public ProgressDto saveProgress(Account viewer, UUID videoId, double positionSeconds) {
        VideoAsset asset = requireAsset(videoId);
        requireEntitled(viewer, asset);
        Double duration = asset.getDurationSeconds();
        if (duration != null && positionSeconds > duration + 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "positionSeconds exceeds the video duration.");
        }
        PlaybackProgress row = progress
                .findByAccount_IdAndVideoAsset_Id(viewer.getId(), asset.getId())
                .orElseGet(() -> new PlaybackProgress(viewer, asset));
        row.record(positionSeconds, duration);
        ProgressDto saved = ProgressDto.from(progress.save(row));
        analytics.recordHeartbeat(viewer, asset, positionSeconds, row.isCompleted());
        return saved;
    }

    @Transactional(readOnly = true)
    public ProgressDto getProgress(Account viewer, UUID videoId) {
        VideoAsset asset = requireAsset(videoId);
        requireEntitled(viewer, asset);
        return progress.findByAccount_IdAndVideoAsset_Id(viewer.getId(), asset.getId())
                .map(ProgressDto::from)
                .orElseGet(() -> new ProgressDto(asset.getId(), 0, asset.getDurationSeconds(),
                        false, 0, null));
    }

    /** Continue-watching shelf: unfinished, started, still-playable videos. */
    @Transactional(readOnly = true)
    /**
     * The viewer's own watch history, newest first, finished videos
     * included. Only videos still playable (or the viewer's own) are
     * listed, so a title taken private by its creator stops showing its
     * title here; removing an entry never touches anyone else's history.
     */
    public List<WatchHistoryDto> watchHistory(Account viewer, int limit) {
        int capped = Math.max(1, Math.min(100, limit));
        return progress.findByAccount_IdOrderByUpdatedAtDesc(viewer.getId())
                .stream()
                .filter(p -> p.getPositionSeconds() > 0)
                .filter(p -> p.getVideoAsset().isPlayable()
                        || p.getVideoAsset().getOwner().getId().equals(viewer.getId()))
                .limit(capped)
                .map(WatchHistoryDto::from)
                .toList();
    }

    /** Idempotent: removing an absent entry is still a success. */
    @Transactional
    public void removeHistoryEntry(Account viewer, UUID videoId) {
        progress.deleteByAccount_IdAndVideoAsset_Id(viewer.getId(), videoId);
    }

    /** Clears only the viewer's own history rows. */
    @Transactional
    public void clearHistory(Account viewer) {
        progress.deleteByAccount_Id(viewer.getId());
    }

    public List<ContinueWatchingDto> continueWatching(Account viewer) {
        return progress.findByAccount_IdAndCompletedFalseOrderByUpdatedAtDesc(viewer.getId())
                .stream()
                .filter(p -> p.getPositionSeconds() > 5)
                .filter(p -> p.getVideoAsset().isPlayable())
                .map(ContinueWatchingDto::from)
                .toList();
    }

    // --- entitlement -------------------------------------------------------

    private VideoAsset requireAsset(UUID videoId) {
        return assets.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Video not found."));
    }

    /** Token must be valid, bound to this asset, and still entitled. */
    private VideoAsset requireTokenEntitled(UUID videoId, String token) {
        StreamTokenService.Claims claims = streamTokens.validate(token);
        if (claims == null || !claims.assetId().equals(videoId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Invalid or expired stream token.");
        }
        Account viewer = accounts.findById(claims.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Invalid or expired stream token."));
        VideoAsset asset = requireAsset(videoId);
        requireEntitled(viewer, asset);
        return asset;
    }

    /** Full check; returns the READY renditions the viewer may play. */
    private List<VideoRendition> requireEntitled(Account viewer, VideoAsset asset) {
        if (!asset.isPlayable()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Video is not ready for playback.");
        }
        List<VideoRendition> ready = readyRenditions(asset);
        if (ready.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Video has no playable renditions yet.");
        }
        boolean ownerOrAdmin = asset.getOwner().getId().equals(viewer.getId())
                || "ADMIN".equals(viewer.getRole());
        if (!ownerOrAdmin) {
            if (!asset.withinRightsWindow(Instant.now())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "This video is outside its rights window.");
            }
            if (asset.getAccessTier() == AccessTier.PLUS
                    && !subscriptions.hasPaidAccess(viewer)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "This video requires a PLUS subscription.");
            }
        }
        return ready;
    }

    private List<VideoRendition> readyRenditions(VideoAsset asset) {
        return renditions.findByVideoAsset_IdAndStatusOrderByBitrateKbpsAsc(
                asset.getId(), RenditionStatus.READY);
    }

    private VideoRendition requireReadyRendition(VideoAsset asset, String quality) {
        if (quality == null || quality.contains("..")
                || !QUALITY_LABEL.matcher(quality).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid quality label.");
        }
        return readyRenditions(asset).stream()
                .filter(r -> r.getQualityLabel().equals(quality))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Rendition not found."));
    }
}
