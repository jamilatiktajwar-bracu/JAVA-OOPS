package io.storyspace.transcode;

import io.storyspace.engagement.UploadNotifier;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.video.RenditionStatus;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoRendition;
import io.storyspace.video.VideoRenditionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * Claims jobs from the DB queue and runs them: download original -> encode
 * HLS ladder + thumbnail -> upload outputs -> asset READY. Failures retry
 * with exponential backoff until attempts run out, then asset and renditions
 * are marked FAILED with the reason. Safe to run in several processes at
 * once: claiming is optimistic-lock guarded and leases reclaim dead workers.
 */
@Service
public class TranscodeWorker {

    private static final Logger log = LoggerFactory.getLogger(TranscodeWorker.class);

    private final TranscodeJobRepository jobs;
    private final VideoAssetRepository assets;
    private final VideoRenditionRepository renditions;
    private final ObjectStorage storage;
    private final Transcoder transcoder;
    private final Duration lease;
    private final Duration retryBackoffBase;

    public TranscodeWorker(TranscodeJobRepository jobs, VideoAssetRepository assets,
                           VideoRenditionRepository renditions, ObjectStorage storage,
                           Transcoder transcoder,
                           @Value("${app.transcode.lease-seconds:1800}") long leaseSeconds,
                           @Value("${app.transcode.retry-backoff-seconds:60}") long retryBackoffSeconds) {
        this.jobs = jobs;
        this.assets = assets;
        this.renditions = renditions;
        this.storage = storage;
        this.transcoder = transcoder;
        this.lease = Duration.ofSeconds(leaseSeconds);
        this.retryBackoffBase = Duration.ofSeconds(retryBackoffSeconds);
    }

    /** Optional so manually-constructed workers (tests) still work. */
    private UploadNotifier uploadNotifier;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    void setUploadNotifier(UploadNotifier uploadNotifier) {
        this.uploadNotifier = uploadNotifier;
    }

    /** Claims and processes at most one job. Returns true if a job ran. */
    public boolean pollOnce(String workerId) {
        TranscodeJob job = claimNext(workerId);
        if (job == null) return false;
        runJob(job);
        return true;
    }

    TranscodeJob claimNext(String workerId) {
        Instant now = Instant.now();
        for (TranscodeJob candidate : jobs.findClaimable(now)) {
            try {
                candidate.claim(workerId, now, lease);
                return jobs.saveAndFlush(candidate);
            } catch (OptimisticLockingFailureException | IllegalStateException e) {
                // Another worker won this job; try the next candidate.
                log.debug("Lost claim race for transcode job {}", candidate.getId());
            }
        }
        return null;
    }

    private void runJob(TranscodeJob job) {
        UUID assetId = job.getVideoAsset().getId();
        Path workDir = null;
        try {
            VideoAsset asset = assets.findById(assetId)
                    .orElseThrow(() -> new Transcoder.TranscodeException("Video asset vanished"));
            if (asset.getOriginalObjectKey() == null) {
                throw new Transcoder.TranscodeException("Original object is missing");
            }
            markRenditionsProcessing(assetId);
            workDir = Files.createTempDirectory("storyspace-transcode-" + assetId + "-");
            Path input = workDir.resolve("original" + extensionOf(asset.getOriginalObjectKey()));
            try (InputStream in = storage.get(asset.getOriginalObjectKey())) {
                Files.copy(in, input);
            }
            Transcoder.Result result = transcoder.transcode(input, workDir.resolve("out"),
                    Transcoder.defaultLadder());
            String thumbnailKey = uploadOutputs(assetId, result);
            completeSuccess(job.getId(), assetId, result, thumbnailKey);
            log.info("Transcoded video {} ({} renditions, {}s)", assetId,
                    result.renditions().size(), result.durationSeconds());
        } catch (Exception e) {
            log.warn("Transcode job {} for video {} failed: {}", job.getId(), assetId, e.getMessage());
            completeFailure(job.getId(), assetId, e.getMessage());
        } finally {
            deleteRecursively(workDir);
        }
    }

    private void markRenditionsProcessing(UUID assetId) {
        for (VideoRendition rendition : renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(assetId)) {
            if (rendition.getStatus() == RenditionStatus.PENDING
                    || rendition.getStatus() == RenditionStatus.FAILED) {
                rendition.markProcessing();
                renditions.save(rendition);
            }
        }
    }

    /** Uploads manifests, segments and thumbnail; returns the thumbnail key. */
    private String uploadOutputs(UUID assetId, Transcoder.Result result) throws IOException {
        for (Transcoder.RenditionOutput output : result.renditions()) {
            for (Path file : output.files()) {
                String key = "videos/" + assetId + "/hls/" + output.spec().qualityLabel()
                        + "/" + file.getFileName();
                try (InputStream in = Files.newInputStream(file)) {
                    storage.put(key, in, Files.size(file), contentTypeOf(file));
                }
            }
        }
        String thumbnailKey = "videos/" + assetId + "/thumbnail.jpg";
        try (InputStream in = Files.newInputStream(result.thumbnail())) {
            storage.put(thumbnailKey, in, Files.size(result.thumbnail()), "image/jpeg");
        }
        return thumbnailKey;
    }

    private void completeSuccess(UUID jobId, UUID assetId, Transcoder.Result result, String thumbnailKey) {
        for (Transcoder.RenditionOutput output : result.renditions()) {
            renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(assetId).stream()
                    .filter(r -> r.getQualityLabel().equals(output.spec().qualityLabel()))
                    .findFirst()
                    .ifPresent(r -> {
                        if (r.getStatus() == RenditionStatus.PROCESSING) {
                            r.markReady("videos/" + assetId + "/hls/"
                                    + output.spec().qualityLabel() + "/index.m3u8");
                            renditions.save(r);
                        }
                    });
        }
        assets.findById(assetId).ifPresent(asset -> {
            asset.attachThumbnail(thumbnailKey);
            asset.markReady(result.durationSeconds());
            assets.save(asset);
        });
        jobs.findById(jobId).ifPresent(job -> {
            job.succeed();
            jobs.save(job);
        });
        // A video published before transcoding notifies subscribers now.
        if (uploadNotifier != null) {
            uploadNotifier.maybeNotifySubscribers(assetId);
        }
    }

    private void completeFailure(UUID jobId, UUID assetId, String error) {
        jobs.findById(jobId).ifPresent(job -> {
            Duration backoff = retryBackoffBase.multipliedBy(1L << Math.min(job.getAttempts() - 1, 6));
            boolean retry = job.fail(error, Instant.now(), backoff);
            jobs.save(job);
            if (!retry) {
                // Terminal: surface the failure on asset + renditions.
                assets.findById(assetId).ifPresent(asset -> {
                    asset.markFailed(error);
                    assets.save(asset);
                });
                for (VideoRendition rendition
                        : renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(assetId)) {
                    if (rendition.getStatus() != RenditionStatus.READY) {
                        rendition.markFailed();
                        renditions.save(rendition);
                    }
                }
            }
        });
    }

    private static String extensionOf(String key) {
        int dot = key.lastIndexOf('.');
        return dot >= 0 ? key.substring(dot) : ".mp4";
    }

    private static String contentTypeOf(Path file) {
        String name = file.getFileName().toString();
        if (name.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
        if (name.endsWith(".ts")) return "video/mp2t";
        if (name.endsWith(".jpg")) return "image/jpeg";
        return "application/octet-stream";
    }

    private static void deleteRecursively(Path dir) {
        if (dir == null) return;
        try (Stream<Path> stream = Files.walk(dir)) {
            stream.sorted(Comparator.reverseOrder()).forEach(p -> {
                try {
                    Files.deleteIfExists(p);
                } catch (IOException ignored) {
                    // Best-effort temp cleanup.
                }
            });
        } catch (IOException ignored) {
            // Best-effort temp cleanup.
        }
    }
}
