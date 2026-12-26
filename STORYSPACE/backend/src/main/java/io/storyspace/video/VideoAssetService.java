package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.engagement.UploadNotifier;
import io.storyspace.video.VideoDtos.AssignChannelRequest;
import io.storyspace.video.VideoDtos.CreateVideoRequest;
import io.storyspace.video.VideoDtos.UpdateAccessRequest;
import io.storyspace.video.VideoDtos.UpdateMetadataRequest;
import io.storyspace.video.VideoDtos.VideoDto;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

/**
 * Video asset use cases. Visibility is owner-or-admin only until the
 * playback increment defines public/entitled access; nothing here exposes
 * storage keys or makes a non-READY asset playable.
 */
@Service
public class VideoAssetService {

    private final VideoAssetRepository assets;
    private final VideoRenditionRepository renditions;
    private final ChannelRepository channels;
    private final UploadNotifier uploadNotifier;

    public VideoAssetService(VideoAssetRepository assets, VideoRenditionRepository renditions,
                             ChannelRepository channels, UploadNotifier uploadNotifier) {
        this.assets = assets;
        this.renditions = renditions;
        this.channels = channels;
        this.uploadNotifier = uploadNotifier;
    }

    @Transactional
    public VideoDto create(Account owner, CreateVideoRequest request) {
        VideoAsset asset = new VideoAsset(owner, request.title().trim(),
                request.description() == null ? "" : request.description().trim());
        if (request.channelId() != null) {
            asset.assignChannel(requireOwnChannel(owner, request.channelId()));
        }
        if (request.visibility() != null) {
            asset.setVisibility(request.visibility());
        }
        try {
            asset.updateMetadata(request.title(), request.description(),
                    VideoCategory.parse(request.category()), request.tags());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        return dto(assets.save(asset));
    }

    /** Assigns/unassigns an owned video to the owner's own channel. */
    @Transactional
    public VideoDto assignChannel(Account viewer, UUID id, AssignChannelRequest request) {
        VideoAsset asset = requireVisible(viewer, id);
        asset.assignChannel(request.channelId() == null ? null
                : requireOwnChannel(asset.getOwner(), request.channelId()));
        VideoDto result = dto(assets.save(asset));
        uploadNotifier.maybeNotifySubscribers(asset);
        return result;
    }

    private Channel requireOwnChannel(Account owner, UUID channelId) {
        Channel channel = channels.findById(channelId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Channel not found."));
        if (!channel.getOwner().getId().equals(owner.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only upload to your own channel.");
        }
        return channel;
    }

    @Transactional(readOnly = true)
    public List<VideoDto> listMine(Account owner) {
        return assets.findByOwner_IdOrderByCreatedAtDesc(owner.getId()).stream().map(this::dto).toList();
    }

    @Transactional(readOnly = true)
    public VideoDto getVisible(Account viewer, UUID id) {
        return dto(requireVisible(viewer, id));
    }

    /** Owner-or-admin lookup; other users get the same 404 as a missing video. */
    @Transactional(readOnly = true)
    public VideoAsset requireVisible(Account viewer, UUID id) {
        VideoAsset asset = assets.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found."));
        if (!asset.getOwner().getId().equals(viewer.getId()) && !"ADMIN".equals(viewer.getRole())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        return asset;
    }

    /** Sets playback tier + rights window; owner-or-admin only. */
    @Transactional
    public VideoDto updateAccess(Account viewer, UUID id, UpdateAccessRequest request) {
        VideoAsset asset = requireVisible(viewer, id);
        try {
            asset.configureAccess(request.accessTier(), request.rightsStart(), request.rightsEnd());
            if (request.visibility() != null) {
                asset.setVisibility(request.visibility());
            }
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        VideoDto result = dto(assets.save(asset));
        // Publishing a READY channel video notifies subscribers (once).
        uploadNotifier.maybeNotifySubscribers(asset);
        return result;
    }

    /** Title/description/category/tags edit; owner-or-admin only. */
    @Transactional
    public VideoDto updateMetadata(Account viewer, UUID id, UpdateMetadataRequest request) {
        VideoAsset asset = requireVisible(viewer, id);
        try {
            asset.updateMetadata(request.title(), request.description(),
                    VideoCategory.parse(request.category()), request.tags());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        return dto(assets.save(asset));
    }

    private VideoDto dto(VideoAsset asset) {
        return VideoDto.from(asset, renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(asset.getId()));
    }
}
