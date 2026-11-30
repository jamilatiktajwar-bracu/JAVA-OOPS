package io.storyspace.api;

import io.storyspace.api.ApiDtos.*;
import io.storyspace.reviews.*;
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

    public AdminReportController(CommunityReviewReportRepository reports) {
        this.reports = reports;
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
        if ("ACTIONED".equals(request.status())) {
            report.getReview().moderate("REJECTED");
        }
        report.moderate(request.status());
        return toDto(reports.save(report));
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
