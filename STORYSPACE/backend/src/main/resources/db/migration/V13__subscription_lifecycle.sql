ALTER TABLE subscriptions ADD COLUMN cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX idx_subscription_account_period_end ON subscriptions(account_id, status, ends_at);