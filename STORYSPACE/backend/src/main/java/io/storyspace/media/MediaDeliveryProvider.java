package io.storyspace.media;

import io.storyspace.accounts.Account;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Optional;

/**
 * Provider boundary for short-lived playback grants.
 * Implementations must derive client territory using trusted edge metadata, enforce the
 * asset's territory/rights policy, mint signed URLs or DRM sessions, and never expose
 * origin storage credentials or long-lived public manifests.
 */
public interface MediaDeliveryProvider {
    Optional<PlaybackGrant> issuePlayback(MediaAsset asset, Account account, HttpServletRequest request);

    record PlaybackGrant(String playbackUrl, String contentType, Instant expiresAt) {}
}
