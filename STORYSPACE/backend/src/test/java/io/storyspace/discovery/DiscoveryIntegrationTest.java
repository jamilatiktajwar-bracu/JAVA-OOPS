package io.storyspace.discovery;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.video.AccessTier;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Catalog/search v2 end-to-end: ranked token search over READY + PUBLIC
 * creator videos only, category/tag/channel/tier filters, sorting,
 * pagination, category counts, and creator metadata editing.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-discovery;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-token-secret-for-channels-0123456789",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class DiscoveryIntegrationTest {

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

    private Channel channel(User user, String handle, String displayName) {
        return channels.save(new Channel(user.account(), handle, displayName, "", null));
    }

    private VideoAsset seed(Account owner, Channel channel, String title, String description,
                            VideoCategory category, List<String> tags,
                            VideoVisibility visibility, boolean ready, double duration) {
        VideoAsset asset = new VideoAsset(owner, title, description);
        if (channel != null) asset.assignChannel(channel);
        asset.setVisibility(visibility);
        asset.updateMetadata(title, description, category, tags);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(duration);
        return videos.save(asset);
    }

    @Test
    void rankedSearchFiltersSortingAndPagination() throws Exception {
        User creator = register("discoverer");
        String handle = "cooking" + (System.nanoTime() % 1_000_000);
        Channel channel = channel(creator, handle, "Cooking Daily");
        String marker = "zqx" + (System.nanoTime() % 1_000_000);

        // Exact-title match must outrank tag-only and description-only matches.
        seed(creator.account(), channel, marker, "", VideoCategory.FOOD,
                List.of("recipes"), VideoVisibility.PUBLIC, true, 300);
        seed(creator.account(), channel, "Weeknight dinners", "easy meals",
                VideoCategory.FOOD, List.of(marker, "recipes"),
                VideoVisibility.PUBLIC, true, 120);
        seed(creator.account(), channel, "Kitchen basics", "all about " + marker,
                VideoCategory.EDUCATION, List.of("basics"),
                VideoVisibility.PUBLIC, true, 600);

        mvc.perform(get("/api/discover/videos").param("q", marker))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(3))
                .andExpect(jsonPath("$.items[0].title").value(marker))
                .andExpect(jsonPath("$.items[1].title").value("Weeknight dinners"))
                .andExpect(jsonPath("$.items[2].title").value("Kitchen basics"))
                .andExpect(jsonPath("$.items[0].channelHandle").value(handle))
                .andExpect(content().string(not(containsString("originals/"))));

        // Filters narrow the same candidate set.
        mvc.perform(get("/api/discover/videos").param("q", marker)
                        .param("category", "food"))
                .andExpect(jsonPath("$.totalItems").value(2));
        mvc.perform(get("/api/discover/videos").param("tag", "recipes")
                        .param("channel", handle))
                .andExpect(jsonPath("$.totalItems").value(2));
        mvc.perform(get("/api/discover/videos").param("q", marker)
                        .param("accessTier", "FREE"))
                .andExpect(jsonPath("$.totalItems").value(0));

        // Sorting + pagination are stable and report totals.
        mvc.perform(get("/api/discover/videos").param("q", marker)
                        .param("sort", "duration").param("page", "1").param("size", "2"))
                .andExpect(jsonPath("$.totalItems").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].title").value("Weeknight dinners"));
        mvc.perform(get("/api/discover/videos").param("q", marker)
                        .param("sort", "title"))
                .andExpect(jsonPath("$.items[0].title").value("Kitchen basics"));

        // Category counts include the seeded public videos.
        mvc.perform(get("/api/discover/categories"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"category\":\"FOOD\"")));
    }

    @Test
    void onlyReadyPublicInRightsVideosAreDiscoverable() throws Exception {
        User creator = register("gatekeeper");
        String marker = "hidden" + (System.nanoTime() % 1_000_000);
        VideoAsset privateReady = seed(creator.account(), null, marker + " private", "",
                VideoCategory.GENERAL, List.of(), VideoVisibility.PRIVATE, true, 60);
        seed(creator.account(), null, marker + " processing", "",
                VideoCategory.GENERAL, List.of(), VideoVisibility.PUBLIC, false, 60);
        VideoAsset expired = seed(creator.account(), null, marker + " expired", "",
                VideoCategory.GENERAL, List.of(), VideoVisibility.PUBLIC, true, 60);
        expired.configureAccess(AccessTier.FREE,
                Instant.now().minus(2, ChronoUnit.DAYS),
                Instant.now().minus(1, ChronoUnit.DAYS));
        videos.save(expired);
        VideoAsset visible = seed(creator.account(), null, marker + " visible", "",
                VideoCategory.GENERAL, List.of(), VideoVisibility.PUBLIC, true, 60);

        mvc.perform(get("/api/discover/videos").param("q", marker))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].id").value(visible.getId().toString()));
        mvc.perform(get("/api/discover/videos/" + visible.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(marker + " visible"));
        mvc.perform(get("/api/discover/videos/" + privateReady.getId()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/discover/videos/" + expired.getId()))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/discover/videos/" + UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    @Test
    void tagCountsOnlyCountReadyPublicInRightsVideos() throws Exception {
        User creator = register("tagger");
        String marker = "tagz" + (System.nanoTime() % 1_000_000);
        String alpha = marker + "-alpha";
        String beta = marker + "-beta";
        seed(creator.account(), null, marker + " one", "",
                VideoCategory.GENERAL, List.of(alpha, beta),
                VideoVisibility.PUBLIC, true, 60);
        seed(creator.account(), null, marker + " two", "",
                VideoCategory.GENERAL, List.of(alpha),
                VideoVisibility.PUBLIC, true, 60);
        // Private, processing and out-of-rights tags must never leak.
        seed(creator.account(), null, marker + " private", "",
                VideoCategory.GENERAL, List.of(alpha, marker + "-secret"),
                VideoVisibility.PRIVATE, true, 60);
        seed(creator.account(), null, marker + " processing", "",
                VideoCategory.GENERAL, List.of(alpha),
                VideoVisibility.PUBLIC, false, 60);
        VideoAsset expired = seed(creator.account(), null, marker + " expired", "",
                VideoCategory.GENERAL, List.of(alpha),
                VideoVisibility.PUBLIC, true, 60);
        expired.configureAccess(AccessTier.FREE,
                Instant.now().minus(2, ChronoUnit.DAYS),
                Instant.now().minus(1, ChronoUnit.DAYS));
        videos.save(expired);

        MvcResult result = mvc.perform(get("/api/discover/tags").param("limit", "100"))
                .andExpect(status().isOk()).andReturn();
        var tree = mapper.readTree(result.getResponse().getContentAsString());
        java.util.Map<String, Long> counts = new java.util.HashMap<>();
        long previous = Long.MAX_VALUE;
        for (var row : tree) {
            long count = row.get("videoCount").asLong();
            org.junit.jupiter.api.Assertions.assertTrue(count <= previous,
                    "tags must be busiest first");
            previous = count;
            counts.put(row.get("tag").asText(), count);
        }
        org.junit.jupiter.api.Assertions.assertEquals(2L, counts.get(alpha));
        org.junit.jupiter.api.Assertions.assertEquals(1L, counts.get(beta));
        org.junit.jupiter.api.Assertions.assertFalse(
                counts.containsKey(marker + "-secret"));

        // Tag filter then returns exactly the counted public videos.
        mvc.perform(get("/api/discover/videos").param("tag", alpha))
                .andExpect(jsonPath("$.totalItems").value(2));
        mvc.perform(get("/api/discover/tags").param("limit", "0"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/discover/tags").param("limit", "101"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void metadataEditingNormalizesTagsAndRejectsStrangersAndBadInput() throws Exception {
        User creator = register("editor");
        User stranger = register("stranger");
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Draft\",\"category\":\"tech\","
                                + "\"tags\":[\"Java\",\" java \",\"Spring Boot\"]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.category").value("TECH"))
                .andExpect(jsonPath("$.tags[0]").value("java"))
                .andExpect(jsonPath("$.tags[1]").value("spring-boot"))
                .andReturn();
        UUID id = UUID.fromString(mapper.readTree(
                created.getResponse().getContentAsString()).get("id").asText());

        mvc.perform(put("/api/videos/" + id + "/metadata")
                        .header("Authorization", stranger.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hijacked\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/videos/" + id + "/metadata")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Real title\",\"category\":\"nope\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/videos/" + id + "/metadata")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Real title\",\"tags\":[\"bad tag!\"]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/videos/" + id + "/metadata")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Real title\",\"description\":\"Desc\","
                                + "\"category\":\"EDUCATION\",\"tags\":[\"oop\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Real title"))
                .andExpect(jsonPath("$.category").value("EDUCATION"))
                .andExpect(jsonPath("$.tags[0]").value("oop"));
    }

    @Test
    void invalidDiscoveryParametersAreRejected() throws Exception {
        mvc.perform(get("/api/discover/videos").param("category", "nope"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/discover/videos").param("sort", "random"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/discover/videos").param("size", "51"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/discover/videos").param("page", "-1"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/discover/videos").param("accessTier", "GOLD"))
                .andExpect(status().isBadRequest());
    }
}
