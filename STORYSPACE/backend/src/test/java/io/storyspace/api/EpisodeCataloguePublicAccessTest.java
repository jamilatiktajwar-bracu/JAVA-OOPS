package io.storyspace.api;

import io.storyspace.catalog.Episode;
import io.storyspace.catalog.EpisodeRepository;
import io.storyspace.catalog.Title;
import io.storyspace.catalog.TitleRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Season/episode listings are public catalogue metadata (like /api/catalog):
 * signed-out viewers can browse a published series' published episodes,
 * while unpublished titles/episodes stay hidden and episode playback keeps
 * requiring authentication plus a paid entitlement.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-episode-catalogue;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-only-secret-for-episode-catalogue-0123456789"
})
@AutoConfigureMockMvc
class EpisodeCataloguePublicAccessTest {

    @Autowired MockMvc mvc;
    @Autowired TitleRepository titles;
    @Autowired EpisodeRepository episodes;

    private Title series(String slug, boolean published) {
        Title title = new Title(slug, "Series " + slug, "Synopsis.", "Drama",
                "Calm", "English", 2026, "13+", "SERIES", 8.5, "", "", false, true);
        title.setPublished(published);
        return titles.save(title);
    }

    private void episode(Title title, int season, int number, boolean published) {
        episodes.save(new Episode(title, season, number,
                "Episode " + season + "x" + number, "Synopsis.", 1500,
                LocalDate.of(2026, 1, 1), "", "[]", "[]", published));
    }

    @Test
    void signedOutViewerCanListPublishedEpisodesInOrder() throws Exception {
        Title title = series("public-series-" + System.nanoTime(), true);
        episode(title, 1, 2, true);
        episode(title, 1, 1, true);
        episode(title, 2, 1, true);
        episode(title, 2, 2, false); // unpublished stays hidden

        mvc.perform(get("/api/titles/" + title.getId() + "/episodes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].seasonNumber").value(1))
                .andExpect(jsonPath("$[0].episodeNumber").value(1))
                .andExpect(jsonPath("$[2].seasonNumber").value(2));
    }

    @Test
    void unpublishedOrUnknownTitleEpisodesAreNotFound() throws Exception {
        Title hidden = series("hidden-series-" + System.nanoTime(), false);
        episode(hidden, 1, 1, true);

        mvc.perform(get("/api/titles/" + hidden.getId() + "/episodes"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/titles/" + UUID.randomUUID() + "/episodes"))
                .andExpect(status().isNotFound());
    }

    @Test
    void episodePlaybackStillRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/episodes/" + UUID.randomUUID() + "/playback"))
                .andExpect(status().isForbidden());
    }
}
