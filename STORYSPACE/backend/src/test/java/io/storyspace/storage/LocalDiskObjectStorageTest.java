package io.storyspace.storage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LocalDiskObjectStorageTest {

    @TempDir
    Path root;

    @Test
    void putStoresBytesWithChecksumAndDeleteRemoves() throws Exception {
        LocalDiskObjectStorage storage = new LocalDiskObjectStorage(root);
        byte[] bytes = "fake-video-bytes".getBytes(StandardCharsets.UTF_8);
        ObjectStorage.StoredObject stored = storage.put(
                "videos/abc/original.mp4", new ByteArrayInputStream(bytes), bytes.length, "video/mp4");

        assertEquals(bytes.length, stored.sizeBytes());
        String expectedSha = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        assertEquals(expectedSha, stored.sha256Hex());
        assertTrue(storage.exists("videos/abc/original.mp4"));
        assertEquals("fake-video-bytes",
                Files.readString(root.resolve("videos/abc/original.mp4")));

        storage.delete("videos/abc/original.mp4");
        assertFalse(storage.exists("videos/abc/original.mp4"));
    }

    @Test
    void sizeMismatchLeavesNoObjectBehind() throws Exception {
        LocalDiskObjectStorage storage = new LocalDiskObjectStorage(root);
        byte[] bytes = "short".getBytes(StandardCharsets.UTF_8);
        assertThrows(IOException.class, () -> storage.put(
                "videos/abc/original.mp4", new ByteArrayInputStream(bytes), bytes.length + 10, "video/mp4"));
        assertFalse(storage.exists("videos/abc/original.mp4"));
    }

    @Test
    void traversalKeysAreRejected() throws Exception {
        LocalDiskObjectStorage storage = new LocalDiskObjectStorage(root);
        byte[] bytes = "x".getBytes(StandardCharsets.UTF_8);
        assertThrows(IllegalArgumentException.class, () -> storage.put(
                "../escape.mp4", new ByteArrayInputStream(bytes), 1, "video/mp4"));
        assertThrows(IllegalArgumentException.class, () -> storage.exists("../../etc/passwd"));
    }
}
