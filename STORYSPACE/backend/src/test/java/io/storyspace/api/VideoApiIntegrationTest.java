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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Video asset domain API: authenticated, owner-scoped, never playable before
 * processing completes, and storage keys are never exposed.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-video-api;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-only-secret-for-video-api-0123456789"
})
@AutoConfigureMockMvc
class VideoApiIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private String registerToken(String label) throws Exception {
        String email = label + "-" + System.nanoTime() + "@example.test";
        MvcResult result = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email
                                + "\",\"password\":\"strong-password-123\",\"displayName\":\"Video Tester\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode auth = mapper.readTree(result.getResponse().getContentAsString());
        return "Bearer " + auth.get("token").asText();
    }

    @Test
    void createListAndGetOwnVideo() throws Exception {
        String bearer = registerToken("creator");
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Dhaka Metro at dawn\",\"description\":\"Original footage\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("UPLOADED"))
                .andExpect(jsonPath("$.playable").value(false))
                .andExpect(jsonPath("$.renditions.length()").value(0))
                .andReturn();
        String id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/videos/mine").header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(id));

        mvc.perform(get("/api/videos/" + id).header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Dhaka Metro at dawn"));
    }

    @Test
    void otherUsersCannotSeeTheVideo() throws Exception {
        String owner = registerToken("owner");
        String stranger = registerToken("stranger");
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Private draft\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/videos/" + id).header("Authorization", stranger))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/videos/mine").header("Authorization", stranger))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void unauthenticatedAccessIsRejectedAndBlankTitleIsInvalid() throws Exception {
        mvc.perform(get("/api/videos/mine")).andExpect(status().isForbidden());
        mvc.perform(post("/api/videos").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"No auth\"}"))
                .andExpect(status().isForbidden());
        String bearer = registerToken("validator");
        mvc.perform(post("/api/videos").header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"   \"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void uploadIsRefusedWhileStorageProviderIsDisabled() throws Exception {
        // This context uses the default app.storage.provider=none (fail-closed).
        String bearer = registerToken("nostorage");
        MvcResult created = mvc.perform(post("/api/videos")
                        .header("Authorization", bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Nowhere to store\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String id = mapper.readTree(created.getResponse().getContentAsString()).get("id").asText();
        byte[] mp4 = new byte[]{0, 0, 0, 24, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm', 1, 2, 3};
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/videos/" + id + "/upload")
                        .file(new org.springframework.mock.web.MockMultipartFile(
                                "file", "x.mp4", "video/mp4", mp4))
                        .header("Authorization", bearer))
                .andExpect(status().isServiceUnavailable());
    }
}
