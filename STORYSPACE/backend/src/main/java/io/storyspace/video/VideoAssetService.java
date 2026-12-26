package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.video.VideoDtos.CreateVideoRequest;
import io.storyspace.video.VideoDtos.UpdateAccessRequest;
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

    public VideoAssetService(VideoAssetRepository assets, VideoRenditionRepository renditions) {
        this.assets = assets;
        this.renditions = renditions;
    }

    @Transactional
    public VideoDto create(Account owner, CreateVideoRequest request) {
        VideoAsset asset = assets.save(new VideoAsset(owner, request.title().trim(),
                request.description() == null ? "" : request.description().trim()));
        return dto(asset);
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
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
        return dto(assets.save(asset));
    }

    private VideoDto dto(VideoAsset asset) {
        return VideoDto.from(asset, renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(asset.getId()));
    }
}
