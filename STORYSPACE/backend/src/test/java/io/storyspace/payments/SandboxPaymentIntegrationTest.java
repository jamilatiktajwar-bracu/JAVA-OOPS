package io.storyspace.payments;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Sandbox provider end-to-end (roadmap #17): checkout creates a signed
 * sandbox session, simulate settles it through the real signed-webhook path,
 * PLUS activates exactly once, refunds revoke, strangers cannot settle
 * someone else's checkout.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-sandbox-payments;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=sandbox-integration-token-secret-32chars",
        "app.payments.provider=sandbox",
        "app.payments.sandbox.secret=sandbox-integration-secret-at-least-32c",
        "app.payments.sandbox.checkout-base-url=https://sandbox.example.test/checkout"
})
@AutoConfigureMockMvc
class SandboxPaymentIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    private String register(String name) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        return "Bearer " + mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
    }

    private String checkout(String bearer) throws Exception {
        MvcResult result = mvc.perform(post("/api/payments/checkout")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planKey\":\"PLUS\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.amountMinor").value(29900))
                .andReturn();
        var body = mapper.readTree(result.getResponse().getContentAsString());
        assertTrue(body.get("checkoutUrl").asText()
                .startsWith("https://sandbox.example.test/checkout?"));
        return body.get("merchantReference").asText();
    }

    private void simulate(String bearer, String reference, String statusValue,
            int expectedHttp) throws Exception {
        mvc.perform(post("/api/payments/sandbox/simulate")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"merchantReference\":\"" + reference
                                + "\",\"status\":\"" + statusValue + "\"}"))
                .andExpect(status().is(expectedHttp));
    }

    @Test void paidSandboxCheckoutActivatesPlusOnceAndRefundRevokes() throws Exception {
        String buyer = register("buyer");
        String reference = checkout(buyer);

        mvc.perform(post("/api/payments/sandbox/simulate")
                        .header("Authorization", buyer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"merchantReference\":\"" + reference + "\",\"status\":\"PAID\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.applied").value(true));
        mvc.perform(get("/api/subscriptions/me").header("Authorization", buyer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plan").value("PLUS"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // Replay is idempotent, never a second activation.
        mvc.perform(post("/api/payments/sandbox/simulate")
                        .header("Authorization", buyer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"merchantReference\":\"" + reference + "\",\"status\":\"PAID\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applied").value(false));

        simulate(buyer, reference, "REFUNDED", 200);
        mvc.perform(get("/api/subscriptions/me").header("Authorization", buyer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plan").value("FREE"));
    }

    @Test void failedCheckoutNeverActivatesAndStrangersCannotSettle() throws Exception {
        String buyer = register("unlucky");
        String stranger = register("stranger");
        String reference = checkout(buyer);

        simulate(stranger, reference, "PAID", 404);
        simulate(buyer, reference, "FAILED", 200);
        mvc.perform(get("/api/subscriptions/me").header("Authorization", buyer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plan").value("FREE"));
        // A failed transaction cannot be replayed into PAID.
        simulate(buyer, reference, "PAID", 409);
    }
}
