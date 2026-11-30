package io.storyspace.api;

import io.storyspace.api.ApiDtos.*;
import io.storyspace.notifications.NotificationService;
import io.storyspace.service.CurrentAccount;
import io.storyspace.accounts.Account;
import io.storyspace.reviews.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/admin/reviews")
@PreAuthorize("hasRole('ADMIN')")
public class AdminReviewController {
    private final CommunityReviewRepository reviews;
    private final NotificationService notifications;
    private final CurrentAccount current;
    private final ModerationEventRepository events;

    public AdminReviewController(CommunityReviewRepository reviews, NotificationService notifications, CurrentAccount current, ModerationEventRepository events) {
        this.reviews = reviews; this.notifications = notifications; this.current = current; this.events = events;
    }

    @GetMapping
    public List<ReviewModerationDto> pending() {
        return reviews.findTop100ByStatusOrderByCreatedAtAsc("PENDING").stream()
            .map(review -> toDto(review))
            .toList();
    }

    @PatchMapping("/{id}")
    @Transactional
    public ReviewModerationDto moderate(@PathVariable UUID id, @Valid @RequestBody ReviewModerationRequest request) {
        CommunityReview review = reviews.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found."));
        String previous = review.getStatus();
        Account moderator = current.require();
        review.moderate(request.status());
        review = reviews.save(review);
        if (!previous.equals(review.getStatus())) events.save(new ModerationEvent(moderator, "REVIEW", review.getId(), "STATUS_CHANGED", previous, review.getStatus(), null));
        if (!previous.equals(review.getStatus())) {
            boolean approved = "APPROVED".equals(review.getStatus());
            notifications.create(
                review.getAuthor(),
                approved ? "REVIEW_APPROVED" : "REVIEW_REJECTED",
                approved ? "Review approved" : "Review not approved",
                approved
                    ? "Your review of " + review.getTitle().getName() + " is now public."
                    : "Your review of " + review.getTitle().getName() + " was not approved.",
                "TITLE",
                review.getTitle().getId()
            );
        }
        return toDto(review);
    }

    private ReviewModerationDto toDto(CommunityReview review) {
        return new ReviewModerationDto(
            review.getId(),
            review.getTitle().getId(),
            review.getTitle().getName(),
            review.getAuthor().getDisplayName(),
            review.getRating(),
            review.getBody(),
            review.getStatus(),
            review.getCreatedAt()
        );
    }
}
