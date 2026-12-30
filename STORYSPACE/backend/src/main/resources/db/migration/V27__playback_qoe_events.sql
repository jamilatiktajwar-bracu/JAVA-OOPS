-- Playback QoE observability: client-measured startup time, rebuffer
-- stalls, playback errors and quality switches (roadmap #19). Values are
-- range-checked at ingest; aggregates are operational signals only.
-- Compatible with PostgreSQL and H2.
CREATE TABLE playback_qoe_events (
    id UUID PRIMARY KEY,
    account_id UUID NOT NULL,
    content_type VARCHAR(16) NOT NULL,
    content_id UUID NOT NULL,
    event_type VARCHAR(24) NOT NULL,
    startup_ms BIGINT,
    rebuffer_ms BIGINT,
    error_code VARCHAR(64),
    quality VARCHAR(32),
    position_seconds DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_qoe_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT ck_qoe_content_type CHECK (content_type IN ('VIDEO', 'EPISODE', 'TITLE')),
    CONSTRAINT ck_qoe_event_type CHECK (event_type IN ('STARTUP', 'REBUFFER', 'ERROR', 'QUALITY_SWITCH')),
    CONSTRAINT ck_qoe_startup_ms CHECK (startup_ms IS NULL OR (startup_ms >= 0 AND startup_ms <= 120000)),
    CONSTRAINT ck_qoe_rebuffer_ms CHECK (rebuffer_ms IS NULL OR (rebuffer_ms >= 1 AND rebuffer_ms <= 600000)),
    CONSTRAINT ck_qoe_position CHECK (position_seconds IS NULL OR position_seconds >= 0)
);
CREATE INDEX idx_qoe_created ON playback_qoe_events(created_at);
CREATE INDEX idx_qoe_account_created ON playback_qoe_events(account_id, created_at);
CREATE INDEX idx_qoe_content_created ON playback_qoe_events(content_type, content_id, created_at);
