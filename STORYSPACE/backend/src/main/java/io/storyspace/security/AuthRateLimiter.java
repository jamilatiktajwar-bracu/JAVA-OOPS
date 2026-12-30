package io.storyspace.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory fixed-window rate limiter for the public auth endpoints.
 *
 * Login failures are counted per email and per client IP; registration
 * attempts are counted per email and per client IP. The per-email limits are
 * the primary defence against credential stuffing and account spam. The
 * per-IP limits are deliberately generous because the app may sit behind a
 * proxy (so many real users can share one remote address) until trusted
 * forwarded-header handling is configured.
 *
 * State is per-instance: with multiple app instances each keeps its own
 * counters, so effective limits scale with instance count. That is an
 * acceptable first step; a shared store can replace this class later without
 * changing callers.
 */
@Component
public class AuthRateLimiter {

    /** Hard cap on tracked keys so attacker-chosen emails/IPs cannot grow memory without bound. */
    static final int MAX_TRACKED_KEYS = 50_000;

    private final boolean enabled;
    private final int loginMaxFailuresPerEmail;
    private final int loginMaxFailuresPerIp;
    private final Duration loginWindow;
    private final int registerMaxAttemptsPerEmail;
    private final int registerMaxAttemptsPerIp;
    private final Duration registerWindow;
    private final Clock clock;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    @Autowired
    public AuthRateLimiter(
            @Value("${app.security.auth-rate-limit.enabled:true}") boolean enabled,
            @Value("${app.security.auth-rate-limit.login-max-failures-per-email:10}") int loginMaxFailuresPerEmail,
            @Value("${app.security.auth-rate-limit.login-max-failures-per-ip:100}") int loginMaxFailuresPerIp,
            @Value("${app.security.auth-rate-limit.login-window-seconds:900}") long loginWindowSeconds,
            @Value("${app.security.auth-rate-limit.register-max-attempts-per-email:5}") int registerMaxAttemptsPerEmail,
            @Value("${app.security.auth-rate-limit.register-max-attempts-per-ip:100}") int registerMaxAttemptsPerIp,
            @Value("${app.security.auth-rate-limit.register-window-seconds:3600}") long registerWindowSeconds) {
        this(enabled, loginMaxFailuresPerEmail, loginMaxFailuresPerIp, Duration.ofSeconds(loginWindowSeconds),
                registerMaxAttemptsPerEmail, registerMaxAttemptsPerIp, Duration.ofSeconds(registerWindowSeconds),
                Clock.systemUTC());
    }

    AuthRateLimiter(boolean enabled, int loginMaxFailuresPerEmail, int loginMaxFailuresPerIp, Duration loginWindow,
                    int registerMaxAttemptsPerEmail, int registerMaxAttemptsPerIp, Duration registerWindow,
                    Clock clock) {
        this.enabled = enabled;
        this.loginMaxFailuresPerEmail = loginMaxFailuresPerEmail;
        this.loginMaxFailuresPerIp = loginMaxFailuresPerIp;
        this.loginWindow = loginWindow;
        this.registerMaxAttemptsPerEmail = registerMaxAttemptsPerEmail;
        this.registerMaxAttemptsPerIp = registerMaxAttemptsPerIp;
        this.registerWindow = registerWindow;
        this.clock = clock;
    }

    /** Throws if this email/IP has already used up its login-failure budget. */
    public void checkLoginAllowed(String email, String clientIp) {
        if (!enabled) return;
        check(loginEmailKey(email), loginMaxFailuresPerEmail);
        check(loginIpKey(clientIp), loginMaxFailuresPerIp);
    }

    public void recordLoginFailure(String email, String clientIp) {
        if (!enabled) return;
        increment(loginEmailKey(email), loginWindow);
        increment(loginIpKey(clientIp), loginWindow);
    }

    /** A successful login clears the per-email failure budget (the IP budget stays). */
    public void recordLoginSuccess(String email) {
        if (!enabled) return;
        windows.remove(loginEmailKey(email));
    }

    /** Counts one registration attempt and throws if either budget is exhausted. */
    public void checkAndRecordRegisterAttempt(String email, String clientIp) {
        if (!enabled) return;
        check(registerEmailKey(email), registerMaxAttemptsPerEmail);
        check(registerIpKey(clientIp), registerMaxAttemptsPerIp);
        increment(registerEmailKey(email), registerWindow);
        increment(registerIpKey(clientIp), registerWindow);
    }

    private void check(String key, int max) {
        Window window = windows.get(key);
        if (window == null) return;
        Instant now = clock.instant();
        synchronized (window) {
            if (window.expired(now)) {
                windows.remove(key, window);
                return;
            }
            if (window.count >= max) {
                long retryAfter = Math.max(1, Duration.between(now, window.expiresAt).toSeconds());
                throw new RateLimitExceededException(retryAfter);
            }
        }
    }

    private void increment(String key, Duration windowLength) {
        Instant now = clock.instant();
        Window window = windows.compute(key, (k, existing) -> {
            if (existing == null || existing.expired(now)) {
                return new Window(now.plus(windowLength), 1);
            }
            synchronized (existing) {
                existing.count++;
            }
            return existing;
        });
        if (windows.size() > MAX_TRACKED_KEYS) {
            purgeExpired(now);
            // Still oversized: drop the just-added key rather than growing
            // without bound. Existing (older) budgets keep being enforced.
            if (windows.size() > MAX_TRACKED_KEYS) windows.remove(key, window);
        }
    }

    private void purgeExpired(Instant now) {
        windows.entrySet().removeIf(entry -> entry.getValue().expired(now));
    }

    /**
     * Counts one email-action request (verify / password reset) and
     * throws if either budget is exhausted. Deliberately tight per
     * email so nobody can flood a mailbox or use reset mail as spam.
     */
    public void checkAndRecordAccountActionRequest(String email, String clientIp) {
        if (!enabled) return;
        check(actionEmailKey(email), ACTION_MAX_PER_EMAIL);
        check(actionIpKey(clientIp), ACTION_MAX_PER_IP);
        increment(actionEmailKey(email), ACTION_WINDOW);
        increment(actionIpKey(clientIp), ACTION_WINDOW);
    }

    static final int ACTION_MAX_PER_EMAIL = 3;
    static final int ACTION_MAX_PER_IP = 30;
    static final Duration ACTION_WINDOW = Duration.ofHours(1);

    private static String actionEmailKey(String email) { return "action:email:" + normalize(email); }
    private static String actionIpKey(String ip) { return "action:ip:" + normalize(ip); }
    private static String loginEmailKey(String email) { return "login:email:" + normalize(email); }
    private static String loginIpKey(String ip) { return "login:ip:" + normalize(ip); }
    private static String registerEmailKey(String email) { return "register:email:" + normalize(email); }
    private static String registerIpKey(String ip) { return "register:ip:" + normalize(ip); }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase();
    }

    private static final class Window {
        private final Instant expiresAt;
        private int count;

        private Window(Instant expiresAt, int count) {
            this.expiresAt = expiresAt;
            this.count = count;
        }

        private boolean expired(Instant now) {
            return !now.isBefore(expiresAt);
        }
    }
}
