package io.storyspace.api;

import io.storyspace.discovery.DiscoveryDtos.CategoryCountDto;
import io.storyspace.discovery.DiscoveryDtos.PublicVideoDto;
import io.storyspace.discovery.DiscoveryDtos.TagCountDto;
import io.storyspace.discovery.DiscoveryDtos.VideoPageDto;
import io.storyspace.discovery.DiscoveryService;
import io.storyspace.service.CurrentAccount;
import io.storyspace.video.VideoThumbnailService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Public discovery over creator videos: ranked search, category/tag/channel
 * filters, sorting and pagination. Permit-all GET; only READY + PUBLIC
 * videos inside their rights window ever appear.
 */
@RestController
@RequestMapping("/api/discover")
public class DiscoveryController {

    private final DiscoveryService discovery;
    private final VideoThumbnailService thumbnails;
    private final CurrentAccount current;

    public DiscoveryController(DiscoveryService discovery,
                               VideoThumbnailService thumbnails,
                               CurrentAccount current) {
        this.discovery = discovery;
        this.thumbnails = thumbnails;
        this.current = current;
    }

    @GetMapping("/videos")
    public VideoPageDto videos(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String channel,
            @RequestParam(required = false) String accessTier,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return discovery.search(q, category, tag, channel, accessTier, sort, page, size);
    }

    @GetMapping("/videos/{id}")
    public PublicVideoDto video(@PathVariable UUID id) {
        return discovery.publicVideo(id);
    }

    /**
     * Thumbnail image for a video card. Public for READY + PUBLIC in-rights
     * videos; the owner/admin may fetch their own (private cache, never
     * shared). Strong ETag (content hash) with If-None-Match revalidation;
     * nosniff so stored bytes render only as the declared image type.
     */
    @GetMapping("/videos/{id}/thumbnail")
    public ResponseEntity<byte[]> thumbnail(@PathVariable UUID id,
                                            HttpServletRequest request) {
        VideoThumbnailService.ThumbnailImage image =
                thumbnails.thumbnail(id, current.optional());
        CacheControl cache = image.publicCache()
                ? CacheControl.maxAge(5, TimeUnit.MINUTES).cachePublic()
                : CacheControl.noStore().cachePrivate();
        if (image.etag().equals(request.getHeader(HttpHeaders.IF_NONE_MATCH))) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                    .eTag(image.etag()).cacheControl(cache).build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.contentType()))
                .eTag(image.etag())
                .cacheControl(cache)
                .header("X-Content-Type-Options", "nosniff")
                .body(image.bytes());
    }

    @GetMapping("/categories")
    public List<CategoryCountDto> categories() {
        return discovery.categories();
    }

    @GetMapping("/tags")
    public List<TagCountDto> tags(
            @RequestParam(defaultValue = "30") int limit) {
        return discovery.tags(limit);
    }
}
