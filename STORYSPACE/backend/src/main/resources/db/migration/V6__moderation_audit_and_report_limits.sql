-- Append-only moderation history and indexes for report-abuse throttling.
CREATE TABLE moderation_events (
    id UUID PRIMARY KEY,
    moderator_id UUID NOT NULL,
    target_type VARCHAR(32) NOT NULL,
    target_id UUID NOT NULL,
    action VARCHAR(32) NOT NULL,
    previous_status VARCHAR(16),
    new_status VARCHAR(16) NOT NULL,
    note VARCHAR(400),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_moderation_event_moderator FOREIGN KEY (moderator_id) REFERENCES accounts(id)
);
CREATE INDEX idx_moderation_events_created ON moderation_events(created_at DESC);
CREATE INDEX idx_review_reports_reporter_created ON community_review_reports(reporter_id, created_at);
