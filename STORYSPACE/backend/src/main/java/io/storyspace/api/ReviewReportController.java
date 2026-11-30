package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.api.ApiDtos.*;
import io.storyspace.reviews.*;
import io.storyspace.service.CurrentAccount;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.UUID;
import java.time.Instant;

@RestController
@RequestMapping("/api/reviews")
public class ReviewReportController {
    private final CurrentAccount current;
    private final CommunityReviewRepository reviews;
    private final CommunityReviewReportRepository reports;

    public ReviewReportController(CurrentAccount current, CommunityReviewRepository reviews, CommunityReviewReportRepository reports) {
        this.current = current;
        this.reviews = reviews;
        this.reports = reports;
    }

    @PostMapping("/{reviewId}/reports")
    public ReviewReportReceiptDto report(@PathVariable UUID reviewId, @Valid @RequestBody ReviewReportRequest request) {
        Account reporter = current.require();
        CommunityReview review = reviews.findById(reviewId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found."));
        if (!"APPROVED".equals(review.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only published reviews can be reported.");
        }
        if (review.getAuthor().getId().equals(reporter.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot report your own review.");
        }
        if (reports.countByReporterIdAndCreatedAtAfter(reporter.getId(), Instant.now().minusSeconds(86400)) >= 5) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "You have reached the daily review-report limit. Try again later.");
        }
        if (reports.existsByReviewIdAndReporterId(reviewId, reporter.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reported this review.");
        }
        CommunityReviewReport saved = reports.save(new CommunityReviewReport(review, reporter, request.reason()));
        return new ReviewReportReceiptDto(saved.getId(), saved.getStatus(), saved.getCreatedAt());
    }
}
