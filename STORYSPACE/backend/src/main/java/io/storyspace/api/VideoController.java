package io.storyspace.api;

import io.storyspace.service.CurrentAccount;
import io.storyspace.video.VideoAssetService;
import io.storyspace.video.VideoDtos.CreateVideoRequest;
import io.storyspace.video.VideoDtos.VideoDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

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
    private final CurrentAccount current;

    public VideoController(VideoAssetService service, CurrentAccount current) {
        this.service = service;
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
}
