package io.storyspace.playback;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.subscriptions.Subscription;
import io.storyspace.subscriptions.SubscriptionRepository;
import io.storyspace.video.AccessTier;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoRendition;
import io.storyspace.video.VideoRenditionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Playback end-to-end: entitlement (FREE/PLUS/rights window), signed stream
 * tokens on HLS manifest/segment serving, traversal rejection, resume and
 * continue-watching. Assets/renditions are seeded READY with real HLS files
 * in local storage, as the transcoding pipeline would leave them.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-playback;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=playback-test-secret-at-least-32-characters",
        "app.playback.stream-secret=stream-token-test-secret-at-least-32-chars",
        "app.storage.provider=local",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class PlaybackIntegrationTest {

    @TempDir
    static Path storageRoot;

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local-root", () -> storageRoot.toString());
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired VideoAssetRepository assets;
    @Autowired VideoRenditionRepository renditions;
    @Autowired SubscriptionRepository subscriptions;
    @Autowired ObjectStorage storage;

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

    /** A READY 600s video with one READY 720p rendition + segment in storage. */
    private VideoAsset readyVideo(Account owner, AccessTier tier,
                                  Instant rightsStart, Instant rightsEnd) throws Exception {
        VideoAsset asset = new VideoAsset(owner, "Playback target " + System.nanoTime(), "");
        asset.attachOriginal("videos/pending/original.mp4", "video/mp4", 1024);
        asset.markProcessing();
        asset.markReady(600);
        asset.configureAccess(tier, rightsStart, rightsEnd);
        asset = assets.save(asset);

        String manifestKey = "videos/" + asset.getId() + "/hls/720p/index.m3u8";
        byte[] manifest = ("#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:6\n"
                + "#EXTINF:6.0,\nseg_00000.ts\n#EXTINF:6.0,\nseg_00001.ts\n#EXT-X-ENDLIST\n")
                .getBytes(StandardCharsets.UTF_8);
        storage.put(manifestKey, new ByteArrayInputStream(manifest), manifest.length,
                "application/vnd.apple.mpegurl");
        byte[] segment = {0x47, 0x40, 0x11, 0x10, 0x00};
        storage.put("videos/" + asset.getId() + "/hls/720p/seg_00000.ts",
                new ByteArrayInputStream(segment), segment.length, "video/mp2t");

        VideoRendition rendition = new VideoRendition(asset, "720p", 1280, 720, 2800);
        rendition.markProcessing();
        rendition.markReady(manifestKey);
        renditions.save(rendition);
        return asset;
    }

    private JsonNode session(User user, UUID videoId) throws Exception {
        MvcResult result = mvc.perform(post("/api/playback/" + videoId + "/session")
                        .header("Authorization", user.bearer()))
                .andExpect(status().isOk()).andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    @Test
    void freeVideoPlaysEndToEndWithSignedToken() throws Exception {
        User owner = register("owner");
        User viewer = register("viewer");
        VideoAsset video = readyVideo(owner.account(), AccessTier.FREE, null, null);

        JsonNode session = session(viewer, video.getId());
        String token = session.get("streamToken").asText();
        assertEquals(0.0, session.get("resumePositionSeconds").asDouble());
        assertTrue(session.get("masterPlaylistUrl").asText().contains("token=" + token));
        assertEquals("720p", session.get("renditions").get(0).get("qualityLabel").asText());

        mvc.perform(get("/api/playback/" + video.getId() + "/master.m3u8")
                        .param("token", token))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("720p/index.m3u8?token=" + token)))
                .andExpect(content().string(containsString("RESOLUTION=1280x720")));

        mvc.perform(get("/api/playback/" + video.getId() + "/720p/index.m3u8")
                        .param("token", token))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("seg_00000.ts?token=" + token)));

        MvcResult segment = mvc.perform(get(
                        "/api/playback/" + video.getId() + "/720p/seg_00000.ts")
                        .param("token", token))
                .andExpect(status().isOk()).andReturn();
        assertEquals(5, segment.getResponse().getContentAsByteArray().length);
        assertEquals("video/mp2t", segment.getResponse().getContentType());
    }

    @Test
    void plusVideoDeniesFreeViewerAndAllowsSubscriberAndOwner() throws Exception {
        User owner = register("plusowner");
        User free = register("freeviewer");
        User plus = register("plusviewer");
        subscriptions.save(new Subscription(plus.account(), "PLUS",
                Instant.now().plus(30, ChronoUnit.DAYS)));
        VideoAsset video = readyVideo(owner.account(), AccessTier.PLUS, null, null);

        mvc.perform(post("/api/playback/" + video.getId() + "/session")
                        .header("Authorization", free.bearer()))
                .andExpect(status().isForbidden());
        session(plus, video.getId());
        session(owner, video.getId());
    }

    @Test
    void rightsWindowDeniesOutsideWindow() throws Exception {
        User owner = register("rightsowner");
        User plus = register("rightsplus");
        subscriptions.save(new Subscription(plus.account(), "PLUS",
                Instant.now().plus(30, ChronoUnit.DAYS)));

        VideoAsset upcoming = readyVideo(owner.account(), AccessTier.FREE,
                Instant.now().plus(1, ChronoUnit.DAYS), null);
        mvc.perform(post("/api/playback/" + upcoming.getId() + "/session")
                        .header("Authorization", plus.bearer()))
                .andExpect(status().isForbidden());

        VideoAsset expired = readyVideo(owner.account(), AccessTier.FREE,
                null, Instant.now().minus(1, ChronoUnit.DAYS));
        mvc.perform(post("/api/playback/" + expired.getId() + "/session")
                        .header("Authorization", plus.bearer()))
                .andExpect(status().isForbidden());
        // Owner preview still works outside the window.
        session(owner, expired.getId());
    }

    @Test
    void tamperedForeignAndMissingTokensRejected() throws Exception {
        User owner = register("tokenowner");
        VideoAsset video = readyVideo(owner.account(), AccessTier.FREE, null, null);
        VideoAsset other = readyVideo(owner.account(), AccessTier.FREE, null, null);
        String token = session(owner, video.getId()).get("streamToken").asText();

        String tampered = token.substring(0, token.length() - 2)
                + (token.endsWith("AA") ? "BB" : "AA");
        mvc.perform(get("/api/playback/" + video.getId() + "/master.m3u8")
                        .param("token", tampered))
                .andExpect(status().isUnauthorized());
        // Token bound to a different asset.
        mvc.perform(get("/api/playback/" + other.getId() + "/master.m3u8")
                        .param("token", token))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/playback/" + video.getId() + "/720p/seg_00000.ts")
                        .param("token", "garbage"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void segmentTraversalRejected() throws Exception {
        User owner = register("travowner");
        VideoAsset video = readyVideo(owner.account(), AccessTier.FREE, null, null);
        String token = session(owner, video.getId()).get("streamToken").asText();

        mvc.perform(get("/api/playback/" + video.getId() + "/720p/..%2F..%2Fthumbnail.jpg")
                        .param("token", token))
                .andExpect(status().is4xxClientError());
        mvc.perform(get("/api/playback/" + video.getId() + "/..%2F720p/seg_00000.ts")
                        .param("token", token))
                .andExpect(status().is4xxClientError());
        mvc.perform(get("/api/playback/" + video.getId() + "/720p/seg_00000.txt")
                        .param("token", token))
                .andExpect(status().is4xxClientError());
        mvc.perform(get("/api/playback/" + video.getId() + "/1080p/seg_00000.ts")
                        .param("token", token))
                .andExpect(status().isNotFound());
    }

    @Test
    void notReadyVideoCannotStartSession() throws Exception {
        User owner = register("notready");
        VideoAsset asset = assets.save(new VideoAsset(owner.account(), "Still uploading", ""));
        mvc.perform(post("/api/playback/" + asset.getId() + "/session")
                        .header("Authorization", owner.bearer()))
                .andExpect(status().isConflict());
    }

    @Test
    void resumeAndContinueWatching() throws Exception {
        User owner = register("resumeowner");
        User viewer = register("resumeviewer");
        VideoAsset video = readyVideo(owner.account(), AccessTier.FREE, null, null);

        mvc.perform(put("/api/playback/" + video.getId() + "/progress")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":120}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(false))
                .andExpect(jsonPath("$.resumePositionSeconds").value(120.0));

        assertEquals(120.0,
                session(viewer, video.getId()).get("resumePositionSeconds").asDouble());

        mvc.perform(get("/api/playback/continue-watching")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].videoId").value(video.getId().toString()))
                .andExpect(jsonPath("$[0].percentWatched").value(20.0));

        // Finishing the video completes it: off the shelf, resume resets.
        mvc.perform(put("/api/playback/" + video.getId() + "/progress")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":595}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true));
        mvc.perform(get("/api/playback/continue-watching")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        assertEquals(0.0,
                session(viewer, video.getId()).get("resumePositionSeconds").asDouble());

        // Progress beyond the duration is rejected.
        mvc.perform(put("/api/playback/" + video.getId() + "/progress")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":9999}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void ownerSetsAccessTierViaApi() throws Exception {
        User owner = register("accessowner");
        User viewer = register("accessviewer");
        VideoAsset video = readyVideo(owner.account(), AccessTier.PLUS, null, null);

        mvc.perform(post("/api/playback/" + video.getId() + "/session")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/videos/" + video.getId() + "/access")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessTier\":\"FREE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessTier").value("FREE"));

        session(viewer, video.getId());

        // Strangers cannot change access (same 404 as a missing video).
        mvc.perform(put("/api/videos/" + video.getId() + "/access")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessTier\":\"PLUS\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void watchHistoryIncludesFinishedAndSupportsRemoveAndClear() throws Exception {
        User owner = register("histowner");
        User viewer = register("histviewer");
        User stranger = register("histstranger");
        VideoAsset finished = readyVideo(owner.account(), AccessTier.FREE, null, null);
        VideoAsset partial = readyVideo(owner.account(), AccessTier.FREE, null, null);

        mvc.perform(put("/api/playback/" + finished.getId() + "/progress")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":595}"))
                .andExpect(status().isOk());
        mvc.perform(put("/api/playback/" + partial.getId() + "/progress")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":120}"))
                .andExpect(status().isOk());

        // Newest first, finished videos stay listed and marked completed.
        mvc.perform(get("/api/playback/history")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].videoId").value(partial.getId().toString()))
                .andExpect(jsonPath("$[0].completed").value(false))
                .andExpect(jsonPath("$[1].videoId").value(finished.getId().toString()))
                .andExpect(jsonPath("$[1].completed").value(true));
        mvc.perform(get("/api/playback/history?limit=1")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // History is private: a stranger sees none of it, anonymous is 403.
        mvc.perform(get("/api/playback/history")
                        .header("Authorization", stranger.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/playback/history"))
                .andExpect(status().isForbidden());

        // A stranger removing the entry cannot touch the viewer's history;
        // the viewer's own remove is idempotent.
        mvc.perform(delete("/api/playback/history/" + partial.getId())
                        .header("Authorization", stranger.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/playback/history/" + partial.getId())
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/playback/history/" + partial.getId())
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/playback/history")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].videoId").value(finished.getId().toString()));

        // Clear wipes only the viewer's rows; resume resets with the row.
        mvc.perform(delete("/api/playback/history")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/playback/history")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/playback/" + finished.getId() + "/progress")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.positionSeconds").value(0.0));
    }
}
