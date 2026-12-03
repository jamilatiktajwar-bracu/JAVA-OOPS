package io.storyspace.config;

import io.storyspace.media.MediaIngestProvider;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaIngestConfigTest {
    @Test
    void defaultIngestProviderIssuesNoUploadGrantOrVerification() {
        MediaIngestProvider provider = new MediaIngestConfig().disabledMediaIngestProvider();
        assertTrue(provider.createUploadSession(null, null, "sample.mp4",
                "video/mp4", 1024, null).isEmpty());
        assertTrue(provider.inspectIngest(null, null, null).isEmpty());
    }
}
