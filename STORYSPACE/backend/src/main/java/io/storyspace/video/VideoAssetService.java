package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.engagement.UploadNotifier;
import io.storyspace.storage.ObjectStorage;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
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
    private final JdbcTemplate jdbc;
    private final ObjectStorage storage;

    public VideoAssetService(VideoAssetRepository assets, VideoRenditionRepository renditions,
                             ChannelRepository channels, UploadNotifier uploadNotifier,
                             JdbcTemplate jdbc, ObjectStorage storage) {
        this.assets = assets;
        this.renditions = renditions;
        this.channels = channels;
        this.uploadNotifier = uploadNotifier;
        this.jdbc = jdbc;
        this.storage = storage;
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

    /**
     * Permanently deletes an owned video (owner-or-admin; strangers get the
     * same 404 as a missing video). Every dependent row goes with it —
     * comments/replies/reports, reactions, playlist entries, watch history,
     * view events, QoE, transcode jobs, upload sessions, captions,
     * renditions and VIDEO notifications — so nothing dangles or leaks.
     * Stored bytes (original, thumbnail, HLS manifests + their segments,
     * caption tracks, upload parts) are removed after commit, best-effort:
     * a storage hiccup orphans bytes rather than resurrecting the video.
     */
    @Transactional
    public void delete(Account viewer, UUID id) {
        VideoAsset asset = requireVisible(viewer, id);
        java.util.LinkedHashSet<String> objectKeys = new java.util.LinkedHashSet<>();
        if (asset.getOriginalObjectKey() != null) objectKeys.add(asset.getOriginalObjectKey());
        if (asset.getThumbnailObjectKey() != null) objectKeys.add(asset.getThumbnailObjectKey());
        objectKeys.addAll(jdbc.queryForList(
                "SELECT object_key FROM video_captions WHERE video_asset_id = ?", String.class, id));
        for (String manifestKey : jdbc.queryForList(
                "SELECT manifest_object_key FROM video_renditions "
                        + "WHERE video_asset_id = ? AND manifest_object_key IS NOT NULL",
                String.class, id)) {
            objectKeys.add(manifestKey);
            objectKeys.addAll(segmentKeysOf(manifestKey));
        }
        jdbc.query("SELECT id, total_parts FROM upload_sessions WHERE video_asset_id = ?",
                rs -> {
                    UUID sessionId = rs.getObject(1, UUID.class);
                    int totalParts = rs.getInt(2);
                    for (int part = 1; part <= totalParts; part++) {
                        objectKeys.add("videos/" + id + "/uploads/" + sessionId
                                + "/part-" + String.format("%05d", part));
                    }
                }, id);

        jdbc.update("DELETE FROM playlist_items WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM video_comment_reports WHERE comment_id IN "
                + "(SELECT id FROM video_comments WHERE video_asset_id = ?)", id);
        jdbc.update("DELETE FROM video_comments WHERE parent_comment_id IN "
                + "(SELECT id FROM video_comments WHERE video_asset_id = ?)", id);
        jdbc.update("DELETE FROM video_comments WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM video_reactions WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM video_view_events WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM playback_progress WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM playback_qoe_events WHERE content_type = 'VIDEO' AND content_id = ?", id);
        jdbc.update("DELETE FROM transcode_jobs WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM upload_parts WHERE session_id IN "
                + "(SELECT id FROM upload_sessions WHERE video_asset_id = ?)", id);
        jdbc.update("DELETE FROM upload_sessions WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM video_captions WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM video_renditions WHERE video_asset_id = ?", id);
        jdbc.update("DELETE FROM account_notifications WHERE resource_type = 'VIDEO' AND resource_id = ?", id);
        jdbc.update("DELETE FROM video_assets WHERE id = ?", id);

        if (!objectKeys.isEmpty()
                && TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            for (String key : objectKeys) {
                                try {
                                    storage.delete(key);
                                } catch (Exception ignored) {
                                    // Orphaned bytes over failing deletion.
                                }
                            }
                        }
                    });
        }
    }

    /** Segment keys named by an HLS manifest, resolved beside the manifest. */
    private List<String> segmentKeysOf(String manifestKey) {
        try (var in = storage.get(manifestKey)) {
            String text = new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
            String dir = manifestKey.contains("/")
                    ? manifestKey.substring(0, manifestKey.lastIndexOf('/') + 1) : "";
            List<String> keys = new java.util.ArrayList<>();
            for (String line : text.split("\\R")) {
                String name = line.trim();
                // Only plain sibling segment names; never follow paths/URLs.
                if (!name.isEmpty() && !name.startsWith("#")
                        && name.matches("[A-Za-z0-9._-]+")) {
                    keys.add(dir + name);
                }
            }
            return keys;
        } catch (Exception e) {
            return List.of();
        }
    }

    private VideoDto dto(VideoAsset asset) {
        return VideoDto.from(asset, renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(asset.getId()));
    }
}
