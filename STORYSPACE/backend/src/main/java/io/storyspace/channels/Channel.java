package io.storyspace.channels;

import io.storyspace.accounts.Account;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * A creator channel: the public home for an account's videos. One channel
 * per account in this increment; the handle is the unique public address
 * (stored lowercase) used by the channel page API.
 */
@Entity
@Table(name = "channels")
public class Channel {

    public static final Pattern HANDLE_PATTERN =
            Pattern.compile("^[a-z0-9][a-z0-9._-]{2,29}$");

    /** Handles that would collide with routes or impersonate the platform. */
    private static final Set<String> RESERVED_HANDLES = Set.of(
            "admin", "api", "storyspace", "support", "help", "mine", "official",
            "moderator", "system", "root", "login", "register", "settings");

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "owner_id", nullable = false, unique = true)
    private Account owner;

    @Column(nullable = false, unique = true, length = 30)
    private String handle;

    @Column(name = "display_name", nullable = false, length = 80)
    private String displayName;

    @Column(nullable = false, length = 1000)
    private String bio = "";

    /** Storage key of the avatar image; null until the creator uploads one. */
    @Column(name = "avatar_object_key", length = 512)
    private String avatarObjectKey;

    /** Content type of the uploaded avatar; null until one is uploaded. */
    @Column(name = "avatar_content_type", length = 64)
    private String avatarContentType;

    /** SHA-256 hex of the uploaded avatar bytes; doubles as its ETag. */
    @Column(name = "avatar_sha256", length = 64)
    private String avatarSha256;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    private long version;

    protected Channel() {
    }

    public Channel(Account owner, String handle, String displayName, String bio,
                   String avatarObjectKey) {
        this.owner = owner;
        this.handle = normalizeHandle(handle);
        this.displayName = requireDisplayName(displayName);
        this.bio = bio == null ? "" : bio.trim();
        this.avatarObjectKey = blankToNull(avatarObjectKey);
    }

    /** Normalizes and validates a handle; throws IllegalArgumentException if invalid. */
    public static String normalizeHandle(String raw) {
        if (raw == null) throw new IllegalArgumentException("handle is required");
        String handle = raw.trim().toLowerCase();
        if (!HANDLE_PATTERN.matcher(handle).matches()) {
            throw new IllegalArgumentException(
                    "handle must be 3-30 characters of lowercase letters, digits, '.', '_' or '-', starting with a letter or digit");
        }
        if (handle.contains("..")) {
            throw new IllegalArgumentException("handle must not contain consecutive dots");
        }
        if (RESERVED_HANDLES.contains(handle)) {
            throw new IllegalArgumentException("handle is reserved");
        }
        return handle;
    }

    public void update(String handle, String displayName, String bio) {
        if (handle != null) this.handle = normalizeHandle(handle);
        if (displayName != null) this.displayName = requireDisplayName(displayName);
        if (bio != null) this.bio = bio.trim();
        updatedAt = Instant.now();
    }

    /** Records an avatar uploaded through the avatar endpoint. */
    public void setAvatar(String objectKey, String contentType, String sha256) {
        this.avatarObjectKey = objectKey;
        this.avatarContentType = contentType;
        this.avatarSha256 = sha256;
        updatedAt = Instant.now();
    }

    public void clearAvatar() {
        this.avatarObjectKey = null;
        this.avatarContentType = null;
        this.avatarSha256 = null;
        updatedAt = Instant.now();
    }

    /**
     * True only for avatars uploaded through the avatar endpoint, whose
     * content-addressed key lives under this channel's own prefix. Legacy or
     * client-supplied keys are never served.
     */
    public boolean hasServableAvatar() {
        return avatarObjectKey != null && avatarContentType != null
                && avatarSha256 != null && id != null
                && avatarObjectKey.startsWith("channels/" + id + "/avatar-");
    }

    /** Public avatar path for DTOs, or null when no avatar is servable. */
    public String avatarUrl() {
        return hasServableAvatar() ? "/api/channels/" + handle + "/avatar" : null;
    }

    private static String requireDisplayName(String displayName) {
        if (displayName == null || displayName.isBlank()) {
            throw new IllegalArgumentException("displayName is required");
        }
        return displayName.trim();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public UUID getId() { return id; }
    public Account getOwner() { return owner; }
    public String getHandle() { return handle; }
    public String getDisplayName() { return displayName; }
    public String getBio() { return bio; }
    public String getAvatarObjectKey() { return avatarObjectKey; }
    public String getAvatarContentType() { return avatarContentType; }
    public String getAvatarSha256() { return avatarSha256; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
