package io.storyspace.api;

import io.storyspace.engagement.EngagementDtos.CommentReportDto;
import io.storyspace.engagement.EngagementDtos.ModerateReportRequest;
import io.storyspace.engagement.EngagementService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Admin moderation queue for reported video comments. */
@RestController
@RequestMapping("/api/admin/video-comment-reports")
@PreAuthorize("hasRole('ADMIN')")
public class AdminVideoCommentReportController {

    private final EngagementService engagement;

    public AdminVideoCommentReportController(EngagementService engagement) {
        this.engagement = engagement;
    }

    @GetMapping
    public List<CommentReportDto> openReports() {
        return engagement.openReports();
    }

    @PutMapping("/{id}")
    public CommentReportDto moderate(@PathVariable UUID id,
                                     @Valid @RequestBody ModerateReportRequest request) {
        return engagement.moderateReport(id, request.action());
    }
}
