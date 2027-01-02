package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.channels.ChannelAvatarService;
import io.storyspace.config.StorageConfig.StorageUnavailableException;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.video.VideoDtos.VideoDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

/**
 * Video thumbnails: the image every card shows. The transcoding pipeline
 * generates one (JPEG) when a video becomes READY; creators can replace it
 * with their own upload (PNG, JPEG or WebP, magic-byte verified so a
 * renamed executable does not pass), stored under a content-addressed key
 * ({@code videos/{id}/thumbnail-{sha256-prefix}.{ext}}) that is never
 * exposed to clients. A custom thumbnail is never overwritten by a later
 * transcode run. Serving is public only for READY + PUBLIC videos inside
 * their rights window; the owner (or an admin) can always fetch their own
 * thumbnail, everyone else gets the same 404 as a missing video. Storage
 * stays fail-closed: with no provider configured uploads honestly return
 * 503.
 */
@Service
public class VideoThumbnailService {

    /** Accepted image types mapped to the stored file extension. */
    private static final Map<String, String> ACCEPTED = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp");

    private final VideoAssetRepository assets;
    private final VideoRenditionRepository renditions;
    private final ObjectStorage storage;
    private final long maxThumbnailBytes;

    public VideoThumbnailService(VideoAssetRepository assets,
                                 VideoRenditionRepository renditions,
                                 ObjectStorage storage,
                                 @Value("${app.uploads.max-thumbnail-bytes:2097152}")
                                 long maxThumbnailBytes) {
        this.assets = assets;
        this.renditions = renditions;
        this.storage = storage;
        this.maxThumbnailBytes = maxThumbnailBytes;
    }

    /**
     * A servable thumbnail plus its strong ETag (the content hash).
     * {@code publicCache} is true only when anyone may fetch it, so private
     * owner previews are never stored by shared caches.
     */
    public record ThumbnailImage(byte[] bytes, String contentType, String etag,
                                 boolean publicCache) {
    }

    /** Upload/replace the custom thumbnail; owner-or-admin only. */
    @Transactional
    public VideoDto upload(Account viewer, UUID id, MultipartFile file) {
        VideoAsset asset = requireVisible(viewer, id);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Upload a non-empty image file.");
        }
        if (file.getSize() > maxThumbnailBytes) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Thumbnail exceeds the " + maxThumbnailBytes + "-byte upload limit.");
        }
        String contentType = file.getContentType() == null ? ""
                : file.getContentType().trim().toLowerCase();
        String extension = ACCEPTED.get(contentType);
        if (extension == null) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only PNG, JPEG and WebP thumbnails are accepted.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Thumbnail could not be read. Please retry.");
        }
        if (!ChannelAvatarService.magicMatches(contentType, bytes)) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "File contents do not match the declared image type.");
        }
        String sha256 = sha256Hex(bytes);
        String key = "videos/" + asset.getId() + "/thumbnail-"
                + sha256.substring(0, 16) + "." + extension;
        String previousKey = asset.getThumbnailObjectKey();
        try {
            storage.put(key, new ByteArrayInputStream(bytes), bytes.length, contentType);
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Thumbnail could not be stored. Please retry.");
        }
        try {
            asset.setCustomThumbnail(key, contentType, sha256);
            assets.saveAndFlush(asset);
        } catch (RuntimeException e) {
            if (!key.equals(previousKey)) {
                deleteQuietly(key);
            }
            throw e;
        }
        if (previousKey != null && !previousKey.equals(key)) {
            deleteQuietly(previousKey);
        }
        return dto(asset);
    }

    /** Idempotent: removing a thumbnail that is not set is still success. */
    @Transactional
    public VideoDto delete(Account viewer, UUID id) {
        VideoAsset asset = requireVisible(viewer, id);
        String previousKey = asset.getThumbnailObjectKey();
        asset.clearThumbnail();
        assets.saveAndFlush(asset);
        if (previousKey != null) {
            deleteQuietly(previousKey);
        }
        return dto(asset);
    }

    /**
     * Thumbnail bytes for a video. Public for READY + PUBLIC in-rights
     * videos; the owner/admin may fetch any of theirs. Missing video,
     * missing thumbnail, missing object and not-yours private videos are
     * all a plain 404; the storage key never leaves the server.
     */
    @Transactional(readOnly = true)
    public ThumbnailImage thumbnail(UUID id, Account viewer) {
        VideoAsset asset = assets.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Video not found."));
        boolean publicServable = asset.getStatus() == VideoStatus.READY
                && asset.getVisibility() == VideoVisibility.PUBLIC
                && asset.withinRightsWindow(Instant.now());
        boolean own = viewer != null
                && (asset.getOwner().getId().equals(viewer.getId())
                || "ADMIN".equals(viewer.getRole()));
        if (!publicServable && !own) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        if (!asset.hasThumbnail()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "This video has no thumbnail.");
        }
        try (InputStream in = storage.get(asset.getThumbnailObjectKey())) {
            byte[] bytes = in.readAllBytes();
            String etag = asset.getThumbnailSha256() != null
                    ? "\"" + asset.getThumbnailSha256() + "\""
                    : "\"" + sha256Hex(bytes) + "\"";
            return new ThumbnailImage(bytes, asset.getThumbnailContentType(), etag,
                    publicServable);
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "This video has no thumbnail.");
        }
    }

    private VideoAsset requireVisible(Account viewer, UUID id) {
        VideoAsset asset = assets.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Video not found."));
        if (!asset.getOwner().getId().equals(viewer.getId())
                && !"ADMIN".equals(viewer.getRole())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        return asset;
    }

    private VideoDto dto(VideoAsset asset) {
        return VideoDto.from(asset,
                renditions.findByVideoAsset_IdOrderByBitrateKbpsAsc(asset.getId()));
    }

    private void deleteQuietly(String key) {
        try {
            storage.delete(key);
        } catch (IOException | RuntimeException ignored) {
            // Orphaned object is preferable to failing the request.
        }
    }

    private static String sha256Hex(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
