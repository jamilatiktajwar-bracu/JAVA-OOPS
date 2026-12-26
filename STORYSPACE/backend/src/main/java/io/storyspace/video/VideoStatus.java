package io.storyspace.video;

/**
 * Lifecycle of an uploaded video asset.
 *
 * UPLOADED (original received/registered) -> PROCESSING (transcoding) ->
 * READY (playable renditions exist) or FAILED (processing error, retryable
 * back to PROCESSING). Only READY assets may ever be served to viewers.
 */
public enum VideoStatus {
    UPLOADED,
    PROCESSING,
    READY,
    FAILED
}
