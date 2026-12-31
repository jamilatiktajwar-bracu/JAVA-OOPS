package io.storyspace.config;

import io.storyspace.storage.LocalDiskObjectStorage;
import io.storyspace.storage.ObjectStorage;
import io.storyspace.storage.S3ObjectStorage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Storage provider selection, fail-closed by default:
 * <ul>
 *   <li>{@code app.storage.provider=none} (default) — uploads are refused
 *       with 503; no bytes are accepted anywhere.</li>
 *   <li>{@code local} — {@link LocalDiskObjectStorage} under
 *       {@code app.storage.local-root}.</li>
 *   <li>{@code s3} — {@link S3ObjectStorage} (AWS S3 / Cloudflare R2 /
 *       MinIO) once the owner sets endpoint, bucket, region and credentials
 *       via environment; any missing piece fails startup loudly, naming the
 *       missing variables but never their values.</li>
 *   <li>Anything else fails startup instead of silently dropping uploads.</li>
 * </ul>
 */
@Configuration
public class StorageConfig {

    @Bean
    ObjectStorage objectStorage(
            @Value("${app.storage.provider:none}") String provider,
            @Value("${app.storage.local-root:./data/uploads}") String localRoot,
            @Value("${app.storage.s3.endpoint:}") String s3Endpoint,
            @Value("${app.storage.s3.bucket:}") String s3Bucket,
            @Value("${app.storage.s3.region:}") String s3Region,
            @Value("${app.storage.s3.access-key:}") String s3AccessKey,
            @Value("${app.storage.s3.secret-key:}") String s3SecretKey,
            @Value("${app.storage.s3.path-style:}") String s3PathStyle) throws IOException {
        return switch (provider.trim().toLowerCase(Locale.ROOT)) {
            case "none", "disabled" -> new DisabledObjectStorage();
            case "local" -> new LocalDiskObjectStorage(Path.of(localRoot));
            case "s3" -> s3Storage(s3Endpoint, s3Bucket, s3Region, s3AccessKey, s3SecretKey, s3PathStyle);
            default -> throw new IllegalStateException(
                    "Unsupported app.storage.provider '" + provider + "'. "
                            + "Use 'local' for disk storage, 's3' for an S3-compatible bucket, "
                            + "or 'none' to disable uploads.");
        };
    }

    private S3ObjectStorage s3Storage(String endpoint, String bucket, String region,
                                      String accessKey, String secretKey, String pathStyle) {
        List<String> missing = new ArrayList<>();
        if (endpoint == null || endpoint.isBlank()) missing.add("STORAGE_S3_ENDPOINT");
        if (bucket == null || bucket.isBlank()) missing.add("STORAGE_S3_BUCKET");
        if (region == null || region.isBlank()) missing.add("STORAGE_S3_REGION");
        if (accessKey == null || accessKey.isBlank()) missing.add("STORAGE_S3_ACCESS_KEY");
        if (secretKey == null || secretKey.isBlank()) missing.add("STORAGE_S3_SECRET_KEY");
        if (!missing.isEmpty()) {
            throw new IllegalStateException("STORAGE_PROVIDER=s3 but missing: " + String.join(", ", missing)
                    + ". Set them from the owner's storage account, or use STORAGE_PROVIDER=none/local.");
        }
        Boolean pathStyleFlag = null;
        if (pathStyle != null && !pathStyle.isBlank()) {
            if ("true".equalsIgnoreCase(pathStyle.trim())) {
                pathStyleFlag = Boolean.TRUE;
            } else if ("false".equalsIgnoreCase(pathStyle.trim())) {
                pathStyleFlag = Boolean.FALSE;
            } else {
                throw new IllegalStateException("STORAGE_S3_PATH_STYLE must be true or false");
            }
        }
        URI endpointUri;
        try {
            endpointUri = URI.create(endpoint.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("STORAGE_S3_ENDPOINT is not a valid URL");
        }
        return new S3ObjectStorage(new S3ObjectStorage.Config(
                endpointUri, bucket.trim(), region.trim(), accessKey.trim(), secretKey, pathStyleFlag));
    }

    /** Fail-closed placeholder: every operation reports storage unavailable. */
    static final class DisabledObjectStorage implements ObjectStorage {
        @Override
        public StoredObject put(String key, InputStream content, long expectedSizeBytes, String contentType)
                throws IOException {
            throw new StorageUnavailableException();
        }

        @Override
        public InputStream get(String key) throws IOException {
            throw new StorageUnavailableException();
        }

        @Override
        public boolean exists(String key) {
            return false;
        }

        @Override
        public void delete(String key) throws IOException {
            throw new StorageUnavailableException();
        }
    }

    public static final class StorageUnavailableException extends IOException {
        public StorageUnavailableException() {
            super("Object storage is not configured (app.storage.provider=none); uploads are disabled.");
        }
    }
}
