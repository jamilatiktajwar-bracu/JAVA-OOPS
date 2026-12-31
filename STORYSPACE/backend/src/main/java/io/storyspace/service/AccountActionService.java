package io.storyspace.service;

import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.mail.MailProvider;
import io.storyspace.mail.MailUnavailableException;
import io.storyspace.security.AccountActionToken;
import io.storyspace.security.AccountActionToken.Purpose;
import io.storyspace.security.AccountActionTokenRepository;
import io.storyspace.security.AuthRateLimiter;
import io.storyspace.security.RefreshTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Email verification and password reset via single-use hashed tokens.
 *
 * Fail-closed: with no mail provider connected every request answers
 * 503 (see {@link MailUnavailableException}) instead of pretending an
 * email went out. Password-reset requests are enumeration-safe: the
 * response is identical whether or not the email has an account, and
 * rate limits apply before the account lookup. Confirming a reset
 * revokes every session (access token version bump + all refresh
 * tokens) and proves mailbox ownership, so it also verifies the email.
 */
@Service
public class AccountActionService {

    private final AccountRepository accounts;
    private final AccountActionTokenRepository actionTokens;
    private final RefreshTokenRepository refreshTokens;
    private final MailProvider mail;
    private final AuthRateLimiter rateLimiter;
    private final PasswordEncoder encoder;
    private final String linkBaseUrl;
    private final Duration verifyTtl;
    private final Duration resetTtl;
    private final SecureRandom random = new SecureRandom();

    public AccountActionService(AccountRepository accounts,
                                AccountActionTokenRepository actionTokens,
                                RefreshTokenRepository refreshTokens,
                                MailProvider mail,
                                AuthRateLimiter rateLimiter,
                                PasswordEncoder encoder,
                                @Value("${app.mail.link-base-url:}") String linkBaseUrl,
                                @Value("${app.mail.verify-token-ttl-hours:48}") long verifyTtlHours,
                                @Value("${app.mail.reset-token-ttl-minutes:60}") long resetTtlMinutes) {
        if (verifyTtlHours < 1 || verifyTtlHours > 168) {
            throw new IllegalStateException("Verify token TTL must be between 1 and 168 hours.");
        }
        if (resetTtlMinutes < 5 || resetTtlMinutes > 1440) {
            throw new IllegalStateException("Reset token TTL must be between 5 and 1440 minutes.");
        }
        this.accounts = accounts;
        this.actionTokens = actionTokens;
        this.refreshTokens = refreshTokens;
        this.mail = mail;
        this.rateLimiter = rateLimiter;
        this.encoder = encoder;
        this.linkBaseUrl = linkBaseUrl == null ? "" : linkBaseUrl.trim().replaceAll("/+$", "");
        this.verifyTtl = Duration.ofHours(verifyTtlHours);
        this.resetTtl = Duration.ofMinutes(resetTtlMinutes);
    }

    /**
     * Best-effort verification mail after registration. Registration
     * itself never fails because mail is unconfigured; the account
     * simply stays unverified until a provider exists and the user
     * re-requests from settings.
     */
    @Transactional
    public void sendVerificationIfPossible(Account account) {
        if (!mail.isAvailable() || account.isEmailVerified()) return;
        String raw = issue(account, Purpose.VERIFY_EMAIL, verifyTtl);
        mail.sendEmailVerification(account.getEmail(), account.getDisplayName(),
                link("/verify-email.html?token=" + raw));
    }

    /** Signed-in re-request; already-verified accounts are a no-op. */
    @Transactional
    public void requestVerification(Account account, String clientIp) {
        rateLimiter.checkAndRecordAccountActionRequest(account.getEmail(), clientIp);
        if (account.isEmailVerified()) return;
        requireMail();
        String raw = issue(account, Purpose.VERIFY_EMAIL, verifyTtl);
        mail.sendEmailVerification(account.getEmail(), account.getDisplayName(),
                link("/verify-email.html?token=" + raw));
    }

    @Transactional
    public void confirmVerification(String rawToken) {
        AccountActionToken token = consume(rawToken, Purpose.VERIFY_EMAIL);
        Account account = token.getAccount();
        account.markEmailVerified();
        accounts.save(account);
    }

    /**
     * Enumeration-safe: unknown emails get the same outcome as known
     * ones and no mail; only the rate limiter can refuse, and it runs
     * before the lookup so it cannot reveal existence either.
     */
    @Transactional
    public void requestPasswordReset(String email, String clientIp) {
        String normalized = email.trim().toLowerCase();
        rateLimiter.checkAndRecordAccountActionRequest(normalized, clientIp);
        requireMail();
        accounts.findByEmailIgnoreCase(normalized).ifPresent(account -> {
            String raw = issue(account, Purpose.PASSWORD_RESET, resetTtl);
            mail.sendPasswordReset(account.getEmail(), account.getDisplayName(),
                    link("/reset-password.html?token=" + raw));
        });
    }

    /** Sets the new password and kills every existing session. */
    @Transactional
    public void confirmPasswordReset(String rawToken, String newPassword) {
        AccountActionToken token = consume(rawToken, Purpose.PASSWORD_RESET);
        Account account = token.getAccount();
        account.setPasswordHash(encoder.encode(newPassword));
        account.markEmailVerified();
        account.bumpTokenVersion();
        accounts.save(account);
        refreshTokens.findByAccount_IdAndRevokedAtIsNull(account.getId())
                .forEach(refresh -> refresh.revoke(null));
        // Any other outstanding action tokens for this account die too.
        for (Purpose purpose : Purpose.values()) {
            actionTokens.findByAccount_IdAndPurposeAndUsedAtIsNull(account.getId(), purpose.name())
                    .forEach(AccountActionToken::markUsed);
        }
    }

    private void requireMail() {
        if (!mail.isAvailable()) throw new MailUnavailableException();
    }

    /** New token for a purpose invalidates older unused ones. */
    private String issue(Account account, Purpose purpose, Duration ttl) {
        actionTokens.findByAccount_IdAndPurposeAndUsedAtIsNull(account.getId(), purpose.name())
                .forEach(AccountActionToken::markUsed);
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        actionTokens.save(new AccountActionToken(account, purpose, hash(raw), Instant.now().plus(ttl)));
        return raw;
    }

    private AccountActionToken consume(String rawToken, Purpose purpose) {
        AccountActionToken token = actionTokens.findByTokenHash(hash(rawToken == null ? "" : rawToken.trim()))
                .filter(t -> t.getPurpose() == purpose)
                .orElseThrow(() -> new IllegalArgumentException("This link is invalid. Request a new one."));
        if (!token.isUsable(Instant.now())) {
            throw new IllegalArgumentException("This link has expired or was already used. Request a new one.");
        }
        token.markUsed();
        return actionTokens.save(token);
    }

    // Links land on the static verify-email.html / reset-password.html
    // pages, so they work on plain static hosting with no rewrites.
    private String link(String path) {
        return linkBaseUrl.isEmpty() ? path : linkBaseUrl + path;
    }

    private static String hash(String raw) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but unavailable", e);
        }
    }
}
