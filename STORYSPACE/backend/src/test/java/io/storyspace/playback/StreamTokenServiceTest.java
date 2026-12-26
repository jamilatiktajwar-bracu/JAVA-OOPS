package io.storyspace.playback;

import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StreamTokenServiceTest {

    private static final String SECRET = "stream-token-test-secret-at-least-32-chars";

    @Test
    void issueAndValidateRoundTrip() {
        StreamTokenService service = new StreamTokenService(SECRET, 30);
        UUID asset = UUID.randomUUID();
        UUID user = UUID.randomUUID();
        StreamTokenService.Issued issued = service.issue(asset, user);
        StreamTokenService.Claims claims = service.validate(issued.token());
        assertEquals(asset, claims.assetId());
        assertEquals(user, claims.userId());
        assertTrue(claims.expiresAt().isAfter(Instant.now()));
    }

    @Test
    void tamperedAndForeignTokensRejected() {
        StreamTokenService service = new StreamTokenService(SECRET, 30);
        String token = service.issue(UUID.randomUUID(), UUID.randomUUID()).token();
        String tampered = token.substring(0, token.length() - 2)
                + (token.endsWith("AA") ? "BB" : "AA");
        assertNull(service.validate(tampered));
        assertNull(service.validate("not-a-token"));
        assertNull(service.validate(null));
        StreamTokenService other = new StreamTokenService(
                "a-different-secret-that-is-also-32-chars+", 30);
        assertNull(other.validate(token));
    }

    @Test
    void expiredTokenRejected() throws Exception {
        StreamTokenService service = new StreamTokenService(SECRET, 30);
        String payload = "v1|" + UUID.randomUUID() + "|" + UUID.randomUUID()
                + "|" + (Instant.now().getEpochSecond() - 60);
        String encoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String signature = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(mac.doFinal(encoded.getBytes(StandardCharsets.UTF_8)));
        assertNull(service.validate(encoded + "." + signature));
    }

    @Test
    void unconfiguredSecretFailsClosed() {
        assertFalse(new StreamTokenService("", 30).isConfigured());
        assertFalse(new StreamTokenService("too-short", 30).isConfigured());
        assertTrue(new StreamTokenService(SECRET, 30).isConfigured());
    }
}
