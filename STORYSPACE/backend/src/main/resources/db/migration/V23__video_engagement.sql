-- Engagement: likes/dislikes, comments (+reports/moderation), playlists
-- incl. watch-later, and one-time subscriber upload notifications.
-- Compatible with PostgreSQL and H2.
ALTER TABLE video_assets ADD COLUMN upload_notified_at TIMESTAMP WITH TIME ZONE;

CREATE TABLE video_reactions (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    account_id UUID NOT NULL,
    reaction VARCHAR(10) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_video_reactions_video FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT fk_video_reactions_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT uq_video_reaction UNIQUE (video_asset_id, account_id),
    CONSTRAINT ck_video_reaction CHECK (reaction IN ('LIKE','DISLIKE'))
);
CREATE INDEX idx_video_reactions_video ON video_reactions(video_asset_id, reaction);

CREATE TABLE video_comments (
    id UUID PRIMARY KEY,
    video_asset_id UUID NOT NULL,
    author_id UUID NOT NULL,
    body VARCHAR(1000) NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'VISIBLE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_video_comments_video FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT fk_video_comments_author FOREIGN KEY (author_id) REFERENCES accounts(id),
    CONSTRAINT ck_video_comment_status CHECK (status IN ('VISIBLE','HIDDEN'))
);
CREATE INDEX idx_video_comments_video ON video_comments(video_asset_id, status, created_at DESC);

CREATE TABLE video_comment_reports (
    id UUID PRIMARY KEY,
    comment_id UUID NOT NULL,
    reporter_id UUID NOT NULL,
    reason VARCHAR(500) NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT fk_video_comment_reports_comment FOREIGN KEY (comment_id) REFERENCES video_comments(id),
    CONSTRAINT fk_video_comment_reports_reporter FOREIGN KEY (reporter_id) REFERENCES accounts(id),
    CONSTRAINT uq_video_comment_report UNIQUE (comment_id, reporter_id),
    CONSTRAINT ck_video_comment_report_status CHECK (status IN ('OPEN','RESOLVED'))
);
CREATE INDEX idx_video_comment_reports_status ON video_comment_reports(status, created_at);

CREATE TABLE playlists (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500) NOT NULL DEFAULT '',
    visibility VARCHAR(10) NOT NULL DEFAULT 'PRIVATE',
    watch_later BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_playlists_owner FOREIGN KEY (owner_id) REFERENCES accounts(id),
    CONSTRAINT ck_playlist_visibility CHECK (visibility IN ('PUBLIC','PRIVATE'))
);
CREATE INDEX idx_playlists_owner ON playlists(owner_id, watch_later);

CREATE TABLE playlist_items (
    id UUID PRIMARY KEY,
    playlist_id UUID NOT NULL,
    video_asset_id UUID NOT NULL,
    position INTEGER NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_playlist_items_playlist FOREIGN KEY (playlist_id) REFERENCES playlists(id),
    CONSTRAINT fk_playlist_items_video FOREIGN KEY (video_asset_id) REFERENCES video_assets(id),
    CONSTRAINT uq_playlist_item UNIQUE (playlist_id, video_asset_id)
);
CREATE INDEX idx_playlist_items_playlist ON playlist_items(playlist_id, position);
