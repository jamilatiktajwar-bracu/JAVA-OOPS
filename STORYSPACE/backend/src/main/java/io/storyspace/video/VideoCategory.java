package io.storyspace.video;

import java.util.Locale;

/** Fixed creator-video categories used by public discovery filters. */
public enum VideoCategory {
    GENERAL, MUSIC, GAMING, EDUCATION, NEWS, SPORTS,
    FILM, TECH, COMEDY, KIDS, TRAVEL, FOOD;

    /** Case-insensitive parse; null/blank means GENERAL. Unknown values fail. */
    public static VideoCategory parse(String raw) {
        if (raw == null || raw.isBlank()) return GENERAL;
        try {
            return valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Unknown video category: " + raw.trim());
        }
    }
}
