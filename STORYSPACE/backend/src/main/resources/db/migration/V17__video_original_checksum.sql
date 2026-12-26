-- SHA-256 of the uploaded original, recorded at ingest for integrity checks
-- and dedupe. Compatible with PostgreSQL and H2.
ALTER TABLE video_assets ADD COLUMN original_sha256 VARCHAR(64);
