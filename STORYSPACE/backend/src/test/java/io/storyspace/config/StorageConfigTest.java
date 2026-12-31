package io.storyspace.config;

import io.storyspace.storage.ObjectStorage;
import io.storyspace.storage.S3ObjectStorage;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StorageConfigTest {

    private final StorageConfig config = new StorageConfig();

    @Test
    void defaultProviderStaysFailClosed() throws Exception {
        ObjectStorage storage = config.objectStorage("none", "./data/uploads", "", "", "", "", "", "");
        assertFalse(storage.exists("videos/abc.mp4"));
        assertThrows(StorageConfig.StorageUnavailableException.class,
                () -> storage.get("videos/abc.mp4"));
    }

    @Test
    void s3WithoutCredentialsFailsStartupNamingMissingVariablesOnly() {
        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> config.objectStorage("s3", "./data/uploads", "", "", "", "", "", ""));
        assertTrue(error.getMessage().contains("STORAGE_S3_ENDPOINT"));
        assertTrue(error.getMessage().contains("STORAGE_S3_SECRET_KEY"));
    }

    @Test
    void s3WithCompleteConfigurationBuildsTheProvider() throws Exception {
        ObjectStorage storage = config.objectStorage("s3", "./data/uploads",
                "https://account.r2.cloudflarestorage.com", "storyspace-media", "auto",
                "test-access-key", "test-secret-key", "");
        assertEquals(S3ObjectStorage.class, storage.getClass());
    }

    @Test
    void unknownProviderFailsStartup() {
        assertThrows(IllegalStateException.class,
                () -> config.objectStorage("gcs", "./data/uploads", "", "", "", "", "", ""));
    }
}
