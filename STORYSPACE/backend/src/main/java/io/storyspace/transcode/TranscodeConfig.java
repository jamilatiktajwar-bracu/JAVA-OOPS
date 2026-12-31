package io.storyspace.transcode;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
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
 * Deployment shapes (roadmap #18 follow-up): the default web process may
 * also encode, an API-only node sets {@code TRANSCODE_WORKER_ENABLED=false}
 * so it queues but never encodes, and a dedicated worker process runs with
 * the {@code worker} profile ({@code application-worker.yml}: no HTTP
 * server, transcoding on) sharing the same database and object storage.
 * The worker profile refuses to start without storage configured, so a
 * misconfigured worker fails loudly instead of claiming jobs it cannot
 * finish.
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

    /**
     * Whether this process polls the queue. Blank follows
     * {@code app.transcode.enabled} (the historical single-process shape);
     * an explicit {@code false} makes an API-only node, and an explicit
     * {@code true} without transcoding enabled is a startup error rather
     * than a worker that silently never encodes.
     */
    static boolean resolveWorkerEnabled(String configured, boolean transcodeEnabled) {
        if (configured == null || configured.isBlank()) {
            return transcodeEnabled;
        }
        String value = configured.trim();
        if (!value.equalsIgnoreCase("true") && !value.equalsIgnoreCase("false")) {
            throw new IllegalStateException(
                    "app.transcode.worker-enabled must be true or false, got '" + value + "'.");
        }
        boolean workerEnabled = Boolean.parseBoolean(value);
        if (workerEnabled && !transcodeEnabled) {
            throw new IllegalStateException(
                    "app.transcode.worker-enabled=true requires app.transcode.enabled=true; "
                            + "a worker without FFmpeg would claim jobs it cannot encode.");
        }
        return workerEnabled;
    }

    /**
     * A dedicated worker process exists only to encode: it must have
     * transcoding, queue polling and real object storage, or it would
     * claim jobs and fail every one. Fail at startup naming what is
     * missing instead.
     */
    static void validateWorkerProfile(boolean workerProfileActive, boolean transcodeEnabled,
                                      boolean workerEnabled, String storageProvider) {
        if (!workerProfileActive) {
            return;
        }
        if (!transcodeEnabled) {
            throw new IllegalStateException(
                    "Worker profile requires app.transcode.enabled=true (TRANSCODE_ENABLED).");
        }
        if (!workerEnabled) {
            throw new IllegalStateException(
                    "Worker profile requires app.transcode.worker-enabled=true "
                            + "(TRANSCODE_WORKER_ENABLED); a worker that never polls is useless.");
        }
        if (storageProvider == null || storageProvider.isBlank()
                || storageProvider.trim().equalsIgnoreCase("none")) {
            throw new IllegalStateException(
                    "Worker profile requires object storage (STORAGE_PROVIDER=local or s3); "
                            + "the fail-closed default cannot read originals or write renditions.");
        }
    }

    /** Polls the DB queue; only active when this process is a worker. */
    static final class TranscodeScheduler {
        private final TranscodeWorker worker;
        private final boolean enabled;
        private final String workerId;

        TranscodeScheduler(TranscodeWorker worker, boolean enabled) {
            this.worker = worker;
            this.enabled = enabled;
            this.workerId = hostName() + "-" + UUID.randomUUID().toString().substring(0, 8);
        }

        boolean isEnabled() {
            return enabled;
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
    TranscodeScheduler transcodeScheduler(
            TranscodeWorker worker,
            Environment environment,
            @Value("${app.transcode.enabled:false}") boolean enabled,
            @Value("${app.transcode.worker-enabled:}") String workerEnabled,
            @Value("${app.storage.provider:none}") String storageProvider) {
        boolean polling = resolveWorkerEnabled(workerEnabled, enabled);
        boolean workerProfile = environment.acceptsProfiles(Profiles.of("worker"));
        validateWorkerProfile(workerProfile, enabled, polling, storageProvider);
        if (workerProfile) {
            log.info("StorySpace worker process: no HTTP server, polling the transcode queue");
        } else if (enabled && !polling) {
            log.info("API-only node: transcode jobs queue here, a worker process encodes them");
        }
        return new TranscodeScheduler(worker, polling);
    }
}
