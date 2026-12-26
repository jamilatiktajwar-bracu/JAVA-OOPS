package io.storyspace.playback;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

/**
 * Short-lived HMAC-SHA256 stream tokens bound to one video and one account:
 * {@code v1|assetId|userId|expiryEpochSeconds}, base64url(payload).base64url(sig).
 * Players cannot send Authorization headers on HLS segment requests, so the
 * token travels in the query string; it expires quickly and entitlement is
 * re-checked server-side on every manifest/segment request, so a leaked
 * token is worth little and revocation (subscription/rights change) bites
 * immediately.
 *
 * <p>Fail-closed: with no {@code app.playback.stream-secret} configured
 * (at least 32 chars) no token can be issued and playback sessions are
 * refused with 503 instead of silently using a weak/default secret.
 */
@Service
public class StreamTokenService {

    private final byte[] secret; // null when unconfigured
    private final long ttlSeconds;

    public StreamTokenService(
            @Value("${app.playback.stream-secret:}") String secret,
            @Value("${app.playback.stream-token-ttl-minutes:30}") long ttlMinutes) {
        if (ttlMinutes < 1 || ttlMinutes > 240) {
            throw new IllegalStateException("Stream token TTL must be between 1 and 240 minutes.");
        }
        this.secret = secret != null && secret.length() >= 32
                ? secret.getBytes(StandardCharsets.UTF_8) : null;
        this.ttlSeconds = ttlMinutes * 60L;
    }

    public boolean isConfigured() {
        return secret != null;
    }

    public record Issued(String token, Instant expiresAt) {
    }

    public record Claims(UUID assetId, UUID userId, Instant expiresAt) {
    }

    /** Issues a token; caller must have checked {@link #isConfigured()}. */
    public Issued issue(UUID assetId, UUID userId) {
        if (secret == null) throw new IllegalStateException("Stream tokens are not configured.");
        long expiry = Instant.now().getEpochSecond() + ttlSeconds;
        String payload = "v1|" + assetId + "|" + userId + "|" + expiry;
        String encoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return new Issued(encoded + "." + sign(encoded), Instant.ofEpochSecond(expiry));
    }

    /** Verified claims, or null for malformed, forged or expired tokens. */
    public Claims validate(String token) {
        if (secret == null || token == null) return null;
        try {
            String[] parts = token.split("\\.", 2);
            if (parts.length != 2 || !constantTimeEquals(sign(parts[0]), parts[1])) return null;
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = payload.split("\\|", 4);
            if (fields.length != 4 || !"v1".equals(fields[0])) return null;
            long expiry = Long.parseLong(fields[3]);
            if (expiry < Instant.now().getEpochSecond()) return null;
            return new Claims(UUID.fromString(fields[1]), UUID.fromString(fields[2]),
                    Instant.ofEpochSecond(expiry));
        } catch (Exception ex) {
            return null;
        }
    }

    private String sign(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        return java.security.MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
