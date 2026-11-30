package io.storyspace.reviews;
import io.storyspace.accounts.Account;import jakarta.persistence.*;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="review_helpful_votes",uniqueConstraints=@UniqueConstraint(columnNames={"review_id","account_id"}))
public class ReviewHelpfulVote {
 @Id @GeneratedValue private UUID id;
 @ManyToOne(optional=false) @JoinColumn(name="review_id") private CommunityReview review;
 @ManyToOne(optional=false) @JoinColumn(name="account_id") private Account account;
 @Column(nullable=false) private Instant createdAt=Instant.now();
 protected ReviewHelpfulVote(){}
 public ReviewHelpfulVote(CommunityReview review,Account account){this.review=review;this.account=account;}
 public UUID getId(){return id;}public CommunityReview getReview(){return review;}public Account getAccount(){return account;}public Instant getCreatedAt(){return createdAt;}
}