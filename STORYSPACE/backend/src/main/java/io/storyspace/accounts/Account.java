package io.storyspace.accounts;
import jakarta.persistence.*;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="accounts")
public class Account {
 @Id @GeneratedValue private UUID id;
 @Column(nullable=false,unique=true,length=190) private String email;
 @Column(nullable=false) private String passwordHash;
 @Column(nullable=false,length=80) private String displayName;
 @Column(nullable=false,length=20) private String role="USER";
 @Column(length=1000) private String favoriteGenres="";
 @Column(length=1000) private String favoriteMoods="";
 @Column(length=500) private String preferredLanguages="English";
 @Column(nullable=false) private Instant createdAt=Instant.now();
 @Column(name="token_version",nullable=false) private int tokenVersion=0;
 @Column(name="public_profile",nullable=false) private boolean publicProfile=false;
 @Column(name="public_bio",nullable=false,length=240) private String publicBio="";
 @Column(name="email_verified_at") private Instant emailVerifiedAt;
 protected Account(){}
 public Account(String email,String passwordHash,String displayName){this.email=email;this.passwordHash=passwordHash;this.displayName=displayName;}
 public UUID getId(){return id;}public String getEmail(){return email;}public String getPasswordHash(){return passwordHash;}public String getDisplayName(){return displayName;}public String getRole(){return role;}
 public String getFavoriteGenres(){return favoriteGenres;}public String getFavoriteMoods(){return favoriteMoods;}public String getPreferredLanguages(){return preferredLanguages;}
 public Instant getCreatedAt(){return createdAt;}public boolean isPublicProfile(){return publicProfile;}public String getPublicBio(){return publicBio;}
 public void updateProfile(String displayName,String genres,String moods,String languages){this.displayName=displayName;this.favoriteGenres=genres;this.favoriteMoods=moods;this.preferredLanguages=languages;}
 public void updatePublicProfile(boolean enabled,String bio){this.publicProfile=enabled;this.publicBio=bio==null?"":bio.trim();}
 public void setRole(String role){this.role=role;}
 public int getTokenVersion(){return tokenVersion;}
 /** Invalidates every outstanding access token for this account. */
 public void bumpTokenVersion(){tokenVersion++;}
 public void setPasswordHash(String passwordHash){this.passwordHash=passwordHash;}
 public boolean isEmailVerified(){return emailVerifiedAt!=null;}
 public Instant getEmailVerifiedAt(){return emailVerifiedAt;}
 public void markEmailVerified(){if(emailVerifiedAt==null)emailVerifiedAt=Instant.now();}
}