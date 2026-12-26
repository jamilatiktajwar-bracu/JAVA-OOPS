package io.storyspace.storage;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.DigestOutputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/**
 * Local-disk {@link ObjectStorage}. Writes go to a temp file in the target
 * directory and are moved into place atomically, so a crashed upload never
 * leaves a truncated object at its final key. Keys are validated to stay
 * inside the storage root (no path traversal).
 */
public class LocalDiskObjectStorage implements ObjectStorage {

    private final Path root;

    public LocalDiskObjectStorage(Path root) throws IOException {
        this.root = root.toAbsolutePath().normalize();
        Files.createDirectories(this.root);
    }

    @Override
    public StoredObject put(String key, InputStream content, long expectedSizeBytes, String contentType)
            throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Path temp = Files.createTempFile(target.getParent(), ".upload-", ".part");
        MessageDigest digest = sha256();
        long written;
        try (OutputStream out = new DigestOutputStream(Files.newOutputStream(temp), digest)) {
            written = content.transferTo(out);
        } catch (IOException e) {
            Files.deleteIfExists(temp);
            throw e;
        }
        if (expectedSizeBytes >= 0 && written != expectedSizeBytes) {
            Files.deleteIfExists(temp);
            throw new IOException("Upload size mismatch: expected " + expectedSizeBytes + " bytes, got " + written);
        }
        try {
            Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } catch (AtomicMoveNotSupportedException e) {
            Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING);
        }
        return new StoredObject(key, written, HexFormat.of().formatHex(digest.digest()));
    }

    @Override
    public InputStream get(String key) throws IOException {
        return Files.newInputStream(resolve(key));
    }

    @Override
    public boolean exists(String key) {
        return Files.isRegularFile(resolve(key));
    }

    @Override
    public void delete(String key) throws IOException {
        Files.deleteIfExists(resolve(key));
    }

    private Path resolve(String key) {
        if (key == null || key.isBlank() || key.contains("\\")) {
            throw new IllegalArgumentException("Invalid object key");
        }
        Path resolved = root.resolve(key).normalize();
        if (!resolved.startsWith(root) || resolved.equals(root)) {
            throw new IllegalArgumentException("Object key escapes the storage root");
        }
        return resolved;
    }

    private static MessageDigest sha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but unavailable", e);
        }
    }
}
