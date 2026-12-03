package io.storyspace.media;

import io.storyspace.catalog.Episode;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "episode_media_assets")
public class EpisodeMediaAsset {
    @Id @GeneratedValue private UUID id;
    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "episode_id", nullable = false, unique = true)
    private Episode episode;
    @Column(name="provider_key", nullable=false, length=40) private String providerKey;
    @Column(name="storage_object_key", nullable=false, length=512) private String storageObjectKey;
    @Column(name="manifest_object_key", nullable=false, length=512) private String manifestObjectKey;
    @Column(name="content_type", nullable=false, length=120) private String contentType;
    @Column(name="rights_holder", nullable=false, length=200) private String rightsHolder;
    @Column(name="agreement_reference", nullable=false, length=120) private String agreementReference;
    @Column(nullable=false, length=1000) private String territories;
    @Column(name="rights_start", nullable=false) private Instant rightsStart;
    @Column(name="rights_end") private Instant rightsEnd;
    @Column(name="rights_verified", nullable=false) private boolean rightsVerified;
    @Column(name="ingest_verified", nullable=false) private boolean ingestVerified;
    @Column(name="ingest_provider_key", length=40) private String ingestProviderKey;
    @Column(name="upload_session_id", length=200) private String uploadSessionId;
    @Column(name="source_checksum", length=64) private String sourceChecksum;
    @Column(name="manifest_checksum", length=64) private String manifestChecksum;
    @Column(name="duration_seconds") private Long durationSeconds;
    @Column(name="ingest_verified_at") private Instant ingestVerifiedAt;
    @Column(name="asset_status", nullable=false, length=24) private String status="INGEST_PENDING";
    @Column(name="created_at", nullable=false) private Instant createdAt=Instant.now();
    @Column(name="updated_at", nullable=false) private Instant updatedAt=Instant.now();

    protected EpisodeMediaAsset() {}
    public EpisodeMediaAsset(Episode episode, String providerKey, String storageObjectKey,
            String manifestObjectKey, String contentType, String rightsHolder,
            String agreementReference, String territories, Instant rightsStart,
            Instant rightsEnd, boolean rightsVerified) {
        this.episode=episode; this.providerKey=providerKey; this.storageObjectKey=storageObjectKey;
        this.manifestObjectKey=manifestObjectKey; this.contentType=contentType;
        this.rightsHolder=rightsHolder; this.agreementReference=agreementReference;
        this.territories=territories; this.rightsStart=rightsStart; this.rightsEnd=rightsEnd;
        this.rightsVerified=rightsVerified; this.status="INGEST_PENDING";
    }
    public void recordUploadSession(String id) {
        uploadSessionId=id; ingestProviderKey=providerKey; ingestVerified=false;
        sourceChecksum=null; manifestChecksum=null; durationSeconds=null; ingestVerifiedAt=null;
        status="INGEST_PENDING"; updatedAt=Instant.now();
    }
    public void applyVerifiedIngest(String manifestKey, String manifestType, String sourceHash,
            String manifestHash, long duration) {
        manifestObjectKey=manifestKey; contentType=manifestType; sourceChecksum=sourceHash;
        manifestChecksum=manifestHash; durationSeconds=duration; ingestVerifiedAt=Instant.now();
        ingestVerified=true; status=rightsVerified?"READY":"INGEST_PENDING"; updatedAt=Instant.now();
    }
    public boolean isPlayableAt(Instant now) {
        return rightsVerified && ingestVerified && "READY".equals(status)
            && rightsStart!=null && !now.isBefore(rightsStart)
            && (rightsEnd==null || now.isBefore(rightsEnd))
            && storageObjectKey!=null && !storageObjectKey.isBlank()
            && manifestObjectKey!=null && !manifestObjectKey.isBlank();
    }
    public UUID getId(){return id;} public Episode getEpisode(){return episode;}
    public String getProviderKey(){return providerKey;} public String getStorageObjectKey(){return storageObjectKey;}
    public String getManifestObjectKey(){return manifestObjectKey;} public String getContentType(){return contentType;}
    public boolean isRightsVerified(){return rightsVerified;} public boolean isIngestVerified(){return ingestVerified;}
    public String getStatus(){return status;} public String getUploadSessionId(){return uploadSessionId;}
    public String getSourceChecksum(){return sourceChecksum;} public String getManifestChecksum(){return manifestChecksum;}
    public Long getDurationSeconds(){return durationSeconds;} public Instant getRightsStart(){return rightsStart;}
    public Instant getRightsEnd(){return rightsEnd;} public String getTerritories(){return territories;}
    public String getRightsHolder(){return rightsHolder;} public String getAgreementReference(){return agreementReference;}
    public String getIngestProviderKey(){return ingestProviderKey;} public Instant getIngestVerifiedAt(){return ingestVerifiedAt;}
}