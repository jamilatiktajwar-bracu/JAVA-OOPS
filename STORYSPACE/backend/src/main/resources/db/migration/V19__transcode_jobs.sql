-- Transcoding pipeline: DB-backed job queue with claim/lease/retry, plus the
-- generated thumbnail key on the asset. Compatible with PostgreSQL and H2.
ALTER TABLE video_assets ADD COLUMN thumbnail_object_key VARCHAR(512);

CREATE TABLE transcode_jobs (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'QUEUED',
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    available_at TIMESTAMP WITH TIME ZONE NOT NULL,
    lease_expires_at TIMESTAMP WITH TIME ZONE,
    worker_id VARCHAR(120),
    last_error VARCHAR(1000),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_transcode_jobs_asset FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT ck_transcode_job_status CHECK (status IN ('QUEUED','RUNNING','SUCCEEDED','FAILED')),
    CONSTRAINT ck_transcode_job_attempts CHECK (attempts >= 0 AND max_attempts > 0)
);
CREATE INDEX idx_transcode_jobs_claim ON transcode_jobs(status, available_at, created_at);
CREATE INDEX idx_transcode_jobs_asset ON transcode_jobs(video_asset_id, created_at DESC);
