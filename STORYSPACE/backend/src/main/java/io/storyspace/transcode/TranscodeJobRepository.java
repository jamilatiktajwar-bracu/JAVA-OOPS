package io.storyspace.transcode;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TranscodeJobRepository extends JpaRepository<TranscodeJob, UUID> {

    Optional<TranscodeJob> findFirstByVideoAsset_IdOrderByCreatedAtDesc(UUID videoAssetId);

    List<TranscodeJob> findByVideoAsset_IdAndStatusIn(UUID videoAssetId,
                                                      Collection<TranscodeJobStatus> statuses);

    /** Oldest claimable jobs first: due QUEUED jobs and expired-lease RUNNING jobs. */
    @Query("""
            SELECT j FROM TranscodeJob j
            WHERE (j.status = io.storyspace.transcode.TranscodeJobStatus.QUEUED AND j.availableAt <= :now)
               OR (j.status = io.storyspace.transcode.TranscodeJobStatus.RUNNING
                   AND j.leaseExpiresAt IS NOT NULL AND j.leaseExpiresAt < :now)
            ORDER BY j.createdAt ASC
            """)
    List<TranscodeJob> findClaimable(@Param("now") Instant now);
}
