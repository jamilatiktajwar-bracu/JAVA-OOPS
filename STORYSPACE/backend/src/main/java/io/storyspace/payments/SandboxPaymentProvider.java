package io.storyspace.payments;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Sandbox payment provider (roadmap #17): a real, signed checkout + webhook
 * flow with no real money, so the full PLUS purchase path — checkout,
 * verified callback, subscription activation, playback entitlement — can be
 * exercised end-to-end before a live provider account (SSLCommerz/Stripe)
 * exists.
 *
 * <p>Fail-closed by construction: this bean only exists when
 * {@code app.payments.provider=sandbox} is set explicitly together with a
 * {@code >=32}-char secret and an https checkout base URL (enforced in
 * {@link PaymentProviderConfig}); the default remains the disabled provider.
 * It must never be enabled against real users: anyone who can call the
 * sandbox simulate endpoint can mark their own checkout PAID.
 *
 * <p>Webhook signature header: {@code t=<unix-seconds>,v1=<hex>} where
 * {@code v1} is HMAC-SHA256(secret, t + "." + rawBody), compared in constant
 * time, with a 5-minute timestamp tolerance against replay.
 */
public final class SandboxPaymentProvider implements PaymentCheckoutProvider, PaymentWebhookProvider {

    public static final String PROVIDER_KEY = "SANDBOX";
    static final long TIMESTAMP_TOLERANCE_SECONDS = 300;
    private static final Set<String> EVENT_STATUSES = Set.of("PAID", "FAILED", "REFUNDED");

    private final String secret;
    private final String checkoutBaseUrl;
    private final ObjectMapper mapper = new ObjectMapper();

    public SandboxPaymentProvider(String secret, String checkoutBaseUrl) {
        if (secret == null || secret.length() < 32)
            throw new IllegalStateException(
                    "app.payments.sandbox.secret must be at least 32 characters when the sandbox provider is enabled.");
        URI uri;
        try {
            uri = URI.create(checkoutBaseUrl == null ? "" : checkoutBaseUrl.trim());
        } catch (Exception ex) {
            throw new IllegalStateException("app.payments.sandbox.checkout-base-url is not a valid URL.", ex);
        }
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null)
            throw new IllegalStateException(
                    "app.payments.sandbox.checkout-base-url must be an https URL without user info.");
        this.secret = secret;
        String base = checkoutBaseUrl.trim();
        this.checkoutBaseUrl = base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
    }

    @Override
    public Optional<CheckoutSession> createCheckout(Account account, String merchantReference,
            String planKey, long amountMinor, String currency) {
        String transactionId = "sbx_" + UUID.randomUUID().toString().replace("-", "");
        String signature = hmacHex(checkoutPayload(merchantReference, transactionId, amountMinor, currency));
        String url = checkoutBaseUrl
                + "?reference=" + enc(merchantReference)
                + "&transaction=" + enc(transactionId)
                + "&plan=" + enc(planKey)
                + "&amount=" + amountMinor
                + "&currency=" + enc(currency)
                + "&signature=" + signature;
        return Optional.of(new CheckoutSession(PROVIDER_KEY, transactionId, merchantReference, url));
    }

    @Override
    public Optional<VerifiedPayment> verifyAndParse(byte[] rawBody, String signatureHeader) {
        if (rawBody == null || signatureHeader == null) return Optional.empty();
        long timestamp = -1;
        String presented = null;
        for (String part : signatureHeader.split(",")) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length != 2) return Optional.empty();
            switch (kv[0].trim()) {
                case "t" -> {
                    try {
                        timestamp = Long.parseLong(kv[1].trim());
                    } catch (NumberFormatException ex) {
                        return Optional.empty();
                    }
                }
                case "v1" -> presented = kv[1].trim().toLowerCase(Locale.ROOT);
                default -> {
                    return Optional.empty();
                }
            }
        }
        if (timestamp < 0 || presented == null) return Optional.empty();
        long now = Instant.now().getEpochSecond();
        if (Math.abs(now - timestamp) > TIMESTAMP_TOLERANCE_SECONDS) return Optional.empty();
        String expected = hmacHex(timestamp + "." + new String(rawBody, StandardCharsets.UTF_8));
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                presented.getBytes(StandardCharsets.UTF_8)))
            return Optional.empty();
        try {
            JsonNode event = mapper.readTree(rawBody);
            String status = text(event, "status");
            if (status == null || !EVENT_STATUSES.contains(status.trim().toUpperCase(Locale.ROOT)))
                return Optional.empty();
            String provider = text(event, "provider");
            if (provider != null && !PROVIDER_KEY.equalsIgnoreCase(provider.trim()))
                return Optional.empty();
            String transactionId = text(event, "providerTransactionId");
            String reference = text(event, "merchantReference");
            String currency = text(event, "currency");
            JsonNode amount = event.get("amountMinor");
            if (transactionId == null || reference == null || currency == null
                    || amount == null || !amount.isIntegralNumber())
                return Optional.empty();
            return Optional.of(new VerifiedPayment(PROVIDER_KEY, transactionId.trim(), reference.trim(),
                    amount.longValue(), currency.trim(), status.trim().toUpperCase(Locale.ROOT)));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    /** Signed webhook body + header for one event; used by the simulate endpoint. */
    public SignedEvent signEvent(String providerTransactionId, String merchantReference,
            long amountMinor, String currency, String status) {
        String body = "{\"provider\":\"" + PROVIDER_KEY + "\""
                + ",\"providerTransactionId\":\"" + json(providerTransactionId) + "\""
                + ",\"merchantReference\":\"" + json(merchantReference) + "\""
                + ",\"amountMinor\":" + amountMinor
                + ",\"currency\":\"" + json(currency) + "\""
                + ",\"status\":\"" + json(status) + "\"}";
        long timestamp = Instant.now().getEpochSecond();
        String header = "t=" + timestamp + ",v1=" + hmacHex(timestamp + "." + body);
        return new SignedEvent(body.getBytes(StandardCharsets.UTF_8), header);
    }

    public record SignedEvent(byte[] rawBody, String signatureHeader) {
    }

    private static String checkoutPayload(String reference, String transactionId, long amountMinor, String currency) {
        return reference + "." + transactionId + "." + amountMinor + "." + currency;
    }

    private String hmacHex(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC-SHA256 unavailable.", ex);
        }
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value != null && value.isTextual() ? value.asText() : null;
    }

    private static String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static String json(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
