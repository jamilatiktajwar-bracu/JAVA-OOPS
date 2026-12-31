package io.storyspace.channels;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ChannelDtos {

    private ChannelDtos() {
    }

    public record CreateChannelRequest(
            @NotBlank @Size(max = 30) String handle,
            @NotBlank @Size(max = 80) String displayName,
            @Size(max = 1000) String bio,
            @Size(max = 512) String avatarKey) {
    }

    /** Partial update; null fields are left unchanged. */
    public record UpdateChannelRequest(
            @Size(max = 30) String handle,
            @Size(max = 80) String displayName,
            @Size(max = 1000) String bio,
            @Size(max = 512) String avatarKey) {
    }

    /** Owner view; includes the avatar storage key so the creator can manage it. */
    public record ChannelDto(UUID id, UUID ownerId, String handle, String displayName,
                             String bio, String avatarKey, long subscriberCount,
                             Instant createdAt, Instant updatedAt) {
        static ChannelDto from(Channel c, long subscriberCount) {
            return new ChannelDto(c.getId(), c.getOwner().getId(), c.getHandle(),
                    c.getDisplayName(), c.getBio(), c.getAvatarObjectKey(),
                    subscriberCount, c.getCreatedAt(), c.getUpdatedAt());
        }
    }

    /**
     * Public channel page header. Storage keys are never exposed; hasAvatar
     * tells the client whether an avatar exists to fetch through media
     * delivery once that lands. subscribed/ownChannel describe the viewer
     * when a valid token was presented and are both false for anonymous
     * readers, so the channel page can render the right subscribe state
     * without a second call.
     */
    public record PublicChannelDto(UUID id, String handle, String displayName, String bio,
                                   boolean hasAvatar, long subscriberCount,
                                   Instant createdAt, boolean subscribed,
                                   boolean ownChannel) {
        static PublicChannelDto from(Channel c, long subscriberCount,
                                     boolean subscribed, boolean ownChannel) {
            return new PublicChannelDto(c.getId(), c.getHandle(), c.getDisplayName(),
                    c.getBio(), c.getAvatarObjectKey() != null, subscriberCount,
                    c.getCreatedAt(), subscribed, ownChannel);
        }
    }

    /** A READY + PUBLIC video as listed on the public channel page. */
    public record ChannelVideoDto(UUID id, String title, String description,
                                  Double durationSeconds, String accessTier,
                                  Instant createdAt) {
    }

    public record SubscriptionDto(String handle, boolean subscribed, long subscriberCount) {
    }
}
