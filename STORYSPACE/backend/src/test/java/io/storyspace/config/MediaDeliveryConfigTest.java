package io.storyspace.config;

import io.storyspace.media.MediaDeliveryProvider;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaDeliveryConfigTest {
    @Test
    void defaultDeliveryProviderIssuesNoPlaybackGrant() {
        MediaDeliveryProvider provider = new MediaDeliveryConfig().disabledMediaDeliveryProvider();
        assertTrue(provider.issuePlayback(null, null, null).isEmpty());
    }
}
