-- Video thumbnails: content type + hash of the current thumbnail image and
-- whether the creator uploaded it themselves (custom) or the transcoding
-- pipeline generated it. thumbnail_object_key already exists; generated
-- thumbnails predate this migration, so their type defaults to image/jpeg
-- (the only format the pipeline writes) and their hash stays null until a
-- custom thumbnail replaces them. A custom thumbnail is never overwritten
-- by a later transcode run.
ALTER TABLE video_assets ADD COLUMN thumbnail_content_type VARCHAR(64);
ALTER TABLE video_assets ADD COLUMN thumbnail_sha256 VARCHAR(64);
ALTER TABLE video_assets ADD COLUMN thumbnail_custom BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE video_assets SET thumbnail_content_type = 'image/jpeg'
 WHERE thumbnail_object_key IS NOT NULL;
