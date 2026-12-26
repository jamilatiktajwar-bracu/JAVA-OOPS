package io.storyspace.engagement;

import io.storyspace.accounts.Account;
import io.storyspace.video.VideoAsset;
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
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;
import java.util.UUID;

/** One account's like/dislike on one video; unique per (video, account). */
@Entity
@Table(name = "video_reactions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"video_asset_id", "account_id"}))
public class VideoReaction {

    public enum Kind { LIKE, DISLIKE }

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset video;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Kind reaction;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected VideoReaction() {
    }

    public VideoReaction(VideoAsset video, Account account, Kind reaction) {
        this.video = video;
        this.account = account;
        this.reaction = reaction;
    }

    public void changeTo(Kind reaction) {
        this.reaction = reaction;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VideoAsset getVideo() { return video; }
    public Account getAccount() { return account; }
    public Kind getReaction() { return reaction; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
