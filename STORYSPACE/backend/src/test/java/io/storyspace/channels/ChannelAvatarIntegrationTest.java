package io.storyspace.channels;

import com.fasterxml.jackson.databind.ObjectMapper;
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
 * Channel avatar upload/serving end-to-end against local-disk storage:
 * magic-byte validation, size cap, public serving by handle with ETag
 * revalidation, replace removing the old object, idempotent delete, and
 * owner-only mutation. Storage keys never appear in API responses.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-channel-avatar;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-token-secret-for-channel-avatar-0123456789",
        "app.storage.provider=local",
        "app.uploads.max-avatar-bytes=128",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class ChannelAvatarIntegrationTest {

    @TempDir
    static Path storageRoot;

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local-root", () -> storageRoot.toString());
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    private static final byte[] PNG = new byte[]{
            (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 10, 20, 30, 40};
    private static final byte[] JPEG = new byte[]{
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3, 4};

    private String register(String name) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        return "Bearer " + mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
    }

    private MockMultipartHttpServletRequestBuilder upload(
            String bearer, String filename, String contentType, byte[] bytes) {
        MockMultipartHttpServletRequestBuilder builder = multipart("/api/channels/mine/avatar")
                .file(new MockMultipartFile("file", filename, contentType, bytes));
        if (bearer != null) builder.header("Authorization", bearer);
        builder.with(request -> { request.setMethod("PUT"); return request; });
        return builder;
    }

    private long storedAvatarObjects() throws Exception {
        try (Stream<Path> walk = Files.walk(storageRoot)) {
            return walk.filter(p -> p.getFileName().toString().contains("avatar-")).count();
        }
    }

    @Test
    void avatarUploadServeReplaceAndDelete() throws Exception {
        String creator = register("avatar-creator");
        String handle = "avatar-chan" + (System.nanoTime() % 1_000_000);
        mvc.perform(post("/api/channels")
                        .header("Authorization", creator)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"handle\":\"" + handle
                                + "\",\"displayName\":\"Avatar Chan\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasAvatar").value(false));

        // Anonymous upload is rejected; a renamed non-image is 415 even with
        // an image content type; oversize is 413.
        mvc.perform(upload(null, "a.png", "image/png", PNG))
                .andExpect(status().isForbidden());
        mvc.perform(upload(creator, "evil.png", "image/png",
                        "not an image at all".getBytes()))
                .andExpect(status().isUnsupportedMediaType());
        byte[] bigPng = new byte[200];
        System.arraycopy(PNG, 0, bigPng, 0, PNG.length);
        mvc.perform(upload(creator, "big.png", "image/png", bigPng))
                .andExpect(status().isPayloadTooLarge());
        mvc.perform(upload(creator, "a.gif", "image/gif", PNG))
                .andExpect(status().isUnsupportedMediaType());

        // Upload PNG: owner DTO gains the public avatar path, never the key.
        MvcResult uploaded = mvc.perform(upload(creator, "a.png", "image/png", PNG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasAvatar").value(true))
                .andExpect(jsonPath("$.avatarUrl")
                        .value("/api/channels/" + handle + "/avatar"))
                .andReturn();
        assertTrue(!uploaded.getResponse().getContentAsString()
                        .matches("(?s).*avatar-[0-9a-f]{16}.*"),
                "storage key must not leak");
        assertEquals(1, storedAvatarObjects());

        // Public page advertises it; anyone can fetch the exact bytes.
        mvc.perform(get("/api/channels/" + handle))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasAvatar").value(true))
                .andExpect(jsonPath("$.avatarUrl")
                        .value("/api/channels/" + handle + "/avatar"));
        MvcResult served = mvc.perform(get("/api/channels/" + handle + "/avatar"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();
        assertArrayEquals(PNG, served.getResponse().getContentAsByteArray());
        String etag = served.getResponse().getHeader("ETag");
        assertTrue(etag != null && etag.length() == 66, "strong sha256 etag");
        mvc.perform(get("/api/channels/" + handle + "/avatar")
                        .header("If-None-Match", etag))
                .andExpect(status().isNotModified());

        // Replace with JPEG: new bytes served, old object removed.
        mvc.perform(upload(creator, "a.jpg", "image/jpeg", JPEG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasAvatar").value(true));
        assertEquals(1, storedAvatarObjects());
        MvcResult replaced = mvc.perform(get("/api/channels/" + handle + "/avatar"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andReturn();
        assertArrayEquals(JPEG, replaced.getResponse().getContentAsByteArray());

        // Another account cannot delete this avatar (they have no channel).
        String stranger = register("avatar-stranger");
        mvc.perform(delete("/api/channels/mine/avatar")
                        .header("Authorization", stranger))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/channels/" + handle + "/avatar"))
                .andExpect(status().isOk());

        // Owner delete is idempotent and the public route 404s afterwards.
        mvc.perform(delete("/api/channels/mine/avatar")
                        .header("Authorization", creator))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasAvatar").value(false));
        mvc.perform(delete("/api/channels/mine/avatar")
                        .header("Authorization", creator))
                .andExpect(status().isOk());
        mvc.perform(get("/api/channels/" + handle + "/avatar"))
                .andExpect(status().isNotFound());
        assertEquals(0, storedAvatarObjects());
    }
}
