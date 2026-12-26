package io.storyspace.transcode;

import java.nio.file.Path;
import java.util.List;

/**
 * Boundary between the job queue and whatever actually encodes video.
 * Production uses {@link FfmpegTranscoder}; tests use a stub; when
 * transcoding is not configured the bean fails closed so jobs are never
 * silently marked done without real renditions.
 */
public interface Transcoder {

    /**
     * Encodes {@code input} into one HLS rendition per ladder rung plus a
     * thumbnail, writing everything under {@code workDir}. Implementations
     * must not modify the input.
     */
    Result transcode(Path input, Path workDir, List<RenditionSpec> ladder) throws TranscodeException;

    /** One rung of the adaptive ladder. Width is the nominal 16:9 width. */
    record RenditionSpec(String qualityLabel, int width, int height, int bitrateKbps) {
    }

    /** Files produced for one rung: the HLS manifest and its segments. */
    record RenditionOutput(RenditionSpec spec, Path manifest, List<Path> files) {
    }

    record Result(double durationSeconds, List<RenditionOutput> renditions, Path thumbnail) {
    }

    class TranscodeException extends Exception {
        public TranscodeException(String message) {
            super(message);
        }

        public TranscodeException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    /** The standard StorySpace ladder: 360p / 720p / 1080p. */
    static List<RenditionSpec> defaultLadder() {
        return List.of(
                new RenditionSpec("360p", 640, 360, 800),
                new RenditionSpec("720p", 1280, 720, 2500),
                new RenditionSpec("1080p", 1920, 1080, 5000));
    }
}
