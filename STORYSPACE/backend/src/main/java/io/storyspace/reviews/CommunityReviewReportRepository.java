package io.storyspace.reviews;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CommunityReviewReportRepository extends JpaRepository<CommunityReviewReport, UUID> {
    boolean existsByReviewIdAndReporterId(UUID reviewId, UUID reporterId);
    List<CommunityReviewReport> findTop100ByStatusOrderByCreatedAtAsc(String status);
    long countByStatus(String status);
}
