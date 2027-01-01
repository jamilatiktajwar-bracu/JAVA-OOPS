package io.storyspace.analytics;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.channels.ChannelSubscription;
import io.storyspace.channels.ChannelSubscriptionRepository;
import io.storyspace.video.AccessTier;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoRendition;
import io.storyspace.video.VideoRenditionRepository;
import io.storyspace.video.VideoVisibility;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Creator analytics end-to-end: views measured from granted playback
 * sessions (30-minute dedupe, owner self-views excluded), watch time from
 * heartbeats with seeks excluded, owner-only dashboard + per-video stats.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-analytics;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=analytics-test-token-secret-at-least-32-chars",
        "app.playback.stream-secret=analytics-test-stream-secret-at-least-32-chars",
        "app.storage.provider=local",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class CreatorAnalyticsIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired ChannelRepository channels;
    @Autowired ChannelSubscriptionRepository subscriptions;
    @Autowired VideoAssetRepository videos;
    @Autowired VideoRenditionRepository renditions;

    private record User(String bearer, Account account) {
    }

    private User register(String name) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        String token = mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
        return new User("Bearer " + token,
                accounts.findByEmailIgnoreCase(email).orElseThrow());
    }

    /** READY FREE public 600s video with one READY rendition, on a channel. */
    private VideoAsset seed(Account owner, Channel channel, String title) {
        VideoAsset asset = new VideoAsset(owner, title, "desc");
        asset.assignChannel(channel);
        asset.setVisibility(VideoVisibility.PUBLIC);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        asset.markReady(600);
        asset.configureAccess(AccessTier.FREE, null, null);
        asset = videos.save(asset);
        VideoRendition rendition = new VideoRendition(asset, "720p", 1280, 720, 2800);
        rendition.markProcessing();
        rendition.markReady("videos/" + asset.getId() + "/hls/720p/index.m3u8");
        renditions.save(rendition);
        return asset;
    }

    private void session(User user, UUID videoId) throws Exception {
        mvc.perform(post("/api/playback/" + videoId + "/session")
                        .header("Authorization", user.bearer()))
                .andExpect(status().isOk());
    }

    private void sessionFrom(User user, UUID videoId, String source) throws Exception {
        mvc.perform(post("/api/playback/" + videoId + "/session?source=" + source)
                        .header("Authorization", user.bearer()))
                .andExpect(status().isOk());
    }

    private void heartbeat(User user, UUID videoId, double position) throws Exception {
        mvc.perform(put("/api/playback/" + videoId + "/progress")
                        .header("Authorization", user.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":" + position + "}"))
                .andExpect(status().isOk());
    }

    @Test
    void viewsAndWatchTimeAreMeasuredAndOwnerScoped() throws Exception {
        User creator = register("analyticscreator");
        User viewer = register("analyticsviewer");
        User secondViewer = register("analyticsviewer2");
        Channel channel = channels.save(new Channel(creator.account(),
                "analytics-" + System.nanoTime() % 100000, "Analytics Channel", "", null));
        subscriptions.save(new ChannelSubscription(channel, viewer.account()));
        VideoAsset video = seed(creator.account(), channel, "Measured video");
        VideoAsset unwatched = seed(creator.account(), channel, "Unwatched video");

        // Viewer watches: two sessions inside the dedupe window = one view.
        session(viewer, video.getId());
        session(viewer, video.getId());
        heartbeat(viewer, video.getId(), 10);
        heartbeat(viewer, video.getId(), 25);   // +15 watched
        heartbeat(viewer, video.getId(), 500);  // seek: adds nothing
        heartbeat(viewer, video.getId(), 510);  // +10 watched
        heartbeat(viewer, video.getId(), 575);  // seek to near-end: completed

        // Second viewer: one view, 30s watched.
        session(secondViewer, video.getId());
        heartbeat(secondViewer, video.getId(), 30);

        // Owner self-playback never counts.
        session(creator, video.getId());
        heartbeat(creator, video.getId(), 60);

        // Engagement totals ride along.
        mvc.perform(put("/api/videos/" + video.getId() + "/reaction")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reaction\":\"LIKE\"}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/videos/" + video.getId() + "/comments")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"nice\"}"))
                .andExpect(status().isCreated());

        // Per-video: 2 views, 2 unique, 25+10+30=65 watch seconds,
        // 1 completed of 2, engagement 1 like / 1 comment.
        mvc.perform(get("/api/analytics/videos/" + video.getId() + "?days=7")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.periodDays").value(7))
                .andExpect(jsonPath("$.stats.views").value(2))
                .andExpect(jsonPath("$.stats.uniqueViewers").value(2))
                .andExpect(jsonPath("$.stats.watchSeconds").value(65.0))
                .andExpect(jsonPath("$.stats.averageViewDurationSeconds").value(32.5))
                .andExpect(jsonPath("$.stats.completedViews").value(1))
                .andExpect(jsonPath("$.stats.completionRate").value(0.5))
                .andExpect(jsonPath("$.stats.likeCount").value(1))
                .andExpect(jsonPath("$.stats.commentCount").value(1))
                .andExpect(jsonPath("$.daily.length()").value(7))
                .andExpect(jsonPath("$.daily[6].views").value(2))
                // Retention: viewer 1 completed (reached 100%), viewer 2
                // stopped at 30s of 600s (5%) — so half the views reached
                // every step from 10% to 100%, all reached the start.
                .andExpect(jsonPath("$.retentionMeasuredViews").value(2))
                .andExpect(jsonPath("$.retention.length()").value(11))
                .andExpect(jsonPath("$.retention[0].percent").value(0))
                .andExpect(jsonPath("$.retention[0].views").value(2))
                .andExpect(jsonPath("$.retention[0].share").value(1.0))
                .andExpect(jsonPath("$.retention[1].percent").value(10))
                .andExpect(jsonPath("$.retention[1].views").value(1))
                .andExpect(jsonPath("$.retention[1].share").value(0.5))
                .andExpect(jsonPath("$.retention[10].percent").value(100))
                .andExpect(jsonPath("$.retention[10].views").value(1))
                .andExpect(jsonPath("$.retention[10].share").value(0.5));

        // Dashboard: channel + subscriber, both videos listed (unwatched
        // included with zeros), ranked by views.
        mvc.perform(get("/api/analytics/dashboard")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.periodDays").value(28))
                .andExpect(jsonPath("$.subscriberCount").value(1))
                .andExpect(jsonPath("$.totalVideos").value(2))
                .andExpect(jsonPath("$.views").value(2))
                .andExpect(jsonPath("$.uniqueViewers").value(2))
                .andExpect(jsonPath("$.watchSeconds").value(65.0))
                .andExpect(jsonPath("$.daily.length()").value(28))
                .andExpect(jsonPath("$.videos.length()").value(2))
                .andExpect(jsonPath("$.videos[0].videoId").value(video.getId().toString()))
                .andExpect(jsonPath("$.videos[1].videoId").value(unwatched.getId().toString()))
                .andExpect(jsonPath("$.videos[1].views").value(0));

        // Unwatched video: retention is an honest flat zero, never invented.
        mvc.perform(get("/api/analytics/videos/" + unwatched.getId())
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.retentionMeasuredViews").value(0))
                .andExpect(jsonPath("$.retention.length()").value(11))
                .andExpect(jsonPath("$.retention[0].views").value(0))
                .andExpect(jsonPath("$.retention[0].share").value(0.0));

        // Strangers learn nothing; bad periods are rejected; auth required.
        mvc.perform(get("/api/analytics/videos/" + video.getId())
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/analytics/dashboard?days=0")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/analytics/dashboard"))
                .andExpect(status().isForbidden());
    }

    @Test
    void emptyDashboardIsZeroFilled() throws Exception {
        User creator = register("analyticsempty");
        mvc.perform(get("/api/analytics/dashboard?days=3")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.views").value(0))
                .andExpect(jsonPath("$.watchSeconds").value(0.0))
                .andExpect(jsonPath("$.subscriberCount").value(0))
                .andExpect(jsonPath("$.daily.length()").value(3))
                .andExpect(jsonPath("$.videos.length()").value(0));
    }

    @Test
    void trafficSourcesAreAllowlistedFirstTouchAndMeasured() throws Exception {
        User creator = register("sourcecreator");
        User searcher = register("sourceviewer1");
        User bogus = register("sourceviewer2");
        User related = register("sourceviewer3");
        Channel channel = channels.save(new Channel(creator.account(),
                "source-" + System.nanoTime() % 100000, "Source Channel", "", null));
        VideoAsset video = seed(creator.account(), channel, "Sourced video");

        // First touch wins inside the dedupe window: SEARCH, not HOME.
        sessionFrom(searcher, video.getId(), "search");
        sessionFrom(searcher, video.getId(), "home");
        heartbeat(searcher, video.getId(), 20);
        // Free text is never stored: it records UNKNOWN.
        sessionFrom(bogus, video.getId(), "evil-free-text");
        sessionFrom(related, video.getId(), "RELATED");

        mvc.perform(get("/api/analytics/videos/" + video.getId() + "?days=7")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.views").value(3))
                .andExpect(jsonPath("$.trafficSources.length()").value(3))
                .andExpect(jsonPath("$.trafficSources[0].source").value("RELATED"))
                .andExpect(jsonPath("$.trafficSources[0].views").value(1))
                .andExpect(jsonPath("$.trafficSources[1].source").value("SEARCH"))
                .andExpect(jsonPath("$.trafficSources[1].views").value(1))
                .andExpect(jsonPath("$.trafficSources[1].share").value(0.3333))
                .andExpect(jsonPath("$.trafficSources[1].watchSeconds").value(20.0))
                .andExpect(jsonPath("$.trafficSources[2].source").value("UNKNOWN"))
                .andExpect(jsonPath("$.trafficSources[2].views").value(1));

        mvc.perform(get("/api/analytics/dashboard?days=7")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trafficSources.length()").value(3))
                .andExpect(jsonPath("$.trafficSources[1].source").value("SEARCH"));
    }
}
