package io.storyspace.engagement;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import io.storyspace.channels.Channel;
import io.storyspace.channels.ChannelRepository;
import io.storyspace.channels.ChannelSubscription;
import io.storyspace.channels.ChannelSubscriptionRepository;
import io.storyspace.video.VideoAsset;
import io.storyspace.video.VideoAssetRepository;
import io.storyspace.video.VideoVisibility;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Engagement end-to-end: reactions, comments + reporting/moderation,
 * playlists + watch-later, and one-time subscriber upload notifications.
 * Only READY + PUBLIC in-rights videos are engageable.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:storyspace-engagement;DB_CLOSE_DELAY=-1",
        "app.security.token-secret=test-token-secret-for-channels-0123456789",
        "app.transcode.enabled=false"
})
@AutoConfigureMockMvc
class EngagementIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired ChannelRepository channels;
    @Autowired ChannelSubscriptionRepository subscriptions;
    @Autowired VideoAssetRepository videos;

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

    private VideoAsset seed(Account owner, Channel channel, String title,
                            VideoVisibility visibility, boolean ready) {
        VideoAsset asset = new VideoAsset(owner, title, "desc");
        if (channel != null) asset.assignChannel(channel);
        asset.setVisibility(visibility);
        asset.attachOriginal("originals/" + System.nanoTime() + ".mp4", "video/mp4", 1024);
        asset.markProcessing();
        if (ready) asset.markReady(120);
        return videos.save(asset);
    }

    @Test
    void reactionsAndCommentsOnPublicVideosOnly() throws Exception {
        User creator = register("engagecreator");
        User viewer = register("engageviewer");
        VideoAsset video = seed(creator.account(), null, "Engage me",
                VideoVisibility.PUBLIC, true);
        VideoAsset privateVideo = seed(creator.account(), null, "Secret",
                VideoVisibility.PRIVATE, true);

        // Public summary, no reaction yet.
        mvc.perform(get("/api/videos/" + video.getId() + "/engagement"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likeCount").value(0))
                .andExpect(jsonPath("$.myReaction").doesNotExist());

        // Like, switch to dislike, clear: counts follow, idempotent.
        mvc.perform(put("/api/videos/" + video.getId() + "/reaction")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reaction\":\"LIKE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.likeCount").value(1))
                .andExpect(jsonPath("$.myReaction").value("LIKE"));
        mvc.perform(put("/api/videos/" + video.getId() + "/reaction")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reaction\":\"DISLIKE\"}"))
                .andExpect(jsonPath("$.likeCount").value(0))
                .andExpect(jsonPath("$.dislikeCount").value(1));
        mvc.perform(delete("/api/videos/" + video.getId() + "/reaction")
                        .header("Authorization", viewer.bearer()))
                .andExpect(jsonPath("$.dislikeCount").value(0));

        // Unauthenticated writes are rejected; private videos leak nothing.
        mvc.perform(put("/api/videos/" + video.getId() + "/reaction")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reaction\":\"LIKE\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/videos/" + privateVideo.getId() + "/engagement"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/videos/" + privateVideo.getId() + "/comments")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"hello\"}"))
                .andExpect(status().isNotFound());

        // Comment flow + owner notification.
        MvcResult created = mvc.perform(post("/api/videos/" + video.getId() + "/comments")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Great video!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorName").value("engageviewer"))
                .andReturn();
        String commentId = mapper.readTree(created.getResponse().getContentAsString())
                .get("id").asText();

        mvc.perform(get("/api/videos/" + video.getId() + "/comments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].body").value("Great video!"))
                .andExpect(content().string(not(containsString("originals/"))));
        mvc.perform(get("/api/notifications")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("VIDEO_COMMENT")));

        // Blank comments are rejected; a stranger cannot delete.
        mvc.perform(post("/api/videos/" + video.getId() + "/comments")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"   \"}"))
                .andExpect(status().isBadRequest());
        User stranger = register("engagestranger");
        mvc.perform(delete("/api/videos/" + video.getId() + "/comments/" + commentId)
                        .header("Authorization", stranger.bearer()))
                .andExpect(status().isNotFound());
        // Author can delete.
        mvc.perform(delete("/api/videos/" + video.getId() + "/comments/" + commentId)
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/videos/" + video.getId() + "/comments"))
                .andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void likeNotifiesCreatorOncePerTransitionAndInboxReadFlow() throws Exception {
        User creator = register("likecreator");
        User viewer = register("likeviewer");
        VideoAsset video = seed(creator.account(), null, "Like me",
                VideoVisibility.PUBLIC, true);
        String reaction = "/api/videos/" + video.getId() + "/reaction";

        // First LIKE notifies; a repeat LIKE and the owner's own LIKE do not.
        for (User who : new User[]{viewer, viewer, creator}) {
            mvc.perform(put(reaction).header("Authorization", who.bearer())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"reaction\":\"LIKE\"}"))
                    .andExpect(status().isOk());
        }
        MvcResult inbox = mvc.perform(get("/api/notifications")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1))
                .andReturn();
        var items = mapper.readTree(inbox.getResponse().getContentAsString()).get("items");
        org.junit.jupiter.api.Assertions.assertEquals(1, items.size());
        org.junit.jupiter.api.Assertions.assertEquals("VIDEO_LIKE",
                items.get(0).get("type").asText());
        org.junit.jupiter.api.Assertions.assertEquals(video.getId().toString(),
                items.get(0).get("resourceId").asText());
        String notificationId = items.get(0).get("id").asText();

        // A stranger cannot mark it read; the owner can, then read-all.
        mvc.perform(post("/api/notifications/" + notificationId + "/read")
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/notifications/" + notificationId + "/read")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
        mvc.perform(get("/api/notifications")
                        .header("Authorization", creator.bearer()))
                .andExpect(jsonPath("$.unreadCount").value(0));

        // DISLIKE stays silent; switching back to LIKE notifies again.
        mvc.perform(put(reaction).header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reaction\":\"DISLIKE\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/notifications")
                        .header("Authorization", creator.bearer()))
                .andExpect(jsonPath("$.unreadCount").value(0));
        mvc.perform(put(reaction).header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reaction\":\"LIKE\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/notifications")
                        .header("Authorization", creator.bearer()))
                .andExpect(jsonPath("$.unreadCount").value(1));
        mvc.perform(post("/api/notifications/read-all")
                        .header("Authorization", creator.bearer()))
                .andExpect(status().isOk());
        mvc.perform(get("/api/notifications")
                        .header("Authorization", creator.bearer()))
                .andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void commentReportingAndModeration() throws Exception {
        User creator = register("modcreator");
        User commenter = register("modcommenter");
        User reporter = register("modreporter");
        VideoAsset video = seed(creator.account(), null, "Moderate me",
                VideoVisibility.PUBLIC, true);

        MvcResult created = mvc.perform(post("/api/videos/" + video.getId() + "/comments")
                        .header("Authorization", commenter.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"spammy link here\"}"))
                .andExpect(status().isCreated()).andReturn();
        String commentId = mapper.readTree(created.getResponse().getContentAsString())
                .get("id").asText();

        // Own-comment report rejected; reporter report is idempotent.
        mvc.perform(post("/api/videos/" + video.getId() + "/comments/" + commentId + "/report")
                        .header("Authorization", commenter.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"oops\"}"))
                .andExpect(status().isBadRequest());
        MvcResult report = mvc.perform(
                        post("/api/videos/" + video.getId() + "/comments/" + commentId + "/report")
                                .header("Authorization", reporter.bearer())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"reason\":\"spam\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn();
        String reportId = mapper.readTree(report.getResponse().getContentAsString())
                .get("id").asText();
        mvc.perform(post("/api/videos/" + video.getId() + "/comments/" + commentId + "/report")
                        .header("Authorization", reporter.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"spam again\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(reportId));

        // Non-admin cannot see the queue; video owner can hide directly.
        mvc.perform(get("/api/admin/video-comment-reports")
                        .header("Authorization", reporter.bearer()))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/videos/" + video.getId() + "/comments/" + commentId + "/visibility")
                        .header("Authorization", reporter.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hidden\":true}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/videos/" + video.getId() + "/comments/" + commentId + "/visibility")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hidden\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HIDDEN"));
        mvc.perform(get("/api/videos/" + video.getId() + "/comments"))
                .andExpect(jsonPath("$.totalItems").value(0));

        // Admin resolves the report.
        User admin = register("modadmin");
        Account adminAccount = accounts.findById(admin.account().getId()).orElseThrow();
        adminAccount.setRole("ADMIN");
        accounts.save(adminAccount);
        mvc.perform(get("/api/admin/video-comment-reports")
                        .header("Authorization", admin.bearer()))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString(reportId)));
        mvc.perform(put("/api/admin/video-comment-reports/" + reportId)
                        .header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"DISMISS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));
        mvc.perform(put("/api/admin/video-comment-reports/" + reportId)
                        .header("Authorization", admin.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"BAN_EVERYONE\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void playlistsAndWatchLater() throws Exception {
        User owner = register("playlistowner");
        User other = register("playlistother");
        VideoAsset first = seed(owner.account(), null, "Alpha clip",
                VideoVisibility.PUBLIC, true);
        VideoAsset second = seed(owner.account(), null, "Beta clip",
                VideoVisibility.PUBLIC, true);
        VideoAsset othersPrivate = seed(other.account(), null, "Not yours",
                VideoVisibility.PRIVATE, true);

        MvcResult created = mvc.perform(post("/api/playlists")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Favourites\",\"description\":\"best\","
                                + "\"visibility\":\"PUBLIC\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.visibility").value("PUBLIC"))
                .andReturn();
        String playlistId = mapper.readTree(created.getResponse().getContentAsString())
                .get("id").asText();

        mvc.perform(post("/api/playlists/" + playlistId + "/items")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoId\":\"" + first.getId() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)));
        // Duplicate add is idempotent; someone else's private video is a 404.
        mvc.perform(post("/api/playlists/" + playlistId + "/items")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoId\":\"" + first.getId() + "\"}"))
                .andExpect(jsonPath("$.items", hasSize(1)));
        mvc.perform(post("/api/playlists/" + playlistId + "/items")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoId\":\"" + othersPrivate.getId() + "\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/playlists/" + playlistId + "/items")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoId\":\"" + second.getId() + "\"}"))
                .andExpect(jsonPath("$.items", hasSize(2)));

        // Reorder, then anonymous read of the public playlist.
        mvc.perform(put("/api/playlists/" + playlistId + "/items/order")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoIds\":[\"" + second.getId() + "\",\""
                                + first.getId() + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].title").value("Beta clip"));
        mvc.perform(get("/api/playlists/" + playlistId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(2)));

        // A video that goes private disappears for anonymous viewers.
        VideoAsset goingPrivate = videos.findById(second.getId()).orElseThrow();
        goingPrivate.setVisibility(VideoVisibility.PRIVATE);
        videos.save(goingPrivate);
        mvc.perform(get("/api/playlists/" + playlistId))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(content().string(not(containsString("Beta clip"))));

        // Private playlist is invisible to others; stranger cannot mutate.
        MvcResult secret = mvc.perform(post("/api/playlists")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Secret list\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.visibility").value("PRIVATE"))
                .andReturn();
        String secretId = mapper.readTree(secret.getResponse().getContentAsString())
                .get("id").asText();
        mvc.perform(get("/api/playlists/" + secretId)
                        .header("Authorization", other.bearer()))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/playlists/" + playlistId)
                        .header("Authorization", other.bearer()))
                .andExpect(status().isNotFound());

        // Watch later: auto-created, private, protected.
        mvc.perform(post("/api/playlists/watch-later/items")
                        .header("Authorization", owner.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoId\":\"" + first.getId() + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.playlist.watchLater").value(true))
                .andExpect(jsonPath("$.playlist.visibility").value("PRIVATE"))
                .andExpect(jsonPath("$.items", hasSize(1)));
        mvc.perform(get("/api/playlists/watch-later"))
                .andExpect(status().isUnauthorized());
        String watchLaterId = mapper.readTree(mvc.perform(get("/api/playlists/watch-later")
                                .header("Authorization", owner.bearer()))
                        .andExpect(status().isOk()).andReturn()
                        .getResponse().getContentAsString())
                .get("playlist").get("id").asText();
        mvc.perform(delete("/api/playlists/" + watchLaterId)
                        .header("Authorization", owner.bearer()))
                .andExpect(status().isBadRequest());
        mvc.perform(delete("/api/playlists/watch-later/items/" + first.getId())
                        .header("Authorization", owner.bearer()))
                .andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void subscribersNotifiedOnceOnPublish() throws Exception {
        User creator = register("uploadcreator");
        User subscriber = register("uploadsubscriber");
        String handle = "uploads" + (System.nanoTime() % 1_000_000);
        Channel channel = channels.save(
                new Channel(creator.account(), handle, "Upload Channel", "", null));
        subscriptions.save(new ChannelSubscription(channel, subscriber.account()));
        VideoAsset video = seed(creator.account(), channel, "Fresh upload",
                VideoVisibility.PRIVATE, true);

        // Publishing notifies the subscriber exactly once.
        mvc.perform(put("/api/videos/" + video.getId() + "/access")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessTier\":\"FREE\",\"visibility\":\"PUBLIC\"}"))
                .andExpect(status().isOk());
        String inbox = mvc.perform(get("/api/notifications")
                        .header("Authorization", subscriber.bearer()))
                .andExpect(status().isOk()).andReturn()
                .getResponse().getContentAsString();
        org.assertj.core.api.Assertions.assertThat(inbox).contains("NEW_UPLOAD")
                .contains("Fresh upload");

        // Toggling visibility does not re-notify.
        mvc.perform(put("/api/videos/" + video.getId() + "/access")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessTier\":\"FREE\",\"visibility\":\"PRIVATE\"}"))
                .andExpect(status().isOk());
        mvc.perform(put("/api/videos/" + video.getId() + "/access")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accessTier\":\"FREE\",\"visibility\":\"PUBLIC\"}"))
                .andExpect(status().isOk());
        String inboxAfter = mvc.perform(get("/api/notifications")
                        .header("Authorization", subscriber.bearer()))
                .andExpect(status().isOk()).andReturn()
                .getResponse().getContentAsString();
        org.assertj.core.api.Assertions.assertThat(
                inboxAfter.split("NEW_UPLOAD", -1)).hasSize(2);
        org.assertj.core.api.Assertions.assertThat(
                videos.findById(video.getId()).orElseThrow().getUploadNotifiedAt())
                .isNotNull();
        UUID unused = video.getId();
        org.assertj.core.api.Assertions.assertThat(unused).isNotNull();
    }

    @Test
    void commentRepliesAreOneLevelDeep() throws Exception {
        User creator = register("replycreator");
        User viewer = register("replyviewer");
        User other = register("replyother");
        VideoAsset video = seed(creator.account(), null, "Reply to me",
                VideoVisibility.PUBLIC, true);
        VideoAsset otherVideo = seed(creator.account(), null, "Elsewhere",
                VideoVisibility.PUBLIC, true);
        String base = "/api/videos/" + video.getId() + "/comments";

        MvcResult created = mvc.perform(post(base)
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Top level\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.replyCount").value(0))
                .andReturn();
        String parentId = mapper.readTree(created.getResponse().getContentAsString())
                .get("id").asText();

        // Creator replies; parent author is notified, count includes reply.
        MvcResult reply = mvc.perform(post(base)
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Thanks!\",\"parentId\":\"" + parentId + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.parentId").value(parentId))
                .andReturn();
        String replyId = mapper.readTree(reply.getResponse().getContentAsString())
                .get("id").asText();
        mvc.perform(get("/api/notifications")
                        .header("Authorization", viewer.bearer()))
                .andExpect(content().string(containsString("COMMENT_REPLY")));

        // Replying to a reply flattens onto the top-level parent.
        mvc.perform(post(base)
                        .header("Authorization", other.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Same here\",\"parentId\":\"" + replyId + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.parentId").value(parentId));

        // Top-level list shows one comment with 2 replies; summary counts all.
        mvc.perform(get(base))
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].replyCount").value(2));
        mvc.perform(get("/api/videos/" + video.getId() + "/engagement"))
                .andExpect(jsonPath("$.commentCount").value(3));

        // Replies list oldest-first, publicly readable.
        mvc.perform(get(base + "/" + parentId + "/replies"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[0].body").value("Thanks!"))
                .andExpect(jsonPath("$.items[1].body").value("Same here"));
        // A reply has no replies of its own; cross-video parents 404.
        mvc.perform(get(base + "/" + replyId + "/replies"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/videos/" + otherVideo.getId() + "/comments")
                        .header("Authorization", other.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"wrong video\",\"parentId\":\""
                                + parentId + "\"}"))
                .andExpect(status().isNotFound());

        // Hiding a reply drops it from the list and the count.
        mvc.perform(put(base + "/" + replyId + "/visibility")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hidden\":true}"))
                .andExpect(status().isOk());
        mvc.perform(get(base))
                .andExpect(jsonPath("$.items[0].replyCount").value(1));
        // Replying to a hidden comment 404s.
        mvc.perform(post(base)
                        .header("Authorization", other.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"too late\",\"parentId\":\""
                                + replyId + "\"}"))
                .andExpect(status().isNotFound());

        // Deleting the parent takes its replies with it.
        mvc.perform(delete(base + "/" + parentId)
                        .header("Authorization", viewer.bearer()))
                .andExpect(status().isNoContent());
        mvc.perform(get(base)).andExpect(jsonPath("$.totalItems").value(0));
        mvc.perform(get("/api/videos/" + video.getId() + "/engagement"))
                .andExpect(jsonPath("$.commentCount").value(0));
    }

    @Test
    void creatorPinsOneCommentPerVideo() throws Exception {
        User creator = register("pincreator");
        User viewer = register("pinviewer");
        User other = register("pinother");
        VideoAsset video = seed(creator.account(), null, "Pin me",
                VideoVisibility.PUBLIC, true);
        String base = "/api/videos/" + video.getId() + "/comments";

        String first = postComment(base, viewer, "First comment");
        String second = postComment(base, other, "Second comment");
        String reply = mapper.readTree(mvc.perform(post(base)
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"a reply\",\"parentId\":\"" + first + "\"}"))
                .andExpect(status().isCreated()).andReturn()
                .getResponse().getContentAsString()).get("id").asText();

        // Only the video owner (or admin) can pin; summary says who can.
        mvc.perform(put(base + "/" + first + "/pin")
                        .header("Authorization", viewer.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pinned\":true}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/videos/" + video.getId() + "/engagement")
                        .header("Authorization", creator.bearer()))
                .andExpect(jsonPath("$.canModerate").value(true));
        mvc.perform(get("/api/videos/" + video.getId() + "/engagement")
                        .header("Authorization", viewer.bearer()))
                .andExpect(jsonPath("$.canModerate").value(false));

        // Replies cannot be pinned.
        mvc.perform(put(base + "/" + reply + "/pin")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pinned\":true}"))
                .andExpect(status().isBadRequest());

        // Pinning the older comment puts it first and notifies its author.
        mvc.perform(put(base + "/" + first + "/pin")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pinned\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned").value(true));
        mvc.perform(get(base))
                .andExpect(jsonPath("$.items[0].id").value(first))
                .andExpect(jsonPath("$.items[0].pinned").value(true))
                .andExpect(jsonPath("$.items[1].pinned").value(false));
        mvc.perform(get("/api/notifications")
                        .header("Authorization", viewer.bearer()))
                .andExpect(content().string(containsString("COMMENT_PINNED")));

        // Pinning another comment unpins the previous one (one per video).
        mvc.perform(put(base + "/" + second + "/pin")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pinned\":true}"))
                .andExpect(status().isOk());
        mvc.perform(get(base))
                .andExpect(jsonPath("$.items[0].id").value(second))
                .andExpect(jsonPath("$.items[1].pinned").value(false));

        // Hiding the pinned comment clears the pin; unpin is idempotent.
        mvc.perform(put(base + "/" + second + "/visibility")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hidden\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned").value(false));
        mvc.perform(put(base + "/" + first + "/pin")
                        .header("Authorization", creator.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pinned\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pinned").value(false));
    }

    private String postComment(String base, User author, String body) throws Exception {
        return mapper.readTree(mvc.perform(post(base)
                        .header("Authorization", author.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"" + body + "\"}"))
                .andExpect(status().isCreated()).andReturn()
                .getResponse().getContentAsString()).get("id").asText();
    }
}
