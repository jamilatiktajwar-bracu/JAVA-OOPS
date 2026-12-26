package io.storyspace.video;

import io.storyspace.accounts.Account;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VideoAssetTest {

    private VideoAsset asset() {
        return new VideoAsset(new Account("creator@example.test", "hash", "Creator"),
                "Dhaka Metro at dawn", "Original footage");
    }

    @Test
    void happyPathFromUploadToReady() {
        VideoAsset asset = asset();
        assertEquals(VideoStatus.UPLOADED, asset.getStatus());
        assertFalse(asset.isPlayable());
        asset.attachOriginal("originals/abc.mp4", "video/mp4", 12_000_000L);
        asset.markProcessing();
        assertEquals(VideoStatus.PROCESSING, asset.getStatus());
        assertFalse(asset.isPlayable());
        asset.markReady(95.5);
        assertEquals(VideoStatus.READY, asset.getStatus());
        assertTrue(asset.isPlayable());
        assertEquals(95.5, asset.getDurationSeconds());
    }

    @Test
    void processingRequiresUploadedOriginal() {
        assertThrows(IllegalStateException.class, () -> asset().markProcessing());
    }

    @Test
    void cannotSkipProcessingOrFailAfterReady() {
        VideoAsset asset = asset();
        asset.attachOriginal("originals/abc.mp4", "video/mp4", 100L);
        assertThrows(IllegalStateException.class, () -> asset.markReady(10));
        asset.markProcessing();
        asset.markReady(10);
        assertThrows(IllegalStateException.class, () -> asset.markFailed("late failure"));
        assertThrows(IllegalStateException.class, asset::markProcessing);
    }

    @Test
    void failedAssetCanRetryProcessing() {
        VideoAsset asset = asset();
        asset.attachOriginal("originals/abc.mp4", "video/mp4", 100L);
        asset.markProcessing();
        asset.markFailed("ffmpeg exited 1");
        assertEquals(VideoStatus.FAILED, asset.getStatus());
        assertEquals("ffmpeg exited 1", asset.getFailureReason());
        asset.markProcessing();
        assertEquals(VideoStatus.PROCESSING, asset.getStatus());
        assertEquals(null, asset.getFailureReason());
    }

    @Test
    void renditionLifecycleAndValidation() {
        VideoAsset asset = asset();
        VideoRendition rendition = new VideoRendition(asset, "720p", 1280, 720, 2800);
        assertEquals(RenditionStatus.PENDING, rendition.getStatus());
        assertThrows(IllegalStateException.class, () -> rendition.markReady("hls/720p.m3u8"));
        rendition.markProcessing();
        rendition.markReady("hls/720p.m3u8");
        assertEquals(RenditionStatus.READY, rendition.getStatus());
        assertThrows(IllegalStateException.class, rendition::markFailed);
        assertThrows(IllegalArgumentException.class,
                () -> new VideoRendition(asset, "bad", 0, 720, 2800));
    }
}
