package io.storyspace.video;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * One received chunk of an {@link UploadSession}. The bytes live in object
 * storage under a derived private key (never exposed); this row is the
 * resume ledger — which parts exist, their exact size and checksum.
 * Re-putting the same part number replaces the bytes and updates this row.
 */
@Entity
@Table(name = "upload_parts")
public class UploadPart {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private UploadSession session;

    @Column(name = "part_number", nullable = false)
    private int partNumber;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(nullable = false, length = 64)
    private String sha256;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected UploadPart() {
    }

    public UploadPart(UploadSession session, int partNumber, long sizeBytes, String sha256) {
        this.session = session;
        this.partNumber = partNumber;
        this.sizeBytes = sizeBytes;
        this.sha256 = sha256;
    }

    public void replace(long sizeBytes, String sha256) {
        this.sizeBytes = sizeBytes;
        this.sha256 = sha256;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UploadSession getSession() { return session; }
    public int getPartNumber() { return partNumber; }
    public long getSizeBytes() { return sizeBytes; }
    public String getSha256() { return sha256; }
}
