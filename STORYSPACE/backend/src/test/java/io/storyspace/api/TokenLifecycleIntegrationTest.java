package io.storyspace.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Token lifecycle: refresh rotation, reuse detection that kills the whole
 * family, logout, logout-all and password change invalidating access
 * tokens immediately via the per-account token version.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-token-lifecycle;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-secret-test-secret-test-secret-0123456789"
})
@AutoConfigureMockMvc
class TokenLifecycleIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private JsonNode register(String label) throws Exception {
        String email = label + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"Lifecycle\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode refresh(String refreshToken, int expectedStatus) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().is(expectedStatus))
                .andReturn();
        String body = result.getResponse().getContentAsString();
        return body.isBlank() ? null : mapper.readTree(body);
    }

    @Test
    void refreshRotatesAndReuseKillsTheFamily() throws Exception {
        JsonNode auth = register("rotate");
        String firstRefresh = auth.get("refreshToken").asText();

        JsonNode rotated = refresh(firstRefresh, 200);
        String secondRefresh = rotated.get("refreshToken").asText();
        assertNotEquals(firstRefresh, secondRefresh);

        // Replaying the revoked token is theft: family + access tokens die.
        refresh(firstRefresh, 401);
        refresh(secondRefresh, 401);
        String access = rotated.get("token").asText();
        mvc.perform(get("/api/videos/mine").header("Authorization", "Bearer " + access))
                .andExpect(status().isForbidden());
    }

    @Test
    void logoutRevokesRefreshToken() throws Exception {
        JsonNode auth = register("logout");
        String refreshToken = auth.get("refreshToken").asText();
        mvc.perform(post("/api/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk());
        refresh(refreshToken, 401);
    }

    @Test
    void logoutAllInvalidatesAccessTokenImmediately() throws Exception {
        JsonNode auth = register("everywhere");
        String access = auth.get("token").asText();
        mvc.perform(get("/api/videos/mine").header("Authorization", "Bearer " + access))
                .andExpect(status().isOk());

        mvc.perform(post("/api/auth/logout-all").header("Authorization", "Bearer " + access))
                .andExpect(status().isOk());

        mvc.perform(get("/api/videos/mine").header("Authorization", "Bearer " + access))
                .andExpect(status().isForbidden());
        refresh(auth.get("refreshToken").asText(), 401);
    }

    @Test
    void changePasswordRevokesOldTokensAndIssuesFreshPair() throws Exception {
        JsonNode auth = register("changepw");
        String access = auth.get("token").asText();

        mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"wrong-password\",\"newPassword\":\"new-password-456\"}"))
                .andExpect(status().isUnauthorized());

        MvcResult changed = mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"strong-password-123\",\"newPassword\":\"new-password-456\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode fresh = mapper.readTree(changed.getResponse().getContentAsString());

        mvc.perform(get("/api/videos/mine").header("Authorization", "Bearer " + access))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/videos/mine")
                        .header("Authorization", "Bearer " + fresh.get("token").asText()))
                .andExpect(status().isOk());
        refresh(auth.get("refreshToken").asText(), 401);
        refresh(fresh.get("refreshToken").asText(), 200);
    }

    @Test
    void unauthenticatedLogoutAllIsRejected() throws Exception {
        mvc.perform(post("/api/auth/logout-all")).andExpect(status().isUnauthorized());
    }
}
