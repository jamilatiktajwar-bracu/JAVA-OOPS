package io.storyspace.transcode;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

import java.io.IOException;
import java.net.InetAddress;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Transcoding wiring, fail-closed by default:
 * <ul>
 *   <li>{@code app.transcode.enabled=false} (default) — jobs can be queued
 *       but no worker runs and the {@link Transcoder} refuses work, so an
 *       asset can never become READY without real renditions.</li>
 *   <li>{@code true} — FFmpeg/ffprobe must actually run at startup, or the
 *       app fails loudly instead of queueing jobs that can never finish.
 *       A scheduler then polls the DB queue.</li>
 * </ul>
 */
@Configuration
@EnableScheduling
public class TranscodeConfig {

    private static final Logger log = LoggerFactory.getLogger(TranscodeConfig.class);

    @Bean
    Transcoder transcoder(
            @Value("${app.transcode.enabled:false}") boolean enabled,
            @Value("${app.transcode.ffmpeg-path:ffmpeg}") String ffmpegPath,
            @Value("${app.transcode.ffprobe-path:ffprobe}") String ffprobePath,
            @Value("${app.transcode.process-timeout-seconds:3600}") long timeoutSeconds) {
        if (!enabled) {
            return new DisabledTranscoder();
        }
        requireRunnable(ffmpegPath, "-version");
        requireRunnable(ffprobePath, "-version");
        log.info("Transcoding enabled (ffmpeg={}, ffprobe={})", ffmpegPath, ffprobePath);
        return new FfmpegTranscoder(ffmpegPath, ffprobePath, Duration.ofSeconds(timeoutSeconds));
    }

    private static void requireRunnable(String binary, String arg) {
        try {
            Process process = new ProcessBuilder(binary, arg)
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .start();
            if (!process.waitFor(10, TimeUnit.SECONDS) || process.exitValue() != 0) {
                throw new IllegalStateException(
                        "app.transcode.enabled=true but '" + binary + "' does not run; "
                                + "install FFmpeg or set app.transcode.ffmpeg-path/ffprobe-path.");
            }
        } catch (IOException e) {
            throw new IllegalStateException(
                    "app.transcode.enabled=true but '" + binary + "' was not found; "
                            + "install FFmpeg or set app.transcode.ffmpeg-path/ffprobe-path.", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while checking " + binary, e);
        }
    }

    /** Fail-closed placeholder: queued jobs wait, nothing pretends to encode. */
    static final class DisabledTranscoder implements Transcoder {
        @Override
        public Result transcode(Path input, Path workDir, List<RenditionSpec> ladder)
                throws TranscodeException {
            throw new TranscodeException(
                    "Transcoding is not enabled (app.transcode.enabled=false).");
        }
    }

    /** Polls the DB queue; only active when transcoding is enabled. */
    static final class TranscodeScheduler {
        private final TranscodeWorker worker;
        private final boolean enabled;
        private final String workerId;

        TranscodeScheduler(TranscodeWorker worker, boolean enabled) {
            this.worker = worker;
            this.enabled = enabled;
            this.workerId = hostName() + "-" + UUID.randomUUID().toString().substring(0, 8);
        }

        @Scheduled(fixedDelayString = "${app.transcode.poll-ms:5000}")
        void poll() {
            if (!enabled) return;
            // Drain back-to-back so a burst of uploads does not wait per job.
            while (worker.pollOnce(workerId)) {
                // keep going until the queue is empty
            }
        }

        private static String hostName() {
            try {
                return InetAddress.getLocalHost().getHostName();
            } catch (Exception e) {
                return "worker";
            }
        }
    }

    @Bean
    TranscodeScheduler transcodeScheduler(TranscodeWorker worker,
                                          @Value("${app.transcode.enabled:false}") boolean enabled) {
        return new TranscodeScheduler(worker, enabled);
    }
}
