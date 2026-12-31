package io.storyspace.transcode;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.web.context.WebServerApplicationContext;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The dedicated worker process shape: {@code worker} profile boots with no
 * HTTP server and the queue scheduler polling. FFmpeg paths point at
 * {@code java} (its {@code -version} exits 0) so the boot check does not
 * depend on FFmpeg being installed on the test machine; real encoding is
 * covered by FfmpegTranscoderTest.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-worker;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=worker-profile-test-secret-0123456789abcdef",
        "app.storage.provider=local",
        "app.storage.local-root=${java.io.tmpdir}/storyspace-worker-test",
        "app.transcode.ffmpeg-path=java",
        "app.transcode.ffprobe-path=java",
        "app.transcode.poll-ms=60000"
})
@ActiveProfiles("worker")
class WorkerProfileIntegrationTest {

    @Autowired
    ApplicationContext context;

    @Autowired
    TranscodeConfig.TranscodeScheduler scheduler;

    @Test
    void workerProfileBootsWithoutHttpServerAndPollsQueue() {
        assertTrue(context.getEnvironment().acceptsProfiles(
                org.springframework.core.env.Profiles.of("worker")));
        boolean hasWebServer = context instanceof WebServerApplicationContext web
                && web.getWebServer() != null;
        assertFalse(hasWebServer, "worker process must not serve HTTP");
        assertTrue(scheduler.isEnabled(), "worker process must poll the transcode queue");
    }
}
