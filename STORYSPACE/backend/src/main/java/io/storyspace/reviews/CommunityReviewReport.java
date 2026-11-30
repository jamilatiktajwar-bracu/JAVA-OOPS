package io.storyspace.reviews;

import io.storyspace.accounts.Account;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "community_review_reports", uniqueConstraints = @UniqueConstraint(columnNames = {"review_id", "reporter_id"}))
public class CommunityReviewReport {
    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "review_id")
    private CommunityReview review;

    @ManyToOne(optional = false)
    @JoinColumn(name = "reporter_id")
    private Account reporter;

    @Column(nullable = false, length = 400)
    private String reason;

    @Column(nullable = false, length = 16)
    private String status = "OPEN";

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected CommunityReviewReport() {}

    public CommunityReviewReport(CommunityReview review, Account reporter, String reason) {
        this.review = review;
        this.reporter = reporter;
        this.reason = reason.trim();
    }

    public UUID getId() { return id; }
    public CommunityReview getReview() { return review; }
    public Account getReporter() { return reporter; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void moderate(String status) {
        if (!"DISMISSED".equals(status) && !"ACTIONED".equals(status)) {
            throw new IllegalArgumentException("Invalid report moderation status");
        }
        this.status = status;
        this.updatedAt = Instant.now();
    }
}
