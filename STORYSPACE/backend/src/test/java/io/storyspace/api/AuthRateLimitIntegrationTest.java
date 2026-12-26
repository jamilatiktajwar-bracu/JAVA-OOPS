package io.storyspace.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Auth hardening: login/register rate limiting with 429 + Retry-After, and
 * identical 401 responses for unknown email vs wrong password (the service
 * also runs a dummy BCrypt verification for unknown emails so timing does
 * not enumerate accounts).
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-auth-rate-limit;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-only-secret-for-auth-rate-limit-0123456789",
        "app.security.auth-rate-limit.login-max-failures-per-email=3",
        "app.security.auth-rate-limit.login-max-failures-per-ip=100",
        "app.security.auth-rate-limit.register-max-attempts-per-email=2",
        "app.security.auth-rate-limit.register-max-attempts-per-ip=100"
})
@AutoConfigureMockMvc
class AuthRateLimitIntegrationTest {

    @Autowired
    MockMvc mvc;

    private String loginBody(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    private String registerBody(String email) {
        return "{\"email\":\"" + email + "\",\"password\":\"strong-password-123\",\"displayName\":\"Rate Tester\"}";
    }

    @Test
    void repeatedLoginFailuresAreRateLimitedWithRetryAfter() throws Exception {
        String email = "limited-" + System.nanoTime() + "@example.test";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(email)))
                .andExpect(status().isOk());
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(loginBody(email, "wrong-password-" + i)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error").value("Email or password is incorrect."));
        }
        // Even the correct password is refused until the window expires.
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(email, "strong-password-123")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void unknownEmailGetsSameResponseAndSameRateLimitAsWrongPassword() throws Exception {
        String email = "ghost-" + System.nanoTime() + "@example.test";
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(loginBody(email, "whatever-password-" + i)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error").value("Email or password is incorrect."));
        }
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(email, "whatever-password")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void successfulLoginStillWorksBelowTheLimit() throws Exception {
        String email = "welcome-" + System.nanoTime() + "@example.test";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(email)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(email, "wrong-password")))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(email, "strong-password-123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void repeatedRegisterAttemptsForOneEmailAreRateLimited() throws Exception {
        String email = "spam-" + System.nanoTime() + "@example.test";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(email)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(email)))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(email)))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }
}
