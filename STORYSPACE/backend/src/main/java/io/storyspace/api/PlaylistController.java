package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.engagement.EngagementDtos.AddPlaylistItemRequest;
import io.storyspace.engagement.EngagementDtos.PlaylistDetailDto;
import io.storyspace.engagement.EngagementDtos.PlaylistDto;
import io.storyspace.engagement.EngagementDtos.PlaylistRequest;
import io.storyspace.engagement.EngagementDtos.ReorderPlaylistRequest;
import io.storyspace.engagement.EngagementService;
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
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

/**
 * Playlists + watch-later. Everything is owner-scoped except reading a
 * PUBLIC playlist; watch-later is always private. Item lists never leak
 * videos that became private/unready/out-of-rights to non-owners.
 */
@RestController
@RequestMapping("/api/playlists")
public class PlaylistController {

    private final EngagementService engagement;
    private final CurrentAccount current;

    public PlaylistController(EngagementService engagement, CurrentAccount current) {
        this.engagement = engagement;
        this.current = current;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PlaylistDto create(@Valid @RequestBody PlaylistRequest request) {
        return engagement.createPlaylist(current.require(), request);
    }

    @GetMapping("/mine")
    public List<PlaylistDto> mine() {
        return engagement.myPlaylists(current.require());
    }

    @GetMapping("/watch-later")
    public PlaylistDetailDto watchLater() {
        return engagement.watchLater(current.require());
    }

    @PostMapping("/watch-later/items")
    public PlaylistDetailDto addToWatchLater(
            @Valid @RequestBody AddPlaylistItemRequest request) {
        return engagement.addToWatchLater(current.require(), request.videoId());
    }

    @DeleteMapping("/watch-later/items/{videoId}")
    public PlaylistDetailDto removeFromWatchLater(@PathVariable UUID videoId) {
        return engagement.removeFromWatchLater(current.require(), videoId);
    }

    @GetMapping("/{id}")
    public PlaylistDetailDto detail(@PathVariable UUID id) {
        return engagement.playlistDetail(optionalViewer(), id);
    }

    @PutMapping("/{id}")
    public PlaylistDto update(@PathVariable UUID id,
                              @Valid @RequestBody PlaylistRequest request) {
        return engagement.updatePlaylist(current.require(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        engagement.deletePlaylist(current.require(), id);
    }

    @PostMapping("/{id}/items")
    public PlaylistDetailDto addItem(@PathVariable UUID id,
                                     @Valid @RequestBody AddPlaylistItemRequest request) {
        return engagement.addItem(current.require(), id, request.videoId());
    }

    @DeleteMapping("/{id}/items/{videoId}")
    public PlaylistDetailDto removeItem(@PathVariable UUID id, @PathVariable UUID videoId) {
        return engagement.removeItem(current.require(), id, videoId);
    }

    @PutMapping("/{id}/items/order")
    public PlaylistDetailDto reorder(@PathVariable UUID id,
                                     @Valid @RequestBody ReorderPlaylistRequest request) {
        return engagement.reorder(current.require(), id, request.videoIds());
    }

    private Account optionalViewer() {
        try {
            return current.require();
        } catch (ResponseStatusException e) {
            return null;
        }
    }
}
