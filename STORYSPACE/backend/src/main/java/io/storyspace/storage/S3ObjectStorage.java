package io.storyspace.storage;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * S3-compatible {@link ObjectStorage} (AWS S3, Cloudflare R2, MinIO) on the
 * JDK HTTP client with SigV4 signing — no SDK dependency. It only exists
 * when the owner configures a real bucket and credentials
 * ({@code STORAGE_PROVIDER=s3}); the default stays fail-closed.
 *
 * <p>Uploads spool to a temp file while hashing, so the signed payload hash
 * and {@code Content-Length} are exact and a size mismatch is caught before
 * anything is sent. Single-request PUT covers the current 2 GiB upload cap
 * (S3 allows 5 GiB); multipart upload is the follow-up for larger originals.
 * Playback still proxies segments through the backend entitlement check;
 * {@link #presignedGetUrl} is ready for a CDN origin when one exists.
 */
public class S3ObjectStorage implements ObjectStorage {

    /** Wire seam so tests can fake the store without a network. */
    public interface S3Transport {
        S3Response send(String method, URI uri, Map<String, String> headers, Path bodyFile) throws IOException;
    }

    public record S3Response(int status, InputStream body) implements AutoCloseable {
        @Override
        public void close() throws IOException {
            if (body != null) body.close();
        }
    }

    public record Config(URI endpoint, String bucket, String region,
                         String accessKey, String secretKey, Boolean pathStyle) {
    }

    private final Config config;
    private final boolean pathStyle;
    private final S3Transport transport;
    private final Clock clock;

    public S3ObjectStorage(Config config) {
        this(config, new HttpTransport(), Clock.systemUTC());
    }

    S3ObjectStorage(Config config, S3Transport transport, Clock clock) {
        this.config = validate(config);
        this.pathStyle = config.pathStyle() != null
                ? config.pathStyle()
                : !config.endpoint().getHost().toLowerCase(Locale.ROOT).contains("amazonaws.com");
        this.transport = transport;
        this.clock = clock;
    }

    private static Config validate(Config config) {
        if (config == null || config.endpoint() == null) {
            throw new IllegalStateException("S3 storage needs STORAGE_S3_ENDPOINT");
        }
        URI endpoint = config.endpoint();
        String scheme = endpoint.getScheme() == null ? "" : endpoint.getScheme().toLowerCase(Locale.ROOT);
        String host = endpoint.getHost();
        boolean loopback = "localhost".equals(host) || "127.0.0.1".equals(host) || "::1".equals(host);
        if (!"https".equals(scheme) && !("http".equals(scheme) && loopback)) {
            throw new IllegalStateException(
                    "STORAGE_S3_ENDPOINT must be https (http is only allowed for a loopback dev store)");
        }
        if (host == null || endpoint.getRawUserInfo() != null || endpoint.getRawQuery() != null
                || endpoint.getRawFragment() != null
                || (endpoint.getRawPath() != null && !endpoint.getRawPath().isEmpty()
                    && !"/".equals(endpoint.getRawPath()))) {
            throw new IllegalStateException("STORAGE_S3_ENDPOINT must be a bare origin like https://s3.ap-southeast-1.amazonaws.com");
        }
        if (config.bucket() == null || !config.bucket().matches("[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]")
                || config.bucket().contains("..")) {
            throw new IllegalStateException("STORAGE_S3_BUCKET is not a valid bucket name");
        }
        if (config.region() == null || !config.region().matches("[a-z0-9-]{3,32}")) {
            throw new IllegalStateException("STORAGE_S3_REGION is not a valid region (use 'auto' for Cloudflare R2)");
        }
        if (config.accessKey() == null || config.accessKey().isBlank()
                || config.secretKey() == null || config.secretKey().isBlank()) {
            throw new IllegalStateException("S3 storage needs STORAGE_S3_ACCESS_KEY and STORAGE_S3_SECRET_KEY");
        }
        return config;
    }

    @Override
    public StoredObject put(String key, InputStream content, long expectedSizeBytes, String contentType)
            throws IOException {
        Path temp = Files.createTempFile("storyspace-s3-", ".part");
        try {
            MessageDigest digest = sha256();
            long written;
            try (OutputStream out = new DigestOutputStream(Files.newOutputStream(temp), digest)) {
                written = content.transferTo(out);
            }
            if (expectedSizeBytes >= 0 && written != expectedSizeBytes) {
                throw new IOException("Upload size mismatch: expected " + expectedSizeBytes
                        + " bytes, got " + written);
            }
            String sha256Hex = HexFormat.of().formatHex(digest.digest());
            Map<String, String> extra = new LinkedHashMap<>();
            extra.put("content-type", safeContentType(contentType));
            try (S3Response response = send("PUT", key, extra, sha256Hex, temp)) {
                if (response.status() != 200 && response.status() != 204) {
                    throw new IOException("S3 PUT failed with HTTP " + response.status());
                }
            }
            return new StoredObject(key, written, sha256Hex);
        } finally {
            Files.deleteIfExists(temp);
        }
    }

    @Override
    public InputStream get(String key) throws IOException {
        S3Response response = send("GET", key, Map.of(), SigV4Signer.EMPTY_PAYLOAD_SHA256, null);
        if (response.status() == 404) {
            response.close();
            throw new NoSuchFileException(key);
        }
        if (response.status() != 200) {
            int status = response.status();
            response.close();
            throw new IOException("S3 GET failed with HTTP " + status);
        }
        return response.body();
    }

    @Override
    public boolean exists(String key) {
        try (S3Response response = send("HEAD", key, Map.of(), SigV4Signer.EMPTY_PAYLOAD_SHA256, null)) {
            return response.status() == 200;
        } catch (IOException e) {
            return false;
        }
    }

    @Override
    public void delete(String key) throws IOException {
        try (S3Response response = send("DELETE", key, Map.of(), SigV4Signer.EMPTY_PAYLOAD_SHA256, null)) {
            if (response.status() != 200 && response.status() != 204 && response.status() != 404) {
                throw new IOException("S3 DELETE failed with HTTP " + response.status());
            }
        }
    }

    /** Short-lived signed GET URL for a CDN origin; never expose long-lived ones. */
    public URI presignedGetUrl(String key, Duration ttl) {
        return SigV4Signer.presignGet(uriFor(key), ttl.toSeconds(), clock.instant(),
                config.region(), "s3", config.accessKey(), config.secretKey());
    }

    private S3Response send(String method, String key, Map<String, String> extraHeaders,
                            String payloadHash, Path bodyFile) throws IOException {
        URI uri = uriFor(key);
        Instant now = clock.instant();
        Map<String, String> headers = new LinkedHashMap<>();
        headers.put("host", uri.getRawAuthority());
        headers.put("x-amz-content-sha256", payloadHash);
        headers.put("x-amz-date", SigV4Signer.amzDate(now));
        headers.putAll(extraHeaders);
        headers.put("authorization", SigV4Signer.authorizationHeader(method, uri, headers, payloadHash,
                now, config.region(), "s3", config.accessKey(), config.secretKey()));
        return transport.send(method, uri, headers, bodyFile);
    }

    URI uriFor(String key) {
        String encoded = encodeKey(key);
        URI endpoint = config.endpoint();
        if (pathStyle) {
            return URI.create(endpoint.getScheme() + "://" + endpoint.getRawAuthority()
                    + '/' + config.bucket() + '/' + encoded);
        }
        return URI.create(endpoint.getScheme() + "://" + config.bucket() + '.' + endpoint.getRawAuthority()
                + '/' + encoded);
    }

    private static String encodeKey(String key) {
        if (key == null || key.isBlank() || key.contains("\\") || key.startsWith("/")) {
            throw new IllegalArgumentException("Invalid object key");
        }
        StringBuilder out = new StringBuilder();
        for (String segment : key.split("/", -1)) {
            if (segment.isEmpty() || ".".equals(segment) || "..".equals(segment)) {
                throw new IllegalArgumentException("Invalid object key");
            }
            if (out.length() > 0) out.append('/');
            out.append(SigV4Signer.uriEncode(segment));
        }
        return out.toString();
    }

    private static String safeContentType(String contentType) {
        if (contentType == null || contentType.isBlank()
                || contentType.contains("\r") || contentType.contains("\n")) {
            return "application/octet-stream";
        }
        return contentType.trim();
    }

    private static MessageDigest sha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but unavailable", e);
        }
    }

    /** Real transport: JDK HttpClient; {@code host} is set by the client from the URI. */
    static final class HttpTransport implements S3Transport {
        private final HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();

        @Override
        public S3Response send(String method, URI uri, Map<String, String> headers, Path bodyFile)
                throws IOException {
            HttpRequest.Builder builder = HttpRequest.newBuilder(uri)
                    .timeout("PUT".equals(method) ? Duration.ofMinutes(30) : Duration.ofSeconds(60));
            headers.forEach((name, value) -> {
                if (!"host".equals(name)) builder.header(name, value);
            });
            builder.method(method, bodyFile != null
                    ? HttpRequest.BodyPublishers.ofFile(bodyFile)
                    : HttpRequest.BodyPublishers.noBody());
            try {
                HttpResponse<InputStream> response =
                        client.send(builder.build(), HttpResponse.BodyHandlers.ofInputStream());
                return new S3Response(response.statusCode(), response.body());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("S3 request interrupted", e);
            }
        }
    }
}
