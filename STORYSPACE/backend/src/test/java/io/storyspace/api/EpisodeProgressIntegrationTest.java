package io.storyspace.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.catalog.Episode;
import io.storyspace.catalog.EpisodeRepository;
import io.storyspace.catalog.Title;
import io.storyspace.catalog.TitleRepository;
import io.storyspace.subscriptions.Subscription;
import io.storyspace.subscriptions.SubscriptionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Episode progress sync: paid-entitlement writes, server-derived duration
 * and completion, own-progress reads, continue-watching shelf, and
 * unpublished episodes staying invisible.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-episode-progress;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=episode-progress-test-secret-0123456789"
})
@AutoConfigureMockMvc
class EpisodeProgressIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired TitleRepository titles;
    @Autowired EpisodeRepository episodes;
    @Autowired SubscriptionRepository subscriptions;

    private record User(String bearer, Account account) {}

    private User register(String name, boolean plus) throws Exception {
        String email = name + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\""
                                + name + "\"}"))
                .andExpect(status().isOk()).andReturn();
        String token = mapper.readTree(result.getResponse().getContentAsString())
                .get("token").asText();
        Account account = accounts.findByEmailIgnoreCase(email).orElseThrow();
        if (plus) {
            subscriptions.save(new Subscription(account, "PLUS",
                    Instant.now().plus(30, ChronoUnit.DAYS)));
        }
        return new User("Bearer " + token, account);
    }

    private Episode episode(boolean titlePublished, boolean episodePublished, int runtime) {
        Title title = new Title("progress-" + System.nanoTime(), "Progress Series",
                "Synopsis.", "Drama", "Calm", "English", 2026, "13+", "SERIES",
                8.5, "", "", false, true);
        title.setPublished(titlePublished);
        title = titles.save(title);
        return episodes.save(new Episode(title, 1, 1, "Pilot", "Synopsis.", runtime,
                LocalDate.of(2026, 1, 1), "", "[]", "[]", episodePublished));
    }

    @Test
    void plusViewerProgressSyncsAndCompletes() throws Exception {
        User plus = register("plus", true);
        Episode ep = episode(true, true, 1500);

        mvc.perform(get("/api/episodes/" + ep.getId() + "/progress")
                        .header("Authorization", plus.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.positionSeconds").value(0.0))
                .andExpect(jsonPath("$.durationSeconds").value(1500.0))
                .andExpect(jsonPath("$.completed").value(false));

        mvc.perform(put("/api/episodes/" + ep.getId() + "/progress")
                        .header("Authorization", plus.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":600}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resumePositionSeconds").value(600.0))
                .andExpect(jsonPath("$.completed").value(false));

        mvc.perform(get("/api/episodes/continue-watching")
                        .header("Authorization", plus.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].episodeId").value(ep.getId().toString()))
                .andExpect(jsonPath("$[0].percentWatched").value(40.0));

        // 96% watched: completed server-side, resume restarts, shelf empties.
        mvc.perform(put("/api/episodes/" + ep.getId() + "/progress")
                        .header("Authorization", plus.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":1440}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.resumePositionSeconds").value(0.0));

        mvc.perform(get("/api/episodes/continue-watching")
                        .header("Authorization", plus.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void freeViewerCannotWriteButCanReadOwnEmptyProgress() throws Exception {
        User free = register("free", false);
        Episode ep = episode(true, true, 1500);

        mvc.perform(put("/api/episodes/" + ep.getId() + "/progress")
                        .header("Authorization", free.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":60}"))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/episodes/" + ep.getId() + "/progress")
                        .header("Authorization", free.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.positionSeconds").value(0.0));
    }

    @Test
    void unpublishedAndUnknownEpisodesAreNotFoundAndOverrunRejected() throws Exception {
        User plus = register("guard", true);
        Episode hidden = episode(true, false, 1500);
        Episode hiddenTitle = episode(false, true, 1500);
        Episode visible = episode(true, true, 1500);

        for (UUID id : new UUID[]{hidden.getId(), hiddenTitle.getId(), UUID.randomUUID()}) {
            mvc.perform(put("/api/episodes/" + id + "/progress")
                            .header("Authorization", plus.bearer())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"positionSeconds\":60}"))
                    .andExpect(status().isNotFound());
            mvc.perform(get("/api/episodes/" + id + "/progress")
                            .header("Authorization", plus.bearer()))
                    .andExpect(status().isNotFound());
        }

        mvc.perform(put("/api/episodes/" + visible.getId() + "/progress")
                        .header("Authorization", plus.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"positionSeconds\":9999}"))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/episodes/" + visible.getId() + "/progress"))
                .andExpect(status().isForbidden());
    }
}
