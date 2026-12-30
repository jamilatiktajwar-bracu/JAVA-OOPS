package io.storyspace.api;
import jakarta.validation.constraints.*;import java.time.Instant;import java.util.List;import java.util.UUID;
public final class ApiDtos {private ApiDtos(){}
 public record RegisterRequest(@Email @NotBlank @Size(max=190) String email,@NotBlank @Size(min=8,max=72) String password,@NotBlank @Size(max=80) String displayName){}
 public record LoginRequest(@Email @NotBlank String email,@NotBlank String password){}
 public record PasswordConfirmationRequest(@NotBlank @Size(max=72) String password){}
 public record AuthResponse(String token,String refreshToken,Profile profile){}
 public record RefreshRequest(@NotBlank String refreshToken){}
 public record ChangePasswordRequest(@NotBlank String currentPassword,@NotBlank @Size(min=8,max=72) String newPassword){}
 public record Profile(UUID id,String email,String displayName,String role,List<String> genres,List<String> moods,List<String> languages,boolean emailVerified){}
 public record ActionTokenRequest(@NotBlank @Size(max=200) String token){}
 public record PasswordResetRequest(@Email @NotBlank @Size(max=190) String email){}
 public record PasswordResetConfirmRequest(@NotBlank @Size(max=200) String token,@NotBlank @Size(min=8,max=72) String newPassword){}
 public record PreferenceRequest(@NotBlank @Size(max=80) String displayName,@Size(max=20) List<String> genres,@Size(max=20) List<String> moods,@Size(max=10) List<String> languages){}
 public record TitleDto(UUID id,String slug,String name,String synopsis,List<String> genres,List<String> moods,String language,int releaseYear,String ageRating,String format,double score,String posterUrl,String backdropUrl,boolean featured,boolean original){}
 public record LibraryDto(TitleDto title,String state,int progressPercent,Integer userRating,double resumePositionSeconds,double durationSeconds,Instant lastPlayedAt,Instant updatedAt,boolean publicVisible){}
 public record ProgressRequest(@Min(0) @Max(100) int progressPercent,@DecimalMin("0.0") @DecimalMax("86400.0") Double currentTime,@DecimalMin("0.0") @DecimalMax("86400.0") Double duration){}
 public record RatingRequest(@Min(1) @Max(5) int rating){}
 public record VisibilityRequest(boolean publicVisible){}
 public record PublicProfileRequest(@Size(max=240) String bio,boolean publicProfile){}
 public record PublicProfileDto(UUID id,String displayName,String bio,Instant joinedAt,long followerCount,long followingCount,boolean following,List<TitleDto> publicTitles){}
 public record ReviewRequest(@Min(1) @Max(5) int rating,@NotBlank @Size(max=1200) String body){}
 public record ReviewDto(UUID id,UUID titleId,String titleName,String authorName,int rating,String body,int helpfulCount,boolean helpfulByMe,Instant createdAt,Instant updatedAt){}
 public record ReviewModerationRequest(@NotBlank @Pattern(regexp="APPROVED|REJECTED") String status){}
 public record ReviewModerationDto(UUID id,UUID titleId,String titleName,String authorName,int rating,String body,String status,Instant createdAt){}
 public record ReviewReportRequest(@NotBlank @Size(min=5,max=400) String reason){}
 public record ReviewReportReceiptDto(UUID id,String status,Instant createdAt){}
 public record ReviewReportModerationRequest(@NotBlank @Pattern(regexp="DISMISSED|ACTIONED") String status){}
 public record ReviewReportModerationDto(UUID id,UUID reviewId,String titleName,String reviewAuthor,String reviewBody,String reason,String status,Instant createdAt){}
 public record ModerationEventDto(UUID id,String moderatorName,String targetType,UUID targetId,String action,String previousStatus,String newStatus,String note,Instant createdAt){}
 public record AccountExportProfile(UUID id,String email,String displayName,String role,List<String> genres,List<String> moods,List<String> languages,Instant createdAt,boolean publicProfile,String publicBio){}
 public record LibraryExportItem(UUID id,UUID titleId,String titleName,String titleSlug,String state,int progressPercent,Integer userRating,double resumePositionSeconds,double durationSeconds,Instant lastPlayedAt,Instant updatedAt,boolean publicVisible){}
 public record ReviewExportItem(UUID id,UUID titleId,String titleName,int rating,String body,String status,Instant createdAt,Instant updatedAt){}
 public record ReportExportItem(UUID id,UUID reviewId,String titleName,String otherPartyDisplayName,String reason,String status,Instant createdAt,Instant updatedAt){}
 public record HelpfulVoteExportItem(UUID id,UUID reviewId,String titleName,Instant createdAt){}
 public record FollowExportItem(UUID accountId,String displayName,boolean publicProfile,Instant createdAt){}
 public record SubscriptionExportItem(UUID id,String planKey,String status,Instant startedAt,Instant endsAt,Instant cancelledAt){}
 public record AccountDataExportDto(Instant exportedAt,AccountExportProfile account,List<LibraryExportItem> library,List<ReviewExportItem> reviews,List<ReportExportItem> reportsFiled,List<ReportExportItem> reportsOnMyReviews,List<HelpfulVoteExportItem> helpfulVotes,List<FollowExportItem> following,List<FollowExportItem> followers,List<NotificationDto> notifications,List<SubscriptionExportItem> subscriptions){}
 public record NotificationDto(UUID id,String type,String title,String message,String resourceType,UUID resourceId,boolean read,Instant createdAt){}
 public record NotificationInboxDto(List<NotificationDto> items,long unreadCount){}
 public record NotificationReadAllDto(int markedRead){}
}