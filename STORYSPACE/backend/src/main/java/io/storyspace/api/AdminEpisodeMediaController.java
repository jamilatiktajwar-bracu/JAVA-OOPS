package io.storyspace.api;

import io.storyspace.accounts.Account;
import io.storyspace.catalog.Episode;
import io.storyspace.catalog.EpisodeRepository;
import io.storyspace.media.*;
import io.storyspace.service.CurrentAccount;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/admin/catalog/episodes/{episodeId}/media")
@PreAuthorize("hasRole('ADMIN')")
public class AdminEpisodeMediaController {
    private static final Pattern KEY = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._/+=@-]{0,510}");
    private static final Pattern HASH = Pattern.compile("[A-Fa-f0-9]{64}");
    private static final List<String> MANIFESTS = List.of(
            "application/vnd.apple.mpegurl", "application/x-mpegurl", "application/dash+xml");
    private static final List<String> SOURCES = List.of("video/mp4", "video/quicktime", "video/webm");
    private final CurrentAccount current;
    private final EpisodeRepository episodes;
    private final EpisodeMediaAssetRepository assets;
    private final EpisodeMediaIngestProvider ingest;

    public AdminEpisodeMediaController(CurrentAccount current, EpisodeRepository episodes,
            EpisodeMediaAssetRepository assets, EpisodeMediaIngestProvider ingest) {
        this.current=current; this.episodes=episodes; this.assets=assets; this.ingest=ingest;
    }

    public record ConfigureRequest(@NotBlank @Size(max=40) String providerKey,
            @NotBlank @Size(max=512) String storageObjectKey,
            @NotBlank @Size(max=512) String manifestObjectKey,
            @NotBlank @Size(max=120) String contentType,
            @NotBlank @Size(max=200) String rightsHolder,
            @NotBlank @Size(max=120) String agreementReference,
            @NotBlank @Size(max=1000) String territories,
            @NotNull Instant rightsStart, Instant rightsEnd, boolean rightsVerified) {}
    public record UploadRequest(@NotBlank @Size(max=180) String fileName,
            @NotBlank String contentType, @Min(1) @Max(53687091200L) long sizeBytes) {}
    public record UploadResponse(String uploadId, String uploadUrl, String method,
            Map<String,String> headers, Instant expiresAt) {}

    @PutMapping
    public Map<String,Object> configure(@PathVariable UUID episodeId,
            @Valid @RequestBody ConfigureRequest input) {
        Episode episode = requireEpisode(episodeId);
        String provider=input.providerKey().trim().toUpperCase(Locale.ROOT);
        String object=input.storageObjectKey().trim(), manifest=input.manifestObjectKey().trim();
        String type=input.contentType().trim().toLowerCase(Locale.ROOT);
        String territories=java.util.Arrays.stream(input.territories().toUpperCase(Locale.ROOT).split(","))
                .map(String::trim).distinct().sorted().collect(java.util.stream.Collectors.joining(","));
        if (!provider.matches("[A-Z][A-Z0-9_-]{1,39}") || !KEY.matcher(object).matches()
                || !KEY.matcher(manifest).matches() || !MANIFESTS.contains(type)
                || !territories.matches("[A-Z]{2}(,[A-Z]{2})*") || input.rightsEnd()!=null
                && !input.rightsEnd().isAfter(input.rightsStart())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid media or license configuration.");
        }
        EpisodeMediaAsset asset=assets.findByEpisode_Id(episodeId).orElse(null);
        if(asset!=null) throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Episode media configuration is immutable after creation; revoke and create a new asset through the provider workflow.");
        asset=new EpisodeMediaAsset(episode,provider,object,manifest,type,input.rightsHolder().trim(),
                input.agreementReference().trim(),territories,input.rightsStart(),input.rightsEnd(),input.rightsVerified());
        asset=assets.save(asset);
        return Map.of("assetId",asset.getId(),"episodeId",episodeId,"status",asset.getStatus(),
                "rightsVerified",asset.isRightsVerified(),"ingestVerified",asset.isIngestVerified());
    }

    @PostMapping("/upload-session")
    public UploadResponse upload(@PathVariable UUID episodeId,@Valid @RequestBody UploadRequest input,
            HttpServletRequest request) {
        Account admin=current.require();
        EpisodeMediaAsset asset=requireAsset(episodeId);
        String filename=input.fileName().trim(), type=input.contentType().trim().toLowerCase(Locale.ROOT);
        if(filename.contains("/")||filename.contains("\\")||filename.contains("..")
                || !filename.matches("[A-Za-z0-9][A-Za-z0-9._ -]{0,179}")
                || !SOURCES.contains(type)||input.sizeBytes()>53687091200L)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid source file.");
        var grant=ingest.createUploadSession(asset,admin,filename,type,input.sizeBytes(),request)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Episode ingest provider is not connected; no upload URL was issued."));
        Instant now=Instant.now(); URI uri;
        try { uri=URI.create(grant.uploadUrl()); } catch(Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid upload provider URL.");
        }
        if(!"https".equalsIgnoreCase(uri.getScheme())||uri.getHost()==null
                || !List.of("PUT","POST").contains(grant.method().toUpperCase(Locale.ROOT))
                || grant.expiresAt()==null||!grant.expiresAt().isAfter(now.plusSeconds(5))
                || grant.expiresAt().isAfter(now.plus(15,ChronoUnit.MINUTES))
                || grant.uploadId()==null||grant.uploadId().isBlank()||grant.uploadId().length()>200)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid or unsafe upload grant.");
        asset.recordUploadSession(grant.uploadId()); assets.save(asset);
        return new UploadResponse(grant.uploadId(),grant.uploadUrl(),grant.method().toUpperCase(Locale.ROOT),
                grant.headers()==null?Map.of():Map.copyOf(grant.headers()),grant.expiresAt());
    }

    @PostMapping("/verify-ingest")
    public Map<String,Object> verify(@PathVariable UUID episodeId,HttpServletRequest request) {
        Account admin=current.require(); EpisodeMediaAsset asset=requireAsset(episodeId);
        var result=ingest.inspect(asset,admin,request).orElseThrow(()->new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,"Episode ingest verification provider is not connected."));
        if(!result.complete()||asset.getUploadSessionId()==null||!asset.getUploadSessionId().equals(result.uploadSessionId())
                ||result.manifestObjectKey()==null||!KEY.matcher(result.manifestObjectKey()).matches()
                ||!MANIFESTS.contains(result.manifestContentType())
                ||result.sourceChecksum()==null||!HASH.matcher(result.sourceChecksum()).matches()
                ||result.manifestChecksum()==null||!HASH.matcher(result.manifestChecksum()).matches()
                ||result.durationSeconds()==null||result.durationSeconds()<=0)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Episode ingest evidence is incomplete or does not match the active upload.");
        asset.applyVerifiedIngest(result.manifestObjectKey(),result.manifestContentType(),
                result.sourceChecksum().toLowerCase(Locale.ROOT),result.manifestChecksum().toLowerCase(Locale.ROOT),
                result.durationSeconds());
        assets.save(asset);
        return Map.of("episodeId",episodeId,"status",asset.getStatus(),"ingestVerified",asset.isIngestVerified(),
                "durationSeconds",asset.getDurationSeconds(),"sourceChecksum",asset.getSourceChecksum(),
                "manifestChecksum",asset.getManifestChecksum());
    }

    private Episode requireEpisode(UUID id) {
        return episodes.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Episode not found."));
    }
    private EpisodeMediaAsset requireAsset(UUID id) {
        requireEpisode(id);
        return assets.findByEpisode_Id(id).orElseThrow(()->new ResponseStatusException(
                HttpStatus.NOT_FOUND,"Episode media asset is not configured."));
    }
}