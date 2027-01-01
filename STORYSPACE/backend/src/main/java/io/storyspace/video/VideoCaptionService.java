package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.config.StorageConfig.StorageUnavailableException;
import io.storyspace.storage.ObjectStorage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Creator caption tracks (WebVTT). The owner uploads one track per
 * language; bytes go to object storage under a content-addressed key
 * that is never exposed. Listing/serving follows the video's public
 * posture: READY + PUBLIC + in-rights tracks are public, anything else
 * is visible only to the owner/admin (strangers get a plain 404, so a
 * private title's captions never leak). Storage stays fail-closed:
 * with no provider configured uploads honestly return 503.
 */
@Service
public class VideoCaptionService {

    static final int MAX_LANGUAGES = 10;

    private final VideoAssetRepository videos;
    private final VideoCaptionRepository captions;
    private final ObjectStorage storage;
    private final long maxCaptionBytes;

    public VideoCaptionService(VideoAssetRepository videos,
                               VideoCaptionRepository captions,
                               ObjectStorage storage,
                               @Value("${app.uploads.max-caption-bytes:524288}")
                               long maxCaptionBytes) {
        this.videos = videos;
        this.captions = captions;
        this.storage = storage;
        this.maxCaptionBytes = maxCaptionBytes;
    }

    public record CaptionDto(String language, String label, String url,
                             long sizeBytes, Instant updatedAt) {
        static CaptionDto from(VideoCaption caption) {
            return new CaptionDto(caption.getLanguage(), caption.getLabel(),
                    "/api/videos/" + caption.getVideo().getId()
                            + "/captions/" + caption.getLanguage(),
                    caption.getSizeBytes(), caption.getUpdatedAt());
        }
    }

    /** A servable caption track plus its strong ETag (the content hash). */
    public record CaptionTrack(byte[] bytes, String etag) {
    }

    @Transactional
    public CaptionDto upload(Account owner, UUID videoId, String rawLanguage,
                             String rawLabel, MultipartFile file) {
        VideoAsset video = requireOwned(owner, videoId);
        String language = normalizeLanguage(rawLanguage);
        String label = normalizeLabel(rawLabel, language);
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Upload a non-empty WebVTT (.vtt) file.");
        }
        if (file.getSize() > maxCaptionBytes) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Caption file exceeds the " + maxCaptionBytes + "-byte limit.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Caption file could not be read. Please retry.");
        }
        validateWebVtt(bytes);
        VideoCaption existing = captions
                .findByVideo_IdAndLanguage(videoId, language).orElse(null);
        if (existing == null && captions.countByVideo_Id(videoId) >= MAX_LANGUAGES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "At most " + MAX_LANGUAGES + " caption languages per video.");
        }
        String sha256 = sha256Hex(bytes);
        String key = "videos/" + videoId + "/captions/" + language + "-"
                + sha256.substring(0, 16) + ".vtt";
        String previousKey = existing == null ? null : existing.getObjectKey();
        try {
            storage.put(key, new ByteArrayInputStream(bytes), bytes.length,
                    "text/vtt; charset=utf-8");
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Caption file could not be stored. Please retry.");
        }
        try {
            VideoCaption saved;
            if (existing == null) {
                saved = captions.saveAndFlush(new VideoCaption(
                        video, language, label, key, sha256, bytes.length));
            } else {
                existing.replace(label, key, sha256, bytes.length);
                saved = captions.saveAndFlush(existing);
            }
            if (previousKey != null && !previousKey.equals(key)) {
                deleteQuietly(previousKey);
            }
            return CaptionDto.from(saved);
        } catch (RuntimeException e) {
            if (!key.equals(previousKey)) {
                deleteQuietly(key);
            }
            throw e;
        }
    }

    /** Idempotent: removing a language that is not set is still success. */
    @Transactional
    public void delete(Account owner, UUID videoId, String rawLanguage) {
        requireOwned(owner, videoId);
        String language = normalizeLanguage(rawLanguage);
        captions.findByVideo_IdAndLanguage(videoId, language).ifPresent(caption -> {
            String key = caption.getObjectKey();
            captions.delete(caption);
            captions.flush();
            deleteQuietly(key);
        });
    }

    @Transactional(readOnly = true)
    public List<CaptionDto> list(Account viewer, UUID videoId) {
        requireVisible(viewer, videoId);
        return captions.findByVideo_IdOrderByLanguageAsc(videoId).stream()
                .map(CaptionDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CaptionTrack serve(Account viewer, UUID videoId, String rawLanguage) {
        requireVisible(viewer, videoId);
        String language = normalizeLanguage(rawLanguage);
        VideoCaption caption = captions.findByVideo_IdAndLanguage(videoId, language)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No captions in that language."));
        try (InputStream in = storage.get(caption.getObjectKey())) {
            return new CaptionTrack(in.readAllBytes(),
                    "\"" + caption.getSha256() + "\"");
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "No captions in that language.");
        }
    }

    private VideoAsset requireOwned(Account owner, UUID videoId) {
        VideoAsset video = videos.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Video not found."));
        if (!video.getOwner().getId().equals(owner.getId())
                && !"ADMIN".equals(owner.getRole())) {
            // Strangers cannot tell the video exists at all.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        return video;
    }

    private VideoAsset requireVisible(Account viewer, UUID videoId) {
        VideoAsset video = videos.findById(videoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Video not found."));
        boolean privileged = viewer != null
                && (video.getOwner().getId().equals(viewer.getId())
                || "ADMIN".equals(viewer.getRole()));
        boolean publicVideo = video.getStatus() == VideoStatus.READY
                && video.getVisibility() == VideoVisibility.PUBLIC
                && video.withinRightsWindow(Instant.now());
        if (!privileged && !publicVideo) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        return video;
    }

    /** Lowercase BCP-47-style tag: en, bn, pt-br, zh-hant. */
    static String normalizeLanguage(String raw) {
        String language = raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
        if (!language.matches("[a-z]{2,3}(-[a-z0-9]{2,8})*") || language.length() > 16) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Caption language must be a tag like en, bn or pt-br.");
        }
        return language;
    }

    private static String normalizeLabel(String raw, String language) {
        String label = raw == null ? "" : raw.trim();
        if (label.isEmpty()) {
            label = language.toUpperCase(Locale.ROOT);
        }
        if (label.length() > 80) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Caption label must be at most 80 characters.");
        }
        return label;
    }

    /**
     * WebVTT sniffing: strict UTF-8, a WEBVTT signature line (optional
     * BOM, optional trailing text on the signature line per spec), and
     * at least one cue timing line. Anything else is 415, so a renamed
     * binary or an SRT file does not silently become a broken track.
     */
    static void validateWebVtt(byte[] bytes) {
        String text;
        try {
            text = StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException e) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Caption file must be UTF-8 WebVTT (.vtt).");
        }
        String body = text.startsWith("\uFEFF") ? text.substring(1) : text;
        boolean signature = body.equals("WEBVTT")
                || body.startsWith("WEBVTT\n") || body.startsWith("WEBVTT\r\n")
                || body.startsWith("WEBVTT ") || body.startsWith("WEBVTT\t");
        if (!signature || !body.contains("-->")) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Caption file must be WebVTT with at least one cue (.vtt).");
        }
    }

    private void deleteQuietly(String key) {
        try {
            storage.delete(key);
        } catch (IOException | RuntimeException ignored) {
            // Orphaned object is preferable to failing the request.
        }
    }

    private static String sha256Hex(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
