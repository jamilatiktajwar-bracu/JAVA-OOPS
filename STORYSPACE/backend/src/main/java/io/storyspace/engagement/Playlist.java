package io.storyspace.engagement;

import io.storyspace.accounts.Account;
import io.storyspace.video.VideoVisibility;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

/**
 * A user playlist. PRIVATE by default (fail-closed); the watch-later list is
 * a system playlist, always private and not deletable/renamable.
 */
@Entity
@Table(name = "playlists")
public class Playlist {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private Account owner;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 500)
    private String description = "";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VideoVisibility visibility = VideoVisibility.PRIVATE;

    @Column(name = "watch_later", nullable = false)
    private boolean watchLater;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    private long version;

    protected Playlist() {
    }

    public Playlist(Account owner, String name, String description,
                    VideoVisibility visibility, boolean watchLater) {
        this.owner = owner;
        this.watchLater = watchLater;
        update(name, description, watchLater ? VideoVisibility.PRIVATE : visibility);
    }

    public void update(String name, String description, VideoVisibility visibility) {
        String cleanName = name == null ? "" : name.trim();
        if (cleanName.isEmpty() || cleanName.length() > 100) {
            throw new IllegalArgumentException("playlist name must contain 1-100 characters");
        }
        if (description != null && description.trim().length() > 500) {
            throw new IllegalArgumentException("playlist description must contain at most 500 characters");
        }
        this.name = cleanName;
        this.description = description == null ? "" : description.trim();
        this.visibility = watchLater ? VideoVisibility.PRIVATE
                : (visibility == null ? VideoVisibility.PRIVATE : visibility);
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public Account getOwner() { return owner; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public VideoVisibility getVisibility() { return visibility; }
    public boolean isWatchLater() { return watchLater; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
