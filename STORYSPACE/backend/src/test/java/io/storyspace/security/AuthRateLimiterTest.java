package io.storyspace.security;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthRateLimiterTest {

    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-12-26T00:00:00Z");

        void advance(Duration duration) { now = now.plus(duration); }
        @Override public Instant instant() { return now; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
    }

    private AuthRateLimiter limiter(MutableClock clock) {
        return new AuthRateLimiter(true, 3, 5, Duration.ofMinutes(15),
                2, 4, Duration.ofHours(1), clock);
    }

    @Test
    void loginFailuresAreLimitedPerEmailAndWindowExpiryRestoresAccess() {
        MutableClock clock = new MutableClock();
        AuthRateLimiter limiter = limiter(clock);
        for (int i = 0; i < 3; i++) {
            assertDoesNotThrow(() -> limiter.checkLoginAllowed("User@Example.test", "203.0.113.1"));
            limiter.recordLoginFailure("user@example.test", "203.0.113.1");
        }
        RateLimitExceededException ex = assertThrows(RateLimitExceededException.class,
                () -> limiter.checkLoginAllowed("user@example.test", "203.0.113.2"));
        assertTrue(ex.retryAfterSeconds() > 0 && ex.retryAfterSeconds() <= 900);
        // A different email from a fresh IP is unaffected.
        assertDoesNotThrow(() -> limiter.checkLoginAllowed("other@example.test", "203.0.113.9"));
        clock.advance(Duration.ofMinutes(16));
        assertDoesNotThrow(() -> limiter.checkLoginAllowed("user@example.test", "203.0.113.1"));
    }

    @Test
    void loginFailuresAreLimitedPerIpAcrossEmails() {
        AuthRateLimiter limiter = limiter(new MutableClock());
        for (int i = 0; i < 5; i++) {
            limiter.recordLoginFailure("user" + i + "@example.test", "203.0.113.7");
        }
        assertThrows(RateLimitExceededException.class,
                () -> limiter.checkLoginAllowed("fresh@example.test", "203.0.113.7"));
    }

    @Test
    void successfulLoginClearsEmailBudget() {
        AuthRateLimiter limiter = limiter(new MutableClock());
        for (int i = 0; i < 3; i++) limiter.recordLoginFailure("user@example.test", "203.0.113.1");
        assertThrows(RateLimitExceededException.class,
                () -> limiter.checkLoginAllowed("user@example.test", "203.0.113.1"));
        limiter.recordLoginSuccess("user@example.test");
        assertDoesNotThrow(() -> limiter.checkLoginAllowed("user@example.test", "203.0.113.1"));
    }

    @Test
    void registerAttemptsAreLimitedPerEmail() {
        AuthRateLimiter limiter = limiter(new MutableClock());
        limiter.checkAndRecordRegisterAttempt("new@example.test", "203.0.113.1");
        limiter.checkAndRecordRegisterAttempt("new@example.test", "203.0.113.2");
        RateLimitExceededException ex = assertThrows(RateLimitExceededException.class,
                () -> limiter.checkAndRecordRegisterAttempt("new@example.test", "203.0.113.3"));
        assertEquals(3600, ex.retryAfterSeconds());
    }

    @Test
    void disabledLimiterNeverBlocks() {
        AuthRateLimiter limiter = new AuthRateLimiter(false, 1, 1, Duration.ofMinutes(15),
                1, 1, Duration.ofHours(1), new MutableClock());
        for (int i = 0; i < 10; i++) {
            limiter.recordLoginFailure("user@example.test", "203.0.113.1");
            limiter.checkAndRecordRegisterAttempt("user@example.test", "203.0.113.1");
        }
        assertDoesNotThrow(() -> limiter.checkLoginAllowed("user@example.test", "203.0.113.1"));
    }
}
