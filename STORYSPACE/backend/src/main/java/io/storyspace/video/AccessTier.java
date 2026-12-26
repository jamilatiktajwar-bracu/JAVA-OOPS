package io.storyspace.video;

/**
 * Who may play a video. FREE = any signed-in account; PLUS = active paid
 * subscription required. New videos default to PLUS (fail-closed) until the
 * owner explicitly opens them.
 */
public enum AccessTier {
    FREE,
    PLUS
}
