package io.storyspace.channels;

import io.storyspace.accounts.Account;
import io.storyspace.channels.ChannelDtos.ChannelDto;
import io.storyspace.channels.ChannelDtos.ChannelVideoDto;
import io.storyspace.channels.ChannelDtos.CreateChannelRequest;
import io.storyspace.channels.ChannelDtos.LatestVideoDto;
import io.storyspace.channels.ChannelDtos.PublicChannelDto;
import io.storyspace.channels.ChannelDtos.SubscribedChannelDto;
import io.storyspace.channels.ChannelDtos.SubscriptionDto;
import io.storyspace.channels.ChannelDtos.UpdateChannelRequest;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoStatus;
import io.storyspace.video.VideoVisibility;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

/**
 * Creator channel use cases. One channel per account, unique lowercase
 * handles, public page lists READY + PUBLIC videos only, subscriptions are
 * idempotent. Nothing here exposes storage keys publicly.
 */
@Service
public class ChannelService {

    private final ChannelRepository channels;
    private final ChannelSubscriptionRepository subscriptions;
    private final VideoAssetRepository videos;

    public ChannelService(ChannelRepository channels,
                          ChannelSubscriptionRepository subscriptions,
                          VideoAssetRepository videos) {
        this.channels = channels;
        this.subscriptions = subscriptions;
        this.videos = videos;
    }

    @Transactional
    public ChannelDto create(Account owner, CreateChannelRequest request) {
        if (channels.findByOwner_Id(owner.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "You already have a channel.");
        }
        String handle = normalizeOrBadRequest(request.handle());
        if (channels.existsByHandleIgnoreCase(handle)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Handle is taken.");
        }
        try {
            Channel channel = channels.saveAndFlush(new Channel(owner, handle,
                    request.displayName(), request.bio(), null));
            return ChannelDto.from(channel, 0);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Handle is taken.");
        }
    }

    @Transactional(readOnly = true)
    public ChannelDto mine(Account owner) {
        Channel channel = requireMine(owner);
        return ChannelDto.from(channel, subscriptions.countByChannel_Id(channel.getId()));
    }

    @Transactional
    public ChannelDto updateMine(Account owner, UpdateChannelRequest request) {
        Channel channel = requireMine(owner);
        if (request.handle() != null) {
            String handle = normalizeOrBadRequest(request.handle());
            if (!handle.equals(channel.getHandle())
                    && channels.existsByHandleIgnoreCase(handle)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Handle is taken.");
            }
        }
        try {
            channel.update(request.handle(), request.displayName(), request.bio());
            return ChannelDto.from(channels.saveAndFlush(channel),
                    subscriptions.countByChannel_Id(channel.getId()));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Handle is taken.");
        }
    }

    /**
     * Public channel header by handle; unknown handles are a plain 404.
     * A signed-in viewer (optional, may be null) also gets their own
     * subscribed/ownChannel state; anonymous readers get both false.
     */
    @Transactional(readOnly = true)
    public PublicChannelDto publicChannel(String handle, Account viewer) {
        Channel channel = requireByHandle(handle);
        boolean own = viewer != null
                && channel.getOwner().getId().equals(viewer.getId());
        boolean subscribed = viewer != null && !own && subscriptions
                .existsByChannel_IdAndSubscriber_Id(channel.getId(), viewer.getId());
        return PublicChannelDto.from(channel,
                subscriptions.countByChannel_Id(channel.getId()), subscribed, own);
    }

    /** Public channel videos: READY + PUBLIC only — private/processing never list. */
    @Transactional(readOnly = true)
    public List<ChannelVideoDto> publicVideos(String handle) {
        Channel channel = requireByHandle(handle);
        return videos.findByChannel_IdAndStatusAndVisibilityOrderByCreatedAtDesc(
                        channel.getId(), VideoStatus.READY, VideoVisibility.PUBLIC)
                .stream()
                .map(v -> new ChannelVideoDto(v.getId(), v.getTitle(), v.getDescription(),
                        v.getDurationSeconds(), v.getAccessTier().name(),
                        v.hasThumbnail(), v.getCreatedAt()))
                .toList();
    }

    /**
     * Channels this account follows. Only the caller's own subscriptions
     * are returned (own channel filtered out defensively, though
     * subscribe-own is already rejected). Video counts and the latest
     * video cover READY + PUBLIC + in-rights uploads only — the same
     * visibility/rights rules as discovery — so private, processing and
     * out-of-rights videos never surface. Sorted by freshest public
     * upload first, then most recently subscribed; channels with no
     * public videos sort last.
     */
    @Transactional(readOnly = true)
    public List<SubscribedChannelDto> mySubscriptions(Account viewer) {
        Instant now = Instant.now();
        return subscriptions.findBySubscriber_Id(viewer.getId()).stream()
                .filter(s -> !s.getChannel().getOwner().getId().equals(viewer.getId()))
                .map(s -> {
                    Channel channel = s.getChannel();
                    var publicVideos = videos
                            .findByChannel_IdAndStatusAndVisibilityOrderByCreatedAtDesc(
                                    channel.getId(), VideoStatus.READY, VideoVisibility.PUBLIC)
                            .stream()
                            .filter(v -> v.withinRightsWindow(now))
                            .toList();
                    LatestVideoDto latest = publicVideos.isEmpty() ? null
                            : new LatestVideoDto(publicVideos.get(0).getId(),
                                    publicVideos.get(0).getTitle(),
                                    publicVideos.get(0).getCreatedAt());
                    return new SubscribedChannelDto(channel.getHandle(),
                            channel.getDisplayName(), channel.getBio(),
                            channel.hasServableAvatar(), channel.avatarUrl(),
                            subscriptions.countByChannel_Id(channel.getId()),
                            publicVideos.size(), latest, s.getCreatedAt());
                })
                .sorted(Comparator
                        .comparing((SubscribedChannelDto d) -> d.latestVideo() == null
                                ? null : d.latestVideo().createdAt(),
                                Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(SubscribedChannelDto::subscribedAt,
                                Comparator.reverseOrder()))
                .toList();
    }

    /** Idempotent subscribe; subscribing to your own channel is rejected. */
    @Transactional
    public SubscriptionDto subscribe(Account viewer, String handle) {
        Channel channel = requireByHandle(handle);
        if (channel.getOwner().getId().equals(viewer.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "You cannot subscribe to your own channel.");
        }
        if (!subscriptions.existsByChannel_IdAndSubscriber_Id(channel.getId(), viewer.getId())) {
            try {
                subscriptions.saveAndFlush(new ChannelSubscription(channel, viewer));
            } catch (DataIntegrityViolationException ignored) {
                // Concurrent duplicate subscribe: already subscribed, still success.
            }
        }
        return new SubscriptionDto(channel.getHandle(), true,
                subscriptions.countByChannel_Id(channel.getId()));
    }

    /** Idempotent unsubscribe; not being subscribed is still success. */
    @Transactional
    public SubscriptionDto unsubscribe(Account viewer, String handle) {
        Channel channel = requireByHandle(handle);
        subscriptions.deleteByChannel_IdAndSubscriber_Id(channel.getId(), viewer.getId());
        return new SubscriptionDto(channel.getHandle(), false,
                subscriptions.countByChannel_Id(channel.getId()));
    }

    /** Owner lookup for video assignment; other accounts' channels are forbidden. */
    @Transactional(readOnly = true)
    public Channel requireOwned(Account owner, java.util.UUID channelId) {
        Channel channel = channels.findById(channelId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Channel not found."));
        if (!channel.getOwner().getId().equals(owner.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only upload to your own channel.");
        }
        return channel;
    }

    private Channel requireMine(Account owner) {
        return channels.findByOwner_Id(owner.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "You do not have a channel yet."));
    }

    private Channel requireByHandle(String handle) {
        return channels.findByHandleIgnoreCase(handle == null ? "" : handle.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Channel not found."));
    }

    private String normalizeOrBadRequest(String handle) {
        try {
            return Channel.normalizeHandle(handle);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }
}
