-- Video asset domain: creator/admin-owned videos and their transcoded
-- renditions. Compatible with PostgreSQL and H2.
CREATE TABLE video_assets (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(2500) NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'UPLOADED',
    original_object_key VARCHAR(512),
    content_type VARCHAR(120),
    size_bytes BIGINT,
    duration_seconds DOUBLE PRECISION,
    failure_reason VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_video_assets_owner FOREIGN KEY (owner_id) REFERENCES accounts(id),
    CONSTRAINT ck_video_status CHECK (status IN ('UPLOADED','PROCESSING','READY','FAILED')),
    CONSTRAINT ck_video_size CHECK (size_bytes IS NULL OR size_bytes > 0),
    CONSTRAINT ck_video_duration CHECK (duration_seconds IS NULL OR duration_seconds > 0)
);
CREATE INDEX idx_video_assets_owner ON video_assets(owner_id, created_at DESC);
CREATE INDEX idx_video_assets_status ON video_assets(status, created_at);

CREATE TABLE video_renditions (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    quality_label VARCHAR(20) NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    bitrate_kbps INTEGER NOT NULL,
    manifest_object_key VARCHAR(512),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_video_renditions_asset FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT uq_video_rendition_quality UNIQUE (video_asset_id, quality_label),
    CONSTRAINT ck_rendition_status CHECK (status IN ('PENDING','PROCESSING','READY','FAILED')),
    CONSTRAINT ck_rendition_dimensions CHECK (width > 0 AND height > 0 AND bitrate_kbps > 0)
);
CREATE INDEX idx_video_renditions_asset ON video_renditions(video_asset_id, bitrate_kbps);
