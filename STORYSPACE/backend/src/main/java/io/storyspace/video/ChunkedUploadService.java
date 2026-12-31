package io.storyspace.video;

import io.storyspace.accounts.Account;
import io.storyspace.config.StorageConfig.StorageUnavailableException;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.video.VideoDtos.CreateUploadSessionRequest;
import io.storyspace.video.VideoDtos.UploadSessionDto;
import io.storyspace.video.VideoDtos.VideoDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.SequenceInputStream;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Resumable chunked ingest for large originals (roadmap #7 follow-up): the
 * single-request multipart upload stays for small files, but a creator on a
 * flaky connection can declare the file, PUT fixed-size parts in any order,
 * ask which parts the server already holds after a drop, and complete —
 * the server assembles the parts into the original object and verifies
 * exact size, container magic bytes and the declared whole-file SHA-256
 * when one was given. Parts live in object storage under derived private
 * keys; storage stays fail-closed until a provider is configured, so part
 * PUTs answer an honest 503 until then. Sessions expire (default 24h) and
 * their part objects are cleaned up on abort/expiry/completion.
 */
@Service
public class ChunkedUploadService {

    private final VideoAssetRepository assets;
    private final VideoAssetService videoService;
    private final UploadSessionRepository sessions;
    private final UploadPartRepository parts;
    private final ObjectStorage storage;
    private final long maxUploadBytes;
    private final long minChunkBytes;
    private final long maxChunkBytes;
    private final Duration sessionTtl;

    public ChunkedUploadService(VideoAssetRepository assets, VideoAssetService videoService,
                                UploadSessionRepository sessions, UploadPartRepository parts,
                                ObjectStorage storage,
                                @Value("${app.uploads.max-video-bytes:2147483648}") long maxUploadBytes,
                                @Value("${app.uploads.min-chunk-bytes:262144}") long minChunkBytes,
                                @Value("${app.uploads.max-chunk-bytes:16777216}") long maxChunkBytes,
                                @Value("${app.uploads.session-ttl-hours:24}") long sessionTtlHours) {
        this.assets = assets;
        this.videoService = videoService;
        this.sessions = sessions;
        this.parts = parts;
        this.storage = storage;
        this.maxUploadBytes = maxUploadBytes;
        this.minChunkBytes = minChunkBytes;
        this.maxChunkBytes = maxChunkBytes;
        this.sessionTtl = Duration.ofHours(sessionTtlHours);
    }

    public UploadSessionDto create(Account owner, UUID videoId, CreateUploadSessionRequest request) {
        VideoAsset asset = requireOwnUploadable(owner, videoId);
        String contentType = request.contentType().trim().toLowerCase();
        if (VideoUploadService.extensionFor(contentType) == null) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only MP4, WebM, MOV and MKV uploads are accepted.");
        }
        if (request.totalBytes() > maxUploadBytes) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "Video exceeds the " + maxUploadBytes + "-byte upload limit.");
        }
        if (request.chunkBytes() < minChunkBytes || request.chunkBytes() > maxChunkBytes) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "chunkBytes must be between " + minChunkBytes + " and " + maxChunkBytes + ".");
        }
        String sha256 = normalizeSha256(request.sha256());
        UploadSession session = sessions.save(new UploadSession(asset, owner, contentType,
                request.totalBytes(), request.chunkBytes(), sha256, Instant.now().plus(sessionTtl)));
        return UploadSessionDto.from(session, List.of());
    }

    /** Resume check: status plus the part numbers already on the server. */
    public UploadSessionDto status(Account owner, UUID videoId, UUID sessionId) {
        UploadSession session = requireOwnSession(owner, videoId, sessionId);
        expireIfNeeded(session);
        return dto(session);
    }

    /**
     * Store one part. Exact size is enforced (every part but the last is
     * exactly chunkBytes), part 1 is magic-byte checked immediately so a
     * spoofed file fails fast, and re-putting a part replaces it — that is
     * how a client repairs a corrupted chunk before completing.
     */
    public UploadSessionDto putPart(Account owner, UUID videoId, UUID sessionId,
                                    int partNumber, MultipartFile file) {
        UploadSession session = requireOwnSession(owner, videoId, sessionId);
        requireActive(session);
        if (partNumber < 1 || partNumber > session.getTotalParts()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "partNumber must be between 1 and " + session.getTotalParts() + ".");
        }
        long expected = session.expectedPartBytes(partNumber);
        if (file == null || file.isEmpty() || file.getSize() != expected) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Part " + partNumber + " must be exactly " + expected + " bytes.");
        }
        ObjectStorage.StoredObject stored;
        try (InputStream raw = file.getInputStream()) {
            InputStream content = raw;
            if (partNumber == 1) {
                byte[] head = raw.readNBytes(16);
                if (!VideoUploadService.magicMatches(session.getContentType(), head)) {
                    throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                            "File contents do not match the declared video type.");
                }
                content = new SequenceInputStream(new ByteArrayInputStream(head), raw);
            }
            stored = storage.put(partKey(session, partNumber), content, expected, session.getContentType());
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Upload part could not be stored. Please retry.");
        }
        UploadPart part = parts.findBySessionIdAndPartNumber(sessionId, partNumber)
                .orElseGet(() -> new UploadPart(session, partNumber, stored.sizeBytes(), stored.sha256Hex()));
        part.replace(stored.sizeBytes(), stored.sha256Hex());
        parts.save(part);
        return dto(session);
    }

    /**
     * Assemble the parts into the original object. Idempotent once completed.
     * A checksum mismatch leaves the session active so the client can repair
     * parts and retry; nothing is attached to the video until every check
     * passes.
     */
    public VideoDto complete(Account owner, UUID videoId, UUID sessionId) {
        UploadSession session = requireOwnSession(owner, videoId, sessionId);
        if (session.getStatus() == UploadSession.Status.COMPLETED) {
            return videoService.getVisible(owner, videoId);
        }
        requireActive(session);
        List<UploadPart> received = parts.findBySessionIdOrderByPartNumberAsc(sessionId);
        if (received.size() != session.getTotalParts()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Upload is incomplete: " + received.size() + " of "
                            + session.getTotalParts() + " parts received.");
        }
        VideoAsset asset = session.getVideo();
        if (asset.getStatus() != VideoStatus.UPLOADED || asset.getOriginalObjectKey() != null) {
            abortAndClean(session);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This video already has an original or is past the upload stage.");
        }
        String key = "videos/" + asset.getId() + "/original."
                + VideoUploadService.extensionFor(session.getContentType());
        ObjectStorage.StoredObject stored;
        try {
            stored = storage.put(key, new PartsInputStream(session), session.getTotalBytes(),
                    session.getContentType());
        } catch (StorageUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Upload could not be assembled. Please retry.");
        }
        if (session.getExpectedSha256() != null
                && !session.getExpectedSha256().equals(stored.sha256Hex())) {
            deleteQuietly(key);
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Assembled file checksum does not match the declared SHA-256; "
                            + "re-upload the corrupted parts and complete again.");
        }
        try {
            asset.attachOriginal(stored.key(), session.getContentType(),
                    stored.sizeBytes(), stored.sha256Hex());
            assets.save(asset);
        } catch (RuntimeException e) {
            deleteQuietly(stored.key());
            throw e;
        }
        session.markCompleted();
        sessions.save(session);
        deletePartObjects(session);
        return videoService.getVisible(owner, videoId);
    }

    /** Abort an active session and delete its part objects; idempotent. */
    public UploadSessionDto abort(Account owner, UUID videoId, UUID sessionId) {
        UploadSession session = requireOwnSession(owner, videoId, sessionId);
        if (session.getStatus() == UploadSession.Status.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A completed upload cannot be aborted.");
        }
        if (session.getStatus() == UploadSession.Status.ACTIVE) {
            abortAndClean(session);
        }
        return dto(session);
    }

    private VideoAsset requireOwnUploadable(Account owner, UUID videoId) {
        VideoAsset asset = videoService.requireVisible(owner, videoId);
        if (!asset.getOwner().getId().equals(owner.getId())) {
            // Admins can view but not upload into someone else's library.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Video not found.");
        }
        if (asset.getStatus() != VideoStatus.UPLOADED || asset.getOriginalObjectKey() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This video already has an original or is past the upload stage.");
        }
        return asset;
    }

    private UploadSession requireOwnSession(Account owner, UUID videoId, UUID sessionId) {
        UploadSession session = sessions.findByIdAndVideoId(sessionId, videoId)
                .filter(s -> s.getOwner().getId().equals(owner.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Upload session not found."));
        return session;
    }

    private void requireActive(UploadSession session) {
        expireIfNeeded(session);
        switch (session.getStatus()) {
            case ACTIVE -> { }
            case EXPIRED -> throw new ResponseStatusException(HttpStatus.GONE,
                    "This upload session has expired; start a new one.");
            case ABORTED -> throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This upload session was aborted.");
            case COMPLETED -> throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This upload session is already completed.");
        }
    }

    private void expireIfNeeded(UploadSession session) {
        if (session.isExpiredAt(Instant.now())) {
            session.markExpired();
            sessions.save(session);
            deletePartObjects(session);
            parts.deleteAll(parts.findBySessionIdOrderByPartNumberAsc(session.getId()));
        }
    }

    private void abortAndClean(UploadSession session) {
        session.markAborted();
        sessions.save(session);
        deletePartObjects(session);
        parts.deleteAll(parts.findBySessionIdOrderByPartNumberAsc(session.getId()));
    }

    private UploadSessionDto dto(UploadSession session) {
        return UploadSessionDto.from(session,
                parts.findBySessionIdOrderByPartNumberAsc(session.getId()));
    }

    private static String partKey(UploadSession session, int partNumber) {
        return "videos/" + session.getVideo().getId() + "/uploads/" + session.getId()
                + "/part-" + String.format("%05d", partNumber);
    }

    private void deletePartObjects(UploadSession session) {
        for (int n = 1; n <= session.getTotalParts(); n++) {
            deleteQuietly(partKey(session, n));
        }
    }

    private void deleteQuietly(String key) {
        try {
            storage.delete(key);
        } catch (IOException | RuntimeException ignored) {
            // Orphaned part objects are preferable to masking the real outcome.
        }
    }

    private static String normalizeSha256(String sha256) {
        if (sha256 == null || sha256.isBlank()) return null;
        String normalized = sha256.trim().toLowerCase();
        if (!normalized.matches("[0-9a-f]{64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "sha256 must be 64 hexadecimal characters.");
        }
        return normalized;
    }

    /**
     * Streams parts 1..N in order, opening each object only when the previous
     * one is exhausted — assembling an 8,000-part upload never holds 8,000
     * open streams. Magic bytes were verified when part 1 was PUT.
     */
    private final class PartsInputStream extends InputStream {
        private final UploadSession session;
        private int nextPart = 1;
        private InputStream current;

        PartsInputStream(UploadSession session) {
            this.session = session;
        }

        @Override
        public int read() throws IOException {
            byte[] one = new byte[1];
            int n = read(one, 0, 1);
            return n == -1 ? -1 : one[0] & 0xFF;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            if (len == 0) return 0;
            while (true) {
                if (current == null) {
                    if (nextPart > session.getTotalParts()) return -1;
                    current = storage.get(partKey(session, nextPart++));
                }
                int n = current.read(b, off, len);
                if (n != -1) return n;
                current.close();
                current = null;
            }
        }

        @Override
        public void close() throws IOException {
            if (current != null) current.close();
            current = null;
        }
    }
}
