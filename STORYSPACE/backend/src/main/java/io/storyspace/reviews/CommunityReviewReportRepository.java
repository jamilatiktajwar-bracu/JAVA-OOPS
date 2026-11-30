package io.storyspace.reviews;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;
import java.time.Instant;

public interface CommunityReviewReportRepository extends JpaRepository<CommunityReviewReport, UUID> {
    boolean existsByReviewIdAndReporterId(UUID reviewId, UUID reporterId);
    List<CommunityReviewReport> findTop100ByStatusOrderByCreatedAtAsc(String status);
    long countByStatus(String status);
    long countByReporterIdAndCreatedAtAfter(UUID reporterId, Instant since);
}
