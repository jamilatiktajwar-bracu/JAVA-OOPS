package io.storyspace.share;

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
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * SEO/share cards end-to-end (roadmap #21): OG/Twitter/JSON-LD pages for
 * public videos and channels with creator text escaped, private /
 * processing / out-of-rights videos 404, and a sitemap + robots.txt
 * that only ever list the public surface.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-share;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=share-test-secret-share-test-secret-0123456789",
        "app.transcode.enabled=false",
        "app.public-base-url=https://story.example/"
})
@AutoConfigureMockMvc
class ShareCardIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired ChannelRepository channels;
    @Autowired VideoAssetRepository videos;

    private Account register(String name) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        assertTrue(mapper.readTree(result.getResponse().getContentAsString())
                .has("token"));
        return accounts.findByEmailIgnoreCase(email).orElseThrow();
    }

    private VideoAsset seed(Account owner, Channel channel, String title,
                            String description, VideoVisibility visibility,
                            boolean ready) {
        VideoAsset asset = new VideoAsset(owner, title, description);
        if (channel != null) asset.assignChannel(channel);
        asset.setVisibility(visibility);
        asset.updateMetadata(title, description, VideoCategory.EDUCATION,
                List.of("share-test"));
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4",
                "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(3725);
        return videos.save(asset);
    }

    @Test
    void publicVideoAndChannelCardsEscapeCreatorText() throws Exception {
        Account creator = register("sharer");
        String handle = "share" + (System.nanoTime() % 1_000_000);
        Channel channel = channels.save(new Channel(creator, handle,
                "Share <Daily>", "Bio with \"quotes\" & <tags>", null));
        VideoAsset video = seed(creator, channel,
                "Launch <script>alert(1)</script>",
                "A \"quoted\" description & more",
                VideoVisibility.PUBLIC, true);

        mvc.perform(get("/share/videos/" + video.getId()))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML))
                .andExpect(header().string("Cache-Control",
                        containsString("public")))
                .andExpect(content().string(containsString(
                        "property=\"og:type\" content=\"video.other\"")))
                .andExpect(content().string(containsString(
                        "property=\"og:url\" content=\"https://story.example/share/videos/"
                                + video.getId() + "\"")))
                .andExpect(content().string(containsString(
                        "rel=\"canonical\" href=\"https://story.example/share/videos/"
                                + video.getId() + "\"")))
                .andExpect(content().string(containsString(
                        "name=\"twitter:card\" content=\"summary\"")))
                .andExpect(content().string(containsString(
                        "property=\"video:duration\" content=\"3725\"")))
                .andExpect(content().string(containsString(
                        "\"@type\":\"VideoObject\"")))
                .andExpect(content().string(containsString(
                        "\"duration\":\"PT1H2M5S\"")))
                // Creator markup is escaped everywhere, never live HTML/JS.
                .andExpect(content().string(not(containsString(
                        "<script>alert(1)</script>"))))
                .andExpect(content().string(containsString(
                        "Launch &lt;script&gt;alert(1)&lt;/script&gt;")))
                .andExpect(content().string(not(containsString("originals/"))));

        mvc.perform(get("/share/channels/" + handle.toUpperCase()))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString(
                        "property=\"og:type\" content=\"profile\"")))
                .andExpect(content().string(containsString(
                        "Share &lt;Daily&gt; (@" + handle + ") | StorySpace")))
                .andExpect(content().string(containsString(
                        "\"@type\":\"ProfilePage\"")))
                .andExpect(content().string(not(containsString("<tags>"))));
        mvc.perform(get("/share/channels/no-such-channel-xyz"))
                .andExpect(status().isNotFound());
    }

    @Test
    void privateProcessingAndOutOfRightsVideosHaveNoCardOrSitemapEntry()
            throws Exception {
        Account creator = register("gatekeeper");
        String marker = "sharegate" + (System.nanoTime() % 1_000_000);
        VideoAsset visible = seed(creator, null, marker + " visible", "",
                VideoVisibility.PUBLIC, true);
        VideoAsset privateReady = seed(creator, null, marker + " private", "",
                VideoVisibility.PRIVATE, true);
        VideoAsset processing = seed(creator, null, marker + " processing", "",
                VideoVisibility.PUBLIC, false);
        VideoAsset expired = seed(creator, null, marker + " expired", "",
                VideoVisibility.PUBLIC, true);
        expired.configureAccess(AccessTier.FREE,
                Instant.now().minus(2, ChronoUnit.DAYS),
                Instant.now().minus(1, ChronoUnit.DAYS));
        videos.save(expired);

        mvc.perform(get("/share/videos/" + visible.getId()))
                .andExpect(status().isOk());
        for (VideoAsset hidden : List.of(privateReady, processing, expired)) {
            mvc.perform(get("/share/videos/" + hidden.getId()))
                    .andExpect(status().isNotFound());
        }
        mvc.perform(get("/share/videos/" + UUID.randomUUID()))
                .andExpect(status().isNotFound());

        mvc.perform(get("/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(
                        MediaType.APPLICATION_XML))
                .andExpect(content().string(containsString(
                        "<loc>https://story.example/share/videos/"
                                + visible.getId() + "</loc>")))
                .andExpect(content().string(not(containsString(
                        privateReady.getId().toString()))))
                .andExpect(content().string(not(containsString(
                        processing.getId().toString()))))
                .andExpect(content().string(not(containsString(
                        expired.getId().toString()))));

        mvc.perform(get("/robots.txt"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Disallow: /api/")))
                .andExpect(content().string(containsString(
                        "Sitemap: https://story.example/sitemap.xml")));
    }

    @Test
    void baseUrlValidationAndTextHelpers() {
        assertEquals("", ShareCardService.normalizeBaseUrl(null));
        assertEquals("", ShareCardService.normalizeBaseUrl("  "));
        assertEquals("https://story.example",
                ShareCardService.normalizeBaseUrl("https://story.example///"));
        assertThrows(IllegalStateException.class,
                () -> ShareCardService.normalizeBaseUrl("javascript:alert(1)"));
        assertThrows(IllegalStateException.class,
                () -> ShareCardService.normalizeBaseUrl(
                        "https://user:pass@story.example"));
        assertThrows(IllegalStateException.class,
                () -> ShareCardService.normalizeBaseUrl(
                        "https://story.example/?x=1"));
        assertEquals("fallback", ShareCardService.describe("  ", "fallback"));
        assertEquals("one two", ShareCardService.describe("one\n  two", "f"));
        String longText = "word ".repeat(80).trim();
        String described = ShareCardService.describe(longText, "f");
        assertTrue(described.length() <= 200 && described.endsWith("…"));
        assertEquals("PT45S", ShareCardService.isoDuration(45));
        assertEquals("PT2M", ShareCardService.isoDuration(120));
        assertEquals("&lt;a href=&quot;x&quot;&gt;&amp;&#39;",
                ShareCardService.esc("<a href=\"x\">&'"));
    }
}
