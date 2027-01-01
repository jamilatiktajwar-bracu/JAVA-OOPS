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
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.UUID;

/** A comment on a public video. HIDDEN comments never list publicly. */
@Entity
@Table(name = "video_comments")
public class VideoComment {

    public enum Status { VISIBLE, HIDDEN }

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "video_asset_id", nullable = false)
    private VideoAsset video;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private Account author;

    /** Top-level parent when this is a reply; null for top-level comments. */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "parent_comment_id")
    private VideoComment parent;

    @Column(nullable = false, length = 1000)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status = Status.VISIBLE;

    /** Set while this top-level comment is pinned by the video owner. */
    @Column(name = "pinned_at")
    private Instant pinnedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Version
    private long version;

    protected VideoComment() {
    }

    public VideoComment(VideoAsset video, Account author, String body) {
        this(video, author, body, null);
    }

    public VideoComment(VideoAsset video, Account author, String body,
                        VideoComment parent) {
        this.video = video;
        this.author = author;
        this.body = requireBody(body);
        this.parent = parent;
    }

    static String requireBody(String body) {
        String clean = body == null ? "" : body.trim();
        if (clean.isEmpty() || clean.length() > 1000) {
            throw new IllegalArgumentException("comment must contain 1-1000 characters");
        }
        return clean;
    }

    public void setHidden(boolean hidden) {
        status = hidden ? Status.HIDDEN : Status.VISIBLE;
        if (hidden) pinnedAt = null; // a hidden comment is never pinned
        updatedAt = Instant.now();
    }

    public void setPinned(boolean pinned) {
        pinnedAt = pinned ? Instant.now() : null;
        updatedAt = Instant.now();
    }

    public boolean isPinned() { return pinnedAt != null; }

    public UUID getId() { return id; }
    public VideoAsset getVideo() { return video; }
    public Account getAuthor() { return author; }
    public VideoComment getParent() { return parent; }
    public String getBody() { return body; }
    public Status getStatus() { return status; }
    public Instant getPinnedAt() { return pinnedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
