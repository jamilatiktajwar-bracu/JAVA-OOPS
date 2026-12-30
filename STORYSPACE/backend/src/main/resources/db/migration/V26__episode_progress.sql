-- Episode progress sync: one resume point per account per catalogue
-- episode, mirroring playback_progress for creator uploads. Duration is
-- derived server-side from the episode runtime, never client-asserted.
-- Compatible with PostgreSQL and H2.
CREATE TABLE episode_progress (
    id UUID PRIMARY KEY,
    account_id UUID NOT NULL,
    episode_id UUID NOT NULL,
    position_seconds DOUBLE PRECISION NOT NULL,
    duration_seconds DOUBLE PRECISION,
    completed BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_episode_progress_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT fk_episode_progress_episode FOREIGN KEY (episode_id) REFERENCES catalog_episodes(id),
    CONSTRAINT uq_episode_progress_account_episode UNIQUE (account_id, episode_id),
    CONSTRAINT ck_episode_progress_position CHECK (position_seconds >= 0)
);
CREATE INDEX idx_episode_progress_account ON episode_progress(account_id, completed, updated_at);
