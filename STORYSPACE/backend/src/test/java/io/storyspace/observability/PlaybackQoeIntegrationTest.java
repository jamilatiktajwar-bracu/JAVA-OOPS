package io.storyspace.observability;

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Playback QoE ingest (roadmap #19): signed-in players report startup,
 * rebuffer, error and quality-switch events with range-checked values;
 * the aggregate summary is admin-only and computed from measured events.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-qoe;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=qoe-test-token-secret-0123456789abcdef",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class PlaybackQoeIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired PlaybackQoeEventRepository events;

    private record User(String bearer, Account account) {
    }

    private User register(String name) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        String token = mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
        return new User("Bearer " + token,
                accounts.findByEmailIgnoreCase(email).orElseThrow());
    }

    private void postEvent(User user, String json) throws Exception {
        mvc.perform(post("/api/qoe/events")
                        .header("Authorization", user.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists());
    }

    @Test
    void ingestValidatesAndSummaryAggregatesForAdminOnly() throws Exception {
        User viewer = register("qoe-viewer");
        UUID videoId = UUID.randomUUID();
        UUID episodeId = UUID.randomUUID();

        // Anonymous ingest is rejected: beacons must be accountable.
        // (Spring's default entry point answers 403 without a bearer token.)
        mvc.perform(post("/api/qoe/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                                + "\",\"eventType\":\"STARTUP\",\"startupMs\":900}"))
                .andExpect(status().isForbidden());

        postEvent(viewer, "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                + "\",\"eventType\":\"STARTUP\",\"startupMs\":1000,\"positionSeconds\":0}");
        postEvent(viewer, "{\"contentType\":\"EPISODE\",\"contentId\":\"" + episodeId
                + "\",\"eventType\":\"STARTUP\",\"startupMs\":3000}");
        postEvent(viewer, "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                + "\",\"eventType\":\"REBUFFER\",\"rebufferMs\":2500,\"positionSeconds\":42.5}");
        postEvent(viewer, "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                + "\",\"eventType\":\"ERROR\",\"errorCode\":\"MEDIA_ERR_NETWORK\"}");
        postEvent(viewer, "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                + "\",\"eventType\":\"QUALITY_SWITCH\",\"quality\":\"720p\"}");

        // Out-of-range / malformed client values never land.
        String[] invalid = {
                "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"STARTUP\",\"startupMs\":999999}",
                "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"STARTUP\"}",
                "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"REBUFFER\",\"rebufferMs\":0}",
                "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"ERROR\",\"errorCode\":\"lower case!\"}",
                "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"QUALITY_SWITCH\",\"quality\":\"\"}",
                "{\"contentType\":\"PODCAST\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"STARTUP\",\"startupMs\":10}",
                "{\"contentType\":\"VIDEO\",\"eventType\":\"STARTUP\",\"startupMs\":10}",
                "{\"contentType\":\"VIDEO\",\"contentId\":\"" + videoId
                        + "\",\"eventType\":\"STARTUP\",\"startupMs\":10,\"positionSeconds\":-1}"
        };
        for (String json : invalid) {
            mvc.perform(post("/api/qoe/events")
                            .header("Authorization", viewer.bearer())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json))
                    .andExpect(status().isBadRequest());
        }
        assertEquals(5, events.countByAccount_IdAndCreatedAtGreaterThanEqual(
                viewer.account().getId(), java.time.Instant.now().minusSeconds(3600)));

        // Summary is admin-only.
        mvc.perform(get("/api/admin/qoe/summary")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isForbidden());

        User admin = register("qoe-admin");
        Account adminAccount = admin.account();
        adminAccount.setRole("ADMIN");
        accounts.save(adminAccount);

        mvc.perform(get("/api/admin/qoe/summary").param("days", "7")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days").value(7))
                .andExpect(jsonPath("$.totalEvents").value(5))
                .andExpect(jsonPath("$.startups").value(2))
                .andExpect(jsonPath("$.avgStartupMs").value(2000.0))
                .andExpect(jsonPath("$.p95StartupMs").value(3000))
                .andExpect(jsonPath("$.rebufferEvents").value(1))
                .andExpect(jsonPath("$.avgRebufferMs").value(2500.0))
                .andExpect(jsonPath("$.errors").value(1))
                .andExpect(jsonPath("$.errorRatePercent").value(50.0))
                .andExpect(jsonPath("$.qualitySwitches").value(1))
                .andExpect(jsonPath("$.eventsByContentType.VIDEO").value(4))
                .andExpect(jsonPath("$.eventsByContentType.EPISODE").value(1))
                .andExpect(jsonPath("$.topErrorCodes[0].errorCode").value("MEDIA_ERR_NETWORK"))
                .andExpect(jsonPath("$.topErrorCodes[0].count").value(1));

        mvc.perform(get("/api/admin/qoe/summary").param("days", "0")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isBadRequest());
    }
}
