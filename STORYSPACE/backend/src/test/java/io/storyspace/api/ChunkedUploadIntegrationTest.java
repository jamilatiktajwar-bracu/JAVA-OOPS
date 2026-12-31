package io.storyspace.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Resumable chunked upload: parts in any order, resume ledger, repair by
 * re-putting a part, whole-file SHA-256 verified at assembly, expiry and
 * abort clean part objects up, strangers see 404.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-chunked-upload;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=chunked-upload-test-secret-0123456789abcdef",
        "app.storage.provider=local",
        "app.uploads.max-video-bytes=4096",
        "app.uploads.min-chunk-bytes=16",
        "app.uploads.max-chunk-bytes=1024"
})
@AutoConfigureMockMvc
class ChunkedUploadIntegrationTest {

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

    @Autowired
    JdbcTemplate jdbc;

    private String registerToken(String label) throws Exception {
        String email = label + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"Uploader\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return "Bearer " + mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
    }

    private String createVideo(String bearer) throws Exception {
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Chunked target\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        return mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();
    }

    private static byte[] mp4Bytes(int totalBytes) {
        byte[] head = new byte[]{0, 0, 0, 24, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm'};
        byte[] bytes = new byte[totalBytes];
        System.arraycopy(head, 0, bytes, 0, head.length);
        for (int i = head.length; i < totalBytes; i++) bytes[i] = (byte) (i * 7);
        return bytes;
    }

    private static String sha256(byte[] bytes) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    }

    private String createSession(String bearer, String videoId, int total, int chunk, String sha)
            throws Exception {
        String body = "{\"contentType\":\"video/mp4\",\"totalBytes\":" + total
                + ",\"chunkBytes\":" + chunk
                + (sha == null ? "" : ",\"sha256\":\"" + sha + "\"") + "}";
        MvcResult result = mvc.perform(post("/api/videos/" + videoId + "/upload-sessions")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.receivedParts").isEmpty())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString()).get("id").asText();
    }

    private void putPart(String bearer, String videoId, String sessionId, int part, byte[] bytes)
            throws Exception {
        MockMultipartHttpServletRequestBuilder request = multipart(
                "/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/parts/" + part)
                .file(new MockMultipartFile("file", "part.bin", "application/octet-stream", bytes));
        request.with(req -> { req.setMethod("PUT"); return req; });
        mvc.perform(request.header("Authorization", bearer))
                .andExpect(status().isOk());
    }

    private static byte[] slice(byte[] bytes, int chunk, int part) {
        int from = (part - 1) * chunk;
        return Arrays.copyOfRange(bytes, from, Math.min(bytes.length, from + chunk));
    }

    @Test
    void outOfOrderPartsResumeAndAssembleWithChecksum() throws Exception {
        String owner = registerToken("chunk-owner");
        String videoId = createVideo(owner);
        byte[] bytes = mp4Bytes(100); // 4 parts of 32,32,32,4
        String sessionId = createSession(owner, videoId, bytes.length, 32, sha256(bytes));

        putPart(owner, videoId, sessionId, 3, slice(bytes, 32, 3));
        putPart(owner, videoId, sessionId, 1, slice(bytes, 32, 1));

        // Resume ledger: only parts 1 and 3 are on the server.
        mvc.perform(get("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalParts").value(4))
                .andExpect(jsonPath("$.receivedParts[0]").value(1))
                .andExpect(jsonPath("$.receivedParts[1]").value(3))
                .andExpect(jsonPath("$.receivedBytes").value(64));

        // Completing early is a conflict, not a partial attach.
        mvc.perform(post("/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/complete")
                        .header("Authorization", owner))
                .andExpect(status().isConflict());

        putPart(owner, videoId, sessionId, 4, slice(bytes, 32, 4));
        putPart(owner, videoId, sessionId, 2, slice(bytes, 32, 2));

        mvc.perform(post("/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/complete")
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sizeBytes").value(bytes.length))
                .andExpect(jsonPath("$.originalSha256").value(sha256(bytes)))
                .andExpect(jsonPath("$.originalObjectKey").doesNotExist());

        Path original = storageRoot.resolve("videos/" + videoId + "/original.mp4");
        assertArrayEquals(bytes, Files.readAllBytes(original));
        // Part objects are cleaned up after assembly.
        assertFalse(Files.exists(storageRoot.resolve(
                "videos/" + videoId + "/uploads/" + sessionId + "/part-00001")));

        // Complete is idempotent; a new session now conflicts (original exists).
        mvc.perform(post("/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/complete")
                        .header("Authorization", owner))
                .andExpect(status().isOk());
        mvc.perform(post("/api/videos/" + videoId + "/upload-sessions")
                        .header("Authorization", owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentType\":\"video/mp4\",\"totalBytes\":100,\"chunkBytes\":32}"))
                .andExpect(status().isConflict());
    }

    @Test
    void checksumMismatchStaysActiveAndPartRepairFixesIt() throws Exception {
        String owner = registerToken("chunk-repair");
        String videoId = createVideo(owner);
        byte[] bytes = mp4Bytes(64);
        String sessionId = createSession(owner, videoId, bytes.length, 32, sha256(bytes));

        putPart(owner, videoId, sessionId, 1, slice(bytes, 32, 1));
        byte[] corrupted = slice(bytes, 32, 2);
        corrupted[0] ^= 0x55;
        putPart(owner, videoId, sessionId, 2, corrupted);

        mvc.perform(post("/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/complete")
                        .header("Authorization", owner))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(get("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        putPart(owner, videoId, sessionId, 2, slice(bytes, 32, 2));
        mvc.perform(post("/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/complete")
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.originalSha256").value(sha256(bytes)));
    }

    @Test
    void validationStrangerSpoofAbortAndExpiry() throws Exception {
        String owner = registerToken("chunk-guard");
        String stranger = registerToken("chunk-stranger");
        String videoId = createVideo(owner);
        byte[] bytes = mp4Bytes(64);

        // Bad declarations: unsupported type, oversized total, tiny chunk, bad sha.
        for (String body : new String[]{
                "{\"contentType\":\"text/plain\",\"totalBytes\":64,\"chunkBytes\":32}",
                "{\"contentType\":\"video/mp4\",\"totalBytes\":99999,\"chunkBytes\":32}",
                "{\"contentType\":\"video/mp4\",\"totalBytes\":64,\"chunkBytes\":8}",
                "{\"contentType\":\"video/mp4\",\"totalBytes\":64,\"chunkBytes\":32,\"sha256\":\"nope\"}"}) {
            mvc.perform(post("/api/videos/" + videoId + "/upload-sessions")
                            .header("Authorization", owner)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().is4xxClientError());
        }

        String sessionId = createSession(owner, videoId, bytes.length, 32, null);

        // Strangers cannot see or touch the session.
        mvc.perform(get("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", stranger))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", stranger))
                .andExpect(status().isNotFound());

        // Wrong part size and out-of-range part number are rejected.
        MockMultipartHttpServletRequestBuilder wrongSize = multipart(
                "/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/parts/1")
                .file(new MockMultipartFile("file", "p.bin", "application/octet-stream",
                        slice(bytes, 16, 1)));
        wrongSize.with(req -> { req.setMethod("PUT"); return req; });
        mvc.perform(wrongSize.header("Authorization", owner))
                .andExpect(status().isBadRequest());

        // Spoofed container in part 1 fails fast and records nothing.
        byte[] evil = "MZ-this-is-not-a-video-at-all!!!".getBytes(StandardCharsets.UTF_8);
        MockMultipartHttpServletRequestBuilder spoof = multipart(
                "/api/videos/" + videoId + "/upload-sessions/" + sessionId + "/parts/1")
                .file(new MockMultipartFile("file", "p.bin", "application/octet-stream", evil));
        spoof.with(req -> { req.setMethod("PUT"); return req; });
        mvc.perform(spoof.header("Authorization", owner))
                .andExpect(status().isUnsupportedMediaType());
        mvc.perform(get("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", owner))
                .andExpect(jsonPath("$.receivedParts").isEmpty());

        // Abort deletes part objects and is idempotent.
        putPart(owner, videoId, sessionId, 1, slice(bytes, 32, 1));
        Path partObject = storageRoot.resolve(
                "videos/" + videoId + "/uploads/" + sessionId + "/part-00001");
        assertTrue(Files.isRegularFile(partObject));
        mvc.perform(delete("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ABORTED"))
                .andExpect(jsonPath("$.receivedParts").isEmpty());
        assertFalse(Files.exists(partObject));
        mvc.perform(delete("/api/videos/" + videoId + "/upload-sessions/" + sessionId)
                        .header("Authorization", owner))
                .andExpect(status().isOk());

        // An expired session reports EXPIRED and refuses further parts (410).
        String expiredId = createSession(owner, videoId, bytes.length, 32, null);
        jdbc.update("UPDATE upload_sessions SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1' HOUR "
                + "WHERE id = ?", UUID.fromString(expiredId));
        mvc.perform(get("/api/videos/" + videoId + "/upload-sessions/" + expiredId)
                        .header("Authorization", owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EXPIRED"));
        MockMultipartHttpServletRequestBuilder late = multipart(
                "/api/videos/" + videoId + "/upload-sessions/" + expiredId + "/parts/1")
                .file(new MockMultipartFile("file", "p.bin", "application/octet-stream",
                        slice(bytes, 32, 1)));
        late.with(req -> { req.setMethod("PUT"); return req; });
        mvc.perform(late.header("Authorization", owner))
                .andExpect(status().isGone());
    }
}
