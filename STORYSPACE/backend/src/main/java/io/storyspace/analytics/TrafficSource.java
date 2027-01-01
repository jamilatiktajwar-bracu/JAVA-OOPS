package io.storyspace.analytics;

import java.util.Locale;

/**
 * Where a measured view started, as reported by the client when it asks
 * for a playback session. Only this fixed allowlist is ever stored: any
 * other client value (or none) becomes {@link #UNKNOWN}, so free text can
 * never pollute creator stats. Views recorded before traffic sources
 * existed also read as UNKNOWN — never back-filled with a guess.
 */
public enum TrafficSource {
    HOME,
    SEARCH,
    BROWSE,
    CHANNEL,
    RELATED,
    PLAYLIST,
    NOTIFICATION,
    UNKNOWN;

    public static TrafficSource fromClient(String value) {
        if (value == null || value.isBlank()) return UNKNOWN;
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return UNKNOWN;
        }
    }
}
