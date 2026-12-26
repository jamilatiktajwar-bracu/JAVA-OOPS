package io.storyspace.transcode;

import io.storyspace.accounts.Account;
import io.storyspace.transcode.TranscodeDtos.TranscodeJobDto;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetService;
import io.storyspace.video.VideoRendition;
import io.storyspace.video.VideoRenditionRepository;
import io.storyspace.video.VideoStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Enqueues transcoding for an uploaded video: ensures the HLS ladder
 * rendition records exist, moves the asset to PROCESSING, and inserts a
 * QUEUED job for the worker pool. Enqueue is idempotent while a job is
 * active, so double-clicks and client retries cannot double-encode.
 */
@Service
public class TranscodeService {

    private final TranscodeJobRepository jobs;
    private final VideoRenditionRepository renditions;
    private final VideoAssetService videoService;
    private final int maxAttempts;

    public TranscodeService(TranscodeJobRepository jobs, VideoRenditionRepository renditions,
                            VideoAssetService videoService,
                            @Value("${app.transcode.max-attempts:3}") int maxAttempts) {
        this.jobs = jobs;
        this.renditions = renditions;
        this.videoService = videoService;
        this.maxAttempts = maxAttempts;
    }

    @Transactional
    public TranscodeJobDto enqueue(Account owner, UUID videoId) {
        VideoAsset asset = videoService.requireVisible(owner, videoId);
        if (!asset.getOwner().getId().equals(owner.getId())) {
            // Admins can view but not transcode into someone else's library.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        if (asset.getOriginalObjectKey() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Upload the original video before transcoding.");
        }
        if (asset.getStatus() == VideoStatus.READY) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This video is already transcoded and READY.");
        }
        List<TranscodeJob> active = jobs.findByVideoAsset_IdAndStatusIn(asset.getId(),
                List.of(TranscodeJobStatus.QUEUED, TranscodeJobStatus.RUNNING));
        if (!active.isEmpty()) {
            return TranscodeJobDto.from(active.get(0));
        }
        ensureLadder(asset);
        if (asset.getStatus() == VideoStatus.UPLOADED || asset.getStatus() == VideoStatus.FAILED) {
            asset.markProcessing();
        }
        return TranscodeJobDto.from(jobs.save(new TranscodeJob(asset, maxAttempts)));
    }

    @Transactional(readOnly = true)
    public TranscodeJobDto latest(Account viewer, UUID videoId) {
        VideoAsset asset = videoService.requireVisible(viewer, videoId);
        return jobs.findFirstByVideoAsset_IdOrderByCreatedAtDesc(asset.getId())
                .map(TranscodeJobDto::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No transcode job for this video yet."));
    }

    private void ensureLadder(VideoAsset asset) {
        Set<String> existing = renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(asset.getId())
                .stream().map(VideoRendition::getQualityLabel).collect(Collectors.toSet());
        for (Transcoder.RenditionSpec spec : Transcoder.defaultLadder()) {
            if (!existing.contains(spec.qualityLabel())) {
                renditions.save(new VideoRendition(asset, spec.qualityLabel(),
                        spec.width(), spec.height(), spec.bitrateKbps()));
            }
        }
    }
}
