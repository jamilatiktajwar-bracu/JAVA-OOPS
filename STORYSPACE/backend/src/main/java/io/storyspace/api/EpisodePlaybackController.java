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
import java.util.*;

@RestController
@RequestMapping("/api/episodes")
public class EpisodePlaybackController {
    private final CurrentAccount current;
    private final EpisodeRepository episodes;
    private final EpisodeMediaAssetRepository assets;
    private final SubscriptionService subscriptions;
    private final EpisodeMediaDeliveryProvider delivery;
    public EpisodePlaybackController(CurrentAccount current,EpisodeRepository episodes,
            EpisodeMediaAssetRepository assets,SubscriptionService subscriptions,
            EpisodeMediaDeliveryProvider delivery) {
        this.current=current;this.episodes=episodes;this.assets=assets;
        this.subscriptions=subscriptions;this.delivery=delivery;
    }

    @GetMapping("/{episodeId}/playback")
    public ResponseEntity<Map<String,Object>> playback(@PathVariable UUID episodeId,HttpServletRequest request) {
        var account=current.require();
        Episode episode=episodes.findById(episodeId).filter(Episode::isPublished)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Episode not found."));
        if(!episode.getTitle().isPublished())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Episode not found.");
        if(!subscriptions.hasPaidAccess(account))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"An active paid playback entitlement is required.");
        EpisodeMediaAsset asset=assets.findByEpisode_Id(episodeId)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Episode media is not configured."));
        Instant now=Instant.now();
        if(!asset.isPlayableAt(now))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Episode rights or ingest verification is not ready.");
        var grant=delivery.issuePlayback(asset,account,request)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Episode delivery provider is unavailable."));
        URI uri;
        try { uri=URI.create(grant.playbackUrl()); } catch(Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid playback grant.");
        }
        String type=grant.contentType()==null?asset.getContentType():grant.contentType().toLowerCase(Locale.ROOT);
        Instant expiry=grant.expiresAt();
        if(!"https".equalsIgnoreCase(uri.getScheme())||uri.getHost()==null||uri.getUserInfo()!=null
                ||!List.of("application/vnd.apple.mpegurl","application/x-mpegurl","application/dash+xml").contains(type)
                ||expiry==null||!expiry.isAfter(now.plusSeconds(5))||expiry.isAfter(now.plus(30,ChronoUnit.MINUTES)))
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Delivery provider returned an unsafe or invalid grant.");
        HttpHeaders headers=new HttpHeaders();headers.setCacheControl("no-store, no-cache, must-revalidate");
        headers.setPragma("no-cache");headers.setContentType(MediaType.APPLICATION_JSON);
        return new ResponseEntity<>(Map.of("episodeId",episodeId,"status","READY",
                "playbackUrl",grant.playbackUrl(),"contentType",type,"expiresAt",expiry.toString(),
                "previewOnly",false),headers,HttpStatus.OK);
    }
}