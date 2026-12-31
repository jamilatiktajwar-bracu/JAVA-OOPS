-- Resumable chunked uploads (roadmap #7 follow-up): a creator declares the
-- file up front, uploads fixed-size parts in any order (re-putting a part
-- replaces it), checks which parts the server already has after a drop, and
-- completes; the server assembles the parts into the original object,
-- verifying size, container magic bytes and the declared SHA-256 if given.
-- Part bytes live in object storage under derived private keys; only their
-- size/checksum are recorded here. Compatible with PostgreSQL and H2.
CREATE TABLE upload_sessions (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    owner_id UUID NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    total_bytes BIGINT NOT NULL,
    chunk_bytes BIGINT NOT NULL,
    total_parts INTEGER NOT NULL,
    expected_sha256 VARCHAR(64),
    status VARCHAR(16) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_upload_session_video FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT fk_upload_session_owner FOREIGN KEY (owner_id) REFERENCES accounts(id),
    CONSTRAINT ck_upload_session_status CHECK (status IN ('ACTIVE', 'COMPLETED', 'ABORTED', 'EXPIRED')),
    CONSTRAINT ck_upload_session_total CHECK (total_bytes > 0),
    CONSTRAINT ck_upload_session_chunk CHECK (chunk_bytes > 0),
    CONSTRAINT ck_upload_session_parts CHECK (total_parts > 0)
);
CREATE INDEX idx_upload_sessions_video ON upload_sessions(video_asset_id, created_at);
CREATE INDEX idx_upload_sessions_owner ON upload_sessions(owner_id, created_at);

CREATE TABLE upload_parts (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL,
    part_number INTEGER NOT NULL,
    size_bytes BIGINT NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_upload_part_session FOREIGN KEY (session_id) REFERENCES upload_sessions(id),
    CONSTRAINT uq_upload_part_number UNIQUE (session_id, part_number),
    CONSTRAINT ck_upload_part_number CHECK (part_number > 0),
    CONSTRAINT ck_upload_part_size CHECK (size_bytes > 0)
);
CREATE INDEX idx_upload_parts_session ON upload_parts(session_id, part_number);
