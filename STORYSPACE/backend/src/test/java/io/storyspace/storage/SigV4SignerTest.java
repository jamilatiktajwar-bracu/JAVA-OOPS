package io.storyspace.storage;

import org.junit.jupiter.api.Test;

import java.net.URI;
import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SigV4SignerTest {

    /** AWS documentation example: GET iam ListUsers, 2015-08-30T12:36:00Z. */
    @Test
    void matchesAwsDocumentationSignatureVector() {
        URI uri = URI.create("https://iam.amazonaws.com/?Action=ListUsers&Version=2010-05-08");
        Map<String, String> headers = Map.of(
                "content-type", "application/x-www-form-urlencoded; charset=utf-8",
                "host", "iam.amazonaws.com",
                "x-amz-date", "20150830T123600Z");
        String authorization = SigV4Signer.authorizationHeader("GET", uri, headers,
                SigV4Signer.EMPTY_PAYLOAD_SHA256, Instant.parse("2015-08-30T12:36:00Z"),
                "us-east-1", "iam", "AKIDEXAMPLE", "wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY");
        assertEquals("AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/iam/aws4_request, "
                + "SignedHeaders=content-type;host;x-amz-date, "
                + "Signature=5d672d79c15b13162d9279b0855cfba6789a8edb4c82c400e06b5924a6f2b5d7", authorization);
    }

    @Test
    void presignedUrlCarriesExpiryAndSignatureButNeverTheSecret() {
        URI signed = SigV4Signer.presignGet(
                URI.create("https://bucket.s3.ap-southeast-1.amazonaws.com/videos/abc/master.m3u8"),
                900, Instant.parse("2026-12-31T00:00:00Z"),
                "ap-southeast-1", "s3", "AKIDEXAMPLE", "top-secret-value");
        String url = signed.toString();
        assertTrue(url.startsWith("https://bucket.s3.ap-southeast-1.amazonaws.com/videos/abc/master.m3u8?"));
        assertTrue(url.contains("X-Amz-Expires=900"));
        assertTrue(url.contains("X-Amz-SignedHeaders=host"));
        assertTrue(url.contains("X-Amz-Signature="));
        assertTrue(!url.contains("top-secret-value"));
    }

    @Test
    void presignedExpiryIsCappedAtSevenDays() {
        URI uri = URI.create("https://example.com/object");
        Instant now = Instant.parse("2026-12-31T00:00:00Z");
        assertThrows(IllegalArgumentException.class,
                () -> SigV4Signer.presignGet(uri, 0, now, "auto", "s3", "ak", "sk"));
        assertThrows(IllegalArgumentException.class,
                () -> SigV4Signer.presignGet(uri, 7L * 24 * 3600 + 1, now, "auto", "s3", "ak", "sk"));
    }

    @Test
    void uriEncodeKeepsUnreservedAndEncodesTheRest() {
        assertEquals("abc-._~09", SigV4Signer.uriEncode("abc-._~09"));
        assertEquals("a%20b%2Fc%2Bd", SigV4Signer.uriEncode("a b/c+d"));
    }
}
