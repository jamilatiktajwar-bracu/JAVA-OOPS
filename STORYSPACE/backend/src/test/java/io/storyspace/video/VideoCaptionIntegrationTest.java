package io.storyspace.video;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Caption tracks end-to-end against local-disk storage: owner-only
 * WebVTT upload with format/size/language validation, public serving
 * only for READY+PUBLIC videos (private stays owner-only, strangers
 * 404), replace removing the old object, idempotent delete. Storage
 * keys never appear in API responses.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-video-captions;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-secret-test-secret-test-secret-1234",
        "app.storage.provider=local",
        "app.uploads.max-caption-bytes=512",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class VideoCaptionIntegrationTest {

    @TempDir
    static Path storageRoot;

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local-root", () -> storageRoot.toString());
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired VideoAssetRepository videos;

    private static final String VTT_EN =
            "WEBVTT\n\n00:00.000 --> 00:02.000\nHello world\n";
    private static final String VTT_EN_V2 =
            "WEBVTT\n\n00:00.000 --> 00:02.000\nHello again\n";
    private static final String VTT_BN =
            "WEBVTT\n\n00:00.000 --> 00:02.000\n\u09B9\u09CD\u09AF\u09BE\u09B2\u09CB\n";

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

    private VideoAsset seed(User owner, VideoVisibility visibility, boolean ready) {
        VideoAsset asset = new VideoAsset(owner.account(), "Captioned", "");
        asset.setVisibility(visibility);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(120);
        return videos.save(asset);
    }

    private MockMultipartHttpServletRequestBuilder upload(
            String bearer, Object videoId, String language, String label, byte[] bytes) {
        MockMultipartHttpServletRequestBuilder builder =
                multipart("/api/videos/" + videoId + "/captions/" + language)
                        .file(new MockMultipartFile("file", "captions.vtt",
                                "text/vtt", bytes));
        if (label != null) builder.param("label", label);
        if (bearer != null) builder.header("Authorization", bearer);
        builder.with(request -> { request.setMethod("PUT"); return request; });
        return builder;
    }

    private long storedCaptionObjects() throws Exception {
        try (Stream<Path> walk = Files.walk(storageRoot)) {
            return walk.filter(p -> p.getFileName().toString().endsWith(".vtt")).count();
        }
    }

    @Test
    void captionUploadServeReplaceAndDelete() throws Exception {
        User creator = register("caption-creator");
        User stranger = register("caption-stranger");
        VideoAsset video = seed(creator, VideoVisibility.PUBLIC, true);
        String base = "/api/videos/" + video.getId() + "/captions";

        // Anonymous and stranger uploads are rejected (stranger: 404,
        // the video's existence is not confirmed).
        mvc.perform(upload(null, video.getId(), "en", null,
                VTT_EN.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isForbidden());
        mvc.perform(upload(stranger.bearer(), video.getId(), "en", null,
                VTT_EN.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isNotFound());
        // Bad language, non-WebVTT and oversize are refused honestly.
        mvc.perform(upload(creator.bearer(), video.getId(), "english!", null,
                VTT_EN.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isBadRequest());
        mvc.perform(upload(creator.bearer(), video.getId(), "en", null,
                "1\n00:00:00,000 --> 00:00:02,000\nSRT not VTT\n"
                        .getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isUnsupportedMediaType());
        mvc.perform(upload(creator.bearer(), video.getId(), "en", null,
                ("WEBVTT\n\nNOTE " + "x".repeat(600)
                        + "\n\n00:00.000 --> 00:01.000\nHi\n")
                        .getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isPayloadTooLarge());

        // Upload English + Bangla; DTO carries the public track URL,
        // never the storage key.
        mvc.perform(upload(creator.bearer(), video.getId(), "EN", "English",
                VTT_EN.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.language").value("en"))
                .andExpect(jsonPath("$.label").value("English"))
                .andExpect(jsonPath("$.url").value(base + "/en"))
                .andExpect(content().string(not(containsString("captions/en-"))));
        mvc.perform(upload(creator.bearer(), video.getId(), "bn", null,
                VTT_BN.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.label").value("BN"));
        assertEquals(2, storedCaptionObjects());

        // Public list + bytes for a READY+PUBLIC video, with ETag 304.
        mvc.perform(get(base))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].language").value("bn"))
                .andExpect(jsonPath("$[1].language").value("en"));
        MvcResult served = mvc.perform(get(base + "/en"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("text/vtt;charset=UTF-8"))
                .andExpect(content().string(VTT_EN))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();
        String etag = served.getResponse().getHeader("ETag");
        mvc.perform(get(base + "/en").header("If-None-Match", etag))
                .andExpect(status().isNotModified());
        mvc.perform(get(base + "/fr")).andExpect(status().isNotFound());

        // Replace English: new bytes served, old object removed.
        mvc.perform(upload(creator.bearer(), video.getId(), "en", "English",
                VTT_EN_V2.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isOk());
        assertEquals(2, storedCaptionObjects());
        mvc.perform(get(base + "/en"))
                .andExpect(content().string(VTT_EN_V2));

        // Delete is owner-only and idempotent.
        mvc.perform(delete(base + "/bn").header("Authorization", stranger.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(delete(base + "/bn").header("Authorization", creator.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(delete(base + "/bn").header("Authorization", creator.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get(base + "/bn")).andExpect(status().isNotFound());
        assertEquals(1, storedCaptionObjects());
    }

    @Test
    void privateVideoCaptionsStayOwnerOnly() throws Exception {
        User creator = register("caption-private");
        User stranger = register("caption-outsider");
        VideoAsset video = seed(creator, VideoVisibility.PRIVATE, true);
        String base = "/api/videos/" + video.getId() + "/captions";
        mvc.perform(upload(creator.bearer(), video.getId(), "en", "English",
                VTT_EN.getBytes(StandardCharsets.UTF_8)))
                .andExpect(status().isOk());

        // Anonymous and signed-in strangers get 404 for list and bytes;
        // the owner reads both with the presented token.
        mvc.perform(get(base)).andExpect(status().isNotFound());
        mvc.perform(get(base + "/en")).andExpect(status().isNotFound());
        mvc.perform(get(base).header("Authorization", stranger.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(get(base).header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get(base + "/en").header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(content().string(VTT_EN));
    }
}
