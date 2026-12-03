package io.storyspace.media;

import io.storyspace.accounts.Account;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;

/**
 * Boundary to a private upload, transcoding and manifest-inspection service.
 * Implementations must issue short-lived, single-purpose upload grants and verify
 * the resulting private object and adaptive manifest before reporting completion.
 */
public interface MediaIngestProvider {
    Optional<UploadSession> createUploadSession(
            MediaAsset asset, Account administrator, String fileName,
            String contentType, long sizeBytes, HttpServletRequest request);

    Optional<IngestResult> inspectIngest(
            MediaAsset asset, Account administrator, HttpServletRequest request);

    record UploadSession(
            String uploadId,
            String uploadUrl,
            String method,
            Map<String, String> headers,
            Instant expiresAt
    ) {}

    record IngestResult(
            boolean complete,
            String uploadSessionId,
            String manifestObjectKey,
            String manifestContentType,
            String sourceChecksum,
            String manifestChecksum,
            Long durationSeconds
    ) {}
}
