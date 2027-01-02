package io.storyspace.channels;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ChannelDtos {

    private ChannelDtos() {
    }

    // Avatars are set only through PUT /api/channels/mine/avatar (uploaded
    // bytes, magic-byte verified); clients cannot name a storage key.
    public record CreateChannelRequest(
            @NotBlank @Size(max = 30) String handle,
            @NotBlank @Size(max = 80) String displayName,
            @Size(max = 1000) String bio) {
    }

    /** Partial update; null fields are left unchanged. */
    public record UpdateChannelRequest(
            @Size(max = 30) String handle,
            @Size(max = 80) String displayName,
            @Size(max = 1000) String bio) {
    }

    /** Owner view; avatarUrl is the public avatar path when one is uploaded. */
    public record ChannelDto(UUID id, UUID ownerId, String handle, String displayName,
                             String bio, boolean hasAvatar, String avatarUrl,
                             long subscriberCount,
                             Instant createdAt, Instant updatedAt) {
        static ChannelDto from(Channel c, long subscriberCount) {
            return new ChannelDto(c.getId(), c.getOwner().getId(), c.getHandle(),
                    c.getDisplayName(), c.getBio(), c.hasServableAvatar(),
                    c.avatarUrl(), subscriberCount, c.getCreatedAt(), c.getUpdatedAt());
        }
    }

    /**
     * Public channel page header. Storage keys are never exposed; avatarUrl
     * is the public avatar path when the creator uploaded one (else null).
     * subscribed/ownChannel describe the viewer
     * when a valid token was presented and are both false for anonymous
     * readers, so the channel page can render the right subscribe state
     * without a second call.
     */
    public record PublicChannelDto(UUID id, String handle, String displayName, String bio,
                                   boolean hasAvatar, String avatarUrl,
                                   long subscriberCount,
                                   Instant createdAt, boolean subscribed,
                                   boolean ownChannel) {
        static PublicChannelDto from(Channel c, long subscriberCount,
                                     boolean subscribed, boolean ownChannel) {
            return new PublicChannelDto(c.getId(), c.getHandle(), c.getDisplayName(),
                    c.getBio(), c.hasServableAvatar(), c.avatarUrl(),
                    subscriberCount, c.getCreatedAt(), subscribed, ownChannel);
        }
    }

    /** A READY + PUBLIC video as listed on the public channel page. */
    public record ChannelVideoDto(UUID id, String title, String description,
                                  Double durationSeconds, String accessTier,
                                  boolean hasThumbnail,
                                  Instant createdAt) {
    }

    public record SubscriptionDto(String handle, boolean subscribed, long subscriberCount) {
    }

    /** Latest READY + PUBLIC + in-rights video of a followed channel. */
    public record LatestVideoDto(UUID id, String title, Instant createdAt) {
    }

    /**
     * One channel the signed-in account follows ("My Subscriptions").
     * Counts are measured server-side; publicVideoCount/latestVideo cover
     * READY + PUBLIC + in-rights videos only, so private, processing and
     * out-of-rights uploads never leak. avatarUrl is the public avatar
     * path when one is uploaded (else null); storage keys never appear.
     */
    public record SubscribedChannelDto(String handle, String displayName, String bio,
                                       boolean hasAvatar, String avatarUrl,
                                       long subscriberCount, long publicVideoCount,
                                       LatestVideoDto latestVideo,
                                       Instant subscribedAt) {
    }
}
