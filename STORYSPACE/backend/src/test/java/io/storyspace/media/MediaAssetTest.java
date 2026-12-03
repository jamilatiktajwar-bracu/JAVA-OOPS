package io.storyspace.media;

import io.storyspace.catalog.Title;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class MediaAssetTest {
    private MediaAsset asset(String status, boolean rightsVerified, boolean ingestVerified,
                             Instant start, Instant end) {
        Title title = new Title("sample-title", "Sample Title", "A test story.",
                "Drama", "Calm", "English", 2026, "13+", "FILM", 8.0,
                "", "", false, false);
        return new MediaAsset(title, "TEST_CDN", "private/original/source.mp4",
                "private/hls/master.m3u8", "application/vnd.apple.mpegurl",
                "Rights Holder", "AGREEMENT-001", "BD,IN", start, end,
                rightsVerified, ingestVerified, status);
    }

    @Test
    void playbackRequiresReadyRightsAndIngestVerificationInsideWindow() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        Instant end = Instant.parse("2027-01-01T00:00:00Z");
        MediaAsset ready = asset("READY", true, true, start, end);

        assertTrue(ready.isPlayableAt(Instant.parse("2026-06-01T00:00:00Z")));
        assertFalse(ready.isPlayableAt(start.minusSeconds(1)));
        assertFalse(ready.isPlayableAt(end));
    }

    @Test
    void pendingRevokedOrUnverifiedAssetsCannotBePlayed() {
        Instant now = Instant.parse("2026-06-01T00:00:00Z");
        assertFalse(asset("INGEST_PENDING", true, true, now.minusSeconds(60), null).isPlayableAt(now));
        assertFalse(asset("REVOKED", true, true, now.minusSeconds(60), null).isPlayableAt(now));
        assertFalse(asset("READY", false, true, now.minusSeconds(60), null).isPlayableAt(now));
        assertFalse(asset("READY", true, false, now.minusSeconds(60), null).isPlayableAt(now));
    }

    @Test
    void readyOpenEndedRightsWindowIsSupportedOnlyAfterBothVerifications() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        assertTrue(asset("READY", true, true, start, null)
                .isPlayableAt(Instant.parse("2026-12-01T00:00:00Z")));
    }
}
