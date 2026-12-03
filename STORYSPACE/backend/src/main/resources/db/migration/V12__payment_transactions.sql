CREATE TABLE payment_transactions (
    id UUID PRIMARY KEY,
    provider_key VARCHAR(40) NOT NULL,
    provider_transaction_id VARCHAR(200) NOT NULL,
    merchant_reference VARCHAR(100) NOT NULL UNIQUE,
    account_id UUID NOT NULL,
    plan_key VARCHAR(30) NOT NULL,
    amount_minor BIGINT NOT NULL,
    currency VARCHAR(3) NOT NULL,
    payment_status VARCHAR(20) NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_payment_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT uq_payment_provider_transaction UNIQUE (provider_key, provider_transaction_id),
    CONSTRAINT ck_payment_amount CHECK (amount_minor > 0),
    CONSTRAINT ck_payment_status CHECK (payment_status IN ('PENDING','PAID','FAILED','REFUNDED'))
);
CREATE INDEX idx_payment_account_status ON payment_transactions(account_id, payment_status);