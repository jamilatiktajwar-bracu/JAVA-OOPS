package io.storyspace.reviews;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;
import java.time.Instant;

public interface CommunityReviewReportRepository extends JpaRepository<CommunityReviewReport, UUID> {
    boolean existsByReviewIdAndReporterId(UUID reviewId, UUID reporterId);
    List<CommunityReviewReport> findTop100ByStatusOrderByCreatedAtAsc(String status);
    long countByStatus(String status);
    long countByReporterIdAndCreatedAtAfter(UUID reporterId, Instant since);
    List<CommunityReviewReport> findByReporterIdOrderByCreatedAtDesc(UUID reporterId);
    @Query("select r from CommunityReviewReport r where r.review.author.id = :accountId order by r.createdAt desc")
    List<CommunityReviewReport> findByReviewAuthorIdOrderByCreatedAtDesc(@Param("accountId") UUID accountId);
}
