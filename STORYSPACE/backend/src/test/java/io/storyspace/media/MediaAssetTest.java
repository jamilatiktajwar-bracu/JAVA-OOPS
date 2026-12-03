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

    @Test
    void providerIngestResultPromotesOnlyRightsVerifiedAssets() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        Instant now = Instant.parse("2026-06-01T00:00:00Z");
        MediaAsset rightsPending = asset("INGEST_PENDING", false, false, start, null);
        rightsPending.recordUploadSession("upload-rights-pending");
        rightsPending.applyIngestResult("private/hls/verified/master.m3u8",
                "application/vnd.apple.mpegurl", "a".repeat(64), "b".repeat(64),
                5400L, now);
        assertTrue(rightsPending.isIngestVerified());
        assertEquals("INGEST_PENDING", rightsPending.getStatus());
        assertFalse(rightsPending.isPlayableAt(now));

        MediaAsset rightsApproved = asset("INGEST_PENDING", true, false, start, null);
        rightsApproved.recordUploadSession("upload-rights-approved");
        rightsApproved.applyIngestResult("private/hls/verified/master.m3u8",
                "application/vnd.apple.mpegurl", "a".repeat(64), "b".repeat(64),
                5400L, now);
        assertEquals("READY", rightsApproved.getStatus());
        assertTrue(rightsApproved.isPlayableAt(now));
        assertEquals("upload-rights-approved", rightsApproved.getUploadSessionId());
        assertEquals("a".repeat(64), rightsApproved.getSourceChecksum());
        assertEquals("b".repeat(64), rightsApproved.getManifestChecksum());
        assertEquals(5400L, rightsApproved.getDurationSeconds());
        assertEquals(now, rightsApproved.getIngestVerifiedAt());
    }

    @Test
    void replacementUploadResetsIngestVerificationAndRevocationBlocksPlayback() {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        Instant now = Instant.parse("2026-06-01T00:00:00Z");
        MediaAsset ready = asset("READY", true, true, start, null);
        assertTrue(ready.isPlayableAt(now));
        ready.recordUploadSession("replacement-upload");
        assertEquals("replacement-upload", ready.getUploadSessionId());
        assertFalse(ready.isIngestVerified());
        assertNull(ready.getSourceChecksum());
        assertNull(ready.getManifestChecksum());
        assertNull(ready.getDurationSeconds());
        assertNull(ready.getIngestVerifiedAt());
        assertEquals("INGEST_PENDING", ready.getStatus());
        assertFalse(ready.isPlayableAt(now));
        ready.markRevoked();
        assertEquals("REVOKED", ready.getStatus());
        assertFalse(ready.isPlayableAt(now));
    }
}
