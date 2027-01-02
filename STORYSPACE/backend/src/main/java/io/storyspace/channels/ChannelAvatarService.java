package io.storyspace.channels;

import io.storyspace.accounts.Account;
import io.storyspace.channels.ChannelDtos.ChannelDto;
import io.storyspace.config.StorageConfig.StorageUnavailableException;
import io.storyspace.storage.ObjectStorage;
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
import java.util.HexFormat;
import java.util.Map;

/**
 * Channel avatar upload/serving. Owners upload a small image (PNG, JPEG or
 * WebP, magic-byte verified so a renamed executable does not pass); bytes go
 * to object storage under a content-addressed key
 * ({@code channels/{channelId}/avatar-{sha256-prefix}.{ext}}) that is never
 * exposed to clients. The public avatar route streams the stored bytes by
 * handle. Storage stays fail-closed: with no provider configured uploads
 * honestly return 503. Clients can no longer point a channel at an arbitrary
 * storage key — only avatars uploaded through here are servable.
 */
@Service
public class ChannelAvatarService {

    /** Accepted image types mapped to the stored file extension. */
    private static final Map<String, String> ACCEPTED = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp");

    private final ChannelRepository channels;
    private final ChannelSubscriptionRepository subscriptions;
    private final ObjectStorage storage;
    private final long maxAvatarBytes;

    public ChannelAvatarService(ChannelRepository channels,
                                ChannelSubscriptionRepository subscriptions,
                                ObjectStorage storage,
                                @Value("${app.uploads.max-avatar-bytes:2097152}")
                                long maxAvatarBytes) {
        this.channels = channels;
        this.subscriptions = subscriptions;
        this.storage = storage;
        this.maxAvatarBytes = maxAvatarBytes;
    }

    /** A servable avatar image plus its strong ETag (the content hash). */
    public record AvatarImage(byte[] bytes, String contentType, String etag) {
    }

    @Transactional
    public ChannelDto uploadMine(Account owner, MultipartFile file) {
        Channel channel = requireMine(owner);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Upload a non-empty image file.");
        }
        if (file.getSize() > maxAvatarBytes) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Avatar exceeds the " + maxAvatarBytes + "-byte upload limit.");
        }
        String contentType = file.getContentType() == null ? ""
                : file.getContentType().trim().toLowerCase();
        String extension = ACCEPTED.get(contentType);
        if (extension == null) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only PNG, JPEG and WebP avatars are accepted.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Avatar could not be read. Please retry.");
        }
        if (!magicMatches(contentType, bytes)) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "File contents do not match the declared image type.");
        }
        String sha256 = sha256Hex(bytes);
        String key = "channels/" + channel.getId() + "/avatar-"
                + sha256.substring(0, 16) + "." + extension;
        String previousKey = channel.getAvatarObjectKey();
        try {
            storage.put(key, new ByteArrayInputStream(bytes), bytes.length, contentType);
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Avatar could not be stored. Please retry.");
        }
        try {
            channel.setAvatar(key, contentType, sha256);
            channels.saveAndFlush(channel);
        } catch (RuntimeException e) {
            if (!key.equals(previousKey)) {
                deleteQuietly(key);
            }
            throw e;
        }
        if (previousKey != null && !previousKey.equals(key)) {
            deleteQuietly(previousKey);
        }
        return ChannelDto.from(channel, subscriptions.countByChannel_Id(channel.getId()));
    }

    /** Idempotent: removing an avatar that is not set is still success. */
    @Transactional
    public ChannelDto deleteMine(Account owner) {
        Channel channel = requireMine(owner);
        String previousKey = channel.getAvatarObjectKey();
        channel.clearAvatar();
        channels.saveAndFlush(channel);
        if (previousKey != null) {
            deleteQuietly(previousKey);
        }
        return ChannelDto.from(channel, subscriptions.countByChannel_Id(channel.getId()));
    }

    /**
     * Public avatar bytes by handle. Channels without an uploaded avatar,
     * unknown handles and missing objects are all a plain 404; the storage
     * key itself never leaves the server.
     */
    @Transactional(readOnly = true)
    public AvatarImage publicAvatar(String handle) {
        Channel channel = channels
                .findByHandleIgnoreCase(handle == null ? "" : handle.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Channel not found."));
        if (!channel.hasServableAvatar()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "This channel has no avatar.");
        }
        try (InputStream in = storage.get(channel.getAvatarObjectKey())) {
            return new AvatarImage(in.readAllBytes(), channel.getAvatarContentType(),
                    "\"" + channel.getAvatarSha256() + "\"");
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "This channel has no avatar.");
        }
    }

    private Channel requireMine(Account owner) {
        return channels.findByOwner_Id(owner.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "You do not have a channel yet."));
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

    /** Image sniffing: PNG signature, JPEG SOI, or RIFF/WEBP header. */
    public static boolean magicMatches(String contentType, byte[] head) {
        return switch (contentType) {
            case "image/png" -> head.length >= 8
                    && (head[0] & 0xFF) == 0x89 && head[1] == 'P'
                    && head[2] == 'N' && head[3] == 'G'
                    && head[4] == 0x0D && head[5] == 0x0A
                    && head[6] == 0x1A && head[7] == 0x0A;
            case "image/jpeg" -> head.length >= 3
                    && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8
                    && (head[2] & 0xFF) == 0xFF;
            case "image/webp" -> head.length >= 12
                    && head[0] == 'R' && head[1] == 'I' && head[2] == 'F'
                    && head[3] == 'F' && head[8] == 'W' && head[9] == 'E'
                    && head[10] == 'B' && head[11] == 'P';
            default -> false;
        };
    }
}
