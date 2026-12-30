package io.storyspace.service;

import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.api.ApiDtos.AuthResponse;
import io.storyspace.api.ApiDtos.LoginRequest;
import io.storyspace.api.ApiDtos.PreferenceRequest;
import io.storyspace.api.ApiDtos.Profile;
import io.storyspace.api.ApiDtos.RegisterRequest;
import io.storyspace.security.AuthRateLimiter;
import io.storyspace.security.RefreshToken;
import io.storyspace.security.RefreshTokenRepository;
import io.storyspace.security.TokenService;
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
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AccountService {

    private final AccountRepository repo;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final AuthRateLimiter rateLimiter;
    private final RefreshTokenRepository refreshTokens;
    private final AccountActionService accountActions;
    private final Duration refreshTtl;
    private final SecureRandom random = new SecureRandom();

    /**
     * A real BCrypt hash of a random throwaway password, generated once at
     * startup. Login verifies against this hash when the email is unknown so
     * the response time does not reveal whether an account exists.
     */
    private final String dummyPasswordHash;

    public AccountService(AccountRepository repo, PasswordEncoder encoder, TokenService tokens,
                          AuthRateLimiter rateLimiter, RefreshTokenRepository refreshTokens,
                          AccountActionService accountActions,
                          @Value("${app.security.refresh-token-ttl-days:30}") long refreshTtlDays) {
        if (refreshTtlDays < 1 || refreshTtlDays > 365) {
            throw new IllegalStateException("Refresh token TTL must be between 1 and 365 days.");
        }
        this.repo = repo;
        this.encoder = encoder;
        this.tokens = tokens;
        this.rateLimiter = rateLimiter;
        this.refreshTokens = refreshTokens;
        this.accountActions = accountActions;
        this.refreshTtl = Duration.ofDays(refreshTtlDays);
        this.dummyPasswordHash = encoder.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public AuthResponse register(RegisterRequest r, String clientIp) {
        String email = r.email().trim().toLowerCase();
        rateLimiter.checkAndRecordRegisterAttempt(email, clientIp);
        if (repo.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("An account with this email already exists.");
        }
        Account a = repo.save(new Account(email, encoder.encode(r.password()), r.displayName().trim()));
        // Best-effort: unverified until a mail provider is connected.
        accountActions.sendVerificationIfPossible(a);
        return response(a);
    }

    public AuthResponse login(LoginRequest r, String clientIp) {
        String email = r.email().trim().toLowerCase();
        rateLimiter.checkLoginAllowed(email, clientIp);
        Optional<Account> account = repo.findByEmailIgnoreCase(email);
        // Always run one BCrypt verification, against the dummy hash when the
        // email is unknown, so timing cannot be used to enumerate accounts.
        String hash = account.map(Account::getPasswordHash).orElse(dummyPasswordHash);
        boolean passwordMatches = encoder.matches(r.password(), hash);
        if (account.isEmpty() || !passwordMatches) {
            rateLimiter.recordLoginFailure(email, clientIp);
            throw new IllegalArgumentException("Email or password is incorrect.");
        }
        rateLimiter.recordLoginSuccess(email);
        return response(account.get());
    }

    public Profile profile(Account a) {
        return new Profile(a.getId(), a.getEmail(), a.getDisplayName(), a.getRole(),
                split(a.getFavoriteGenres()), split(a.getFavoriteMoods()), split(a.getPreferredLanguages()),
                a.isEmailVerified());
    }

    @Transactional
    public Profile update(Account a, PreferenceRequest r) {
        a.updateProfile(r.displayName().trim(), join(r.genres()), join(r.moods()), join(r.languages()));
        return profile(repo.save(a));
    }

    /**
     * Rotates a refresh token: the presented token is revoked and a fresh
     * pair is issued in the same family. Presenting an already-revoked
     * token is treated as theft — the whole family is revoked and the
     * account token version bumped, killing every access token too.
     */
    // noRollbackFor: reuse detection revokes the family and bumps the token
    // version, then throws — those revocations must commit, not roll back.
    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public AuthResponse refresh(String rawRefreshToken) {
        RefreshToken presented = refreshTokens.findByTokenHash(hash(rawRefreshToken))
                .orElseThrow(() -> new IllegalArgumentException("Refresh token is invalid."));
        if (presented.getRevokedAt() != null) {
            revokeFamily(presented.getFamilyId());
            Account account = presented.getAccount();
            account.bumpTokenVersion();
            repo.save(account);
            throw new IllegalArgumentException("Refresh token is invalid.");
        }
        if (!presented.isUsable(Instant.now())) {
            throw new IllegalArgumentException("Refresh token has expired. Sign in again.");
        }
        Account account = presented.getAccount();
        String raw = newRawRefreshToken();
        RefreshToken replacement = refreshTokens.save(new RefreshToken(
                account, presented.getFamilyId(), hash(raw), Instant.now().plus(refreshTtl)));
        presented.revoke(replacement.getId());
        refreshTokens.save(presented);
        return new AuthResponse(
                tokens.issue(account.getId(), account.getRole(), account.getTokenVersion()),
                raw, profile(account));
    }

    /** Revokes the presented refresh token's family (single-device logout). */
    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokens.findByTokenHash(hash(rawRefreshToken))
                .ifPresent(token -> revokeFamily(token.getFamilyId()));
    }

    /** Kills every access and refresh token for the account, everywhere. */
    @Transactional
    public void logoutAll(Account account) {
        account.bumpTokenVersion();
        repo.save(account);
        refreshTokens.findByAccount_IdAndRevokedAtIsNull(account.getId())
                .forEach(token -> token.revoke(null));
    }

    /**
     * Changes the password, invalidates all existing tokens, and returns a
     * fresh pair so the current device stays signed in.
     */
    @Transactional
    public AuthResponse changePassword(Account account, String currentPassword, String newPassword) {
        if (!encoder.matches(currentPassword, account.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }
        account.setPasswordHash(encoder.encode(newPassword));
        account.bumpTokenVersion();
        repo.save(account);
        refreshTokens.findByAccount_IdAndRevokedAtIsNull(account.getId())
                .forEach(token -> token.revoke(null));
        return response(account);
    }

    private void revokeFamily(UUID familyId) {
        refreshTokens.findByFamilyId(familyId).forEach(token -> token.revoke(null));
    }

    private AuthResponse response(Account a) {
        String raw = newRawRefreshToken();
        refreshTokens.save(new RefreshToken(a, UUID.randomUUID(), hash(raw), Instant.now().plus(refreshTtl)));
        return new AuthResponse(tokens.issue(a.getId(), a.getRole(), a.getTokenVersion()), raw, profile(a));
    }

    private String newRawRefreshToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hash(String raw) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but unavailable", e);
        }
    }

    private List<String> split(String s) {
        return s == null || s.isBlank() ? List.of()
                : Arrays.stream(s.split(",")).map(String::trim).filter(v -> !v.isBlank()).toList();
    }

    private String join(List<String> list) {
        return list == null ? "" : list.stream().map(String::trim).filter(s -> !s.isBlank())
                .distinct().limit(20).reduce((a, b) -> a + "," + b).orElse("");
    }
}
