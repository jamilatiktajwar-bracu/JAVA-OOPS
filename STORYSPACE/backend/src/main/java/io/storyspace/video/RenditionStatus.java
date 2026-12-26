package io.storyspace.video;

/** Lifecycle of one transcoded rendition (one quality rung of the ladder). */
public enum RenditionStatus {
    PENDING,
    PROCESSING,
    READY,
    FAILED
}
