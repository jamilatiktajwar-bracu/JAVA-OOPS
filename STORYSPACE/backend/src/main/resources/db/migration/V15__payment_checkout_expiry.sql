ALTER TABLE payment_transactions ADD COLUMN expires_at TIMESTAMP WITH TIME ZONE;
UPDATE payment_transactions SET expires_at = created_at + INTERVAL '30 minutes' WHERE expires_at IS NULL;
ALTER TABLE payment_transactions ALTER COLUMN expires_at SET NOT NULL;
ALTER TABLE payment_transactions DROP CONSTRAINT ck_payment_status;
ALTER TABLE payment_transactions ADD CONSTRAINT ck_payment_status
    CHECK (payment_status IN ('PENDING','PAID','FAILED','REFUNDED','EXPIRED'));
CREATE INDEX idx_payment_pending_expiry ON payment_transactions(payment_status, expires_at);
