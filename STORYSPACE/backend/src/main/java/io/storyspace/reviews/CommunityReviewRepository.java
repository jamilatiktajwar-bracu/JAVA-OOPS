package io.storyspace.reviews;
import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface CommunityReviewRepository extends JpaRepository<CommunityReview,UUID>{
 List<CommunityReview> findTop40ByTitleIdAndStatusOrderByCreatedAtDesc(UUID titleId,String status);
 List<CommunityReview> findTop100ByStatusOrderByCreatedAtAsc(String status);
 List<CommunityReview> findByAuthorIdOrderByCreatedAtDesc(UUID authorId);
 Optional<CommunityReview> findByAuthorIdAndTitleId(UUID authorId,UUID titleId);
 long countByStatus(String status);
}