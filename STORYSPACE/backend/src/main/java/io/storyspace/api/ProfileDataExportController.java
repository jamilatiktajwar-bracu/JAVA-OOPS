package io.storyspace.api;

import io.storyspace.api.ApiDtos.*;
import io.storyspace.library.*;
import io.storyspace.notifications.*;
import io.storyspace.reviews.*;
import io.storyspace.service.CurrentAccount;
import io.storyspace.social.*;
import io.storyspace.subscriptions.*;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/profile")
public class ProfileDataExportController {
    private final CurrentAccount current;
    private final LibraryRepository library;
    private final CommunityReviewRepository reviews;
    private final CommunityReviewReportRepository reports;
    private final ReviewHelpfulVoteRepository votes;
    private final SocialFollowRepository follows;
    private final NotificationRepository notifications;
    private final SubscriptionRepository subscriptions;

    public ProfileDataExportController(CurrentAccount current, LibraryRepository library,
            CommunityReviewRepository reviews, CommunityReviewReportRepository reports,
            ReviewHelpfulVoteRepository votes, SocialFollowRepository follows,
            NotificationRepository notifications, SubscriptionRepository subscriptions) {
        this.current=current;this.library=library;this.reviews=reviews;this.reports=reports;
        this.votes=votes;this.follows=follows;this.notifications=notifications;this.subscriptions=subscriptions;
    }

    @GetMapping("/export")
    @Transactional(readOnly = true)
    public ResponseEntity<AccountDataExportDto> export() {
        var account=current.require();
        var accountId=account.getId();
        var profile=new AccountExportProfile(accountId,account.getEmail(),account.getDisplayName(),account.getRole(),
                split(account.getFavoriteGenres()),split(account.getFavoriteMoods()),split(account.getPreferredLanguages()),
                account.getCreatedAt(),account.isPublicProfile(),account.getPublicBio());
        var saved=library.findByAccountId(accountId).stream().map(item->new LibraryExportItem(
                item.getId(),item.getTitle().getId(),item.getTitle().getName(),item.getTitle().getSlug(),
                item.getState(),item.getProgressPercent(),item.getUserRating(),item.getResumePositionSeconds(),
                item.getDurationSeconds(),item.getLastPlayedAt(),item.getUpdatedAt(),item.isPublicVisible())).toList();
        var authored=reviews.findByAuthorIdOrderByCreatedAtDesc(accountId).stream().map(review->new ReviewExportItem(
                review.getId(),review.getTitle().getId(),review.getTitle().getName(),review.getRating(),
                review.getBody(),review.getStatus(),review.getCreatedAt(),review.getUpdatedAt())).toList();
        var filed=reports.findByReporterIdOrderByCreatedAtDesc(accountId).stream().map(report->new ReportExportItem(
                report.getId(),report.getReview().getId(),report.getReview().getTitle().getName(),
                report.getReview().getAuthor().getDisplayName(),report.getReason(),report.getStatus(),
                report.getCreatedAt(),report.getUpdatedAt())).toList();
        var received=reports.findByReviewAuthorIdOrderByCreatedAtDesc(accountId).stream().map(report->new ReportExportItem(
                report.getId(),report.getReview().getId(),report.getReview().getTitle().getName(),
                report.getReporter().getDisplayName(),report.getReason(),report.getStatus(),
                report.getCreatedAt(),report.getUpdatedAt())).toList();
        var helpful=votes.findByAccountIdOrderByCreatedAtDesc(accountId).stream().map(vote->new HelpfulVoteExportItem(
                vote.getId(),vote.getReview().getId(),vote.getReview().getTitle().getName(),vote.getCreatedAt())).toList();
        var following=follows.findByFollowerIdOrderByCreatedAtDesc(accountId).stream().map(follow->followDto(follow.getFollowing(),follow.getCreatedAt())).toList();
        var followers=follows.findByFollowingIdOrderByCreatedAtDesc(accountId).stream().map(follow->followDto(follow.getFollower(),follow.getCreatedAt())).toList();
        var inbox=notifications.findByRecipientIdOrderByCreatedAtDesc(accountId).stream().map(item->new NotificationDto(
                item.getId(),item.getType(),item.getTitle(),item.getMessage(),item.getResourceType(),
                item.getResourceId(),item.isRead(),item.getCreatedAt())).toList();
        var plans=subscriptions.findByAccountIdOrderByStartedAtDesc(accountId).stream().map(plan->new SubscriptionExportItem(
                plan.getId(),plan.getPlanKey(),plan.getStatus(),plan.getStartedAt(),plan.getEndsAt(),plan.getCancelledAt())).toList();
        var result=new AccountDataExportDto(Instant.now(),profile,saved,authored,filed,received,helpful,following,followers,inbox,plans);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("Pragma","no-cache").body(result);
    }

    private FollowExportItem followDto(io.storyspace.accounts.Account account,Instant createdAt) {
        return new FollowExportItem(account.getId(),account.getDisplayName(),account.isPublicProfile(),createdAt);
    }

    private List<String> split(String value) {
        return value==null||value.isBlank()?List.of():java.util.Arrays.stream(value.split(","))
                .map(String::trim).filter(s->!s.isBlank()).toList();
    }
}
