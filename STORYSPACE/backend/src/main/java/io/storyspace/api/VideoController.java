package io.storyspace.api;

import io.storyspace.service.CurrentAccount;
import io.storyspace.transcode.TranscodeDtos.TranscodeJobDto;
import io.storyspace.transcode.TranscodeService;
import io.storyspace.video.ChunkedUploadService;
import io.storyspace.video.VideoAssetService;
import io.storyspace.video.VideoDtos.AssignChannelRequest;
import io.storyspace.video.VideoDtos.CreateUploadSessionRequest;
import io.storyspace.video.VideoDtos.CreateVideoRequest;
import io.storyspace.video.VideoDtos.UpdateAccessRequest;
import io.storyspace.video.VideoDtos.UpdateMetadataRequest;
import io.storyspace.video.VideoDtos.UploadSessionDto;
import io.storyspace.video.VideoDtos.VideoDto;
import io.storyspace.video.VideoThumbnailService;
import io.storyspace.video.VideoUploadService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

/**
 * Creator video library. Authenticated (any role) and owner-scoped; upload,
 * transcoding and playback arrive in the next streaming increments.
 */
@RestController
@RequestMapping("/api/videos")
public class VideoController {

    private final VideoAssetService service;
    private final VideoUploadService uploads;
    private final ChunkedUploadService chunkedUploads;
    private final TranscodeService transcode;
    private final VideoThumbnailService thumbnails;
    private final CurrentAccount current;

    public VideoController(VideoAssetService service, VideoUploadService uploads,
                           ChunkedUploadService chunkedUploads,
                           TranscodeService transcode,
                           VideoThumbnailService thumbnails, CurrentAccount current) {
        this.service = service;
        this.uploads = uploads;
        this.chunkedUploads = chunkedUploads;
        this.transcode = transcode;
        this.thumbnails = thumbnails;
        this.current = current;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VideoDto create(@Valid @RequestBody CreateVideoRequest request) {
        return service.create(current.require(), request);
    }

    @GetMapping("/mine")
    public List<VideoDto> mine() {
        return service.listMine(current.require());
    }

    @GetMapping("/{id}")
    public VideoDto get(@PathVariable UUID id) {
        return service.getVisible(current.require(), id);
    }

    /**
     * Permanently deletes an owned video with all engagement, history and
     * stored bytes; owner-or-admin only, strangers get 404.
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        service.delete(current.require(), id);
    }

    /**
     * Queues HLS transcoding (360/720/1080 + thumbnail) for an uploaded
     * original; owner-only and idempotent while a job is active.
     */
    @PostMapping("/{id}/transcode")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public TranscodeJobDto transcode(@PathVariable UUID id) {
        return transcode.enqueue(current.require(), id);
    }

    /** Latest transcode job for the video (owner-or-admin). */
    @GetMapping("/{id}/transcode")
    public TranscodeJobDto transcodeStatus(@PathVariable UUID id) {
        return transcode.latest(current.require(), id);
    }

    /** Playback access (FREE/PLUS tier + rights window); owner-or-admin only. */
    @PutMapping("/{id}/access")
    public VideoDto updateAccess(@PathVariable UUID id,
                                 @Valid @RequestBody UpdateAccessRequest request) {
        return service.updateAccess(current.require(), id, request);
    }

    /** Title/description/category/tags edit; owner-or-admin only. */
    @PutMapping("/{id}/metadata")
    public VideoDto updateMetadata(@PathVariable UUID id,
                                   @Valid @RequestBody UpdateMetadataRequest request) {
        return service.updateMetadata(current.require(), id, request);
    }

    /** Assign/unassign the video to the owner's creator channel. */
    @PutMapping("/{id}/channel")
    public VideoDto assignChannel(@PathVariable UUID id,
                                  @Valid @RequestBody AssignChannelRequest request) {
        return service.assignChannel(current.require(), id, request);
    }

    /** Multipart ingest of the original file; owner-only, validated, checksummed. */
    @PostMapping(value = "/{id}/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VideoDto upload(@PathVariable UUID id, @RequestParam("file") MultipartFile file) {
        return uploads.uploadOriginal(current.require(), id, file);
    }

    /** Open a resumable chunked upload session; owner-only. */
    @PostMapping("/{id}/upload-sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public UploadSessionDto createUploadSession(@PathVariable UUID id,
                                                @Valid @RequestBody CreateUploadSessionRequest request) {
        return chunkedUploads.create(current.require(), id, request);
    }

    /** Resume check: session status + part numbers already received. */
    @GetMapping("/{id}/upload-sessions/{sessionId}")
    public UploadSessionDto uploadSession(@PathVariable UUID id, @PathVariable UUID sessionId) {
        return chunkedUploads.status(current.require(), id, sessionId);
    }

    /** Store one chunk (exact size; re-putting a part replaces it). */
    @PutMapping(value = "/{id}/upload-sessions/{sessionId}/parts/{partNumber}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UploadSessionDto uploadPart(@PathVariable UUID id, @PathVariable UUID sessionId,
                                       @PathVariable int partNumber,
                                       @RequestParam("file") MultipartFile file) {
        return chunkedUploads.putPart(current.require(), id, sessionId, partNumber, file);
    }

    /** Assemble all parts into the original; idempotent once completed. */
    @PostMapping("/{id}/upload-sessions/{sessionId}/complete")
    public VideoDto completeUpload(@PathVariable UUID id, @PathVariable UUID sessionId) {
        return chunkedUploads.complete(current.require(), id, sessionId);
    }

    /** Abort an upload session and delete its parts; idempotent. */
    @DeleteMapping("/{id}/upload-sessions/{sessionId}")
    public UploadSessionDto abortUpload(@PathVariable UUID id, @PathVariable UUID sessionId) {
        return chunkedUploads.abort(current.require(), id, sessionId);
    }

    /**
     * Upload/replace the custom thumbnail (PNG/JPEG/WebP, magic-byte
     * checked); owner-or-admin only. A custom thumbnail is never
     * overwritten by a later transcode run.
     */
    @PutMapping(value = "/{id}/thumbnail", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VideoDto uploadThumbnail(@PathVariable UUID id,
                                    @RequestParam("file") MultipartFile file) {
        return thumbnails.upload(current.require(), id, file);
    }

    /** Remove the thumbnail (custom or generated); idempotent. */
    @DeleteMapping("/{id}/thumbnail")
    public VideoDto deleteThumbnail(@PathVariable UUID id) {
        return thumbnails.delete(current.require(), id);
    }
}
