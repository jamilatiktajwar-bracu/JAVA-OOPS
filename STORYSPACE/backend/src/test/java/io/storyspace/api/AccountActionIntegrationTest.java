package io.storyspace.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.mail.MailProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Email verification + password reset with a capturing mail provider:
 * hashed single-use tokens, enumeration-safe reset requests, session
 * revocation on reset, and tight per-email action rate limits.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-account-actions;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=account-action-test-secret-0123456789abcdef"
})
@AutoConfigureMockMvc
class AccountActionIntegrationTest {

    /** Captures links instead of sending real mail. */
    static final class CapturingMail implements MailProvider {
        final List<String> verificationLinks = new CopyOnWriteArrayList<>();
        final List<String> resetLinks = new CopyOnWriteArrayList<>();
        @Override public boolean isAvailable() { return true; }
        @Override public void sendEmailVerification(String to, String name, String link) {
            verificationLinks.add(to + " " + link);
        }
        @Override public void sendPasswordReset(String to, String name, String link) {
            resetLinks.add(to + " " + link);
        }
        String latestToken(List<String> links, String email) {
            return links.stream().filter(l -> l.startsWith(email + " "))
                    .reduce((a, b) -> b)
                    .map(l -> l.substring(l.indexOf("token=") + 6))
                    .orElseThrow(() -> new AssertionError("no mail captured for " + email));
        }
        long countFor(List<String> links, String email) {
            return links.stream().filter(l -> l.startsWith(email + " ")).count();
        }
    }

    @TestConfiguration
    static class MailTestConfig {
        @Bean @Primary CapturingMail capturingMail() { return new CapturingMail(); }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired CapturingMail mail;
    @Autowired JdbcTemplate jdbc;

    private String uniqueEmail(String label) {
        return label + "-" + System.nanoTime() + "@example.test";
    }

    private JsonNode register(String email) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"Action Tester\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.emailVerified").value(false))
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private void login(String email, String password, int expected) throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().is(expected));
    }

    @Test
    void registrationSendsVerificationAndTokenIsSingleUse() throws Exception {
        String email = uniqueEmail("verify");
        register(email);
        // The emailed link lands on the static verify-email.html page.
        assertThat(mail.verificationLinks)
                .anyMatch(l -> l.startsWith(email + " ") && l.contains("/verify-email.html?token="));
        String token = mail.latestToken(mail.verificationLinks, email);

        mvc.perform(post("/api/auth/verify-email/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("email-verified"));

        // Profile now reports verified, and the same link cannot be reused.
        MvcResult login = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"strong-password-123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.emailVerified").value(true))
                .andReturn();
        assertThat(login.getResponse().getContentAsString()).doesNotContain(token);
        mvc.perform(post("/api/auth/verify-email/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/verify-email/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"not-a-real-token\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void passwordResetIsEnumerationSafeAndRevokesSessions() throws Exception {
        String email = uniqueEmail("reset");
        JsonNode registered = register(email);
        String refreshToken = registered.get("refreshToken").asText();

        // Unknown email: same 202, no mail captured.
        String ghost = uniqueEmail("ghost");
        mvc.perform(post("/api/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + ghost + "\"}"))
                .andExpect(status().isAccepted());
        assertThat(mail.countFor(mail.resetLinks, ghost)).isZero();

        mvc.perform(post("/api/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());
        // The emailed link lands on the static reset-password.html page.
        assertThat(mail.resetLinks)
                .anyMatch(l -> l.startsWith(email + " ") && l.contains("/reset-password.html?token="));
        String token = mail.latestToken(mail.resetLinks, email);

        // A reset token cannot verify email (purpose is enforced).
        mvc.perform(post("/api/auth/verify-email/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\"}"))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/auth/password-reset/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\",\"newPassword\":\"brand-new-password-456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("password-reset"));

        login(email, "strong-password-123", 401);
        login(email, "brand-new-password-456", 200);
        // Pre-reset refresh token is dead; reset link cannot be reused.
        mvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/password-reset/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\",\"newPassword\":\"another-password-789\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void expiredResetTokenAndRateLimitAreEnforced() throws Exception {
        String email = uniqueEmail("expiry");
        register(email);
        mvc.perform(post("/api/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isAccepted());
        String token = mail.latestToken(mail.resetLinks, email);
        jdbc.update("UPDATE account_action_tokens SET expires_at = ? WHERE used_at IS NULL",
                Timestamp.from(Instant.now().minusSeconds(60)));
        mvc.perform(post("/api/auth/password-reset/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + token + "\",\"newPassword\":\"brand-new-password-456\"}"))
                .andExpect(status().isUnauthorized());

        // 3 requests/hour per email; the 4th is refused with 429.
        String limited = uniqueEmail("limited");
        register(limited);
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/auth/password-reset/request")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + limited + "\"}"))
                    .andExpect(status().isAccepted());
        }
        mvc.perform(post("/api/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + limited + "\"}"))
                .andExpect(status().isTooManyRequests());
    }
}
