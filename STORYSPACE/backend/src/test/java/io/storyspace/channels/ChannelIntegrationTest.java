package io.storyspace.channels;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.video.AccessTier;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoVisibility;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Creator channels end-to-end: handle validation/uniqueness, one channel per
 * account, owner-only update/upload-to-channel, public page listing READY +
 * PUBLIC only, and idempotent subscribe/unsubscribe with counts.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-channels;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-token-secret-for-channels-0123456789",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class ChannelIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired ChannelRepository channels;
    @Autowired VideoAssetRepository videos;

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

    private String uniqueHandle(String base) {
        return base + (System.nanoTime() % 1_000_000);
    }

    private MvcResult createChannel(User user, String handle) throws Exception {
        return mvc.perform(post("/api/channels")
                        .header("Authorization", user.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + handle
                                + "\",\"displayName\":\"Creator\",\"bio\":\"Original videos\"}"))
                .andReturn();
    }

    @Test
    void handleValidationUniquenessAndOnePerAccount() throws Exception {
        User creator = register("creator");
        User other = register("other");

        // Invalid handles: too short, illegal characters, reserved, leading dot.
        for (String bad : new String[]{"ab", "bad handle!", "admin", ".hidden", "a..b"}) {
            mvc.perform(post("/api/channels")
                            .header("Authorization", creator.bearer())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"handle\":\"" + bad + "\",\"displayName\":\"X\"}"))
                    .andExpect(status().isBadRequest());
        }

        String handle = uniqueHandle("dhaka-films");
        // Mixed case normalizes to lowercase. A client-supplied avatarKey is
        // ignored: avatars exist only via the avatar upload endpoint.
        mvc.perform(post("/api/channels")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + handle.toUpperCase()
                                + "\",\"displayName\":\"Dhaka Films\",\"bio\":\"Metro stories\","
                                + "\"avatarKey\":\"avatars/dhaka.png\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.handle").value(handle))
                .andExpect(jsonPath("$.hasAvatar").value(false))
                .andExpect(jsonPath("$.avatarUrl").doesNotExist())
                .andExpect(jsonPath("$.subscriberCount").value(0));

        // Same account cannot create a second channel.
        createChannel(creator, uniqueHandle("second"));
        mvc.perform(post("/api/channels")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + uniqueHandle("third")
                                + "\",\"displayName\":\"Third\"}"))
                .andExpect(status().isConflict());

        // Another account cannot take the handle (any case).
        mvc.perform(post("/api/channels")
                        .header("Authorization", other.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + handle.toUpperCase()
                                + "\",\"displayName\":\"Copycat\"}"))
                .andExpect(status().isConflict());

        // Unauthenticated create/mine are rejected; public page is open.
        mvc.perform(post("/api/channels")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + uniqueHandle("anon")
                                + "\",\"displayName\":\"Anon\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/channels/mine")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/channels/" + handle))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.handle").value(handle))
                .andExpect(jsonPath("$.hasAvatar").value(false))
                .andExpect(content().string(not(containsString("avatars/dhaka.png"))));
        // No uploaded avatar yet: the public avatar route is a plain 404,
        // and uploading with no storage provider configured is an honest 503.
        mvc.perform(get("/api/channels/" + handle + "/avatar"))
                .andExpect(status().isNotFound());
        byte[] png = new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/channels/mine/avatar")
                        .file(new org.springframework.mock.web.MockMultipartFile(
                                "file", "avatar.png", "image/png", png))
                        .header("Authorization", creator.bearer())
                        .with(request -> { request.setMethod("PUT"); return request; }))
                .andExpect(status().isServiceUnavailable());
        mvc.perform(get("/api/channels/no-such-channel-xyz"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateOwnChannelAndHandleConflict() throws Exception {
        User creator = register("updater");
        User rival = register("rival");
        String handle = uniqueHandle("updater");
        String rivalHandle = uniqueHandle("rival");
        createChannel(creator, handle);
        createChannel(rival, rivalHandle);

        mvc.perform(put("/api/channels/mine")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"New Name\",\"bio\":\"Updated bio\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("New Name"))
                .andExpect(jsonPath("$.bio").value("Updated bio"))
                .andExpect(jsonPath("$.handle").value(handle));

        // Renaming onto a taken handle conflicts; renaming to a free one works.
        mvc.perform(put("/api/channels/mine")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + rivalHandle + "\"}"))
                .andExpect(status().isConflict());
        String renamed = uniqueHandle("renamed");
        mvc.perform(put("/api/channels/mine")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + renamed + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.handle").value(renamed));
        mvc.perform(get("/api/channels/" + renamed)).andExpect(status().isOk());
        mvc.perform(get("/api/channels/" + handle)).andExpect(status().isNotFound());

        // A user without a channel gets 404 on mine/update, not someone else's.
        User nobody = register("nobody");
        mvc.perform(get("/api/channels/mine").header("Authorization", nobody.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/channels/mine")
                        .header("Authorization", nobody.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Hijack\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void subscribeIsIdempotentWithCounts() throws Exception {
        User creator = register("star");
        User fan = register("fan");
        User fan2 = register("fan2");
        String handle = uniqueHandle("star");
        createChannel(creator, handle);

        // Own-channel subscribe rejected; unauthenticated rejected.
        mvc.perform(post("/api/channels/" + handle + "/subscribe")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/channels/" + handle + "/subscribe"))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/channels/" + handle + "/subscribe")
                        .header("Authorization", fan.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subscribed").value(true))
                .andExpect(jsonPath("$.subscriberCount").value(1));
        // Repeat subscribe: still success, count unchanged.
        mvc.perform(post("/api/channels/" + handle + "/subscribe")
                        .header("Authorization", fan.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subscriberCount").value(1));
        mvc.perform(post("/api/channels/" + handle + "/subscribe")
                        .header("Authorization", fan2.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subscriberCount").value(2));
        mvc.perform(get("/api/channels/" + handle))
                .andExpect(jsonPath("$.subscriberCount").value(2))
                // Anonymous readers get no viewer state.
                .andExpect(jsonPath("$.subscribed").value(false))
                .andExpect(jsonPath("$.ownChannel").value(false));
        // A presented token personalizes the public page: the subscriber
        // sees subscribed, the owner sees ownChannel, a stranger neither.
        mvc.perform(get("/api/channels/" + handle)
                        .header("Authorization", fan.bearer()))
                .andExpect(jsonPath("$.subscribed").value(true))
                .andExpect(jsonPath("$.ownChannel").value(false));
        mvc.perform(get("/api/channels/" + handle)
                        .header("Authorization", creator.bearer()))
                .andExpect(jsonPath("$.subscribed").value(false))
                .andExpect(jsonPath("$.ownChannel").value(true));

        mvc.perform(delete("/api/channels/" + handle + "/subscribe")
                        .header("Authorization", fan.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subscribed").value(false))
                .andExpect(jsonPath("$.subscriberCount").value(1));
        // Repeat unsubscribe: idempotent success.
        mvc.perform(delete("/api/channels/" + handle + "/subscribe")
                        .header("Authorization", fan.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subscriberCount").value(1));
        // After unsubscribing the public page no longer claims subscribed.
        mvc.perform(get("/api/channels/" + handle)
                        .header("Authorization", fan.bearer()))
                .andExpect(jsonPath("$.subscribed").value(false));
    }

    @Test
    void uploadToChannelOwnershipAndPublicListingFilter() throws Exception {
        User creator = register("uploader");
        User intruder = register("intruder");
        String handle = uniqueHandle("uploader");
        MvcResult created = createChannel(creator, handle);
        UUID channelId = UUID.fromString(mapper.readTree(
                created.getResponse().getContentAsString()).get("id").asText());

        // Creating a video straight onto own channel works; onto another's is 403.
        MvcResult video = mvc.perform(post("/api/videos")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Public ready\",\"channelId\":\"" + channelId
                                + "\",\"visibility\":\"PUBLIC\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.channelId").value(channelId.toString()))
                .andExpect(jsonPath("$.visibility").value("PUBLIC"))
                .andReturn();
        UUID publicVideoId = UUID.fromString(mapper.readTree(
                video.getResponse().getContentAsString()).get("id").asText());
        mvc.perform(post("/api/videos")
                        .header("Authorization", intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hijack\",\"channelId\":\"" + channelId + "\"}"))
                .andExpect(status().isForbidden());

        // Seed the other states directly: READY+PRIVATE and PROCESSING+PUBLIC
        // must never list; only READY+PUBLIC does.
        Channel channel = channels.findById(channelId).orElseThrow();
        markReady(publicVideoId);
        VideoAsset privateReady = seedVideo(creator.account(), channel,
                VideoVisibility.PRIVATE, true);
        seedVideo(creator.account(), channel, VideoVisibility.PUBLIC, false);
        videos.save(privateReady);

        mvc.perform(get("/api/channels/" + handle + "/videos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(publicVideoId.toString()))
                .andExpect(jsonPath("$[0].title").value("Public ready"));

        // Assign/unassign flow: intruder cannot touch creator's video (404),
        // creator can unassign, then it leaves the public list.
        mvc.perform(put("/api/videos/" + publicVideoId + "/channel")
                        .header("Authorization", intruder.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"channelId\":null}"))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/videos/" + publicVideoId + "/channel")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"channelId\":null}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.channelId").doesNotExist());
        mvc.perform(get("/api/channels/" + handle + "/videos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Default visibility is PRIVATE (fail-closed).
        mvc.perform(post("/api/videos")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Default private\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.visibility").value("PRIVATE"));
    }

    @Test
    void mySubscriptionsReturnsOnlyOwnFollowsWithPublicCounts() throws Exception {
        User creatorA = register("follow-a");
        User creatorB = register("follow-b");
        User fan = register("follower");
        User stranger = register("bystander");
        String handleA = uniqueHandle("follow-a");
        String handleB = uniqueHandle("follow-b");
        UUID channelAId = UUID.fromString(mapper.readTree(
                createChannel(creatorA, handleA).getResponse().getContentAsString())
                .get("id").asText());
        UUID channelBId = UUID.fromString(mapper.readTree(
                createChannel(creatorB, handleB).getResponse().getContentAsString())
                .get("id").asText());
        Channel channelA = channels.findById(channelAId).orElseThrow();
        Channel channelB = channels.findById(channelBId).orElseThrow();

        // Channel A: one public ready video counts; private ready,
        // public processing and public ready-but-out-of-rights do not.
        VideoAsset publicReady = seedTitledVideo(creatorA.account(), channelA,
                "A public ready", VideoVisibility.PUBLIC, true);
        seedTitledVideo(creatorA.account(), channelA,
                "A private ready", VideoVisibility.PRIVATE, true);
        seedTitledVideo(creatorA.account(), channelA,
                "A public processing", VideoVisibility.PUBLIC, false);
        VideoAsset outOfRights = seedTitledVideo(creatorA.account(), channelA,
                "A out of rights", VideoVisibility.PUBLIC, true);
        outOfRights.configureAccess(AccessTier.FREE,
                Instant.now().minus(10, ChronoUnit.DAYS),
                Instant.now().minus(1, ChronoUnit.DAYS));
        videos.save(outOfRights);
        // Channel B has no videos at all: latestVideo must be null.
        // A stranger follows B only; the fan follows both.
        mvc.perform(post("/api/channels/" + handleA + "/subscribe")
                .header("Authorization", fan.bearer())).andExpect(status().isOk());
        mvc.perform(post("/api/channels/" + handleB + "/subscribe")
                .header("Authorization", fan.bearer())).andExpect(status().isOk());
        mvc.perform(post("/api/channels/" + handleB + "/subscribe")
                .header("Authorization", stranger.bearer())).andExpect(status().isOk());

        // Anonymous is rejected; a brand-new account gets an empty list.
        mvc.perform(get("/api/channels/mine/subscriptions"))
                .andExpect(status().isForbidden());
        User newcomer = register("newcomer");
        mvc.perform(get("/api/channels/mine/subscriptions")
                        .header("Authorization", newcomer.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // The fan sees exactly their two follows: A first (it has the
        // freshest — only — public upload), B last with no latest video.
        // Counts are measured: B has 2 subscribers (fan + stranger).
        mvc.perform(get("/api/channels/mine/subscriptions")
                        .header("Authorization", fan.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].handle").value(handleA))
                .andExpect(jsonPath("$[0].subscriberCount").value(1))
                .andExpect(jsonPath("$[0].publicVideoCount").value(1))
                .andExpect(jsonPath("$[0].latestVideo.id")
                        .value(publicReady.getId().toString()))
                .andExpect(jsonPath("$[0].latestVideo.title").value("A public ready"))
                .andExpect(jsonPath("$[0].hasAvatar").value(false))
                .andExpect(jsonPath("$[0].avatarUrl").doesNotExist())
                .andExpect(jsonPath("$[0].subscribedAt").exists())
                .andExpect(jsonPath("$[1].handle").value(handleB))
                .andExpect(jsonPath("$[1].subscriberCount").value(2))
                .andExpect(jsonPath("$[1].publicVideoCount").value(0))
                .andExpect(jsonPath("$[1].latestVideo").doesNotExist())
                .andExpect(content().string(not(containsString("originals/"))));

        // The stranger sees only B, never the fan's follows; the creator
        // never sees their own channel.
        mvc.perform(get("/api/channels/mine/subscriptions")
                        .header("Authorization", stranger.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].handle").value(handleB));
        mvc.perform(get("/api/channels/mine/subscriptions")
                        .header("Authorization", creatorA.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Unsubscribing removes the channel from the list.
        mvc.perform(delete("/api/channels/" + handleA + "/subscribe")
                .header("Authorization", fan.bearer())).andExpect(status().isOk());
        mvc.perform(get("/api/channels/mine/subscriptions")
                        .header("Authorization", fan.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].handle").value(handleB));
    }

    private void markReady(UUID videoId) {
        VideoAsset asset = videos.findById(videoId).orElseThrow();
        asset.attachOriginal("originals/" + videoId + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        asset.markReady(120);
        videos.save(asset);
    }

    private VideoAsset seedTitledVideo(Account owner, Channel channel, String title,
                                       VideoVisibility visibility, boolean ready) {
        VideoAsset asset = new VideoAsset(owner, title, "");
        asset.assignChannel(channel);
        asset.setVisibility(visibility);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(60);
        return videos.save(asset);
    }

    private VideoAsset seedVideo(Account owner, Channel channel,
                                 VideoVisibility visibility, boolean ready) {
        VideoAsset asset = new VideoAsset(owner, "Seeded " + visibility + " " + ready, "");
        asset.assignChannel(channel);
        asset.setVisibility(visibility);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(60);
        return videos.save(asset);
    }
}
