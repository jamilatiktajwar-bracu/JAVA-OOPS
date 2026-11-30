package io.storyspace.social;
import io.storyspace.accounts.Account;import jakarta.persistence.*;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="social_follows",uniqueConstraints=@UniqueConstraint(columnNames={"follower_id","following_id"}))
public class SocialFollow {
 @Id @GeneratedValue private UUID id;
 @ManyToOne(optional=false) @JoinColumn(name="follower_id") private Account follower;
 @ManyToOne(optional=false) @JoinColumn(name="following_id") private Account following;
 @Column(nullable=false) private Instant createdAt=Instant.now();
 protected SocialFollow(){}
 public SocialFollow(Account follower,Account following){this.follower=follower;this.following=following;}
 public UUID getId(){return id;}public Account getFollower(){return follower;}public Account getFollowing(){return following;}public Instant getCreatedAt(){return createdAt;}
}