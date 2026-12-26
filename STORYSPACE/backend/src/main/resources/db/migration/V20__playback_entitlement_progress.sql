-- Playback: per-video access tier + rights window, and per-account resume
-- progress / continue-watching. Compatible with PostgreSQL and H2.
-- Fail-closed default: existing and new videos are PLUS until the owner
-- explicitly opens them to FREE.
ALTER TABLE video_assets ADD COLUMN access_tier VARCHAR(10) NOT NULL DEFAULT 'PLUS';
ALTER TABLE video_assets ADD COLUMN rights_start TIMESTAMP WITH TIME ZONE;
ALTER TABLE video_assets ADD COLUMN rights_end TIMESTAMP WITH TIME ZONE;
ALTER TABLE video_assets ADD CONSTRAINT ck_video_access_tier CHECK (access_tier IN ('FREE','PLUS'));
ALTER TABLE video_assets ADD CONSTRAINT ck_video_rights_window
    CHECK (rights_start IS NULL OR rights_end IS NULL OR rights_end > rights_start);

CREATE TABLE playback_progress (
    id UUID PRIMARY KEY,
    account_id UUID NOT NULL,
    video_asset_id UUID NOT NULL,
    position_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
    duration_seconds DOUBLE PRECISION,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_playback_progress_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT fk_playback_progress_asset FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT uq_playback_progress_account_video UNIQUE (account_id, video_asset_id),
    CONSTRAINT ck_playback_progress_position CHECK (position_seconds >= 0),
    CONSTRAINT ck_playback_progress_duration CHECK (duration_seconds IS NULL OR duration_seconds > 0)
);
CREATE INDEX idx_playback_progress_continue
    ON playback_progress(account_id, completed, updated_at DESC);
