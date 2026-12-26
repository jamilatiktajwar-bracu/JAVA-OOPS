package io.storyspace.service;

import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.api.ApiDtos.AuthResponse;
import io.storyspace.api.ApiDtos.LoginRequest;
import io.storyspace.api.ApiDtos.PreferenceRequest;
import io.storyspace.api.ApiDtos.Profile;
import io.storyspace.api.ApiDtos.RegisterRequest;
import io.storyspace.security.AuthRateLimiter;
import io.storyspace.security.TokenService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AccountService {

    private final AccountRepository repo;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final AuthRateLimiter rateLimiter;

    /**
     * A real BCrypt hash of a random throwaway password, generated once at
     * startup. Login verifies against this hash when the email is unknown so
     * the response time does not reveal whether an account exists.
     */
    private final String dummyPasswordHash;

    public AccountService(AccountRepository repo, PasswordEncoder encoder, TokenService tokens,
                          AuthRateLimiter rateLimiter) {
        this.repo = repo;
        this.encoder = encoder;
        this.tokens = tokens;
        this.rateLimiter = rateLimiter;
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
                split(a.getFavoriteGenres()), split(a.getFavoriteMoods()), split(a.getPreferredLanguages()));
    }

    @Transactional
    public Profile update(Account a, PreferenceRequest r) {
        a.updateProfile(r.displayName().trim(), join(r.genres()), join(r.moods()), join(r.languages()));
        return profile(repo.save(a));
    }

    private AuthResponse response(Account a) {
        return new AuthResponse(tokens.issue(a.getId(), a.getRole()), profile(a));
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
