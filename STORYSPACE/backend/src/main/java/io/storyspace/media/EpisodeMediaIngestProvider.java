package io.storyspace.media;

import io.storyspace.accounts.Account;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;

/** Episode ingest boundary. Implementations must verify private objects and adaptive manifests. */
public interface EpisodeMediaIngestProvider {
    Optional<UploadSession> createUploadSession(EpisodeMediaAsset asset, Account admin,
            String filename, String contentType, long sizeBytes, HttpServletRequest request);
    Optional<IngestResult> inspect(EpisodeMediaAsset asset, Account admin, HttpServletRequest request);
    record UploadSession(String uploadId, String uploadUrl, String method,
            Map<String,String> headers, Instant expiresAt) {}
    record IngestResult(boolean complete, String uploadSessionId, String manifestObjectKey,
            String manifestContentType, String sourceChecksum, String manifestChecksum, Long durationSeconds) {}
}