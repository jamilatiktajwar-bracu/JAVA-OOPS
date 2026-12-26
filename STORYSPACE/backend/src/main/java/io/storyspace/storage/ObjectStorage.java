package io.storyspace.storage;

import java.io.IOException;
import java.io.InputStream;

/**
 * Boundary between StorySpace and wherever video bytes actually live.
 * Local disk serves development and single-node deployments today; an
 * S3-compatible implementation (with CDN signed URLs) plugs in behind this
 * same interface once bucket credentials exist. Keys are opaque, private,
 * and never exposed to clients.
 */
public interface ObjectStorage {

    /** Streams {@code content} to {@code key}, verifying size and hashing bytes. */
    StoredObject put(String key, InputStream content, long expectedSizeBytes, String contentType) throws IOException;

    /** Opens the object for reading; throws if the key does not exist. */
    InputStream get(String key) throws IOException;

    boolean exists(String key);

    void delete(String key) throws IOException;

    record StoredObject(String key, long sizeBytes, String sha256Hex) {
    }
}
