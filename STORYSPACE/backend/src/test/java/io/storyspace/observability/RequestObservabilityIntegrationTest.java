package io.storyspace.observability;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Correlation id + admin request metrics (roadmap #19): every response
 * carries X-Request-Id, valid client ids are echoed, metrics are
 * admin-only and keyed by route template (no raw ids/tokens).
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-observability;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=observability-test-secret-0123456789abcdef",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class RequestObservabilityIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;

    private String register(String name) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        return "Bearer " + mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText() + "|" + email;
    }

    @Test
    void correlationIdAndAdminOnlyTemplateKeyedMetrics() throws Exception {
        // Valid client id is echoed; missing/invalid ids are replaced.
        mvc.perform(get("/api/health").header("X-Request-Id", "client-req-123"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Request-Id", "client-req-123"));
        MvcResult generated = mvc.perform(get("/api/health")
                        .header("X-Request-Id", "bad id!"))
                .andExpect(status().isOk()).andReturn();
        String generatedId = generated.getResponse().getHeader("X-Request-Id");
        assertNotNull(generatedId);
        assertEquals(generatedId, UUID.fromString(generatedId).toString());

        // A request carrying a raw UUID + a token-like query value.
        UUID videoId = UUID.randomUUID();
        mvc.perform(get("/api/discover/videos/" + videoId)
                        .param("token", "super-secret-stream-token"))
                .andReturn();

        String[] user = register("metrics-user").split("\\|");
        // Metrics are admin-only: anonymous and plain users are rejected,
        // and even the rejection carries a correlation id.
        mvc.perform(get("/api/admin/metrics/requests"))
                .andExpect(status().isForbidden())
                .andExpect(header().exists("X-Request-Id"));
        mvc.perform(get("/api/admin/metrics/requests")
                        .header("Authorization", user[0]))
                .andExpect(status().isForbidden());

        String[] admin = register("metrics-admin").split("\\|");
        Account adminAccount = accounts.findByEmailIgnoreCase(admin[1]).orElseThrow();
        adminAccount.setRole("ADMIN");
        accounts.save(adminAccount);

        MvcResult result = mvc.perform(get("/api/admin/metrics/requests")
                        .header("Authorization", admin[0]))
                .andExpect(status().isOk()).andReturn();
        String body = result.getResponse().getContentAsString();
        // No raw ids or query secrets ever surface in metrics.
        assertFalse(body.contains(videoId.toString()));
        assertFalse(body.contains("super-secret-stream-token"));

        JsonNode json = mapper.readTree(body);
        assertTrue(json.get("totalRequests").asLong() >= 5);
        assertTrue(json.get("statusClasses").get("2xx").asLong() >= 3);
        boolean healthSeen = false;
        boolean templateSeen = false;
        for (JsonNode route : json.get("routes")) {
            String key = route.get("route").asText();
            healthSeen |= key.equals("GET /api/health");
            templateSeen |= key.contains("/api/discover/videos/{id}")
                    || key.contains("/api/discover/videos/{videoId}")
                    || key.equals("GET /api/discover/videos/{id}");
            assertTrue(route.get("requests").asLong() >= 1);
        }
        assertTrue(healthSeen, "health route should be counted: " + body);
        assertTrue(templateSeen, "video detail should be template-keyed: " + body);
    }
}
