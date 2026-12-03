package io.storyspace.media;

import io.storyspace.catalog.Title;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class MediaAssetTest {
    private MediaAsset asset(String status, boolean verified, Instant start, Instant end) {
        Title title = new Title("sample-title", "Sample Title", "A test story.",
                "Drama", "Calm", "English", 2026, "13+", "FILM", 8.0,
                "", "", false, false);
        return new MediaAsset(title, "TEST_CDN", "private/original/source.mp4",
                "private/hls/master.m3u8", "application/vnd.apple.mpegurl",
                "Rights Holder", "AGREEMENT-001", "BD,IN", start, end,
                verified, status);
    }

    @Test
    void playbackRequiresReadyAndVerifiedRightsInsideWindow() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        Instant end = Instant.parse("2027-01-01T00:00:00Z");
        MediaAsset ready = asset("READY", true, start, end);

        assertTrue(ready.isPlayableAt(Instant.parse("2026-06-01T00:00:00Z")));
        assertFalse(ready.isPlayableAt(start.minusSeconds(1)));
        assertFalse(ready.isPlayableAt(end));
    }

    @Test
    void pendingRevokedAndUnverifiedAssetsCannotBePlayed() {
        Instant now = Instant.parse("2026-06-01T00:00:00Z");
        assertFalse(asset("INGEST_PENDING", true, now.minusSeconds(60), null).isPlayableAt(now));
        assertFalse(asset("REVOKED", true, now.minusSeconds(60), null).isPlayableAt(now));
        assertFalse(asset("READY", false, now.minusSeconds(60), null).isPlayableAt(now));
    }

    @Test
    void readyOpenEndedRightsWindowIsSupported() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        assertTrue(asset("READY", true, start, null)
                .isPlayableAt(Instant.parse("2026-12-01T00:00:00Z")));
    }
}
