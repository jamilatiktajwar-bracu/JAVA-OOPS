-- Creator-uploaded WebVTT caption tracks, one per language per video.
-- Bytes live in object storage under a content-addressed key that is
-- never exposed; this row is the catalogue of what may be served.
CREATE TABLE video_captions (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    language VARCHAR(16) NOT NULL,
    label VARCHAR(80) NOT NULL,
    object_key VARCHAR(512) NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    size_bytes BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_video_captions_video
        FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT uq_video_captions_language UNIQUE (video_asset_id, language)
);
CREATE INDEX idx_video_captions_video ON video_captions(video_asset_id, language);
