package io.storyspace.api;

import io.storyspace.service.CurrentAccount;
import io.storyspace.video.VideoCaptionService;
import io.storyspace.video.VideoCaptionService.CaptionDto;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Creator caption tracks. Upload/delete are owner-only (authenticated);
 * list + track bytes are permit-all GETs whose service 404s anything
 * that is not READY+PUBLIC+in-rights unless the presented token belongs
 * to the owner/admin, so private titles never leak their captions.
 */
@RestController
@RequestMapping("/api/videos/{videoId}/captions")
public class VideoCaptionController {

    private final VideoCaptionService captions;
    private final CurrentAccount current;

    public VideoCaptionController(VideoCaptionService captions, CurrentAccount current) {
        this.captions = captions;
        this.current = current;
    }

    /** Upload or replace the WebVTT track for one language. */
    @PutMapping(value = "/{language}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CaptionDto upload(@PathVariable UUID videoId,
                             @PathVariable String language,
                             @RequestParam(value = "label", required = false) String label,
                             @RequestParam("file") MultipartFile file) {
        return captions.upload(current.require(), videoId, language, label, file);
    }

    /** Remove one language track; idempotent. */
    @DeleteMapping("/{language}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID videoId, @PathVariable String language) {
        captions.delete(current.require(), videoId, language);
    }

    @GetMapping
    public List<CaptionDto> list(@PathVariable UUID videoId) {
        return captions.list(current.optional(), videoId);
    }

    /**
     * The WebVTT bytes for one language, with a strong ETag. Private
     * cache only: a track can stop being public when visibility or the
     * rights window changes, so shared caches must never keep it.
     */
    @GetMapping("/{language}")
    public ResponseEntity<byte[]> track(@PathVariable UUID videoId,
                                        @PathVariable String language,
                                        HttpServletRequest request) {
        VideoCaptionService.CaptionTrack track =
                captions.serve(current.optional(), videoId, language);
        CacheControl cache = CacheControl.maxAge(5, TimeUnit.MINUTES).cachePrivate();
        if (track.etag().equals(request.getHeader(HttpHeaders.IF_NONE_MATCH))) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                    .eTag(track.etag()).cacheControl(cache).build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/vtt; charset=utf-8"))
                .eTag(track.etag())
                .cacheControl(cache)
                .header("X-Content-Type-Options", "nosniff")
                .body(track.bytes());
    }
}
