package io.storyspace.transcode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

/**
 * FFmpeg-backed {@link Transcoder}: probes duration with ffprobe, encodes
 * each ladder rung as HLS (H.264 + AAC, 6s segments, VOD playlist, never
 * upscaling beyond the source height), and extracts a JPEG thumbnail.
 * Every external process is time-boxed; a non-zero exit or timeout fails
 * the job with the tail of stderr as the reason.
 */
public class FfmpegTranscoder implements Transcoder {

    private final String ffmpegPath;
    private final String ffprobePath;
    private final Duration processTimeout;

    public FfmpegTranscoder(String ffmpegPath, String ffprobePath, Duration processTimeout) {
        this.ffmpegPath = ffmpegPath;
        this.ffprobePath = ffprobePath;
        this.processTimeout = processTimeout;
    }

    @Override
    public Result transcode(Path input, Path workDir, List<RenditionSpec> ladder) throws TranscodeException {
        try {
            Files.createDirectories(workDir);
        } catch (IOException e) {
            throw new TranscodeException("Cannot create transcode work directory", e);
        }
        double duration = probeDurationSeconds(input);
        List<RenditionOutput> outputs = new ArrayList<>();
        for (RenditionSpec spec : ladder) {
            Path dir = workDir.resolve(spec.qualityLabel());
            try {
                Files.createDirectories(dir);
            } catch (IOException e) {
                throw new TranscodeException("Cannot create rendition directory for " + spec.qualityLabel(), e);
            }
            run(renditionCommand(ffmpegPath, input, spec, dir), "ffmpeg " + spec.qualityLabel());
            Path manifest = dir.resolve("index.m3u8");
            if (!Files.isRegularFile(manifest)) {
                throw new TranscodeException("ffmpeg produced no HLS manifest for " + spec.qualityLabel());
            }
            outputs.add(new RenditionOutput(spec, manifest, listFiles(dir)));
        }
        Path thumbnail = workDir.resolve("thumbnail.jpg");
        double at = Math.min(1.0, duration / 2.0);
        run(thumbnailCommand(ffmpegPath, input, at, thumbnail), "ffmpeg thumbnail");
        if (!Files.isRegularFile(thumbnail)) {
            throw new TranscodeException("ffmpeg produced no thumbnail");
        }
        return new Result(duration, outputs, thumbnail);
    }

    double probeDurationSeconds(Path input) throws TranscodeException {
        String out = runCapturing(probeCommand(ffprobePath, input), "ffprobe");
        try {
            double duration = Double.parseDouble(out.trim());
            if (duration <= 0) throw new NumberFormatException("non-positive duration");
            return duration;
        } catch (NumberFormatException e) {
            throw new TranscodeException("ffprobe returned an unusable duration: '" + out.trim() + "'", e);
        }
    }

    // --- Command construction (static so tests can pin the exact flags) ---

    static List<String> probeCommand(String ffprobePath, Path input) {
        return List.of(ffprobePath, "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                input.toString());
    }

    static List<String> renditionCommand(String ffmpegPath, Path input, RenditionSpec spec, Path outDir) {
        int maxrate = spec.bitrateKbps();
        int bufsize = spec.bitrateKbps() * 2;
        return List.of(ffmpegPath, "-hide_banner", "-loglevel", "error", "-y",
                "-i", input.toString(),
                "-map", "0:v:0", "-map", "0:a?",
                // Cap at the rung height, never upscale, keep aspect, even dims.
                "-vf", "scale=-2:'min(" + spec.height() + ",ih)',fps=30",
                "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p",
                "-b:v", maxrate + "k", "-maxrate", maxrate + "k", "-bufsize", bufsize + "k",
                "-g", "180", "-keyint_min", "180", "-sc_threshold", "0",
                "-c:a", "aac", "-b:a", "128k", "-ac", "2",
                "-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod",
                "-hls_segment_filename", outDir.resolve("seg_%05d.ts").toString(),
                outDir.resolve("index.m3u8").toString());
    }

    static List<String> thumbnailCommand(String ffmpegPath, Path input, double atSeconds, Path output) {
        return List.of(ffmpegPath, "-hide_banner", "-loglevel", "error", "-y",
                "-ss", String.format(Locale.ROOT, "%.3f", atSeconds),
                "-i", input.toString(),
                "-frames:v", "1",
                "-vf", "scale='min(640,iw)':-2",
                "-q:v", "3",
                output.toString());
    }

    // --- Process execution ---

    private void run(List<String> command, String label) throws TranscodeException {
        runCapturing(command, label);
    }

    private String runCapturing(List<String> command, String label) throws TranscodeException {
        Path stderrFile;
        Path stdoutFile;
        try {
            stderrFile = Files.createTempFile("storyspace-transcode-", ".log");
            stdoutFile = Files.createTempFile("storyspace-transcode-", ".out");
        } catch (IOException e) {
            throw new TranscodeException("Cannot allocate log file for " + label, e);
        }
        try {
            // Both streams go to files: a chatty encoder can never deadlock
            // the worker on a full pipe buffer.
            Process process = new ProcessBuilder(command)
                    .redirectError(stderrFile.toFile())
                    .redirectOutput(stdoutFile.toFile())
                    .start();
            boolean finished = process.waitFor(processTimeout.toSeconds(), TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new TranscodeException(label + " timed out after " + processTimeout.toSeconds() + "s");
            }
            String stdout = Files.readString(stdoutFile, StandardCharsets.UTF_8);
            if (process.exitValue() != 0) {
                throw new TranscodeException(label + " exited " + process.exitValue() + ": " + tail(stderrFile));
            }
            return stdout;
        } catch (IOException e) {
            throw new TranscodeException(label + " could not start (" + command.get(0) + "): " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new TranscodeException(label + " was interrupted", e);
        } finally {
            try {
                Files.deleteIfExists(stderrFile);
                Files.deleteIfExists(stdoutFile);
            } catch (IOException ignored) {
                // Temp log cleanup must never mask the real result.
            }
        }
    }

    private static String tail(Path file) {
        try {
            String text = Files.readString(file).strip();
            return text.length() <= 500 ? text : text.substring(text.length() - 500);
        } catch (IOException e) {
            return "(no stderr captured)";
        }
    }

    private static List<Path> listFiles(Path dir) throws TranscodeException {
        try (Stream<Path> stream = Files.list(dir)) {
            return stream.filter(Files::isRegularFile)
                    .sorted(Comparator.comparing(p -> p.getFileName().toString()))
                    .toList();
        } catch (IOException e) {
            throw new TranscodeException("Cannot list transcoded files in " + dir, e);
        }
    }
}
