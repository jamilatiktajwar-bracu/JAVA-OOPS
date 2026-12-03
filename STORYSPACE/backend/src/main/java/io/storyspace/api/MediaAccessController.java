package io.storyspace.api;

import io.storyspace.catalog.*;
import io.storyspace.media.*;
import io.storyspace.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/media")
public class MediaAccessController {
    private final CurrentAccount current;
    private final TitleRepository titles;
    private final MediaAssetRepository assets;
    private final SubscriptionService subscriptions;
    private final MediaDeliveryProvider delivery;

    public MediaAccessController(CurrentAccount current, TitleRepository titles,
                                  MediaAssetRepository assets, SubscriptionService subscriptions,
                                  MediaDeliveryProvider delivery) {
        this.current = current;
        this.titles = titles;
        this.assets = assets;
        this.subscriptions = subscriptions;
        this.delivery = delivery;
    }

    private HttpHeaders privateMediaHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setCacheControl("no-store, no-cache, must-revalidate");
        headers.setPragma("no-cache");
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }

    private ResponseEntity<Map<String, Object>> unavailable(UUID titleId, String code, String message) {
        return new ResponseEntity<>(Map.of(
                "titleId", titleId,
                "status", "NOT_AVAILABLE",
                "code", code,
                "message", message
        ), privateMediaHeaders(), HttpStatus.SERVICE_UNAVAILABLE);
    }

    @GetMapping("/{titleId}/preview")
    public ResponseEntity<Map<String, Object>> preview(@PathVariable UUID titleId) {
        current.require();
        Title title = titles.findById(titleId).filter(Title::isPublished)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Title not found."));
        Map<String, Object> body = Map.of(
                "titleId", title.getId(),
                "title", title.getName(),
                "previewUrl", "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
                "contentType", "video/mp4",
                "previewOnly", true,
                "sourceType", "CC0_SAMPLE",
                "notice", "Creative Commons sample footage only. This is not the title's actual video."
        );
        return new ResponseEntity<>(body, privateMediaHeaders(), HttpStatus.OK);
    }

    @GetMapping("/{titleId}/playback")
    public ResponseEntity<Map<String, Object>> playback(@PathVariable UUID titleId,
                                                          HttpServletRequest request) {
        var account = current.require();
        Title title = titles.findById(titleId).filter(Title::isPublished)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Title not found."));

        if (!subscriptions.hasPaidAccess(account)) {
            return new ResponseEntity<>(Map.of(
                    "titleId", title.getId(),
                    "status", "ACCESS_DENIED",
                    "code", "SUBSCRIPTION_REQUIRED",
                    "message", "An active playback entitlement is required."
            ), privateMediaHeaders(), HttpStatus.FORBIDDEN);
        }

        MediaAsset asset = assets.findByTitle_Id(titleId).orElse(null);
        if (asset == null) {
            return unavailable(titleId, "MEDIA_ASSET_NOT_CONFIGURED",
                    "No title-linked media asset has been configured.");
        }
        if (!"READY".equals(asset.getStatus())) {
            return unavailable(titleId, "MEDIA_ASSET_NOT_READY",
                    "The media asset has not completed ingest and quality checks.");
        }
        if (!asset.isRightsVerified()) {
            return unavailable(titleId, "MEDIA_RIGHTS_NOT_VERIFIED",
                    "The media rights have not been verified by an administrator.");
        }
        if (!asset.isIngestVerified()) {
            return unavailable(titleId, "MEDIA_INGEST_NOT_VERIFIED",
                    "The source object and playback manifest have not passed ingest verification.");
        }
        Instant now = Instant.now();
        if (asset.getRightsStart() == null || now.isBefore(asset.getRightsStart())
                || (asset.getRightsEnd() != null && !now.isBefore(asset.getRightsEnd()))) {
            return unavailable(titleId, "MEDIA_RIGHTS_OUTSIDE_WINDOW",
                    "The media license is not active at the current time.");
        }
        if (!asset.isPlayableAt(now)) {
            return unavailable(titleId, "MEDIA_ASSET_INCOMPLETE",
                    "The private storage asset or manifest reference is incomplete.");
        }

        var grant = delivery.issuePlayback(asset, account, request);
        if (grant.isEmpty()) {
            return unavailable(titleId, "MEDIA_DELIVERY_PROVIDER_UNAVAILABLE",
                    "A signed playback provider is not connected. No manifest URL was issued.");
        }

        var issued = grant.get();
        boolean secureUrl;
        try {
            URI uri = URI.create(issued.playbackUrl());
            secureUrl = "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null;
        } catch (RuntimeException ex) {
            secureUrl = false;
        }
        Instant expiry = issued.expiresAt();
        String grantContentType = issued.contentType() == null
                ? asset.getContentType() : issued.contentType().toLowerCase(java.util.Locale.ROOT);
        boolean supportedManifest = java.util.List.of(
                "application/vnd.apple.mpegurl",
                "application/x-mpegurl",
                "application/dash+xml"
        ).contains(grantContentType);
        if (!secureUrl || !supportedManifest || expiry == null || !expiry.isAfter(now.plusSeconds(5))
                || expiry.isAfter(now.plus(30, ChronoUnit.MINUTES))) {
            return new ResponseEntity<>(Map.of(
                    "titleId", title.getId(),
                    "status", "NOT_AVAILABLE",
                    "code", "INVALID_PLAYBACK_GRANT",
                    "message", "The delivery provider returned an invalid or non-expiring playback grant."
            ), privateMediaHeaders(), HttpStatus.BAD_GATEWAY);
        }

        return new ResponseEntity<>(Map.of(
                "titleId", title.getId(),
                "status", "READY",
                "playbackUrl", issued.playbackUrl(),
                "contentType", grantContentType,
                "expiresAt", expiry.toString(),
                "previewOnly", false
        ), privateMediaHeaders(), HttpStatus.OK);
    }
}
