package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.engagement.EngagementDtos.CommentDto;
import io.storyspace.engagement.EngagementDtos.CommentPageDto;
import io.storyspace.engagement.EngagementDtos.CommentReportDto;
import io.storyspace.engagement.EngagementDtos.CreateCommentRequest;
import io.storyspace.engagement.EngagementDtos.EngagementSummaryDto;
import io.storyspace.engagement.EngagementDtos.HideCommentRequest;
import io.storyspace.engagement.EngagementDtos.PinCommentRequest;
import io.storyspace.engagement.EngagementDtos.ReactionRequest;
import io.storyspace.engagement.EngagementDtos.ReportCommentRequest;
import io.storyspace.engagement.EngagementService;
import io.storyspace.service.CurrentAccount;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

/**
 * Likes/dislikes and comments on public creator videos. Summary + comment
 * list are public GETs; reacting, commenting, reporting and moderation
 * require sign-in. Only READY + PUBLIC in-rights videos are engageable.
 */
@RestController
@RequestMapping("/api/videos/{videoId}")
public class EngagementController {

    private final EngagementService engagement;
    private final CurrentAccount current;

    public EngagementController(EngagementService engagement, CurrentAccount current) {
        this.engagement = engagement;
        this.current = current;
    }

    @GetMapping("/engagement")
    public EngagementSummaryDto summary(@PathVariable UUID videoId) {
        return engagement.summary(optionalViewer(), videoId);
    }

    @PutMapping("/reaction")
    public EngagementSummaryDto react(@PathVariable UUID videoId,
                                      @Valid @RequestBody ReactionRequest request) {
        return engagement.react(current.require(), videoId, request.reaction());
    }

    @DeleteMapping("/reaction")
    public EngagementSummaryDto clearReaction(@PathVariable UUID videoId) {
        return engagement.clearReaction(current.require(), videoId);
    }

    @GetMapping("/comments")
    public CommentPageDto comments(@PathVariable UUID videoId,
                                   @RequestParam(defaultValue = "0") int page,
                                   @RequestParam(defaultValue = "20") int size) {
        return engagement.listComments(videoId, page, size);
    }

    @GetMapping("/comments/{commentId}/replies")
    public CommentPageDto replies(@PathVariable UUID videoId,
                                  @PathVariable UUID commentId,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "20") int size) {
        return engagement.listReplies(videoId, commentId, page, size);
    }

    @PostMapping("/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentDto addComment(@PathVariable UUID videoId,
                                 @Valid @RequestBody CreateCommentRequest request) {
        return engagement.addComment(current.require(), videoId, request.body(),
                request.parentId());
    }

    @DeleteMapping("/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@PathVariable UUID videoId, @PathVariable UUID commentId) {
        engagement.deleteComment(current.require(), videoId, commentId);
    }

    @PutMapping("/comments/{commentId}/visibility")
    public CommentDto setCommentHidden(@PathVariable UUID videoId,
                                       @PathVariable UUID commentId,
                                       @Valid @RequestBody HideCommentRequest request) {
        return engagement.setCommentHidden(current.require(), videoId, commentId,
                request.hidden());
    }

    @PutMapping("/comments/{commentId}/pin")
    public CommentDto setCommentPinned(@PathVariable UUID videoId,
                                       @PathVariable UUID commentId,
                                       @Valid @RequestBody PinCommentRequest request) {
        return engagement.setCommentPinned(current.require(), videoId, commentId,
                request.pinned());
    }

    @PostMapping("/comments/{commentId}/report")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentReportDto reportComment(@PathVariable UUID videoId,
                                          @PathVariable UUID commentId,
                                          @Valid @RequestBody ReportCommentRequest request) {
        return engagement.reportComment(current.require(), videoId, commentId,
                request.reason());
    }

    private Account optionalViewer() {
        try {
            return current.require();
        } catch (ResponseStatusException e) {
            return null;
        }
    }
}
