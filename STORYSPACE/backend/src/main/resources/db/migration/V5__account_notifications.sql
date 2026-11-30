-- Private, account-scoped notifications for community activity and moderation outcomes.
CREATE TABLE account_notifications (
    id UUID PRIMARY KEY,
    recipient_id UUID NOT NULL,
    type VARCHAR(32) NOT NULL,
    title VARCHAR(100) NOT NULL,
    message VARCHAR(360) NOT NULL,
    resource_type VARCHAR(24),
    resource_id UUID,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_account_notification_recipient FOREIGN KEY (recipient_id) REFERENCES accounts(id) ON DELETE CASCADE
);
CREATE INDEX idx_account_notifications_recipient_created ON account_notifications(recipient_id, created_at DESC);
CREATE INDEX idx_account_notifications_unread ON account_notifications(recipient_id, read_at) WHERE read_at IS NULL;
