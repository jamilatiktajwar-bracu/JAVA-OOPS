-- Persist provider evidence for each verified source ingest.
ALTER TABLE media_assets ADD COLUMN ingest_provider_key VARCHAR(40);
ALTER TABLE media_assets ADD COLUMN upload_session_id VARCHAR(200);
ALTER TABLE media_assets ADD COLUMN source_checksum VARCHAR(64);
ALTER TABLE media_assets ADD COLUMN manifest_checksum VARCHAR(64);
ALTER TABLE media_assets ADD COLUMN duration_seconds BIGINT;
ALTER TABLE media_assets ADD COLUMN ingest_verified_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE media_assets
    ADD CONSTRAINT ck_media_assets_duration
    CHECK (duration_seconds IS NULL OR duration_seconds > 0);

ALTER TABLE media_assets
    ADD CONSTRAINT ck_media_assets_source_checksum
    CHECK (source_checksum IS NULL OR LENGTH(source_checksum) = 64);

ALTER TABLE media_assets
    ADD CONSTRAINT ck_media_assets_manifest_checksum
    CHECK (manifest_checksum IS NULL OR LENGTH(manifest_checksum) = 64);
