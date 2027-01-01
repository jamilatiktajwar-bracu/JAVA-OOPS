-- Comment pinning: at most one pinned top-level comment per video,
-- enforced by the service (pinning unpins the previous one).
alter table video_comments add column pinned_at timestamp;
create index idx_video_comments_pinned on video_comments (video_asset_id, pinned_at);
