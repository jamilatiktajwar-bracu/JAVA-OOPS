package io.storyspace.transcode;

import java.time.Instant;
import java.util.UUID;

public final class TranscodeDtos {

    private TranscodeDtos() {
    }

    /** Owner/admin view of a transcode job. Worker internals stay private. */
    public record TranscodeJobDto(UUID id, UUID videoId, String status, int attempts,
                                  int maxAttempts, String lastError,
                                  Instant createdAt, Instant updatedAt) {
        static TranscodeJobDto from(TranscodeJob job) {
            return new TranscodeJobDto(job.getId(), job.getVideoAsset().getId(),
                    job.getStatus().name(), job.getAttempts(), job.getMaxAttempts(),
                    job.getLastError(), job.getCreatedAt(), job.getUpdatedAt());
        }
    }
}
