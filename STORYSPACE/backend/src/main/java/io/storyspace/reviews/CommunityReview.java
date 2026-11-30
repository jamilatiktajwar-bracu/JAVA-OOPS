package io.storyspace.reviews;
import io.storyspace.accounts.Account;import io.storyspace.catalog.Title;import jakarta.persistence.*;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="community_reviews",uniqueConstraints=@UniqueConstraint(columnNames={"account_id","title_id"}))
public class CommunityReview {
 @Id @GeneratedValue private UUID id;
 @ManyToOne(optional=false) @JoinColumn(name="account_id") private Account author;
 @ManyToOne(optional=false) @JoinColumn(name="title_id") private Title title;
 @Column(nullable=false) private int rating;
 @Column(nullable=false,length=1200) private String body;
 @Column(nullable=false,length=16) private String status="PENDING";
 @Column(nullable=false) private Instant createdAt=Instant.now();
 @Column(nullable=false) private Instant updatedAt=Instant.now();
 protected CommunityReview(){}
 public CommunityReview(Account author,Title title,int rating,String body){this.author=author;this.title=title;this.rating=rating;this.body=body.trim();}
 public UUID getId(){return id;}public Account getAuthor(){return author;}public Title getTitle(){return title;}public int getRating(){return rating;}public String getBody(){return body;}public String getStatus(){return status;}public Instant getCreatedAt(){return createdAt;}public Instant getUpdatedAt(){return updatedAt;}
 public void edit(int rating,String body){this.rating=rating;this.body=body.trim();this.status="PENDING";this.updatedAt=Instant.now();}
 public void moderate(String status){if(!"APPROVED".equals(status)&&!"REJECTED".equals(status))throw new IllegalArgumentException("Invalid review moderation status");this.status=status;this.updatedAt=Instant.now();}
}