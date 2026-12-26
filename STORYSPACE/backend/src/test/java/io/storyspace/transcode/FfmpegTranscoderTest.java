package io.storyspace.transcode;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

class FfmpegTranscoderTest {

    @TempDir
    Path work;

    @Test
    void commandConstructionIsPinned() {
        Transcoder.RenditionSpec spec = new Transcoder.RenditionSpec("720p", 1280, 720, 2500);
        List<String> cmd = FfmpegTranscoder.renditionCommand(
                "ffmpeg", Path.of("in.mp4"), spec, Path.of("out/720p"));
        String joined = String.join(" ", cmd);
        assertTrue(joined.contains("scale=-2:'min(720,ih)'"), joined);
        assertTrue(joined.contains("-b:v 2500k"), joined);
        assertTrue(joined.contains("-f hls"), joined);
        assertTrue(joined.contains("-hls_playlist_type vod"), joined);
        assertTrue(joined.endsWith("out/720p/index.m3u8"), joined);

        List<String> thumb = FfmpegTranscoder.thumbnailCommand(
                "ffmpeg", Path.of("in.mp4"), 1.0, Path.of("thumbnail.jpg"));
        assertTrue(String.join(" ", thumb).contains("-frames:v 1"));
    }

    /** Real encode of a tiny generated clip when FFmpeg is available. */
    @Test
    void encodesHlsLadderAndThumbnail() throws Exception {
        assumeTrue(isRunnable("ffmpeg") && isRunnable("ffprobe"),
                "FFmpeg not available on this machine");
        Path input = work.resolve("sample.mp4");
        Process gen = new ProcessBuilder("ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-f", "lavfi", "-i", "testsrc=size=640x360:rate=30:duration=2",
                "-f", "lavfi", "-i", "sine=frequency=440:duration=2",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
                input.toString()).redirectErrorStream(true).start();
        assertEquals(0, gen.waitFor(), "sample generation failed");

        FfmpegTranscoder transcoder = new FfmpegTranscoder("ffmpeg", "ffprobe", Duration.ofMinutes(2));
        Transcoder.Result result = transcoder.transcode(input, work.resolve("out"),
                Transcoder.defaultLadder());

        assertTrue(result.durationSeconds() > 1.5 && result.durationSeconds() < 3.0,
                "duration=" + result.durationSeconds());
        assertEquals(3, result.renditions().size());
        for (Transcoder.RenditionOutput output : result.renditions()) {
            assertTrue(Files.isRegularFile(output.manifest()), output.spec().qualityLabel());
            String playlist = Files.readString(output.manifest());
            assertTrue(playlist.contains("#EXTM3U"), playlist);
            assertTrue(playlist.contains(".ts"), playlist);
            assertTrue(output.files().stream().anyMatch(f -> f.toString().endsWith(".ts")));
        }
        assertTrue(Files.isRegularFile(result.thumbnail()));
        assertTrue(Files.size(result.thumbnail()) > 0);
    }

    private static boolean isRunnable(String binary) {
        try {
            Process p = new ProcessBuilder(binary, "-version")
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .start();
            return p.waitFor() == 0;
        } catch (Exception e) {
            return false;
        }
    }
}
