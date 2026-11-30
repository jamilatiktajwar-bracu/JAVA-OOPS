package io.storyspace.reviews;
import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface ReviewHelpfulVoteRepository extends JpaRepository<ReviewHelpfulVote,UUID>{
 boolean existsByReviewIdAndAccountId(UUID reviewId,UUID accountId);
 Optional<ReviewHelpfulVote> findByReviewIdAndAccountId(UUID reviewId,UUID accountId);
 long countByReviewId(UUID reviewId);
 java.util.List<ReviewHelpfulVote> findByAccountIdOrderByCreatedAtDesc(UUID accountId);
}