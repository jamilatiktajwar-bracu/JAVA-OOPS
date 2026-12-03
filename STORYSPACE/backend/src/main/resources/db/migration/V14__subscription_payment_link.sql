ALTER TABLE subscriptions ADD COLUMN last_payment_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX idx_subscription_last_payment ON subscriptions(account_id, last_payment_at);