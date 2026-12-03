CREATE TABLE catalog_episodes (
    id UUID PRIMARY KEY,
    title_id UUID NOT NULL,
    season_number INTEGER NOT NULL,
    episode_number INTEGER NOT NULL,
    name VARCHAR(160) NOT NULL,
    synopsis VARCHAR(2500) NOT NULL DEFAULT '',
    runtime_seconds INTEGER,
    release_date DATE,
    thumbnail_url VARCHAR(1000) NOT NULL DEFAULT '',
    subtitles_json VARCHAR(8000) NOT NULL DEFAULT '[]',
    audio_tracks_json VARCHAR(4000) NOT NULL DEFAULT '[]',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_catalog_episodes_title FOREIGN KEY (title_id) REFERENCES catalog_titles(id) ON DELETE CASCADE,
    CONSTRAINT uq_catalog_episode_number UNIQUE (title_id, season_number, episode_number),
    CONSTRAINT ck_catalog_episode_season CHECK (season_number > 0),
    CONSTRAINT ck_catalog_episode_number CHECK (episode_number > 0),
    CONSTRAINT ck_catalog_episode_runtime CHECK (runtime_seconds IS NULL OR runtime_seconds > 0)
);
CREATE INDEX idx_catalog_episodes_title_order
    ON catalog_episodes(title_id, season_number, episode_number);
CREATE INDEX idx_catalog_episodes_published
    ON catalog_episodes(title_id, published);