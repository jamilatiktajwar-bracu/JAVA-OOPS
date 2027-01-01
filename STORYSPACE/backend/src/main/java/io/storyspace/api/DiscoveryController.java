package io.storyspace.api;

import io.storyspace.discovery.DiscoveryDtos.CategoryCountDto;
import io.storyspace.discovery.DiscoveryDtos.PublicVideoDto;
import io.storyspace.discovery.DiscoveryDtos.TagCountDto;
import io.storyspace.discovery.DiscoveryDtos.VideoPageDto;
import io.storyspace.discovery.DiscoveryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Public discovery over creator videos: ranked search, category/tag/channel
 * filters, sorting and pagination. Permit-all GET; only READY + PUBLIC
 * videos inside their rights window ever appear.
 */
@RestController
@RequestMapping("/api/discover")
public class DiscoveryController {

    private final DiscoveryService discovery;

    public DiscoveryController(DiscoveryService discovery) {
        this.discovery = discovery;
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
