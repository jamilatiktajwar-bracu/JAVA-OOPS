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

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Video thumbnails end-to-end against local-disk storage: custom upload
 * with magic-byte validation and size cap, owner-only mutation, public
 * serving only for READY + PUBLIC videos (private stays owner-only with a
 * private cache), ETag revalidation, replace removing the old object,
 * idempotent delete, and a transcode-generated thumbnail never overwriting
 * a custom one. Storage keys never appear in API responses.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-video-thumbnail;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-secret-test-secret-test-secret-1234",
        "app.storage.provider=local",
        "app.uploads.max-thumbnail-bytes=128",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class VideoThumbnailIntegrationTest {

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

    private static final byte[] PNG = new byte[]{
            (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 10, 20, 30, 40};
    private static final byte[] JPEG = new byte[]{
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3, 4};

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
        VideoAsset asset = new VideoAsset(owner.account(), "Thumbnailed", "");
        asset.setVisibility(visibility);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(120);
        return videos.save(asset);
    }

    private MockMultipartHttpServletRequestBuilder upload(
            String bearer, Object videoId, String contentType, byte[] bytes) {
        MockMultipartHttpServletRequestBuilder builder =
                multipart("/api/videos/" + videoId + "/thumbnail")
                        .file(new MockMultipartFile("file", "thumb.img", contentType, bytes));
        if (bearer != null) builder.header("Authorization", bearer);
        builder.with(request -> { request.setMethod("PUT"); return request; });
        return builder;
    }

    private long storedThumbnailObjects() throws Exception {
        try (Stream<Path> walk = Files.walk(storageRoot)) {
            return walk.filter(p -> p.getFileName().toString().contains("thumbnail-")).count();
        }
    }

    @Test
    void customThumbnailUploadServeReplaceAndDelete() throws Exception {
        User creator = register("thumb-creator");
        User stranger = register("thumb-stranger");
        VideoAsset video = seed(creator, VideoVisibility.PRIVATE, true);
        String thumb = "/api/discover/videos/" + video.getId() + "/thumbnail";

        // No thumbnail yet: even the owner gets 404.
        mvc.perform(get(thumb).header("Authorization", creator.bearer()))
                .andExpect(status().isNotFound());

        // Anonymous and stranger uploads are rejected (stranger: 404).
        mvc.perform(upload(null, video.getId(), "image/png", PNG))
                .andExpect(status().isForbidden());
        mvc.perform(upload(stranger.bearer(), video.getId(), "image/png", PNG))
                .andExpect(status().isNotFound());

        // Wrong type, lying magic bytes and oversize are refused.
        mvc.perform(upload(creator.bearer(), video.getId(), "image/gif", PNG))
                .andExpect(status().isUnsupportedMediaType());
        mvc.perform(upload(creator.bearer(), video.getId(), "image/png", JPEG))
                .andExpect(status().isUnsupportedMediaType());
        byte[] big = new byte[129];
        System.arraycopy(PNG, 0, big, 0, PNG.length);
        mvc.perform(upload(creator.bearer(), video.getId(), "image/png", big))
                .andExpect(status().isPayloadTooLarge());

        // Upload: DTO flags it, storage key never leaks.
        String body = mvc.perform(upload(creator.bearer(), video.getId(), "image/png", PNG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasThumbnail").value(true))
                .andExpect(jsonPath("$.thumbnailCustom").value(true))
                .andReturn().getResponse().getContentAsString();
        assertTrue(!body.contains("thumbnail-"), "storage key must not leak: " + body);
        assertEquals(1, storedThumbnailObjects());

        // Private video: owner can fetch (private cache), public/stranger 404.
        MvcResult own = mvc.perform(get(thumb).header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();
        assertArrayEquals(PNG, own.getResponse().getContentAsByteArray());
        assertTrue(own.getResponse().getHeader("Cache-Control").contains("no-store"));
        String etag = own.getResponse().getHeader("ETag");
        mvc.perform(get(thumb)).andExpect(status().isNotFound());
        mvc.perform(get(thumb).header("Authorization", stranger.bearer()))
                .andExpect(status().isNotFound());

        assertTrue(!videos.findById(video.getId()).orElseThrow().hasPublicThumbnail(),
                "private thumbnail must not be advertised to card images");

        // A transcode-generated thumbnail must not overwrite the custom one.
        VideoAsset stored = videos.findById(video.getId()).orElseThrow();
        stored.attachThumbnail("videos/" + video.getId() + "/thumbnail.jpg");
        videos.saveAndFlush(stored);
        MvcResult afterTranscode = mvc.perform(
                        get(thumb).header("Authorization", creator.bearer()))
                .andExpect(status().isOk()).andReturn();
        assertArrayEquals(PNG, afterTranscode.getResponse().getContentAsByteArray());

        // Publish: now public with ETag revalidation + discovery flag.
        stored = videos.findById(video.getId()).orElseThrow();
        stored.setVisibility(VideoVisibility.PUBLIC);
        videos.saveAndFlush(stored);
        mvc.perform(get(thumb)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control",
                        org.hamcrest.Matchers.containsString("public")));
        mvc.perform(get(thumb).header("If-None-Match", etag))
                .andExpect(status().isNotModified());
        mvc.perform(get("/api/discover/videos/" + video.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasThumbnail").value(true));

        // Playlist cards carry the renderable-thumbnail flag too.
        mvc.perform(post("/api/playlists/watch-later/items")
                        .header("Authorization", stranger.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoId\":\"" + video.getId() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].hasThumbnail").value(true));

        // Replace removes the old object; delete is idempotent.
        mvc.perform(upload(creator.bearer(), video.getId(), "image/jpeg", JPEG))
                .andExpect(status().isOk());
        assertEquals(1, storedThumbnailObjects());
        mvc.perform(delete("/api/videos/" + video.getId() + "/thumbnail")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasThumbnail").value(false));
        mvc.perform(delete("/api/videos/" + video.getId() + "/thumbnail")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk());
        assertEquals(0, storedThumbnailObjects());
        mvc.perform(get(thumb)).andExpect(status().isNotFound());
    }
}
