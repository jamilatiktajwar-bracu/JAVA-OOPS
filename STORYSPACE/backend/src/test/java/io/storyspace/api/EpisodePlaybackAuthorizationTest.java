package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.catalog.*;
import io.storyspace.media.*;
import io.storyspace.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class EpisodePlaybackAuthorizationTest {
    private CurrentAccount current;
    private EpisodeRepository episodes;
    private EpisodeMediaAssetRepository assets;
    private SubscriptionService subscriptions;
    private EpisodeMediaDeliveryProvider delivery;
    private EpisodePlaybackController controller;
    private Account account;
    private Episode episode;
    private EpisodeMediaAsset asset;
    private UUID episodeId;

    @BeforeEach void setup(){
        current=mock(CurrentAccount.class);episodes=mock(EpisodeRepository.class);
        assets=mock(EpisodeMediaAssetRepository.class);subscriptions=mock(SubscriptionService.class);
        delivery=mock(EpisodeMediaDeliveryProvider.class);
        controller=new EpisodePlaybackController(current,episodes,assets,subscriptions,delivery);
        account=new Account("viewer@example.test","hash","Viewer");
        episodeId=UUID.randomUUID();episode=mock(Episode.class);
        Title title=mock(Title.class);
        when(episode.isPublished()).thenReturn(true);when(episode.getTitle()).thenReturn(title);
        when(title.isPublished()).thenReturn(true);
        when(current.require()).thenReturn(account);
        when(episodes.findById(episodeId)).thenReturn(Optional.of(episode));
        asset=mock(EpisodeMediaAsset.class);
        when(assets.findByEpisode_Id(episodeId)).thenReturn(Optional.of(asset));
        when(asset.isPlayableAt(any())).thenReturn(true);
    }

    @Test void rejectsPlaybackWithoutPaidEntitlement(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(false);
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.FORBIDDEN,error.getStatusCode());
        verifyNoInteractions(delivery);
    }

    @Test void failsClosedWhenDeliveryProviderIsDisabled(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(true);
        when(delivery.issuePlayback(eq(asset),eq(account),any(HttpServletRequest.class))).thenReturn(Optional.empty());
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE,error.getStatusCode());
    }

    @Test void rejectsInsecureProviderPlaybackUrls(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(true);
        when(delivery.issuePlayback(eq(asset),eq(account),any(HttpServletRequest.class)))
                .thenReturn(Optional.of(new MediaDeliveryProvider.PlaybackGrant(
                        "http://cdn.example.test/manifest.m3u8","application/vnd.apple.mpegurl",Instant.now().plusSeconds(300))));
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.BAD_GATEWAY,error.getStatusCode());
    }

    @Test void returnsOnlyShortLivedHttpsPlaybackGrant(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(true);
        when(delivery.issuePlayback(eq(asset),eq(account),any(HttpServletRequest.class)))
                .thenReturn(Optional.of(new MediaDeliveryProvider.PlaybackGrant(
                        "https://cdn.example.test/signed/manifest.m3u8","application/vnd.apple.mpegurl",Instant.now().plusSeconds(300))));
        var response=controller.playback(episodeId,new MockHttpServletRequest());
        assertEquals(HttpStatus.OK,response.getStatusCode());
        assertEquals("no-store, no-cache, must-revalidate",response.getHeaders().getCacheControl());
        assertEquals("https://cdn.example.test/signed/manifest.m3u8",response.getBody().get("playbackUrl"));
    }

    @Test void rejectsUnpublishedEpisode(){
        when(episode.isPublished()).thenReturn(false);
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.NOT_FOUND,error.getStatusCode());
        verifyNoInteractions(subscriptions,delivery);
    }

    @Test void rejectsUnpublishedParentTitle(){
        when(((Title)episode.getTitle()).isPublished()).thenReturn(false);
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.NOT_FOUND,error.getStatusCode());
        verifyNoInteractions(subscriptions,delivery);
    }

    @Test void returnsNotFoundForUnknownEpisode(){
        when(episodes.findById(episodeId)).thenReturn(Optional.empty());
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.NOT_FOUND,error.getStatusCode());
        verifyNoInteractions(subscriptions,delivery);
    }

    @Test void failsClosedWhenEpisodeHasNoMediaAsset(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(true);
        when(assets.findByEpisode_Id(episodeId)).thenReturn(Optional.empty());
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE,error.getStatusCode());
        verifyNoInteractions(delivery);
    }

    @Test void rejectsPlaybackGrantThatExpiresTooSoon(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(true);
        when(delivery.issuePlayback(eq(asset),eq(account),any(HttpServletRequest.class)))
                .thenReturn(Optional.of(new MediaDeliveryProvider.PlaybackGrant(
                        "https://cdn.example.test/signed/manifest.m3u8",
                        "application/vnd.apple.mpegurl",Instant.now().plusSeconds(2))));
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.BAD_GATEWAY,error.getStatusCode());
    }

    @Test void rejectsUnsupportedManifestContentType(){
        when(subscriptions.hasPaidAccess(account)).thenReturn(true);
        when(delivery.issuePlayback(eq(asset),eq(account),any(HttpServletRequest.class)))
                .thenReturn(Optional.of(new MediaDeliveryProvider.PlaybackGrant(
                        "https://cdn.example.test/signed/manifest.m3u8",
                        "video/mp4",Instant.now().plusSeconds(300))));
        ResponseStatusException error=assertThrows(ResponseStatusException.class,
                ()->controller.playback(episodeId,new MockHttpServletRequest()));
        assertEquals(HttpStatus.BAD_GATEWAY,error.getStatusCode());
    }
}
