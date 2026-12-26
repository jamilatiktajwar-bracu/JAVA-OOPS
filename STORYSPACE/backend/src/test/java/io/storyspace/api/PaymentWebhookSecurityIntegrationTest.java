package io.storyspace.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Regression tests for payment webhook reachability.
 *
 * A payment provider calls POST /api/payments/webhook without a user bearer
 * token; the webhook signature is the authentication. The route must reach
 * the controller (which rejects bad signatures with 401 and fails closed
 * while the provider is disabled) instead of being blocked by the security
 * filter chain with 403. Every other payment route stays authenticated.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-webhook-security;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-only-secret-for-webhook-security-0123456789"
})
@AutoConfigureMockMvc
class PaymentWebhookSecurityIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void unauthenticatedWebhookWithBadSignatureReachesControllerAndIsRejected() throws Exception {
        mvc.perform(post("/api/payments/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Payment-Signature", "not-a-valid-signature")
                        .content("{\"event\":\"payment.paid\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unauthenticatedWebhookWithoutSignatureIsRejected() throws Exception {
        mvc.perform(post("/api/payments/webhook")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"event\":\"payment.paid\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void onlyPostWebhookIsPublicOtherPaymentRoutesStayAuthenticated() throws Exception {
        mvc.perform(get("/api/payments/webhook"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/payments/history"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/payments/checkout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planKey\":\"PLUS\"}"))
                .andExpect(status().isForbidden());
    }
}
