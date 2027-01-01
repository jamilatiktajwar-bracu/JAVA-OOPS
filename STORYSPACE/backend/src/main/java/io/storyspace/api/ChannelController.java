package io.storyspace.api;

import io.storyspace.channels.ChannelDtos.ChannelDto;
import io.storyspace.channels.ChannelDtos.ChannelVideoDto;
import io.storyspace.channels.ChannelDtos.CreateChannelRequest;
import io.storyspace.channels.ChannelDtos.PublicChannelDto;
import io.storyspace.channels.ChannelDtos.SubscribedChannelDto;
import io.storyspace.channels.ChannelDtos.SubscriptionDto;
import io.storyspace.channels.ChannelDtos.UpdateChannelRequest;
import io.storyspace.channels.ChannelAvatarService;
import io.storyspace.channels.ChannelService;
import io.storyspace.service.CurrentAccount;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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
import java.util.concurrent.TimeUnit;

/**
 * Creator channels. Create/get/update own channel (authenticated), public
 * channel page + READY/PUBLIC video list + avatar image (permit-all GET),
 * avatar upload/remove for the owner, and idempotent subscribe/unsubscribe
 * (authenticated).
 */
@RestController
@RequestMapping("/api/channels")
public class ChannelController {

    private final ChannelService service;
    private final ChannelAvatarService avatars;
    private final CurrentAccount current;

    public ChannelController(ChannelService service, ChannelAvatarService avatars,
                             CurrentAccount current) {
        this.service = service;
        this.avatars = avatars;
        this.current = current;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ChannelDto create(@Valid @RequestBody CreateChannelRequest request) {
        return service.create(current.require(), request);
    }

    @GetMapping("/mine")
    public ChannelDto mine() {
        return service.mine(current.require());
    }

    /**
     * Channels the signed-in account follows, freshest public upload
     * first. Literal segment ("mine" is a reserved handle), so it can
     * never collide with /{handle}; anonymous callers get 401/403.
     */
    @GetMapping("/mine/subscriptions")
    public List<SubscribedChannelDto> mySubscriptions() {
        return service.mySubscriptions(current.require());
    }

    @PutMapping("/mine")
    public ChannelDto updateMine(@Valid @RequestBody UpdateChannelRequest request) {
        return service.updateMine(current.require(), request);
    }

    /** Upload/replace own channel avatar (PNG/JPEG/WebP, magic-byte checked). */
    @PutMapping(value = "/mine/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ChannelDto uploadAvatar(@RequestParam("file") MultipartFile file) {
        return avatars.uploadMine(current.require(), file);
    }

    /** Remove own channel avatar; idempotent. */
    @DeleteMapping("/mine/avatar")
    public ChannelDto deleteAvatar() {
        return avatars.deleteMine(current.require());
    }

    /**
     * Public avatar image by handle. Strong ETag (content hash) with
     * If-None-Match revalidation; nosniff so stored bytes render only as the
     * declared image type.
     */
    @GetMapping("/{handle}/avatar")
    public ResponseEntity<byte[]> publicAvatar(@PathVariable String handle,
                                               HttpServletRequest request) {
        ChannelAvatarService.AvatarImage image = avatars.publicAvatar(handle);
        CacheControl cache = CacheControl.maxAge(5, TimeUnit.MINUTES).cachePublic();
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

    @GetMapping("/{handle}")
    public PublicChannelDto publicChannel(@PathVariable String handle) {
        // Permit-all, but a presented token personalizes subscribed state.
        return service.publicChannel(handle, current.optional());
    }

    @GetMapping("/{handle}/videos")
    public List<ChannelVideoDto> publicVideos(@PathVariable String handle) {
        return service.publicVideos(handle);
    }

    @PostMapping("/{handle}/subscribe")
    public SubscriptionDto subscribe(@PathVariable String handle) {
        return service.subscribe(current.require(), handle);
    }

    @DeleteMapping("/{handle}/subscribe")
    public SubscriptionDto unsubscribe(@PathVariable String handle) {
        return service.unsubscribe(current.require(), handle);
    }
}
