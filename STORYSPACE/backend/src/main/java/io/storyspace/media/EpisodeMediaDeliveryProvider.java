package io.storyspace.media;

import io.storyspace.accounts.Account;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;

/** Issues short-lived signed HLS/DASH grants for an already authorized episode asset. */
public interface EpisodeMediaDeliveryProvider {
    Optional<MediaDeliveryProvider.PlaybackGrant> issuePlayback(
            EpisodeMediaAsset asset, Account account, HttpServletRequest request);
}