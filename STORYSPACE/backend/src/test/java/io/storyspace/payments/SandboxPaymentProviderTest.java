package io.storyspace.payments;

import io.storyspace.accounts.Account;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class SandboxPaymentProviderTest {
    private static final String SECRET = "sandbox-test-secret-at-least-32-chars!!";
    private final SandboxPaymentProvider provider =
            new SandboxPaymentProvider(SECRET, "https://sandbox.example.test/checkout");

    @Test void checkoutIsSignedHttpsAndCarriesReference() {
        var session = provider.createCheckout(
                new Account("buyer@example.test", "hash", "Buyer"), "SS-ref-1", "PLUS", 29900, "BDT")
                .orElseThrow();
        assertEquals("SANDBOX", session.providerKey());
        assertEquals("SS-ref-1", session.merchantReference());
        assertTrue(session.providerTransactionId().startsWith("sbx_"));
        assertTrue(session.checkoutUrl().startsWith("https://sandbox.example.test/checkout?"));
        assertTrue(session.checkoutUrl().contains("reference=SS-ref-1"));
        assertTrue(session.checkoutUrl().contains("amount=29900"));
        assertTrue(session.checkoutUrl().contains("signature="));
    }

    @Test void signedWebhookRoundTripsAndTamperingOrStaleTimestampsFail() throws Exception {
        var signed = provider.signEvent("sbx_1", "SS-ref-1", 29900, "BDT", "PAID");
        var event = provider.verifyAndParse(signed.rawBody(), signed.signatureHeader()).orElseThrow();
        assertEquals("SANDBOX", event.providerKey());
        assertEquals("sbx_1", event.providerTransactionId());
        assertEquals(29900, event.amountMinor());
        assertEquals("PAID", event.eventStatus());

        String tampered = new String(signed.rawBody(), StandardCharsets.UTF_8)
                .replace("29900", "1");
        assertTrue(provider.verifyAndParse(
                tampered.getBytes(StandardCharsets.UTF_8), signed.signatureHeader()).isEmpty());
        assertTrue(provider.verifyAndParse(signed.rawBody(), null).isEmpty());
        assertTrue(provider.verifyAndParse(signed.rawBody(), "garbage").isEmpty());

        // Correctly signed but 10 minutes old: replay window exceeded.
        long stale = Instant.now().getEpochSecond() - 600;
        String body = new String(signed.rawBody(), StandardCharsets.UTF_8);
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String staleSig = HexFormat.of().formatHex(
                mac.doFinal((stale + "." + body).getBytes(StandardCharsets.UTF_8)));
        assertTrue(provider.verifyAndParse(signed.rawBody(),
                "t=" + stale + ",v1=" + staleSig).isEmpty());

        // A different secret never verifies.
        var other = new SandboxPaymentProvider(
                "another-secret-that-is-also-32-chars-long", "https://sandbox.example.test/checkout");
        assertTrue(other.verifyAndParse(signed.rawBody(), signed.signatureHeader()).isEmpty());
    }

    @Test void misconfigurationFailsFast() {
        assertThrows(IllegalStateException.class,
                () -> new SandboxPaymentProvider("short", "https://sandbox.example.test/checkout"));
        assertThrows(IllegalStateException.class,
                () -> new SandboxPaymentProvider(SECRET, "http://sandbox.example.test/checkout"));
        assertThrows(IllegalStateException.class,
                () -> new SandboxPaymentProvider(SECRET, ""));
    }
}
