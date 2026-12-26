package io.storyspace.recommendations;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.channels.ChannelSubscription;
import io.storyspace.channels.ChannelSubscriptionRepository;
import io.storyspace.playback.PlaybackProgress;
import io.storyspace.playback.PlaybackProgressRepository;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoCategory;
import io.storyspace.video.VideoVisibility;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Recommendations v2 end-to-end (offline evaluation): watch-history and
 * subscription signals rank the for-you shelf with explanation reasons,
 * watched/own/private videos never appear, cold-start accounts get honest
 * trending + new-upload shelves, and related videos diversity-rerank so one
 * channel cannot flood up-next.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-recommendations;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-only-secret-for-recommendations-0123456789",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class RecommendationIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired ChannelRepository channels;
    @Autowired ChannelSubscriptionRepository subscriptions;
    @Autowired VideoAssetRepository videos;
    @Autowired PlaybackProgressRepository progress;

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

    private Channel channel(User user, String label) {
        String handle = label + (System.nanoTime() % 1_000_000);
        return channels.save(new Channel(user.account(), handle, label, "", null));
    }

    private VideoAsset seed(Account owner, Channel channel, String title,
                            VideoCategory category, List<String> tags,
                            VideoVisibility visibility) {
        VideoAsset asset = new VideoAsset(owner, title, "");
        if (channel != null) asset.assignChannel(channel);
        asset.setVisibility(visibility);
        asset.updateMetadata(title, "", category, tags);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        asset.markReady(600);
        return videos.save(asset);
    }

    private void watch(Account viewer, VideoAsset video, double position) {
        PlaybackProgress p = new PlaybackProgress(viewer, video);
        p.record(position, 600.0);
        progress.save(p);
    }

    private JsonNode home(User user) throws Exception {
        MvcResult result = mvc.perform(get("/api/recommendations")
                        .header("Authorization", user.bearer())
                        .param("limit", "50"))
                .andExpect(status().isOk()).andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode shelf(JsonNode home, String key) {
        for (JsonNode shelf : home.get("shelves")) {
            if (key.equals(shelf.get("key").asText())) return shelf;
        }
        throw new AssertionError("missing shelf " + key + " in " + home);
    }

    private List<String> titles(JsonNode shelf) {
        List<String> titles = new ArrayList<>();
        shelf.get("items").forEach(item ->
                titles.add(item.get("video").get("title").asText()));
        return titles;
    }

    @Test
    void watchHistoryAndSubscriptionsRankForYouWithReasons() throws Exception {
        String marker = "rec" + (System.nanoTime() % 1_000_000);
        User creator = register("reccreator");
        User viewer = register("recviewer");
        Channel techChannel = channel(creator, "tech");
        Channel musicChannel = channel(register("recmusician"), "music");

        // Viewer finished a TECH/java video and subscribes to the music channel.
        VideoAsset watched = seed(creator.account(), techChannel, marker + " watched",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        watch(viewer.account(), watched, 600);
        subscriptions.save(new ChannelSubscription(musicChannel, viewer.account()));

        VideoAsset techMatch = seed(creator.account(), null, marker + " tech-match",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        seed(musicChannel.getOwner(), musicChannel, marker + " from-subscription",
                VideoCategory.MUSIC, List.of("live"), VideoVisibility.PUBLIC);
        seed(creator.account(), null, marker + " food",
                VideoCategory.FOOD, List.of("recipes"), VideoVisibility.PUBLIC);
        seed(viewer.account(), null, marker + " own",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        seed(creator.account(), null, marker + " private",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PRIVATE);

        JsonNode home = home(viewer);
        assertThat(home.get("personalized").asBoolean()).isTrue();
        List<String> forYou = titles(shelf(home, "for-you"));
        // History match outranks subscription, which outranks unrelated.
        assertThat(forYou.indexOf(marker + " tech-match"))
                .isLessThan(forYou.indexOf(marker + " from-subscription"));
        assertThat(forYou.indexOf(marker + " from-subscription"))
                .isLessThan(forYou.indexOf(marker + " food"));
        assertThat(forYou).doesNotContain(marker + " watched", marker + " own",
                marker + " private");

        // Explanation reasons name the actual signals.
        for (JsonNode item : shelf(home, "for-you").get("items")) {
            if (item.get("video").get("id").asText().equals(techMatch.getId().toString())) {
                assertThat(item.get("reasons").toString())
                        .contains("You watch a lot of TECH")
                        .contains("Matches tags you watch: java");
                assertThat(item.get("score").asDouble()).isPositive();
            }
        }
        assertThat(titles(shelf(home, "subscriptions")))
                .contains(marker + " from-subscription");
        assertThat(titles(shelf(home, "trending"))).isNotEmpty();

        mvc.perform(get("/api/recommendations"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/recommendations")
                        .header("Authorization", viewer.bearer()).param("limit", "0"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void coldStartGetsTrendingAndNewUploadShelves() throws Exception {
        String marker = "cold" + (System.nanoTime() % 1_000_000);
        User creator = register("coldcreator");
        User newcomer = register("coldnewcomer");
        VideoAsset popular = seed(creator.account(), null, marker + " popular",
                VideoCategory.GENERAL, List.of(), VideoVisibility.PUBLIC);
        for (int i = 0; i < 3; i++) {
            watch(register("coldfan" + i).account(), popular, 600);
        }

        JsonNode home = home(newcomer);
        assertThat(home.get("personalized").asBoolean()).isFalse();
        List<String> keys = new ArrayList<>();
        home.get("shelves").forEach(s -> keys.add(s.get("key").asText()));
        assertThat(keys).containsExactly("trending", "new-uploads");
        assertThat(titles(shelf(home, "trending"))).contains(marker + " popular");
        for (JsonNode item : shelf(home, "trending").get("items")) {
            if (item.get("video").get("title").asText().equals(marker + " popular")) {
                assertThat(item.get("reasons").toString()).contains("Popular with viewers");
            }
        }
    }

    @Test
    void relatedVideosDiversityRerankAcrossChannels() throws Exception {
        String marker = "rel" + (System.nanoTime() % 1_000_000);
        User creator = register("relcreator");
        Channel channelX = channel(creator, "relx");
        Channel channelY = channel(register("relcreator2"), "rely");
        VideoAsset seedVideo = seed(creator.account(), channelX, marker + " seed",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        seed(creator.account(), channelX, marker + " x-one",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        seed(creator.account(), channelX, marker + " x-two",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        seed(channelY.getOwner(), channelY, marker + " y-one",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PUBLIC);
        VideoAsset privateVideo = seed(creator.account(), channelX, marker + " hidden",
                VideoCategory.TECH, List.of("java"), VideoVisibility.PRIVATE);

        MvcResult result = mvc.perform(get(
                        "/api/discover/videos/" + seedVideo.getId() + "/related")
                        .param("limit", "50"))
                .andExpect(status().isOk()).andReturn();
        JsonNode items = mapper.readTree(result.getResponse().getContentAsString());
        List<String> related = new ArrayList<>();
        items.forEach(item -> related.add(item.get("video").get("title").asText()));
        assertThat(related).doesNotContain(marker + " seed", marker + " hidden");
        // Same-channel match first, then diversity interleaves channel Y
        // ahead of the second channel-X video despite its lower raw score.
        List<String> marked = related.stream()
                .filter(t -> t.startsWith(marker)).toList();
        assertThat(marked.get(0)).isIn(marker + " x-one", marker + " x-two");
        assertThat(marked.indexOf(marker + " y-one"))
                .isLessThan(Math.max(marked.indexOf(marker + " x-one"),
                        marked.indexOf(marker + " x-two")));

        mvc.perform(get("/api/discover/videos/" + privateVideo.getId() + "/related"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/discover/videos/" + UUID.randomUUID() + "/related"))
                .andExpect(status().isNotFound());
    }
}
