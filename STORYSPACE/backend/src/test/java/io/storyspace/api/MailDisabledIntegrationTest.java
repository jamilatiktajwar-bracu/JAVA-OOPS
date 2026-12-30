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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Fail-closed mail (default config): registration still works and the
 * account stays unverified, but verification/reset requests answer an
 * honest 503 instead of pretending an email was sent.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-mail-disabled;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=mail-disabled-test-secret-0123456789abcdef"
})
@AutoConfigureMockMvc
class MailDisabledIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    @Test
    void accountActionsAnswer503UntilMailProviderExists() throws Exception {
        String email = "nomail-" + System.nanoTime() + "@example.test";
        MvcResult registered = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"No Mail\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.emailVerified").value(false))
                .andReturn();
        JsonNode auth = mapper.readTree(registered.getResponse().getContentAsString());

        mvc.perform(post("/api/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\"}"))
                .andExpect(status().isServiceUnavailable());
        // Unknown emails get the same 503, so nothing leaks either way.
        mvc.perform(post("/api/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ghost-" + System.nanoTime() + "@example.test\"}"))
                .andExpect(status().isServiceUnavailable());
        mvc.perform(post("/api/auth/verify-email/request")
                        .header("Authorization", "Bearer " + auth.get("token").asText()))
                .andExpect(status().isServiceUnavailable());
    }
}
