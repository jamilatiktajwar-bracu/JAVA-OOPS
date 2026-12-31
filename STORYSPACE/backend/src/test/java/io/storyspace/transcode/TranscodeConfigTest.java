package io.storyspace.transcode;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Deployment-shape rules: single process by default, API-only nodes queue
 * without encoding, and a dedicated worker refuses useless configurations
 * at startup instead of claiming jobs it cannot finish.
 */
class TranscodeConfigTest {

    @Test
    void blankWorkerFlagFollowsTranscodeEnabled() {
        assertFalse(TranscodeConfig.resolveWorkerEnabled("", false));
        assertFalse(TranscodeConfig.resolveWorkerEnabled(null, false));
        assertTrue(TranscodeConfig.resolveWorkerEnabled("", true));
    }

    @Test
    void explicitFalseMakesAnApiOnlyNode() {
        assertFalse(TranscodeConfig.resolveWorkerEnabled("false", true));
        assertFalse(TranscodeConfig.resolveWorkerEnabled(" FALSE ", false));
    }

    @Test
    void workerWithoutTranscodingFailsStartup() {
        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> TranscodeConfig.resolveWorkerEnabled("true", false));
        assertTrue(error.getMessage().contains("app.transcode.enabled=true"));
    }

    @Test
    void invalidWorkerFlagFailsStartup() {
        assertThrows(IllegalStateException.class,
                () -> TranscodeConfig.resolveWorkerEnabled("yes", true));
    }

    @Test
    void workerProfileRequiresTranscodingPollingAndStorage() {
        // Fully configured worker starts.
        TranscodeConfig.validateWorkerProfile(true, true, true, "s3");
        TranscodeConfig.validateWorkerProfile(true, true, true, "local");
        // Web process is never gated by worker rules.
        TranscodeConfig.validateWorkerProfile(false, false, false, "none");

        assertThrows(IllegalStateException.class,
                () -> TranscodeConfig.validateWorkerProfile(true, false, true, "s3"));
        assertThrows(IllegalStateException.class,
                () -> TranscodeConfig.validateWorkerProfile(true, true, false, "s3"));
        IllegalStateException noStorage = assertThrows(IllegalStateException.class,
                () -> TranscodeConfig.validateWorkerProfile(true, true, true, "none"));
        assertTrue(noStorage.getMessage().contains("STORAGE_PROVIDER"));
        assertThrows(IllegalStateException.class,
                () -> TranscodeConfig.validateWorkerProfile(true, true, true, ""));
    }
}
