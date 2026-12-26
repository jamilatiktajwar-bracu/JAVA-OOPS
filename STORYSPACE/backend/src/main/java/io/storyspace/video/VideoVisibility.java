package io.storyspace.video;

/**
 * Whether a video may appear on public surfaces (channel page, discovery).
 * PRIVATE is the fail-closed default; playback entitlement (access tier +
 * rights window) is a separate axis enforced by the playback service.
 */
public enum VideoVisibility {
    PUBLIC,
    PRIVATE
}
