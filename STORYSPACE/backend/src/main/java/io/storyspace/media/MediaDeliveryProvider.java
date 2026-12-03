package io.storyspace.media;

import io.storyspace.accounts.Account;
import java.time.Instant;
import java.util.Optional;

/**
 * Provider boundary for short-lived playback grants.
 * Implementations must check territory/device policy, mint expiring signed URLs or DRM sessions,
 * and never return origin storage credentials.
 */
public interface MediaDeliveryProvider {
    Optional<PlaybackGrant> issuePlayback(MediaAsset asset, Account account);

    record PlaybackGrant(String playbackUrl, String contentType, Instant expiresAt) {}
}
