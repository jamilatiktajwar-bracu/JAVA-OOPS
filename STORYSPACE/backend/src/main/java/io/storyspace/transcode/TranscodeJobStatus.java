package io.storyspace.transcode;

/**
 * Lifecycle of a transcoding job. QUEUED (waiting, possibly backing off) ->
 * RUNNING (claimed under a lease) -> SUCCEEDED, or back to QUEUED for a
 * retry, or FAILED once attempts are exhausted. A RUNNING job whose lease
 * expires is reclaimable: its worker is presumed dead.
 */
public enum TranscodeJobStatus {
    QUEUED,
    RUNNING,
    SUCCEEDED,
    FAILED
}
