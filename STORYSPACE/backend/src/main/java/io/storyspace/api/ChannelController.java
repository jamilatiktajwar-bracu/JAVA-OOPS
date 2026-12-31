package io.storyspace.api;

import io.storyspace.channels.ChannelDtos.ChannelDto;
import io.storyspace.channels.ChannelDtos.ChannelVideoDto;
import io.storyspace.channels.ChannelDtos.CreateChannelRequest;
import io.storyspace.channels.ChannelDtos.PublicChannelDto;
import io.storyspace.channels.ChannelDtos.SubscriptionDto;
import io.storyspace.channels.ChannelDtos.UpdateChannelRequest;
import io.storyspace.channels.ChannelService;
import io.storyspace.service.CurrentAccount;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Creator channels. Create/get/update own channel (authenticated), public
 * channel page + READY/PUBLIC video list (permit-all GET), and idempotent
 * subscribe/unsubscribe (authenticated).
 */
@RestController
@RequestMapping("/api/channels")
public class ChannelController {

    private final ChannelService service;
    private final CurrentAccount current;

    public ChannelController(ChannelService service, CurrentAccount current) {
        this.service = service;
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

    @PutMapping("/mine")
    public ChannelDto updateMine(@Valid @RequestBody UpdateChannelRequest request) {
        return service.updateMine(current.require(), request);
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
