package io.storyspace.api;

import io.storyspace.api.ApiDtos.*;
import io.storyspace.reviews.*;
import io.storyspace.notifications.NotificationService;
import io.storyspace.service.CurrentAccount;
import io.storyspace.accounts.Account;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/reports")
@PreAuthorize("hasRole('ADMIN')")
public class AdminReportController {
    private final CommunityReviewReportRepository reports;
    private final NotificationService notifications;
    private final CurrentAccount current;
    private final ModerationEventRepository events;

    public AdminReportController(CommunityReviewReportRepository reports, NotificationService notifications, CurrentAccount current, ModerationEventRepository events) {
        this.reports = reports; this.notifications = notifications; this.current = current; this.events = events;
    }

    @GetMapping
    public List<ReviewReportModerationDto> pending() {
        return reports.findTop100ByStatusOrderByCreatedAtAsc("OPEN").stream()
            .map(report -> toDto(report))
            .toList();
    }

    @PatchMapping("/{id}")
    @Transactional
    public ReviewReportModerationDto moderate(@PathVariable UUID id, @Valid @RequestBody ReviewReportModerationRequest request) {
        CommunityReviewReport report = reports.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found."));
        if (!"OPEN".equals(report.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This report has already been resolved.");
        }
        Account moderator = current.require();
        if ("ACTIONED".equals(request.status())) {
            report.getReview().moderate("REJECTED");
        }
        String previousReportStatus = report.getStatus();
        report.moderate(request.status());
        reports.save(report);
        events.save(new ModerationEvent(moderator, "REVIEW_REPORT", report.getId(), request.status(), previousReportStatus, request.status(), null));
        if ("ACTIONED".equals(request.status())) events.save(new ModerationEvent(moderator, "REVIEW", report.getReview().getId(), "REMOVED_AFTER_REPORT", "APPROVED", "REJECTED", report.getReason()));
        boolean actioned = "ACTIONED".equals(request.status());
        String notice = actioned
            ? "A moderator removed your review of " + report.getReview().getTitle().getName() + " from the public feed."
            : "A moderator reviewed your report about " + report.getReview().getTitle().getName() + ". The review remains published.";
        notifications.create(report.getReporter(), "REVIEW_REPORT_RESOLVED", "Your report was reviewed", notice, "TITLE", report.getReview().getTitle().getId());
        if (actioned) {
            notifications.create(report.getReview().getAuthor(), "REVIEW_REMOVED", "Review removed", "Your review of " + report.getReview().getTitle().getName() + " was removed from the public feed after a report.", "TITLE", report.getReview().getTitle().getId());
        }
        return toDto(report);
    }

    private ReviewReportModerationDto toDto(CommunityReviewReport report) {
        var review = report.getReview();
        return new ReviewReportModerationDto(
            report.getId(),
            review.getId(),
            review.getTitle().getName(),
            review.getAuthor().getDisplayName(),
            review.getBody(),
            report.getReason(),
            report.getStatus(),
            report.getCreatedAt()
        );
    }
}
