-- Channel avatar upload/serving: content type + hash of the uploaded image.
-- avatar_object_key already exists (V21); only keys written by the avatar
-- upload endpoint (channels/{id}/avatar-{sha-prefix}.{ext}) are servable.
ALTER TABLE channels ADD COLUMN avatar_content_type VARCHAR(64);
ALTER TABLE channels ADD COLUMN avatar_sha256 VARCHAR(64);
