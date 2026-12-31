package io.storyspace.storage;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/**
 * AWS Signature Version 4 signing, implemented on the JDK only (no AWS SDK
 * dependency to seed or ship). Used by {@link S3ObjectStorage} for header
 * authentication and presigned GET URLs, so any S3-compatible store (AWS S3,
 * Cloudflare R2, MinIO) works behind the same code. The secret key is only
 * ever an HMAC key here; it is never logged or placed in a URL.
 */
public final class SigV4Signer {

    public static final String UNSIGNED_PAYLOAD = "UNSIGNED-PAYLOAD";
    public static final String EMPTY_PAYLOAD_SHA256 = sha256Hex(new byte[0]);

    private static final DateTimeFormatter AMZ_DATE =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final DateTimeFormatter DATE_STAMP =
            DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC);

    private SigV4Signer() {
    }

    public static String amzDate(Instant instant) {
        return AMZ_DATE.format(instant);
    }

    public static String sha256Hex(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but unavailable", e);
        }
    }

    /**
     * Builds the {@code Authorization} header value for one request.
     * {@code headers} must already contain every header to sign (lowercase
     * names, including {@code host} and {@code x-amz-date}); the same values
     * must be sent on the wire or the store will reject the signature.
     */
    public static String authorizationHeader(String method, URI uri, Map<String, String> headers,
                                             String payloadHash, Instant now, String region,
                                             String service, String accessKey, String secretKey) {
        TreeMap<String, String> sorted = new TreeMap<>();
        headers.forEach((name, value) -> sorted.put(name.toLowerCase(Locale.ROOT), normalize(value)));
        String signedHeaders = String.join(";", sorted.keySet());
        StringBuilder canonicalHeaders = new StringBuilder();
        sorted.forEach((name, value) -> canonicalHeaders.append(name).append(':').append(value).append('\n'));
        String canonicalRequest = method.toUpperCase(Locale.ROOT) + '\n'
                + canonicalUri(uri) + '\n'
                + canonicalQuery(uri.getRawQuery()) + '\n'
                + canonicalHeaders + '\n'
                + signedHeaders + '\n'
                + payloadHash;
        String scope = DATE_STAMP.format(now) + '/' + region + '/' + service + "/aws4_request";
        String signature = signature(canonicalRequest, now, region, service, secretKey);
        return "AWS4-HMAC-SHA256 Credential=" + accessKey + '/' + scope
                + ", SignedHeaders=" + signedHeaders
                + ", Signature=" + signature;
    }

    /**
     * Presigned GET URL (query-string authentication, host-only signed
     * headers, unsigned payload). Expiry is capped at the SigV4 maximum of
     * seven days; callers should use far shorter lifetimes for playback.
     */
    public static URI presignGet(URI uri, long expiresSeconds, Instant now, String region,
                                 String service, String accessKey, String secretKey) {
        if (expiresSeconds < 1 || expiresSeconds > 7L * 24 * 3600) {
            throw new IllegalArgumentException("Presigned URL expiry must be between 1 second and 7 days");
        }
        String scope = DATE_STAMP.format(now) + '/' + region + '/' + service + "/aws4_request";
        TreeMap<String, String> query = new TreeMap<>();
        query.put("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
        query.put("X-Amz-Credential", accessKey + '/' + scope);
        query.put("X-Amz-Date", AMZ_DATE.format(now));
        query.put("X-Amz-Expires", Long.toString(expiresSeconds));
        query.put("X-Amz-SignedHeaders", "host");
        StringBuilder canonicalQuery = new StringBuilder();
        query.forEach((name, value) -> {
            if (canonicalQuery.length() > 0) canonicalQuery.append('&');
            canonicalQuery.append(uriEncode(name)).append('=').append(uriEncode(value));
        });
        String canonicalRequest = "GET\n"
                + canonicalUri(uri) + '\n'
                + canonicalQuery + '\n'
                + "host:" + uri.getRawAuthority() + "\n\n"
                + "host\n"
                + UNSIGNED_PAYLOAD;
        String signature = signature(canonicalRequest, now, region, service, secretKey);
        return URI.create(uri.getScheme() + "://" + uri.getRawAuthority() + canonicalUri(uri)
                + '?' + canonicalQuery + "&X-Amz-Signature=" + signature);
    }

    private static String signature(String canonicalRequest, Instant now, String region,
                                    String service, String secretKey) {
        String scope = DATE_STAMP.format(now) + '/' + region + '/' + service + "/aws4_request";
        String stringToSign = "AWS4-HMAC-SHA256\n"
                + AMZ_DATE.format(now) + '\n'
                + scope + '\n'
                + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));
        byte[] kDate = hmac(("AWS4" + secretKey).getBytes(StandardCharsets.UTF_8), DATE_STAMP.format(now));
        byte[] kRegion = hmac(kDate, region);
        byte[] kService = hmac(kRegion, service);
        byte[] kSigning = hmac(kService, "aws4_request");
        return HexFormat.of().formatHex(hmac(kSigning, stringToSign));
    }

    private static byte[] hmac(byte[] key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("HmacSHA256 is required but unavailable", e);
        }
    }

    private static String canonicalUri(URI uri) {
        String path = uri.getRawPath();
        return (path == null || path.isEmpty()) ? "/" : path;
    }

    private static String canonicalQuery(String rawQuery) {
        if (rawQuery == null || rawQuery.isEmpty()) return "";
        TreeMap<String, String> params = new TreeMap<>();
        for (String pair : rawQuery.split("&")) {
            int eq = pair.indexOf('=');
            if (eq < 0) {
                params.put(pair, "");
            } else {
                params.put(pair.substring(0, eq), pair.substring(eq + 1));
            }
        }
        StringBuilder out = new StringBuilder();
        params.forEach((name, value) -> {
            if (out.length() > 0) out.append('&');
            out.append(name).append('=').append(value);
        });
        return out.toString();
    }

    private static String normalize(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }

    /** RFC 3986 unreserved characters stay literal; everything else is %XX. */
    public static String uriEncode(String value) {
        StringBuilder out = new StringBuilder();
        for (byte b : value.getBytes(StandardCharsets.UTF_8)) {
            int c = b & 0xff;
            boolean unreserved = (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z')
                    || (c >= '0' && c <= '9') || c == '-' || c == '.' || c == '_' || c == '~';
            if (unreserved) {
                out.append((char) c);
            } else {
                out.append('%').append(String.format("%02X", c));
            }
        }
        return out.toString();
    }
}
