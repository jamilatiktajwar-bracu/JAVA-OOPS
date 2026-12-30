package io.storyspace.security;

import io.storyspace.accounts.Account;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * One single-use email action token (verify email / reset password).
 * Only the SHA-256 hash is stored; the raw token exists once, in the
 * email link. Issuing a new token for a purpose invalidates older
 * unused ones, and a token dies on first use or at expiry.
 */
@Entity
@Table(name = "account_action_tokens")
public class AccountActionToken {

    public enum Purpose { VERIFY_EMAIL, PASSWORD_RESET }

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "account_id", nullable = false)
    private Account account;

    @Column(nullable = false, length = 20)
    private String purpose;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected AccountActionToken() {
    }

    public AccountActionToken(Account account, Purpose purpose, String tokenHash, Instant expiresAt) {
        this.account = account;
        this.purpose = purpose.name();
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
    }

    public boolean isUsable(Instant now) {
        return usedAt == null && expiresAt.isAfter(now);
    }

    public void markUsed() {
        if (usedAt == null) usedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public Account getAccount() { return account; }
    public Purpose getPurpose() { return Purpose.valueOf(purpose); }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getUsedAt() { return usedAt; }
}
