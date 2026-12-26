package io.storyspace.config;

import io.storyspace.storage.LocalDiskObjectStorage;
import io.storyspace.storage.ObjectStorage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Path;
import java.util.Locale;

/**
 * Storage provider selection, fail-closed by default:
 * <ul>
 *   <li>{@code app.storage.provider=none} (default) — uploads are refused
 *       with 503; no bytes are accepted anywhere.</li>
 *   <li>{@code local} — {@link LocalDiskObjectStorage} under
 *       {@code app.storage.local-root}.</li>
 *   <li>Anything else (e.g. {@code s3} before credentials exist) fails
 *       startup loudly instead of silently dropping uploads.</li>
 * </ul>
 */
@Configuration
public class StorageConfig {

    @Bean
    ObjectStorage objectStorage(
            @Value("${app.storage.provider:none}") String provider,
            @Value("${app.storage.local-root:./data/uploads}") String localRoot) throws IOException {
        return switch (provider.trim().toLowerCase(Locale.ROOT)) {
            case "none", "disabled" -> new DisabledObjectStorage();
            case "local" -> new LocalDiskObjectStorage(Path.of(localRoot));
            default -> throw new IllegalStateException(
                    "Unsupported app.storage.provider '" + provider + "'. "
                            + "Use 'local' for disk storage or 'none' to disable uploads; "
                            + "S3/CDN storage is not configured yet.");
        };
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
