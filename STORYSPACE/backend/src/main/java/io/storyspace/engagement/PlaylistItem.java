package io.storyspace.engagement;

import io.storyspace.video.VideoAsset;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;
import java.util.UUID;

/** One video in one playlist, ordered by position; unique per pair. */
@Entity
@Table(name = "playlist_items",
        uniqueConstraints = @UniqueConstraint(columnNames = {"playlist_id", "video_asset_id"}))
public class PlaylistItem {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "playlist_id", nullable = false)
    private Playlist playlist;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset video;

    @Column(nullable = false)
    private int position;

    @Column(name = "added_at", nullable = false)
    private Instant addedAt = Instant.now();

    protected PlaylistItem() {
    }

    public PlaylistItem(Playlist playlist, VideoAsset video, int position) {
        this.playlist = playlist;
        this.video = video;
        this.position = position;
    }

    public void moveTo(int position) {
        this.position = position;
    }

    public UUID getId() { return id; }
    public Playlist getPlaylist() { return playlist; }
    public VideoAsset getVideo() { return video; }
    public int getPosition() { return position; }
    public Instant getAddedAt() { return addedAt; }
}
