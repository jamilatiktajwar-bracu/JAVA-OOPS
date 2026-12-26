package io.storyspace.transcode;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoRenditionRepository;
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

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end pipeline with a stub encoder: enqueue (idempotent) -> worker
 * claim -> HLS outputs in storage -> asset READY; plus retry-to-FAILED and
 * expired-lease reclaim. Transcoding stays disabled in config (fail-closed);
 * the worker is driven manually with the stub.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-transcode;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-only-secret-for-transcode-tests-0123456789",
        "app.storage.provider=local",
        "app.transcode.enabled=false",
        "app.transcode.max-attempts=2"
})
@AutoConfigureMockMvc
class TranscodePipelineIntegrationTest {

    @TempDir
    static Path storageRoot;

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local-root", () -> storageRoot.toString());
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired TranscodeJobRepository jobs;
    @Autowired VideoAssetRepository assets;
    @Autowired VideoRenditionRepository renditions;
    @Autowired ObjectStorage storage;

    /** Writes fake-but-well-formed HLS outputs instead of encoding. */
    private static final Transcoder STUB = (input, workDir, ladder) -> {
        try {
            List<Transcoder.RenditionOutput> outputs = new java.util.ArrayList<>();
            for (Transcoder.RenditionSpec spec : ladder) {
                Path dir = workDir.resolve(spec.qualityLabel());
                Files.createDirectories(dir);
                Path segment = dir.resolve("seg_00000.ts");
                Files.write(segment, new byte[]{0x47, 0x40, 0x11, 0x10});
                Path manifest = dir.resolve("index.m3u8");
                Files.writeString(manifest, "#EXTM3U\n#EXTINF:6.0,\nseg_00000.ts\n#EXT-X-ENDLIST\n");
                outputs.add(new Transcoder.RenditionOutput(spec, manifest, List.of(manifest, segment)));
            }
            Path thumbnail = workDir.resolve("thumbnail.jpg");
            Files.write(thumbnail, new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xD9});
            return new Transcoder.Result(42.5, outputs, thumbnail);
        } catch (java.io.IOException e) {
            throw new Transcoder.TranscodeException("stub failed", e);
        }
    };

    private TranscodeWorker worker(Transcoder transcoder) {
        return new TranscodeWorker(jobs, assets, renditions, storage, transcoder, 1800, 0);
    }

    private String registerToken() throws Exception {
        String email = "transcoder-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"Creator\"}"))
                .andExpect(status().isOk()).andReturn();
        return "Bearer " + mapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private String uploadedVideo(String bearer) throws Exception {
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Pipeline target\"}"))
                .andExpect(status().isCreated()).andReturn();
        String id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();
        byte[] mp4 = new byte[64];
        System.arraycopy(new byte[]{0, 0, 0, 24, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm'}, 0, mp4, 0, 12);
        mvc.perform(multipart("/api/videos/" + id + "/upload")
                        .file(new MockMultipartFile("file", "clip.mp4", "video/mp4", mp4))
                        .header("Authorization", bearer))
                .andExpect(status().isOk());
        return id;
    }

    @Test
    void enqueueWorkerReadyFlow() throws Exception {
        String bearer = registerToken();
        String videoId = uploadedVideo(bearer);

        MvcResult queued = mvc.perform(post("/api/videos/" + videoId + "/transcode")
                        .header("Authorization", bearer))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("QUEUED"))
                .andReturn();
        String jobId = mapper.readTree(queued.getResponse().getContentAsString()).get("id").asText();

        // Idempotent while active: same job, no duplicate encode.
        mvc.perform(post("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.id").value(jobId));

        mvc.perform(get("/api/videos/" + videoId).header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("PROCESSING"))
                .andExpect(jsonPath("$.playable").value(false))
                .andExpect(jsonPath("$.renditions.length()").value(3));

        assertTrue(worker(STUB).pollOnce("test-worker"));

        mvc.perform(get("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.attempts").value(1));
        mvc.perform(get("/api/videos/" + videoId).header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.playable").value(true))
                .andExpect(jsonPath("$.durationSeconds").value(42.5))
                .andExpect(jsonPath("$.renditions[0].status").value("READY"))
                .andExpect(jsonPath("$.renditions[2].qualityLabel").value("1080p"));

        assertTrue(storage.exists("videos/" + videoId + "/hls/720p/index.m3u8"));
        assertTrue(storage.exists("videos/" + videoId + "/hls/720p/seg_00000.ts"));
        assertTrue(storage.exists("videos/" + videoId + "/thumbnail.jpg"));
        assertFalse(worker(STUB).pollOnce("test-worker"), "queue should be drained");
    }

    @Test
    void failureRetriesThenMarksAssetFailed() throws Exception {
        String bearer = registerToken();
        String videoId = uploadedVideo(bearer);
        mvc.perform(post("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(status().isAccepted());

        Transcoder broken = (input, workDir, ladder) -> {
            throw new Transcoder.TranscodeException("ffmpeg exited 1: invalid data");
        };
        TranscodeWorker worker = worker(broken);
        assertTrue(worker.pollOnce("test-worker"));   // attempt 1 -> re-queued
        mvc.perform(get("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("QUEUED"))
                .andExpect(jsonPath("$.attempts").value(1));
        assertTrue(worker.pollOnce("test-worker"));   // attempt 2 -> terminal

        mvc.perform(get("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("FAILED"));
        mvc.perform(get("/api/videos/" + videoId).header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.playable").value(false));

        // A FAILED asset can be re-queued for another run.
        mvc.perform(post("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("QUEUED"));
        assertTrue(worker(STUB).pollOnce("test-worker"));
        mvc.perform(get("/api/videos/" + videoId).header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("READY"));
    }

    @Test
    void expiredLeaseIsReclaimed() throws Exception {
        String bearer = registerToken();
        String videoId = uploadedVideo(bearer);
        mvc.perform(post("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(status().isAccepted());

        // Simulate a worker that claimed the job and died: lease in the past.
        TranscodeJob job = jobs.findFirstByVideoAsset_IdOrderByCreatedAtDesc(UUID.fromString(videoId))
                .orElseThrow();
        job.claim("dead-worker", Instant.now(), Duration.ofSeconds(-10));
        jobs.saveAndFlush(job);
        assertEquals(TranscodeJobStatus.RUNNING, job.getStatus());

        assertTrue(worker(STUB).pollOnce("replacement-worker"));
        mvc.perform(get("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(jsonPath("$.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.attempts").value(2));
    }

    @Test
    void transcodeRequiresUploadAndOwnership() throws Exception {
        String bearer = registerToken();
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"No original yet\"}"))
                .andExpect(status().isCreated()).andReturn();
        String videoId = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();
        mvc.perform(post("/api/videos/" + videoId + "/transcode").header("Authorization", bearer))
                .andExpect(status().isConflict());

        String stranger = registerToken();
        String uploaded = uploadedVideo(bearer);
        mvc.perform(post("/api/videos/" + uploaded + "/transcode").header("Authorization", stranger))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/videos/" + uploaded + "/transcode").header("Authorization", stranger))
                .andExpect(status().isNotFound());
    }
}
