package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.catalog.Title;
import io.storyspace.catalog.TitleRepository;
import io.storyspace.media.MediaAsset;
import io.storyspace.media.MediaAssetRepository;
import io.storyspace.media.MediaIngestProvider;
import io.storyspace.service.CurrentAccount;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/admin/media")
@PreAuthorize("hasRole('ADMIN')")
public class AdminMediaController {
    private static final Pattern PROVIDER = Pattern.compile("[A-Z][A-Z0-9_-]{1,39}");
    private static final Pattern OBJECT_KEY = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._/+=@-]{0,510}");
    private static final Pattern COUNTRY_CODES = Pattern.compile("[A-Z]{2}(,[A-Z]{2})*");
    private static final Pattern SHA256 = Pattern.compile("[A-Fa-f0-9]{64}");
    private static final Pattern FILE_NAME = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._ -]{0,179}");
    private static final List<String> MANIFEST_TYPES = List.of(
            "application/vnd.apple.mpegurl", "application/x-mpegurl", "application/dash+xml");
    private static final List<String> SOURCE_TYPES = List.of("video/mp4", "video/quicktime", "video/webm");
    private static final long MAX_SOURCE_BYTES = 50L * 1024L * 1024L * 1024L;

    private final CurrentAccount current;
    private final TitleRepository titles;
    private final MediaAssetRepository assets;
    private final MediaIngestProvider ingest;

    public AdminMediaController(CurrentAccount current, TitleRepository titles,
                                MediaAssetRepository assets, MediaIngestProvider ingest) {
        this.current = current;
        this.titles = titles;
        this.assets = assets;
        this.ingest = ingest;
    }

    public record UpsertMediaAsset(
            @NotBlank @Size(max = 40) String providerKey,
            @NotBlank @Size(max = 512) String storageObjectKey,
            @NotBlank @Size(max = 512) String manifestObjectKey,
            @NotBlank @Size(max = 120) String contentType,
            @NotBlank @Size(max = 200) String rightsHolder,
            @NotBlank @Size(max = 120) String agreementReference,
            @NotBlank @Size(max = 1000) String territories,
            @NotNull Instant rightsStart,
            Instant rightsEnd,
            boolean rightsVerified
    ) {}

    public record UploadSessionRequest(
            @NotBlank @Size(max = 180) String fileName,
            @NotBlank @Size(max = 80) String contentType,
            @Min(1) @Max(53687091200L) long sizeBytes
    ) {}

    public record UploadSessionDto(
            String uploadId, String uploadUrl, String method,
            Map<String, String> headers, Instant expiresAt
    ) {}

    public record IngestResultDto(
            UUID assetId, UUID titleId, String titleName,
            boolean ingestVerified, String status, String manifestContentType,
            String sourceChecksum, String manifestChecksum, Long durationSeconds,
            Instant ingestVerifiedAt, Instant updatedAt
    ) {}

    public record MediaAssetDto(
            UUID assetId,
            UUID titleId,
            String titleName,
            String providerKey,
            String storageObjectKey,
            String manifestObjectKey,
            String contentType,
            String rightsHolder,
            String agreementReference,
            String territories,
            Instant rightsStart,
            Instant rightsEnd,
            boolean rightsVerified,
            boolean ingestVerified,
            String ingestProviderKey,
            String uploadSessionId,
            String sourceChecksum,
            String manifestChecksum,
            Long durationSeconds,
            Instant ingestVerifiedAt,
            String status,
            Instant createdAt,
            Instant updatedAt
    ) {}

    @GetMapping("/assets")
    public List<MediaAssetDto> list() {
        return assets.findAllByOrderByUpdatedAtDesc().stream().map(this::dto).toList();
    }

    @GetMapping("/titles/{titleId}")
    public MediaAssetDto byTitle(@PathVariable UUID titleId) {
        requireTitle(titleId);
        return assets.findByTitle_Id(titleId).map(this::dto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No media asset is configured for this title."));
    }

    @PutMapping("/titles/{titleId}")
    public MediaAssetDto upsert(@PathVariable UUID titleId,
                                @Valid @RequestBody UpsertMediaAsset request) {
        Title title = requireTitle(titleId);
        String provider = request.providerKey().trim().toUpperCase(Locale.ROOT);
        String objectKey = request.storageObjectKey().trim();
        String manifestKey = request.manifestObjectKey().trim();
        String contentType = request.contentType().trim().toLowerCase(Locale.ROOT);
        String holder = request.rightsHolder().trim();
        String agreement = request.agreementReference().trim();
        String territoryList = Arrays.stream(request.territories().toUpperCase(Locale.ROOT).split(","))
                .map(String::trim).filter(value -> !value.isBlank()).distinct().sorted()
                .collect(java.util.stream.Collectors.joining(","));

        validateConfiguration(provider, objectKey, manifestKey, contentType, holder,
                agreement, territoryList, request.rightsStart(), request.rightsEnd());

        MediaAsset asset = assets.findByTitle_Id(titleId).orElse(null);
        if (asset == null) {
            asset = new MediaAsset(title, provider, objectKey, manifestKey, contentType, holder,
                    agreement, territoryList, request.rightsStart(), request.rightsEnd(),
                    request.rightsVerified(), false, "INGEST_PENDING");
        } else {
            boolean mediaConfigurationChanged =
                    !Objects.equals(asset.getProviderKey(), provider)
                    || !Objects.equals(asset.getStorageObjectKey(), objectKey)
                    || !Objects.equals(asset.getManifestObjectKey(), manifestKey)
                    || !Objects.equals(asset.getContentType(), contentType);
            boolean keepIngestVerification = asset.isIngestVerified() && !mediaConfigurationChanged;
            String nextStatus;
            if ("REVOKED".equals(asset.getStatus()) && !mediaConfigurationChanged) {
                nextStatus = "REVOKED";
            } else {
                nextStatus = keepIngestVerification && request.rightsVerified() ? "READY" : "INGEST_PENDING";
            }
            asset.configure(provider, objectKey, manifestKey, contentType, holder, agreement,
                    territoryList, request.rightsStart(), request.rightsEnd(),
                    request.rightsVerified(), keepIngestVerification, nextStatus);
        }
        return dto(assets.save(asset));
    }

    @PostMapping("/titles/{titleId}/upload-session")
    public UploadSessionDto uploadSession(@PathVariable UUID titleId,
                                          @Valid @RequestBody UploadSessionRequest input,
                                          HttpServletRequest request) {
        Account administrator = current.require();
        MediaAsset asset = requireAsset(titleId);
        if ("REVOKED".equals(asset.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This media asset is revoked. Update its configuration first.");
        }

        String fileName = input.fileName().trim();
        String sourceType = input.contentType().trim().toLowerCase(Locale.ROOT);
        if (!FILE_NAME.matcher(fileName).matches() || fileName.contains("..")
                || fileName.contains("/") || fileName.contains("\\")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a simple source filename without a path.");
        }
        if (!SOURCE_TYPES.contains(sourceType) || input.sizeBytes() < 1
                || input.sizeBytes() > MAX_SOURCE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Source must be MP4, QuickTime or WebM and no larger than 50 GiB.");
        }

        var session = ingest.createUploadSession(asset, administrator, fileName,
                sourceType, input.sizeBytes(), request);
        if (session.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Private media upload provider is not connected. No upload URL was issued.");
        }
        var grant = session.get();
        boolean secureUrl;
        try {
            URI uri = URI.create(grant.uploadUrl());
            secureUrl = "https".equalsIgnoreCase(uri.getScheme())
                    && uri.getHost() != null && uri.getUserInfo() == null;
        } catch (RuntimeException ex) {
            secureUrl = false;
        }
        String method = grant.method() == null ? "" : grant.method().toUpperCase(Locale.ROOT);
        Instant now = Instant.now();
        if (!secureUrl || !List.of("PUT", "POST").contains(method)
                || grant.expiresAt() == null
                || !grant.expiresAt().isAfter(now.plusSeconds(5))
                || grant.expiresAt().isAfter(now.plus(15, ChronoUnit.MINUTES))) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The upload provider returned an invalid or long-lived upload grant.");
        }
        Map<String, String> headers = grant.headers() == null ? Map.of() : Map.copyOf(grant.headers());
        headers.forEach((key, value) -> {
            if (key == null || !key.matches("[A-Za-z0-9-]{1,80}") || value == null
                    || value.length() > 2048 || value.contains("\r") || value.contains("\n")
                    || key.equalsIgnoreCase("cookie") || key.equalsIgnoreCase("host")) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "The upload provider returned an invalid request header.");
            }
        });
        if (grant.uploadId() == null || grant.uploadId().isBlank() || grant.uploadId().length() > 200) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The upload provider returned an invalid upload session identifier.");
        }
        // A new ingest supersedes the previous manifest. Disable playback until the provider verifies the replacement.
        asset.recordUploadSession(grant.uploadId());
        assets.save(asset);
        return new UploadSessionDto(grant.uploadId(), grant.uploadUrl(), method, headers, grant.expiresAt());
    }

    @PostMapping("/titles/{titleId}/verify-ingest")
    public ResponseEntity<?> verifyIngest(@PathVariable UUID titleId, HttpServletRequest request) {
        Account administrator = current.require();
        MediaAsset asset = requireAsset(titleId);
        if ("REVOKED".equals(asset.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A revoked media asset cannot be verified.");
        }
        var result = ingest.inspectIngest(asset, administrator, request);
        if (result.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Media ingest and manifest verification provider is not connected.");
        }
        var verified = result.get();
        if (asset.getUploadSessionId() == null || verified.uploadSessionId() == null
                || !asset.getUploadSessionId().equals(verified.uploadSessionId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The ingest provider result does not match the latest upload session.");
        }
        if (!verified.complete()) {
            return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of(
                    "titleId", titleId, "status", "INGEST_PENDING",
                    "message", "The provider is still ingesting or transcoding this source."
            ));
        }
        String manifestKey = verified.manifestObjectKey() == null ? "" : verified.manifestObjectKey().trim();
        String manifestType = verified.manifestContentType() == null ? "" :
                verified.manifestContentType().trim().toLowerCase(Locale.ROOT);
        String sourceChecksum = verified.sourceChecksum() == null ? "" : verified.sourceChecksum().trim();
        String manifestChecksum = verified.manifestChecksum() == null ? "" : verified.manifestChecksum().trim();
        if (!isPrivateObjectKey(manifestKey) || !MANIFEST_TYPES.contains(manifestType)
                || !SHA256.matcher(sourceChecksum).matches()
                || !SHA256.matcher(manifestChecksum).matches()
                || verified.durationSeconds() == null || verified.durationSeconds() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The ingest provider returned incomplete manifest, source/manifest checksum or duration verification.");
        }
        asset.applyIngestResult(manifestKey, manifestType, sourceChecksum,
                manifestChecksum, verified.durationSeconds(), Instant.now());
        MediaAsset saved = assets.save(asset);
        return ResponseEntity.ok(new IngestResultDto(saved.getId(), saved.getTitle().getId(),
                saved.getTitle().getName(), saved.isIngestVerified(), saved.getStatus(),
                manifestType, sourceChecksum, manifestChecksum, saved.getDurationSeconds(),
                saved.getIngestVerifiedAt(), saved.getUpdatedAt()));
    }

    @PostMapping("/titles/{titleId}/revoke")
    public MediaAssetDto revoke(@PathVariable UUID titleId) {
        MediaAsset asset = requireAsset(titleId);
        asset.markRevoked();
        return dto(assets.save(asset));
    }

    private Title requireTitle(UUID titleId) {
        return titles.findById(titleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Catalogue title not found."));
    }

    private MediaAsset requireAsset(UUID titleId) {
        requireTitle(titleId);
        return assets.findByTitle_Id(titleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No media asset is configured for this title."));
    }

    private void validateConfiguration(String provider, String objectKey, String manifestKey,
                                       String contentType, String holder, String agreement,
                                       String territories, Instant rightsStart, Instant rightsEnd) {
        if (!PROVIDER.matcher(provider).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provider key must be an uppercase provider identifier.");
        }
        if (!isPrivateObjectKey(objectKey) || !isPrivateObjectKey(manifestKey)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Storage and manifest references must be private object keys, not URLs or file-system paths.");
        }
        if (!MANIFEST_TYPES.contains(contentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only HLS or DASH manifest content types are supported.");
        }
        if (holder.isBlank() || agreement.isBlank() || territories.isBlank()
                || !COUNTRY_CODES.matcher(territories).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a rights holder, contract reference and comma-separated ISO alpha-2 territory codes.");
        }
        if (rightsStart == null || (rightsEnd != null && !rightsEnd.isAfter(rightsStart))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The rights end must be later than the rights start.");
        }
    }

    private boolean isPrivateObjectKey(String value) {
        return value != null && OBJECT_KEY.matcher(value).matches()
                && !value.contains("..") && !value.startsWith("/")
                && !value.contains("//") && !value.contains("\\")
                && !value.contains(":");
    }

    private MediaAssetDto dto(MediaAsset asset) {
        return new MediaAssetDto(
                asset.getId(), asset.getTitle().getId(), asset.getTitle().getName(),
                asset.getProviderKey(), asset.getStorageObjectKey(), asset.getManifestObjectKey(),
                asset.getContentType(), asset.getRightsHolder(), asset.getAgreementReference(),
                asset.getTerritories(), asset.getRightsStart(), asset.getRightsEnd(),
                asset.isRightsVerified(), asset.isIngestVerified(), asset.getIngestProviderKey(),
                asset.getUploadSessionId(), asset.getSourceChecksum(), asset.getManifestChecksum(),
                asset.getDurationSeconds(), asset.getIngestVerifiedAt(), asset.getStatus(),
                asset.getCreatedAt(), asset.getUpdatedAt()
        );
    }
}
