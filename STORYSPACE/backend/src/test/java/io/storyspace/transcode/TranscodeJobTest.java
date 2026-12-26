package io.storyspace.transcode;

import io.storyspace.accounts.Account;
import io.storyspace.video.VideoAsset;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TranscodeJobTest {

    private TranscodeJob job(int maxAttempts) {
        VideoAsset asset = new VideoAsset(
                new Account("creator@example.test", "hash", "Creator"), "Title", "");
        return new TranscodeJob(asset, maxAttempts);
    }

    @Test
    void claimLeaseAndSucceed() {
        TranscodeJob job = job(3);
        Instant now = Instant.now();
        assertTrue(job.isClaimable(now));
        job.claim("worker-1", now, Duration.ofMinutes(30));
        assertEquals(TranscodeJobStatus.RUNNING, job.getStatus());
        assertEquals(1, job.getAttempts());
        assertFalse(job.isClaimable(now.plusSeconds(60)));
        // Lease expiry makes a dead worker's job reclaimable.
        assertTrue(job.isClaimable(now.plus(Duration.ofMinutes(31))));
        job.succeed();
        assertEquals(TranscodeJobStatus.SUCCEEDED, job.getStatus());
        assertFalse(job.isClaimable(now.plus(Duration.ofDays(1))));
        assertThrows(IllegalStateException.class,
                () -> job.claim("worker-2", now.plus(Duration.ofDays(1)), Duration.ofMinutes(1)));
    }

    @Test
    void failureRetriesWithBackoffThenFailsTerminally() {
        TranscodeJob job = job(2);
        Instant now = Instant.now();
        job.claim("worker-1", now, Duration.ofMinutes(30));
        assertTrue(job.fail("ffmpeg exited 1", now, Duration.ofMinutes(5)));
        assertEquals(TranscodeJobStatus.QUEUED, job.getStatus());
        assertEquals("ffmpeg exited 1", job.getLastError());
        assertFalse(job.isClaimable(now.plus(Duration.ofMinutes(4))));
        assertTrue(job.isClaimable(now.plus(Duration.ofMinutes(6))));

        job.claim("worker-1", now.plus(Duration.ofMinutes(6)), Duration.ofMinutes(30));
        assertEquals(2, job.getAttempts());
        assertFalse(job.fail("ffmpeg exited 1 again", now.plus(Duration.ofMinutes(7)), Duration.ofMinutes(5)));
        assertEquals(TranscodeJobStatus.FAILED, job.getStatus());
        assertFalse(job.isActive());
    }
}
