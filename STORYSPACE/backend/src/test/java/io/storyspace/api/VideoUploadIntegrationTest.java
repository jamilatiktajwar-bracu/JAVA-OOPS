package io.storyspace.api;

import com.fasterxml.jackson.databind.JsonNode;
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

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Multipart ingest: owner-only, magic-byte validated, checksummed, stored
 * under a private key that is never exposed in the API response.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-video-upload;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-secret-test-secret-test-secret-0123456789",
        "app.storage.provider=local",
        "app.uploads.max-video-bytes=1024"
})
@AutoConfigureMockMvc
class VideoUploadIntegrationTest {

    @TempDir
    static Path storageRoot;

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local-root", () -> storageRoot.toString());
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private String registerToken(String label) throws Exception {
        String email = label + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"Uploader\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode auth = mapper.readTree(result.getResponse().getContentAsString());
        return "Bearer " + auth.get("token").asText();
    }

    private String createVideo(String bearer) throws Exception {
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Upload target\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        return mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();
    }

    private static byte[] mp4Bytes(int payloadBytes) {
        byte[] head = new byte[]{0, 0, 0, 24, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm'};
        byte[] bytes = new byte[head.length + payloadBytes];
        System.arraycopy(head, 0, bytes, 0, head.length);
        return bytes;
    }

    @Test
    void ownerUploadsOriginalAndChecksumIsRecorded() throws Exception {
        String owner = registerToken("owner");
        String id = createVideo(owner);
        byte[] bytes = mp4Bytes(100);
        String expectedSha = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));

        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "metro.mp4", "video/mp4", bytes))
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentType").value("video/mp4"))
                .andExpect(jsonPath("$.sizeBytes").value(bytes.length))
                .andExpect(jsonPath("$.originalSha256").value(expectedSha))
                .andExpect(jsonPath("$.playable").value(false))
                .andExpect(jsonPath("$.originalObjectKey").doesNotExist());

        Path stored = storageRoot.resolve("videos/" + id + "/original.mp4");
        assertTrue(Files.isRegularFile(stored));
        assertEquals(bytes.length, Files.size(stored));

        // Second upload into the same asset is a conflict, not an overwrite.
        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "again.mp4", "video/mp4", bytes))
                        .header("Authorization", owner))
                .andExpect(status().isConflict());
    }

    @Test
    void strangerCannotUploadAndSpoofedTypeIsRejected() throws Exception {
        String owner = registerToken("victim");
        String stranger = registerToken("attacker");
        String id = createVideo(owner);

        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "x.mp4", "video/mp4", mp4Bytes(10)))
                        .header("Authorization", stranger))
                .andExpect(status().isNotFound());

        byte[] notVideo = "MZ-this-is-not-a-video".getBytes(StandardCharsets.UTF_8);
        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "evil.mp4", "video/mp4", notVideo))
                .header("Authorization", owner))
                .andExpect(status().isUnsupportedMediaType());

        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "notes.txt", "text/plain", notVideo))
                .header("Authorization", owner))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void oversizedUploadIsRejected() throws Exception {
        String owner = registerToken("big");
        String id = createVideo(owner);
        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "huge.mp4", "video/mp4", mp4Bytes(2000)))
                        .header("Authorization", owner))
                .andExpect(status().isPayloadTooLarge());
    }
}
