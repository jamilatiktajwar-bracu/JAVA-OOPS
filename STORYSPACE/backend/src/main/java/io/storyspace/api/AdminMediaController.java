package io.storyspace.api;

import io.storyspace.catalog.Title;
import io.storyspace.catalog.TitleRepository;
import io.storyspace.media.MediaAsset;
import io.storyspace.media.MediaAssetRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/admin/media")
@PreAuthorize("hasRole('ADMIN')")
public class AdminMediaController {
    private static final Pattern PROVIDER = Pattern.compile("[A-Z][A-Z0-9_-]{1,39}");
    private static final Pattern OBJECT_KEY = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._/+=@-]{0,510}");
    private static final Pattern COUNTRY_CODES = Pattern.compile("[A-Z]{2}(,[A-Z]{2})*");
    private static final List<String> CONTENT_TYPES = List.of(
            "application/vnd.apple.mpegurl",
            "application/x-mpegurl",
            "application/dash+xml"
    );

    private final TitleRepository titles;
    private final MediaAssetRepository assets;

    public AdminMediaController(TitleRepository titles, MediaAssetRepository assets) {
        this.titles = titles;
        this.assets = assets;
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
            boolean rightsVerified,
            boolean ingestVerified,
            @NotBlank @Size(max = 24) String status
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No media asset is configured for this title."));
    }

    @PutMapping("/titles/{titleId}")
    public MediaAssetDto upsert(@PathVariable UUID titleId, @Valid @RequestBody UpsertMediaAsset request) {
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
        String status = request.status().trim().toUpperCase(Locale.ROOT);

        validateRequest(provider, objectKey, manifestKey, contentType, agreement,
                territoryList, request.rightsStart(), request.rightsEnd(),
                request.rightsVerified(), request.ingestVerified(), status);

        MediaAsset asset = assets.findByTitle_Id(titleId).orElseGet(() ->
                new MediaAsset(title, provider, objectKey, manifestKey, contentType, holder,
                        agreement, territoryList, request.rightsStart(), request.rightsEnd(),
                        request.rightsVerified(), request.ingestVerified(), status));
        asset.configure(provider, objectKey, manifestKey, contentType, holder, agreement,
                territoryList, request.rightsStart(), request.rightsEnd(),
                request.rightsVerified(), request.ingestVerified(), status);
        return dto(assets.save(asset));
    }

    @PostMapping("/titles/{titleId}/revoke")
    public MediaAssetDto revoke(@PathVariable UUID titleId) {
        requireTitle(titleId);
        MediaAsset asset = assets.findByTitle_Id(titleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No media asset is configured for this title."));
        asset.configure(asset.getProviderKey(), asset.getStorageObjectKey(), asset.getManifestObjectKey(),
                asset.getContentType(), asset.getRightsHolder(), asset.getAgreementReference(),
                asset.getTerritories(), asset.getRightsStart(), asset.getRightsEnd(),
                asset.isRightsVerified(), asset.isIngestVerified(), "REVOKED");
        return dto(assets.save(asset));
    }

    private Title requireTitle(UUID titleId) {
        return titles.findById(titleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Catalogue title not found."));
    }

    private void validateRequest(String provider, String objectKey, String manifestKey,
                                 String contentType, String agreement, String territories,
                                 Instant rightsStart, Instant rightsEnd,
                                 boolean rightsVerified, boolean ingestVerified, String status) {
        if (!PROVIDER.matcher(provider).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provider key must be an uppercase provider identifier.");
        }
        validateObjectKey(objectKey, "Storage object key");
        validateObjectKey(manifestKey, "Manifest object key");
        if (!CONTENT_TYPES.contains(contentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only HLS or DASH manifest content types are supported.");
        }
        if (agreement.isBlank() || territories.isBlank() || !COUNTRY_CODES.matcher(territories).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a contract reference and comma-separated ISO 3166-1 alpha-2 territory codes.");
        }
        if (rightsStart == null || (rightsEnd != null && !rightsEnd.isAfter(rightsStart))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The rights end must be later than the rights start.");
        }
        if (!List.of("INGEST_PENDING", "READY", "REVOKED").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported media asset status.");
        }
        if ("READY".equals(status) && (!rightsVerified || !ingestVerified)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A media asset cannot be marked READY until both rights and ingest quality are verified.");
        }
    }

    private void validateObjectKey(String value, String label) {
        if (!OBJECT_KEY.matcher(value).matches() || value.contains("..") || value.startsWith("/")
                || value.contains("//") || value.contains("\\") || value.contains(":")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    label + " must be a private object-storage key, not a URL or file-system path.");
        }
    }

    private MediaAssetDto dto(MediaAsset asset) {
        return new MediaAssetDto(
                asset.getId(), asset.getTitle().getId(), asset.getTitle().getName(),
                asset.getProviderKey(), asset.getStorageObjectKey(), asset.getManifestObjectKey(),
                asset.getContentType(), asset.getRightsHolder(), asset.getAgreementReference(),
                asset.getTerritories(), asset.getRightsStart(), asset.getRightsEnd(),
                asset.isRightsVerified(), asset.isIngestVerified(), asset.getStatus(), asset.getCreatedAt(), asset.getUpdatedAt()
        );
    }
}
