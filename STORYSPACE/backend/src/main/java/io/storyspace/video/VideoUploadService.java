package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.config.StorageConfig.StorageUnavailableException;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.video.VideoDtos.VideoDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.SequenceInputStream;
import java.util.Map;
import java.util.UUID;

/**
 * Multipart ingest for video originals. Owner-only, validated by declared
 * content type AND magic bytes (a renamed executable does not pass), size
 * capped, checksummed by the storage layer, and recorded on the asset.
 * Storage stays fail-closed until a provider is configured.
 */
@Service
public class VideoUploadService {

    /** Accepted container types mapped to the stored file extension. */
    private static final Map<String, String> ACCEPTED = Map.of(
            "video/mp4", "mp4",
            "video/webm", "webm",
            "video/quicktime", "mov",
            "video/x-matroska", "mkv");

    private final VideoAssetRepository assets;
    private final VideoAssetService videoService;
    private final ObjectStorage storage;
    private final long maxUploadBytes;

    public VideoUploadService(VideoAssetRepository assets, VideoAssetService videoService,
                              ObjectStorage storage,
                              @Value("${app.uploads.max-video-bytes:2147483648}") long maxUploadBytes) {
        this.assets = assets;
        this.videoService = videoService;
        this.storage = storage;
        this.maxUploadBytes = maxUploadBytes;
    }

    public VideoDto uploadOriginal(Account owner, UUID videoId, MultipartFile file) {
        VideoAsset asset = videoService.requireVisible(owner, videoId);
        if (!asset.getOwner().getId().equals(owner.getId())) {
            // Admins can view but not upload into someone else's library.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        if (asset.getStatus() != VideoStatus.UPLOADED || asset.getOriginalObjectKey() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This video already has an original or is past the upload stage.");
        }
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Upload a non-empty video file.");
        }
        if (file.getSize() > maxUploadBytes) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Video exceeds the " + maxUploadBytes + "-byte upload limit.");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().trim().toLowerCase();
        String extension = ACCEPTED.get(contentType);
        if (extension == null) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only MP4, WebM, MOV and MKV uploads are accepted.");
        }

        String key = "videos/" + asset.getId() + "/original." + extension;
        ObjectStorage.StoredObject stored;
        try (InputStream raw = file.getInputStream()) {
            byte[] head = raw.readNBytes(16);
            if (!magicMatches(contentType, head)) {
                throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                        "File contents do not match the declared video type.");
            }
            InputStream content = new SequenceInputStream(new ByteArrayInputStream(head), raw);
            stored = storage.put(key, content, file.getSize(), contentType);
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Upload could not be stored. Please retry.");
        }

        try {
            asset.attachOriginal(stored.key(), contentType, stored.sizeBytes(), stored.sha256Hex());
            assets.save(asset);
        } catch (RuntimeException e) {
            try {
                storage.delete(stored.key());
            } catch (IOException ignored) {
                // Orphaned object is preferable to masking the real failure.
            }
            throw e;
        }
        return videoService.getVisible(owner, asset.getId());
    }

    /** Stored extension for an accepted content type, or null if rejected. */
    static String extensionFor(String contentType) {
        return contentType == null ? null
                : ACCEPTED.get(contentType.trim().toLowerCase());
    }

    /** Container sniffing: ISO-BMFF {@code ftyp} box or EBML header. */
    static boolean magicMatches(String contentType, byte[] head) {
        if (head.length < 8) return false;
        return switch (contentType) {
            case "video/mp4", "video/quicktime" ->
                    head[4] == 'f' && head[5] == 't' && head[6] == 'y' && head[7] == 'p';
            case "video/webm", "video/x-matroska" ->
                    (head[0] & 0xFF) == 0x1A && (head[1] & 0xFF) == 0x45
                            && (head[2] & 0xFF) == 0xDF && (head[3] & 0xFF) == 0xA3;
            default -> false;
        };
    }
}
