package io.storyspace.social;
import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface SocialFollowRepository extends JpaRepository<SocialFollow,UUID>{
 boolean existsByFollowerIdAndFollowingId(UUID followerId,UUID followingId);
 Optional<SocialFollow> findByFollowerIdAndFollowingId(UUID followerId,UUID followingId);
 long countByFollowingId(UUID followingId);long countByFollowerId(UUID followerId);
 List<SocialFollow> findTop50ByFollowerIdOrderByCreatedAtDesc(UUID followerId);
 List<SocialFollow> findByFollowerIdOrderByCreatedAtDesc(UUID followerId);
 List<SocialFollow> findByFollowingIdOrderByCreatedAtDesc(UUID followingId);
}