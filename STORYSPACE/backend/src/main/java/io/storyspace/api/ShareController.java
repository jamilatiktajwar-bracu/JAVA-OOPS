package io.storyspace.api;

import io.storyspace.share.ShareCardService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.UUID;

/**
 * Public SEO/share surface (roadmap #21): Open Graph + Twitter card pages
 * for public videos/channels, dynamic sitemap and robots.txt. Read-only
 * and permit-all in SecurityConfig; the service 404s anything that is not
 * on the public surface, so no private title can be shared into view.
 */
@RestController
public class ShareController {

    private static final CacheControl PUBLIC_CACHE =
            CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic();

    private final ShareCardService share;

    public ShareController(ShareCardService share) {
        this.share = share;
    }

    @GetMapping(value = "/share/videos/{id}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> videoCard(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE)
                .contentType(MediaType.TEXT_HTML)
                .body(share.videoCard(id));
    }

    @GetMapping(value = "/share/channels/{handle}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> channelCard(@PathVariable String handle) {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE)
                .contentType(MediaType.TEXT_HTML)
                .body(share.channelCard(handle));
    }

    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<String> sitemap() {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE)
                .contentType(MediaType.APPLICATION_XML)
                .body(share.sitemap());
    }

    @GetMapping(value = "/robots.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> robots() {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE)
                .contentType(MediaType.TEXT_PLAIN)
                .body(share.robots());
    }
}
