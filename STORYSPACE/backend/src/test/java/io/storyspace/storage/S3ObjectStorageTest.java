package io.storyspace.storage;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class S3ObjectStorageTest {

    private static final Clock FIXED = Clock.fixed(Instant.parse("2026-12-31T00:00:00Z"), ZoneOffset.UTC);

    private static final class FakeTransport implements S3ObjectStorage.S3Transport {
        record Call(String method, URI uri, Map<String, String> headers, byte[] body) {
        }

        final List<Call> calls = new ArrayList<>();
        int nextStatus = 200;
        byte[] nextBody = new byte[0];

        @Override
        public S3ObjectStorage.S3Response send(String method, URI uri, Map<String, String> headers, Path bodyFile)
                throws IOException {
            calls.add(new Call(method, uri, Map.copyOf(headers),
                    bodyFile == null ? null : Files.readAllBytes(bodyFile)));
            return new S3ObjectStorage.S3Response(nextStatus, new ByteArrayInputStream(nextBody));
        }
    }

    private static S3ObjectStorage.Config config(String endpoint, Boolean pathStyle) {
        return new S3ObjectStorage.Config(URI.create(endpoint), "storyspace-media", "auto",
                "test-access-key", "test-secret-key", pathStyle);
    }

    @Test
    void putSpoolsHashesAndSignsTheExactBytes() throws Exception {
        FakeTransport transport = new FakeTransport();
        S3ObjectStorage storage = new S3ObjectStorage(
                config("https://account.r2.cloudflarestorage.com", null), transport, FIXED);
        byte[] bytes = "fake-video-bytes".getBytes(StandardCharsets.UTF_8);

        ObjectStorage.StoredObject stored = storage.put(
                "videos/abc/original.mp4", new ByteArrayInputStream(bytes), bytes.length, "video/mp4");

        String expectedSha = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        assertEquals(expectedSha, stored.sha256Hex());
        assertEquals(bytes.length, stored.sizeBytes());
        FakeTransport.Call call = transport.calls.get(0);
        assertEquals("PUT", call.method());
        // Non-AWS endpoints default to path-style addressing.
        assertEquals("https://account.r2.cloudflarestorage.com/storyspace-media/videos/abc/original.mp4",
                call.uri().toString());
        assertEquals("video/mp4", call.headers().get("content-type"));
        assertEquals(expectedSha, call.headers().get("x-amz-content-sha256"));
        assertEquals("20261231T000000Z", call.headers().get("x-amz-date"));
        String authorization = call.headers().get("authorization");
        assertTrue(authorization.startsWith(
                "AWS4-HMAC-SHA256 Credential=test-access-key/20261231/auto/s3/aws4_request, "
                        + "SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, Signature="));
        assertFalse(authorization.contains("test-secret-key"));
        assertEquals("fake-video-bytes", new String(call.body(), StandardCharsets.UTF_8));
    }

    @Test
    void sizeMismatchSendsNothing() {
        FakeTransport transport = new FakeTransport();
        S3ObjectStorage storage = new S3ObjectStorage(
                config("https://s3.ap-southeast-1.amazonaws.com", null), transport, FIXED);
        byte[] bytes = "short".getBytes(StandardCharsets.UTF_8);
        assertThrows(IOException.class, () -> storage.put(
                "videos/abc/original.mp4", new ByteArrayInputStream(bytes), bytes.length + 10, "video/mp4"));
        assertTrue(transport.calls.isEmpty());
    }

    @Test
    void awsEndpointsDefaultToVirtualHostedAddressingAndKeysAreEncoded() throws Exception {
        FakeTransport transport = new FakeTransport();
        transport.nextStatus = 404;
        S3ObjectStorage storage = new S3ObjectStorage(
                config("https://s3.ap-southeast-1.amazonaws.com", null), transport, FIXED);
        assertFalse(storage.exists("videos/a b/master.m3u8"));
        assertEquals("https://storyspace-media.s3.ap-southeast-1.amazonaws.com/videos/a%20b/master.m3u8",
                transport.calls.get(0).uri().toString());
        assertThrows(NoSuchFileException.class, () -> storage.get("videos/missing.mp4"));
    }

    @Test
    void deleteAcceptsMissingObjectsAndRejectsServerErrors() throws Exception {
        FakeTransport transport = new FakeTransport();
        S3ObjectStorage storage = new S3ObjectStorage(
                config("https://account.r2.cloudflarestorage.com", true), transport, FIXED);
        transport.nextStatus = 404;
        storage.delete("videos/gone.mp4");
        transport.nextStatus = 500;
        assertThrows(IOException.class, () -> storage.delete("videos/abc.mp4"));
    }

    @Test
    void traversalKeysAreRejectedBeforeAnyRequest() {
        FakeTransport transport = new FakeTransport();
        S3ObjectStorage storage = new S3ObjectStorage(
                config("https://account.r2.cloudflarestorage.com", true), transport, FIXED);
        assertThrows(IllegalArgumentException.class, () -> storage.exists("../escape.mp4"));
        assertThrows(IllegalArgumentException.class, () -> storage.exists("/absolute.mp4"));
        assertThrows(IllegalArgumentException.class, () -> storage.presignedGetUrl("a//b.mp4", Duration.ofMinutes(5)));
        assertTrue(transport.calls.isEmpty());
    }

    @Test
    void presignedUrlIsShortLivedAndSecretFree() {
        S3ObjectStorage storage = new S3ObjectStorage(
                config("https://account.r2.cloudflarestorage.com", true), new FakeTransport(), FIXED);
        String url = storage.presignedGetUrl("videos/abc/master.m3u8", Duration.ofMinutes(15)).toString();
        assertTrue(url.contains("X-Amz-Expires=900"));
        assertFalse(url.contains("test-secret-key"));
    }

    @Test
    void invalidConfigurationFailsClosedAtStartup() {
        FakeTransport transport = new FakeTransport();
        // Plain http to a remote store would leak signed requests; only loopback dev is allowed.
        assertThrows(IllegalStateException.class, () -> new S3ObjectStorage(
                config("http://storage.example.com", true), transport, FIXED));
        assertThrows(IllegalStateException.class, () -> new S3ObjectStorage(
                new S3ObjectStorage.Config(URI.create("https://example.com"), "Bad_Bucket", "auto", "ak", "sk", true),
                transport, FIXED));
        assertThrows(IllegalStateException.class, () -> new S3ObjectStorage(
                new S3ObjectStorage.Config(URI.create("https://example.com"), "ok-bucket", "auto", " ", "sk", true),
                transport, FIXED));
        // Loopback http (local MinIO) is the one deliberate exception.
        new S3ObjectStorage(config("http://localhost:9000", true), transport, FIXED);
    }
}
