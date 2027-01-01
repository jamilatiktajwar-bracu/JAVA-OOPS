-- Creator analytics traffic sources: where each measured view started
-- (home/search/browse/channel/related/playlist/notification), reported by
-- the client at playback-session time and allowlisted server-side.
-- Existing rows stay UNKNOWN; they are never back-filled with a guess.
-- Compatible with PostgreSQL and H2.
ALTER TABLE video_view_events
    ADD COLUMN source VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN';
