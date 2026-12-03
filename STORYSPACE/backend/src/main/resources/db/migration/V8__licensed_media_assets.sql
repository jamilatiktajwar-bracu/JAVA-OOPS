-- Title-linked, private media asset metadata. No public media URLs or signed tokens are stored here.
CREATE TABLE media_assets (
    id UUID PRIMARY KEY,
    title_id UUID NOT NULL UNIQUE,
    provider_key VARCHAR(40) NOT NULL,
    storage_object_key VARCHAR(512) NOT NULL,
    manifest_object_key VARCHAR(512) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    rights_holder VARCHAR(200) NOT NULL,
    agreement_reference VARCHAR(120) NOT NULL,
    territories VARCHAR(1000) NOT NULL,
    rights_start TIMESTAMP WITH TIME ZONE NOT NULL,
    rights_end TIMESTAMP WITH TIME ZONE,
    rights_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ingest_verified BOOLEAN NOT NULL DEFAULT FALSE,
    asset_status VARCHAR(24) NOT NULL DEFAULT 'INGEST_PENDING',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_media_assets_title FOREIGN KEY (title_id)
        REFERENCES catalog_titles(id) ON DELETE CASCADE,
    CONSTRAINT ck_media_assets_status CHECK (asset_status IN ('INGEST_PENDING', 'READY', 'REVOKED')),
    CONSTRAINT ck_media_assets_rights_window CHECK (rights_end IS NULL OR rights_end > rights_start)
);
CREATE INDEX idx_media_assets_status_rights ON media_assets(asset_status, rights_verified, rights_start, rights_end);
