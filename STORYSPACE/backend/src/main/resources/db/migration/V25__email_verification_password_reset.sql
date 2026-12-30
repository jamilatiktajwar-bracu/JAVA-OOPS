-- Email verification + password reset: single-use action tokens stored
-- only as SHA-256 hashes (raw token exists once, in the email link).
-- Compatible with PostgreSQL and H2.
ALTER TABLE accounts ADD COLUMN email_verified_at TIMESTAMP WITH TIME ZONE;

CREATE TABLE account_action_tokens (
    id UUID PRIMARY KEY,
    account_id UUID NOT NULL,
    purpose VARCHAR(20) NOT NULL,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_account_action_tokens_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT uq_account_action_tokens_hash UNIQUE (token_hash),
    CONSTRAINT ck_account_action_tokens_purpose CHECK (purpose IN ('VERIFY_EMAIL', 'PASSWORD_RESET'))
);
CREATE INDEX idx_account_action_tokens_account ON account_action_tokens(account_id, purpose, used_at);
