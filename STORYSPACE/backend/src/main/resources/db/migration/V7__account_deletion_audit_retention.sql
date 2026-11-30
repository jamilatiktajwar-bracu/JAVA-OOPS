-- Preserve append-only moderation events while allowing a moderator account to be deleted.
ALTER TABLE moderation_events ALTER COLUMN moderator_id DROP NOT NULL;
ALTER TABLE moderation_events DROP CONSTRAINT fk_moderation_event_moderator;
ALTER TABLE moderation_events
    ADD CONSTRAINT fk_moderation_event_moderator
    FOREIGN KEY (moderator_id) REFERENCES accounts(id) ON DELETE SET NULL;
