-- Creator analytics: measured view events. A view is recorded when a
-- playback session is granted (deduplicated per viewer+video over a
-- 30-minute window in the service); watch time accumulates from player
-- heartbeats with seek deltas excluded. Owner/admin playback is never
-- recorded, so creator stats are not inflated by self-views.
-- Compatible with PostgreSQL and H2.
CREATE TABLE video_view_events (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    viewer_id UUID NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_seen_at TIMESTAMP WITH TIME ZONE NOT NULL,
    watch_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
    last_position_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
    max_position_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_video_view_events_video FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT fk_video_view_events_viewer FOREIGN KEY (viewer_id) REFERENCES accounts(id),
    CONSTRAINT ck_video_view_events_watch CHECK (watch_seconds >= 0)
);
CREATE INDEX idx_video_view_events_video_started ON video_view_events(video_asset_id, started_at DESC);
CREATE INDEX idx_video_view_events_viewer_video ON video_view_events(viewer_id, video_asset_id, started_at DESC);
