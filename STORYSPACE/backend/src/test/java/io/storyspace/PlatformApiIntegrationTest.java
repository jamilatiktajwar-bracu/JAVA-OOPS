package io.storyspace;
import com.fasterxml.jackson.databind.JsonNode;import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;import org.springframework.beans.factory.annotation.Autowired;import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;import org.springframework.boot.test.context.SpringBootTest;import org.springframework.http.MediaType;import org.springframework.test.web.servlet.MockMvc;import org.springframework.test.web.servlet.MvcResult;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:storyspace-api;DB_CLOSE_DELAY=-1","app.security.token-secret=test-secret-key-which-is-at-least-32-chars-long"})
@AutoConfigureMockMvc class PlatformApiIntegrationTest {
 @Autowired MockMvc mvc;@Autowired ObjectMapper mapper;
 @Test void catalogSearchRejectsBlankAndOversizedQueries()throws Exception{
  mvc.perform(get("/api/catalog/search").param("q","   ")).andExpect(status().isBadRequest());
  mvc.perform(get("/api/catalog/search").param("q","x".repeat(81))).andExpect(status().isBadRequest());
  mvc.perform(get("/api/catalog/search").param("q","Signal")).andExpect(status().isOk());
 }
 @Test void registrationRejectsMissingPassword()throws Exception{
  mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email","missing-password@example.test","displayName","No Password")))).andExpect(status().isBadRequest());
 }
 @Test void accountPreferencesLibraryAndDemoPlanFlow()throws Exception{
  String email="tester-"+System.nanoTime()+"@example.test";
  MvcResult register=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",email,"password","strong-password-123","displayName","Test Explorer")))).andExpect(status().isOk()).andReturn();
  JsonNode auth=mapper.readTree(register.getResponse().getContentAsString());String token=auth.get("token").asText();String bearer="Bearer "+token;
  mvc.perform(get("/api/profile").header("Authorization",bearer)).andExpect(status().isOk()).andExpect(jsonPath("$.displayName").value("Test Explorer"));
  mvc.perform(put("/api/profile/preferences").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("displayName","Test Explorer","genres",java.util.List.of("Sci-Fi"),"moods",java.util.List.of("Curious"),"languages",java.util.List.of("English"))))).andExpect(status().isOk()).andExpect(jsonPath("$.genres[0]").value("Sci-Fi"));
  MvcResult catalog=mvc.perform(get("/api/catalog")).andExpect(status().isOk()).andReturn();JsonNode first=mapper.readTree(catalog.getResponse().getContentAsString()).get(0);String titleId=first.get("id").asText();
  mvc.perform(get("/api/catalog/for-you").header("Authorization",bearer)).andExpect(status().isOk());
  mvc.perform(put("/api/library/"+titleId).header("Authorization",bearer)).andExpect(status().isOk()).andExpect(jsonPath("$.updatedAt").isNotEmpty());
  mvc.perform(get("/api/library").header("Authorization",bearer)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
  mvc.perform(patch("/api/library/"+titleId+"/progress").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("progressPercent",40,"currentTime",480.0,"duration",1200.0))))
   .andExpect(status().isOk()).andExpect(jsonPath("$.state").value("IN_PROGRESS")).andExpect(jsonPath("$.progressPercent").value(40))
   .andExpect(jsonPath("$.resumePositionSeconds").value(480.0)).andExpect(jsonPath("$.durationSeconds").value(1200.0)).andExpect(jsonPath("$.lastPlayedAt").isNotEmpty());
  mvc.perform(get("/api/library").header("Authorization",bearer)).andExpect(status().isOk())
   .andExpect(jsonPath("$[0].resumePositionSeconds").value(480.0)).andExpect(jsonPath("$[0].durationSeconds").value(1200.0));
  mvc.perform(patch("/api/library/"+titleId+"/progress").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("progressPercent",100,"currentTime",1198.0,"duration",1200.0))))
   .andExpect(status().isOk()).andExpect(jsonPath("$.state").value("COMPLETED")).andExpect(jsonPath("$.progressPercent").value(100))
   .andExpect(jsonPath("$.resumePositionSeconds").value(0.0));
  MvcResult secondRegister=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email","other-"+System.nanoTime()+"@example.test","password","strong-password-456","displayName","Other Explorer")))).andExpect(status().isOk()).andReturn();
  String secondBearer="Bearer "+mapper.readTree(secondRegister.getResponse().getContentAsString()).get("token").asText();
  mvc.perform(get("/api/library").header("Authorization",secondBearer)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
  mvc.perform(post("/api/subscriptions/activate").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON).content("{\"plan\":\"PLUS\"}")).andExpect(status().isConflict());
  mvc.perform(get("/api/subscriptions/me").header("Authorization",bearer)).andExpect(status().isOk()).andExpect(jsonPath("$.plan").value("FREE"));
  mvc.perform(get("/api/admin/metrics").header("Authorization",bearer)).andExpect(status().isForbidden());
 }
 @Test void paymentCheckoutFailsClosedAndHistoryIsPrivateToAuthenticatedAccount()throws Exception{
  String email="payments-"+System.nanoTime()+"@example.test";
  MvcResult registration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
    .content(mapper.writeValueAsString(java.util.Map.of("email",email,"password","strong-password-123","displayName","Payment Tester"))))
    .andExpect(status().isOk()).andReturn();
  String bearer="Bearer "+mapper.readTree(registration.getResponse().getContentAsString()).get("token").asText();
  mvc.perform(post("/api/payments/checkout").header("Authorization",bearer).contentType(MediaType.APPLICATION_JSON)
    .content(mapper.writeValueAsString(java.util.Map.of("planKey","PLUS"))))
    .andExpect(status().isServiceUnavailable());
  mvc.perform(get("/api/payments/history").header("Authorization",bearer))
    .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0))
    .andExpect(header().string("Cache-Control","no-store"));
  mvc.perform(get("/api/payments/history")).andExpect(status().isUnauthorized());
 }
 @Autowired io.storyspace.accounts.AccountRepository accounts;
 @Autowired io.storyspace.catalog.TitleRepository titles;
 @Autowired io.storyspace.reviews.CommunityReviewRepository reviews;

 private boolean isReviewVisible(String titleId,String reviewId) throws Exception {
  MvcResult result=mvc.perform(get("/api/reviews/title/"+titleId)).andExpect(status().isOk()).andReturn();
  JsonNode visible=mapper.readTree(result.getResponse().getContentAsString());
  for(JsonNode item:visible)if(reviewId.equals(item.path("id").asText()))return true;
  return false;
 }

 @Test void followsCreatePrivateNotificationsThatCanBeReadIndividuallyOrTogether()throws Exception{
  String targetEmail="notify-target-"+System.nanoTime()+"@example.test";
  String followerEmail="notify-follower-"+System.nanoTime()+"@example.test";
  String secondFollowerEmail="notify-second-"+System.nanoTime()+"@example.test";
  MvcResult targetRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",targetEmail,"password","strong-password-123","displayName","Public Storyteller")))).andExpect(status().isOk()).andReturn();
  MvcResult followerRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",followerEmail,"password","strong-password-456","displayName","New Follower")))).andExpect(status().isOk()).andReturn();
  MvcResult secondRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",secondFollowerEmail,"password","strong-password-789","displayName","Second Follower")))).andExpect(status().isOk()).andReturn();
  JsonNode targetAuth=mapper.readTree(targetRegistration.getResponse().getContentAsString());
  String targetBearer="Bearer "+targetAuth.get("token").asText();
  String followerBearer="Bearer "+mapper.readTree(followerRegistration.getResponse().getContentAsString()).get("token").asText();
  String secondBearer="Bearer "+mapper.readTree(secondRegistration.getResponse().getContentAsString()).get("token").asText();
  String targetId=targetAuth.path("profile").path("id").asText();
  mvc.perform(put("/api/social/profile").header("Authorization",targetBearer).contentType(MediaType.APPLICATION_JSON).content("{\"publicProfile\":true,\"bio\":\"Stories and stargazing\"}")).andExpect(status().isOk());
  mvc.perform(post("/api/social/profiles/"+targetId+"/follow").header("Authorization",followerBearer)).andExpect(status().isOk());
  mvc.perform(post("/api/social/profiles/"+targetId+"/follow").header("Authorization",followerBearer)).andExpect(status().isOk());
  MvcResult inboxResult=mvc.perform(get("/api/notifications").header("Authorization",targetBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(1))
   .andExpect(jsonPath("$.items[0].type").value("NEW_FOLLOWER")).andExpect(jsonPath("$.items[0].read").value(false)).andReturn();
  String notificationId=mapper.readTree(inboxResult.getResponse().getContentAsString()).path("items").get(0).path("id").asText();
  mvc.perform(get("/api/notifications").header("Authorization",followerBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(0)).andExpect(jsonPath("$.items.length()").value(0));
  mvc.perform(post("/api/notifications/"+notificationId+"/read").header("Authorization",followerBearer)).andExpect(status().isNotFound());
  mvc.perform(post("/api/notifications/"+notificationId+"/read").header("Authorization",targetBearer)).andExpect(status().isOk()).andExpect(jsonPath("$.read").value(true));
  mvc.perform(post("/api/social/profiles/"+targetId+"/follow").header("Authorization",secondBearer)).andExpect(status().isOk());
  mvc.perform(post("/api/notifications/read-all").header("Authorization",targetBearer)).andExpect(status().isOk()).andExpect(jsonPath("$.markedRead").value(1));
  mvc.perform(get("/api/notifications").header("Authorization",targetBearer)).andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(0));
 }
 @Test void reviewModerationSendsApprovalNoticeToAuthor()throws Exception{
  mvc.perform(get("/api/notifications")).andExpect(status().is4xxClientError());
  String authorEmail="approval-author-"+System.nanoTime()+"@example.test";
  String adminEmail="approval-admin-"+System.nanoTime()+"@example.test";
  MvcResult authorRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",authorEmail,"password","strong-password-123","displayName","Pending Reviewer")))).andExpect(status().isOk()).andReturn();
  MvcResult adminRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",adminEmail,"password","strong-password-456","displayName","Review Admin")))).andExpect(status().isOk()).andReturn();
  String authorBearer="Bearer "+mapper.readTree(authorRegistration.getResponse().getContentAsString()).get("token").asText();
  var admin=accounts.findByEmailIgnoreCase(adminEmail).orElseThrow();admin.setRole("ADMIN");accounts.save(admin);
  String adminBearer="Bearer "+mapper.readTree(adminRegistration.getResponse().getContentAsString()).get("token").asText();
  var author=accounts.findByEmailIgnoreCase(authorEmail).orElseThrow();
  var title=titles.findByPublishedTrueOrderByNameAsc().get(0);
  var review=reviews.save(new io.storyspace.reviews.CommunityReview(author,title,5,"A positive review awaiting approval."));
  mvc.perform(patch("/api/admin/reviews/"+review.getId()).header("Authorization",adminBearer).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"APPROVED\"}"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPROVED"));
  mvc.perform(patch("/api/admin/reviews/"+review.getId()).header("Authorization",adminBearer).contentType(MediaType.APPLICATION_JSON).content("{}"))
   .andExpect(status().isBadRequest());
  mvc.perform(get("/api/notifications").header("Authorization",authorBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(1))
   .andExpect(jsonPath("$.items[0].type").value("REVIEW_APPROVED"))
   .andExpect(jsonPath("$.items[0].message").value(org.hamcrest.Matchers.containsString(title.getName())));
 }
 @Test void dismissingReviewReportKeepsApprovedReviewVisible()throws Exception{
  String authorEmail="dismiss-author-"+System.nanoTime()+"@example.test";
  String reporterEmail="dismiss-reporter-"+System.nanoTime()+"@example.test";
  String adminEmail="dismiss-admin-"+System.nanoTime()+"@example.test";
  MvcResult authorRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",authorEmail,"password","strong-password-123","displayName","Review Writer")))).andExpect(status().isOk()).andReturn();
  MvcResult reporterRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",reporterEmail,"password","strong-password-456","displayName","Community Member")))).andExpect(status().isOk()).andReturn();
  MvcResult adminRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",adminEmail,"password","strong-password-789","displayName","Safety Admin")))).andExpect(status().isOk()).andReturn();
  String authorBearer="Bearer "+mapper.readTree(authorRegistration.getResponse().getContentAsString()).get("token").asText();
  String reporterBearer="Bearer "+mapper.readTree(reporterRegistration.getResponse().getContentAsString()).get("token").asText();
  var admin=accounts.findByEmailIgnoreCase(adminEmail).orElseThrow();admin.setRole("ADMIN");accounts.save(admin);
  String adminBearer="Bearer "+mapper.readTree(adminRegistration.getResponse().getContentAsString()).get("token").asText();
  var author=accounts.findByEmailIgnoreCase(authorEmail).orElseThrow();
  var title=titles.findByPublishedTrueOrderByNameAsc().get(0);
  var review=new io.storyspace.reviews.CommunityReview(author,title,3,"A balanced review for readers.");
  review.moderate("APPROVED");review=reviews.save(review);
  MvcResult created=mvc.perform(post("/api/reviews/"+review.getId()+"/reports").header("Authorization",reporterBearer).contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"I disagree with this review\"}"))
   .andExpect(status().isOk()).andReturn();
  String reportId=mapper.readTree(created.getResponse().getContentAsString()).path("id").asText();
  mvc.perform(patch("/api/admin/reports/"+reportId).header("Authorization",adminBearer).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"DISMISSED\"}"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("DISMISSED"));
  if(!isReviewVisible(title.getId().toString(),review.getId().toString()))throw new AssertionError("Dismissed report must leave the review public.");
  mvc.perform(get("/api/notifications").header("Authorization",reporterBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(1)).andExpect(jsonPath("$.items[0].type").value("REVIEW_REPORT_RESOLVED"));
  mvc.perform(get("/api/notifications").header("Authorization",authorBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(0));
 }
 @Test void reviewReportsAreAuthenticatedPrivateAndLimitedToOnePerMember()throws Exception{
  String reviewerEmail="reviewer-"+System.nanoTime()+"@example.test";
  String reporterEmail="reporter-"+System.nanoTime()+"@example.test";
  MvcResult reviewerRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",reviewerEmail,"password","strong-password-123","displayName","Review Author")))).andExpect(status().isOk()).andReturn();
  MvcResult reporterRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",reporterEmail,"password","strong-password-456","displayName","Concerned Member")))).andExpect(status().isOk()).andReturn();
  String reviewerBearer="Bearer "+mapper.readTree(reviewerRegistration.getResponse().getContentAsString()).get("token").asText();
  String reporterBearer="Bearer "+mapper.readTree(reporterRegistration.getResponse().getContentAsString()).get("token").asText();
  var author=accounts.findByEmailIgnoreCase(reviewerEmail).orElseThrow();
  var title=titles.findByPublishedTrueOrderByNameAsc().get(0);
  var review=new io.storyspace.reviews.CommunityReview(author,title,4,"A thoughtful review worth checking.");
  review.moderate("APPROVED");
  review=reviews.save(review);
  String reviewId=review.getId().toString();
  String reportBody=mapper.writeValueAsString(java.util.Map.of("reason","Spam or misleading content"));
  MvcResult createdReport=mvc.perform(post("/api/reviews/"+reviewId+"/reports").header("Authorization",reporterBearer).contentType(MediaType.APPLICATION_JSON).content(reportBody))
   .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("OPEN")).andReturn();
  String reportId=mapper.readTree(createdReport.getResponse().getContentAsString()).path("id").asText();
  mvc.perform(post("/api/reviews/"+reviewId+"/reports").header("Authorization",reporterBearer).contentType(MediaType.APPLICATION_JSON).content(reportBody))
   .andExpect(status().isConflict());
  mvc.perform(post("/api/reviews/"+reviewId+"/reports").header("Authorization",reviewerBearer).contentType(MediaType.APPLICATION_JSON).content(reportBody))
   .andExpect(status().isForbidden());
  mvc.perform(get("/api/admin/reports").header("Authorization",reporterBearer))
   .andExpect(status().isForbidden());
  String adminEmail="moderator-"+System.nanoTime()+"@example.test";
  MvcResult adminRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",adminEmail,"password","strong-password-987","displayName","Community Moderator")))).andExpect(status().isOk()).andReturn();
  var admin=accounts.findByEmailIgnoreCase(adminEmail).orElseThrow();admin.setRole("ADMIN");accounts.save(admin);
  String adminBearer="Bearer "+mapper.readTree(adminRegistration.getResponse().getContentAsString()).get("token").asText();
  mvc.perform(patch("/api/admin/reports/"+reportId).header("Authorization",adminBearer).contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("status","ACTIONED"))))
   .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACTIONED"));
  mvc.perform(get("/api/admin/moderation/events").header("Authorization",adminBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$[0].moderatorName").value("Community Moderator"))
   .andExpect(jsonPath("$[0].targetType").value("REVIEW")).andExpect(jsonPath("$[0].action").value("REMOVED_AFTER_REPORT"));
  mvc.perform(get("/api/admin/moderation/events").header("Authorization",reporterBearer)).andExpect(status().isForbidden());
  mvc.perform(patch("/api/admin/reports/"+reportId).header("Authorization",adminBearer).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"DISMISSED\"}"))
   .andExpect(status().isConflict());
  mvc.perform(patch("/api/admin/reports/"+reportId).header("Authorization",adminBearer).contentType(MediaType.APPLICATION_JSON).content("{}"))
   .andExpect(status().isBadRequest());
  mvc.perform(get("/api/notifications").header("Authorization",reviewerBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(1)).andExpect(jsonPath("$.items[0].type").value("REVIEW_REMOVED"));
  MvcResult reporterInbox=mvc.perform(get("/api/notifications").header("Authorization",reporterBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.unreadCount").value(1)).andExpect(jsonPath("$.items[0].type").value("REVIEW_REPORT_RESOLVED")).andReturn();
  String reporterNoticeId=mapper.readTree(reporterInbox.getResponse().getContentAsString()).path("items").get(0).path("id").asText();
  mvc.perform(post("/api/notifications/"+reporterNoticeId+"/read").header("Authorization",reporterBearer)).andExpect(status().isOk()).andExpect(jsonPath("$.read").value(true));
  mvc.perform(post("/api/notifications/read-all").header("Authorization",reviewerBearer)).andExpect(status().isOk()).andExpect(jsonPath("$.markedRead").value(1));
  if(isReviewVisible(title.getId().toString(),reviewId))throw new AssertionError("Actioned review must no longer be public.");
 }

 @Test void accountDataExportIncludesCloudDataAndNeverLeaksAnotherAccount()throws Exception{
  mvc.perform(get("/api/profile/export")).andExpect(status().is4xxClientError());
  String ownerEmail="export-owner-"+System.nanoTime()+"@example.test";
  String reporterEmail="export-reporter-"+System.nanoTime()+"@example.test";
  MvcResult ownerRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("email",ownerEmail,"password","strong-password-123","displayName","Data Owner"))))
   .andExpect(status().isOk()).andReturn();
  MvcResult reporterRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("email",reporterEmail,"password","strong-password-456","displayName","Data Reporter"))))
   .andExpect(status().isOk()).andReturn();
  String ownerBearer="Bearer "+mapper.readTree(ownerRegistration.getResponse().getContentAsString()).path("token").asText();
  String reporterBearer="Bearer "+mapper.readTree(reporterRegistration.getResponse().getContentAsString()).path("token").asText();
  var title=titles.findByPublishedTrueOrderByNameAsc().get(0);
  mvc.perform(put("/api/library/"+title.getId()).header("Authorization",ownerBearer)).andExpect(status().isOk());
  mvc.perform(patch("/api/library/"+title.getId()+"/rating").header("Authorization",ownerBearer)
   .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("rating",5)))).andExpect(status().isOk());
  mvc.perform(post("/api/reviews/title/"+title.getId()).header("Authorization",ownerBearer)
   .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("rating",5,"body","An export test review.")))).andExpect(status().isOk());
  var owner=accounts.findByEmailIgnoreCase(ownerEmail).orElseThrow();
  var ownReview=reviews.findByAuthorIdAndTitleId(owner.getId(),title.getId()).orElseThrow();
  ownReview.moderate("APPROVED");reviews.save(ownReview);
  mvc.perform(post("/api/reviews/"+ownReview.getId()+"/reports").header("Authorization",reporterBearer)
   .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("reason","Please review this export test content"))))
   .andExpect(status().isOk());
  var ownerExport=mvc.perform(get("/api/profile/export").header("Authorization",ownerBearer))
   .andExpect(status().isOk()).andExpect(header().string("Cache-Control",org.hamcrest.Matchers.containsString("no-store")))
   .andExpect(jsonPath("$.account.email").value(ownerEmail))
   .andExpect(jsonPath("$.library.length()").value(1)).andExpect(jsonPath("$.library[0].userRating").value(5))
   .andExpect(jsonPath("$.reviews.length()").value(1)).andExpect(jsonPath("$.reviews[0].body").value("An export test review."))
   .andExpect(jsonPath("$.reportsOnMyReviews.length()").value(1)).andReturn();
  JsonNode exported=mapper.readTree(ownerExport.getResponse().getContentAsString());
  if(exported.path("account").has("passwordHash")||exported.path("account").has("password"))throw new AssertionError("Account export must never include credential material.");
  mvc.perform(get("/api/profile/export").header("Authorization",reporterBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$.account.email").value(reporterEmail))
   .andExpect(jsonPath("$.library.length()").value(0)).andExpect(jsonPath("$.reviews.length()").value(0))
   .andExpect(jsonPath("$.reportsFiled.length()").value(1)).andExpect(jsonPath("$.reportsOnMyReviews.length()").value(0));
 }

 @Test void accountDeletionRequiresPasswordAndPreservesAnonymizedModerationHistory()throws Exception{
  String ownerEmail="delete-owner-"+System.nanoTime()+"@example.test";
  String reporterEmail="delete-reporter-"+System.nanoTime()+"@example.test";
  String auditorEmail="delete-auditor-"+System.nanoTime()+"@example.test";
  String password="strong-password-123";
  MvcResult ownerRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("email",ownerEmail,"password",password,"displayName","Account To Delete"))))
   .andExpect(status().isOk()).andReturn();
  MvcResult reporterRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("email",reporterEmail,"password","strong-password-456","displayName","Report Member"))))
   .andExpect(status().isOk()).andReturn();
  MvcResult auditorRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("email",auditorEmail,"password","strong-password-789","displayName","Audit Reader"))))
   .andExpect(status().isOk()).andReturn();
  String ownerBearer="Bearer "+mapper.readTree(ownerRegistration.getResponse().getContentAsString()).path("token").asText();
  String reporterBearer="Bearer "+mapper.readTree(reporterRegistration.getResponse().getContentAsString()).path("token").asText();
  String auditorBearer="Bearer "+mapper.readTree(auditorRegistration.getResponse().getContentAsString()).path("token").asText();
  var owner=accounts.findByEmailIgnoreCase(ownerEmail).orElseThrow();owner.setRole("ADMIN");accounts.save(owner);
  var auditor=accounts.findByEmailIgnoreCase(auditorEmail).orElseThrow();auditor.setRole("ADMIN");accounts.save(auditor);
  var title=titles.findByPublishedTrueOrderByNameAsc().get(0);
  mvc.perform(put("/api/library/"+title.getId()).header("Authorization",ownerBearer)).andExpect(status().isOk());
  mvc.perform(post("/api/reviews/title/"+title.getId()).header("Authorization",ownerBearer)
   .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("rating",4,"body","A review that will be removed with its owner."))))
   .andExpect(status().isOk());
  var ownReview=reviews.findByAuthorIdAndTitleId(owner.getId(),title.getId()).orElseThrow();
  ownReview.moderate("APPROVED");reviews.save(ownReview);
  var reviewId=ownReview.getId();
  MvcResult report=mvc.perform(post("/api/reviews/"+reviewId+"/reports").header("Authorization",reporterBearer)
   .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("reason","Please review this deletion test content"))))
   .andExpect(status().isOk()).andReturn();
  String reportId=mapper.readTree(report.getResponse().getContentAsString()).path("id").asText();
  mvc.perform(patch("/api/admin/reports/"+reportId).header("Authorization",ownerBearer)
   .contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("status","ACTIONED")))).andExpect(status().isOk());
  mvc.perform(delete("/api/profile").header("Authorization",ownerBearer).contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("password","incorrect-password")))).andExpect(status().isUnauthorized());
  mvc.perform(get("/api/profile").header("Authorization",ownerBearer)).andExpect(status().isOk());
  mvc.perform(delete("/api/profile").header("Authorization",ownerBearer).contentType(MediaType.APPLICATION_JSON)
   .content(mapper.writeValueAsString(java.util.Map.of("password",password)))).andExpect(status().isNoContent());
  if(accounts.findById(owner.getId()).isPresent())throw new AssertionError("Deleted account must no longer exist.");
  if(reviews.findById(reviewId).isPresent())throw new AssertionError("Reviews authored by a deleted account must be removed.");
  mvc.perform(get("/api/profile/export").header("Authorization",ownerBearer)).andExpect(status().is4xxClientError());
  mvc.perform(get("/api/admin/moderation/events").header("Authorization",auditorBearer))
   .andExpect(status().isOk()).andExpect(jsonPath("$[0].moderatorName").value("Former member"));
 }

 @Test void reviewReportLimitAppliesAcrossDifferentReviewsInRollingDay()throws Exception{
  String authorEmail="limit-author-"+System.nanoTime()+"@example.test";
  String reporterEmail="limit-reporter-"+System.nanoTime()+"@example.test";
  MvcResult authorRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",authorEmail,"password","strong-password-123","displayName","Review Author")))).andExpect(status().isOk()).andReturn();
  MvcResult reporterRegistration=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(java.util.Map.of("email",reporterEmail,"password","strong-password-456","displayName","Report Sender")))).andExpect(status().isOk()).andReturn();
  String reporterBearer="Bearer "+mapper.readTree(reporterRegistration.getResponse().getContentAsString()).get("token").asText();
  var author=accounts.findByEmailIgnoreCase(authorEmail).orElseThrow();
  var availableTitles=titles.findByPublishedTrueOrderByNameAsc();
  if(availableTitles.size()<6)throw new AssertionError("Report limit test needs six published catalog titles.");
  for(int i=0;i<6;i++){
   var review=new io.storyspace.reviews.CommunityReview(author,availableTitles.get(i),4,"A distinct review for report limit testing.");
   review.moderate("APPROVED");review=reviews.save(review);
   int expected=i<5?200:429;
   mvc.perform(post("/api/reviews/"+review.getId()+"/reports").header("Authorization",reporterBearer).contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"Please review this content\"}"))
    .andExpect(status().is(expected));
  }
 }

}