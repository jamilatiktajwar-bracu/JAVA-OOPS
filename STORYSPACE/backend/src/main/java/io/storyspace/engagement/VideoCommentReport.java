package io.storyspace.engagement;

import io.storyspace.accounts.Account;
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

/** A moderation report on a video comment; one per (comment, reporter). */
@Entity
@Table(name = "video_comment_reports",
        uniqueConstraints = @UniqueConstraint(columnNames = {"comment_id", "reporter_id"}))
public class VideoCommentReport {

    public enum Status { OPEN, RESOLVED }

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "comment_id", nullable = false)
    private VideoComment comment;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false)
    private Account reporter;

    @Column(nullable = false, length = 500)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status = Status.OPEN;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    protected VideoCommentReport() {
    }

    public VideoCommentReport(VideoComment comment, Account reporter, String reason) {
        this.comment = comment;
        this.reporter = reporter;
        String clean = reason == null ? "" : reason.trim();
        if (clean.isEmpty() || clean.length() > 500) {
            throw new IllegalArgumentException("reason must contain 1-500 characters");
        }
        this.reason = clean;
    }

    public void resolve() {
        status = Status.RESOLVED;
        resolvedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public VideoComment getComment() { return comment; }
    public Account getReporter() { return reporter; }
    public String getReason() { return reason; }
    public Status getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getResolvedAt() { return resolvedAt; }
}
