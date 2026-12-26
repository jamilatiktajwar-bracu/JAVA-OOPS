-- Creator channels: one channel per account, unique public handle,
-- subscriptions, and video-to-channel association with visibility.
-- Compatible with PostgreSQL and H2. Fail-closed: existing and new videos
-- are PRIVATE until the owner explicitly publishes them PUBLIC.
CREATE TABLE channels (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL,
    handle VARCHAR(30) NOT NULL,
    display_name VARCHAR(80) NOT NULL,
    bio VARCHAR(1000) NOT NULL DEFAULT '',
    avatar_object_key VARCHAR(512),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT fk_channels_owner FOREIGN KEY (owner_id) REFERENCES accounts(id),
    CONSTRAINT uq_channels_owner UNIQUE (owner_id),
    CONSTRAINT uq_channels_handle UNIQUE (handle)
);
CREATE INDEX idx_channels_handle ON channels(handle);

CREATE TABLE channel_subscriptions (
    id UUID PRIMARY KEY,
    channel_id UUID NOT NULL,
    subscriber_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_channel_subs_channel FOREIGN KEY (channel_id) REFERENCES channels(id),
    CONSTRAINT fk_channel_subs_subscriber FOREIGN KEY (subscriber_id) REFERENCES accounts(id),
    CONSTRAINT uq_channel_subscription UNIQUE (channel_id, subscriber_id)
);
CREATE INDEX idx_channel_subs_channel ON channel_subscriptions(channel_id);
CREATE INDEX idx_channel_subs_subscriber ON channel_subscriptions(subscriber_id);

ALTER TABLE video_assets ADD COLUMN channel_id UUID;
ALTER TABLE video_assets ADD COLUMN visibility VARCHAR(10) NOT NULL DEFAULT 'PRIVATE';
ALTER TABLE video_assets ADD CONSTRAINT fk_video_assets_channel
    FOREIGN KEY (channel_id) REFERENCES channels(id);
ALTER TABLE video_assets ADD CONSTRAINT ck_video_visibility
    CHECK (visibility IN ('PUBLIC','PRIVATE'));
CREATE INDEX idx_video_assets_channel_public
    ON video_assets(channel_id, visibility, status, created_at DESC);
