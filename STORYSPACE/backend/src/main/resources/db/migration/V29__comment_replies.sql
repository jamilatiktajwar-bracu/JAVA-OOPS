-- Comment replies: one level deep. A reply points at its top-level
-- parent comment on the same video; replying to a reply is flattened
-- onto the top-level parent by the service. NULL = top-level comment.
-- Compatible with PostgreSQL and H2.
ALTER TABLE video_comments ADD COLUMN parent_comment_id UUID;
ALTER TABLE video_comments ADD CONSTRAINT fk_video_comments_parent
    FOREIGN KEY (parent_comment_id) REFERENCES video_comments(id);
CREATE INDEX idx_video_comments_parent
    ON video_comments(parent_comment_id, status, created_at);
