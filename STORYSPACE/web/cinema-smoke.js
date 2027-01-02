"use strict";
// Static smoke checks for the StorySpace Cinema app (cinema.html) and the
// spotlight carousel wired into the main app. Content boundary: only
// open-license/public-domain titles and legal public test streams, all
// original StorySpace branding and copy.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");

const cinema = read("cinema.html");
const spotlightJs = read("cinema-spotlight.js");
const spotlightCss = read("cinema-spotlight.css");
const index = read("index.html");
const app = read("app.js");
const sw = read("sw.js");

// No third-party streaming-service branding in the new surface.
for (const [name, text] of [["cinema.html", cinema], ["cinema-spotlight.js", spotlightJs], ["cinema-spotlight.css", spotlightCss]]) {
  assert.ok(!/movy/i.test(text), name + " must not carry Movy branding");
}

// Cinema catalogue: unique ids, every stream an https URL, honest labelling.
const entries = [...cinema.matchAll(/\{id:(\d+),t:"([^"]+)"[^}]*src:"([^"]+)"/g)];
assert.ok(entries.length >= 18, "cinema catalogue should list the demo titles, got " + entries.length);
const ids = entries.map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "cinema catalogue ids must be unique");
for (const [, id, title, src] of entries) {
  assert.ok(src.startsWith("https://"), "cinema title " + id + " (" + title + ") must stream over https");
}
assert.match(cinema, /open-license films and legal public test streams only/);
assert.match(cinema, /cannot play HLS natively/, "cinema player must explain missing native HLS support");
assert.match(cinema, /catYear/, "catalogue year filter must preserve its selection across re-renders");
for (const view of ["view-home", "view-catalogue", "view-search", "view-mylist"]) {
  assert.ok(cinema.includes('id="' + view + '"'), "cinema.html missing " + view);
}
assert.ok(cinema.includes('href="index.html"'), "cinema.html must link back to the full app");

// Main app wiring: spotlight assets, cinema link, shell cache, demo count.
assert.ok(index.includes('href="cinema-spotlight.css"'), "index must load spotlight styles");
assert.ok(index.includes('src="cinema-spotlight.js"'), "index must load spotlight script");
assert.ok(index.includes('href="cinema.html"'), "index must link to the cinema app");
for (const asset of ["./cinema.html", "./cinema-spotlight.css", "./cinema-spotlight.js"]) {
  assert.ok(sw.includes('"' + asset + '"'), "service worker shell must cache " + asset);
}
const demoCount = (app.match(/demo:true/g) || []).length;
assert.equal(demoCount, 20, "app catalogue should carry 20 demo streams, got " + demoCount);
assert.ok(index.includes(demoCount + " sample streams"), "demo section copy must match the catalogue count");
for (const host of ["test-streams.mux.dev", "devstreaming-cdn.apple.com", "demo.unified-streaming.com", "cph-p2p-msl.akamaized.net", "content.jwplatform.com", "storage.googleapis.com/shaka-demo-assets"]) {
  assert.ok(app.includes(host), "legal HLS test stream missing from catalogue: " + host);
}
assert.match(app, /cannot play HLS natively/, "main player must explain missing native HLS support");
assert.match(spotlightJs, /StoryspaceQueueBridge/, "spotlight must read the app catalogue through the bridge");

// Backend wiring: discovery catalogue, account-synced My List/history and
// entitlement-checked playback sessions, with honest offline fallbacks.
const CinemaApi = require("./cinema-api.js");
for (const asset of ["./cinema-api.js"]) {
  assert.ok(sw.includes('"' + asset + '"'), "service worker shell must cache " + asset);
}
assert.match(sw, /storyspace-shell-v363/, "shell cache must bump when cinema assets change");
assert.ok(cinema.includes('src="api-runtime.js"'), "cinema must load the API-root resolver");
assert.ok(cinema.includes('src="cinema-api.js"'), "cinema must load the mapping layer");
for (const endpoint of ["/discover/videos", "/playlists/watch-later", "/playback/continue-watching", "/session", "/progress"]) {
  assert.ok(cinema.includes(endpoint), "cinema must call " + endpoint);
}
assert.ok(cinema.includes('"storyspace.token"'), "cinema must reuse the main app sign-in token");
// Cinema has its own account surface now: sign in / register / sign out
// against the real auth API, sharing the main app's storage keys.
for (const endpoint of ["/auth/login", "/auth/register", "/auth/logout"]) {
  assert.ok(cinema.includes(endpoint) || cinema.includes('"/auth/"+'), "cinema must call " + endpoint);
}
assert.ok(cinema.includes('"storyspace.account"'), "cinema must share the main app account record");
assert.ok(cinema.includes('id="accountBtn"'), "cinema header needs an account button");
assert.match(cinema, /Password must be 8/, "register form must mirror the backend password rule");
assert.match(cinema, /Email or password is incorrect/, "login failure must stay generic");
assert.match(cinema, /session expired/i, "expired sessions must be reported, not silently kept");
assert.ok(!/localStorage\.setItem\([^)]*password/i.test(cinema), "cinema must never persist the password");
assert.match(cinema, /Synced with your StorySpace account/, "cinema must report account sync honestly");
assert.match(cinema, /New on StorySpace/, "creator uploads need their own home rail");

const uuid = "123e4567-e89b-12d3-a456-426614174000";
const mapped = CinemaApi.mapPublicVideo({
  id: uuid, title: "Creator Film", description: "A short.", category: "FILM",
  tags: ["dhaka"], durationSeconds: 754, accessTier: "PLUS",
  channelHandle: "jamil", channelDisplayName: "Jamil", createdAt: "2026-12-26T00:00:00Z",
});
assert.equal(mapped.id, "srv:" + uuid);
assert.equal(mapped.g, "Film");
assert.equal(mapped.q, "PLUS");
assert.equal(mapped.d, "13m");
assert.equal(mapped.s, null, "creator uploads must not carry invented ratings");
assert.equal(mapped.cast, "Jamil · @jamil");
assert.equal(CinemaApi.mapPublicVideo({ id: uuid }), null, "untitled DTOs are dropped");
assert.equal(mapped.img, "", "no server thumbnail keeps the gradient poster");
assert.equal(CinemaApi.mapPublicVideo({ id: uuid, title: "T", hasThumbnail: true }).img,
  "/api/discover/videos/" + uuid + "/thumbnail",
  "server-confirmed thumbnail becomes the card image");
assert.equal(CinemaApi.thumbnailUrl({ id: "not-a-uuid", hasThumbnail: true }), "",
  "a malformed id can never become a thumbnail URL");
assert.equal(CinemaApi.thumbnailUrl({ id: uuid, hasThumbnail: "yes" }), "",
  "thumbnail only when the server said true");
assert.match(cinema, /imgUrl\(c\.img\)/, "cards resolve server thumbnails via the API origin");
assert.equal(CinemaApi.categoryLabel("SCI_FI"), "Sci Fi");
assert.equal(CinemaApi.formatDuration(45), "45s");
assert.equal(CinemaApi.formatDuration(3725), "1h 2m");
assert.equal(CinemaApi.formatDuration(null), "—");

const stub = CinemaApi.mapWatchLaterItem({ videoId: uuid, title: "Creator Film", durationSeconds: 754, accessTier: "FREE" });
const merged = CinemaApi.mergeCatalogue([{ id: 101, t: "Demo" }, stub], [mapped]);
assert.equal(merged.length, 2, "server metadata replaces the stub, demo titles stay");
assert.equal(merged[1].g, "Film", "fresher discovery metadata wins over the stub");
assert.deepEqual(CinemaApi.mergeIdLists([101, "srv:" + uuid], ["srv:" + uuid, "srv:other"]),
  ["101", "srv:" + uuid, "srv:other"]);

const cw = CinemaApi.mapContinueWatching({ videoId: uuid, title: "Creator Film", durationSeconds: 1000, positionSeconds: 250, percentWatched: 25 });
assert.deepEqual(cw.progress, { t: 250, p: 25 });
assert.equal(cw.card.id, "srv:" + uuid);
assert.equal(cw.card.img, "", "no thumbnail flag keeps the gradient poster");
assert.equal(CinemaApi.mapContinueWatching({ videoId: uuid, title: "T", hasThumbnail: true }).card.img,
  "/api/discover/videos/" + uuid + "/thumbnail",
  "continue-watching card shows the real thumbnail");
assert.equal(CinemaApi.mapWatchHistory({ videoId: uuid, title: "T", hasThumbnail: true }).card.img,
  "/api/discover/videos/" + uuid + "/thumbnail",
  "watch-history card shows the real thumbnail");
assert.equal(CinemaApi.mapWatchLaterItem({ videoId: uuid, title: "T", hasThumbnail: true }).img,
  "/api/discover/videos/" + uuid + "/thumbnail",
  "playlist/watch-later card shows the real thumbnail");
assert.equal(CinemaApi.thumbnailUrl({ videoId: "junk", hasThumbnail: true }), "",
  "malformed videoId can never become a thumbnail URL");

// Watch history: finished videos stay listed as completed, list is
// newest-first with duplicates/malformed dropped.
const hist = CinemaApi.mapWatchHistoryList([
  { videoId: uuid, title: "Finished Film", durationSeconds: 600, positionSeconds: 595, percentWatched: 99, completed: true, updatedAt: "2026-12-31T10:00:00Z" },
  { videoId: "22222222-2222-4222-8222-222222222222", title: "Partial Film", durationSeconds: 600, positionSeconds: 120, percentWatched: 20, completed: false, updatedAt: "2026-12-31T12:00:00Z" },
  { videoId: uuid, title: "Finished Film", durationSeconds: 600, positionSeconds: 595, percentWatched: 99, completed: true, updatedAt: "2026-12-31T10:00:00Z" },
  { videoId: "", title: "" },
  null,
]);
assert.equal(hist.length, 2, "history duplicates/malformed must drop");
assert.equal(hist[0].card.t, "Partial Film", "history must be newest first");
assert.equal(hist[0].completed, false);
assert.equal(hist[1].completed, true, "finished videos stay in history");
assert.deepEqual(CinemaApi.mapWatchHistoryList("nope"), []);
for (const marker of ["/playback/history?limit=50", 'method:"DELETE"', "data-hr", 'id="histClear"', "srvHist=[]"]) {
  assert.ok(cinema.includes(marker), "cinema watch history needs " + marker);
}

assert.equal(
  CinemaApi.resolveStreamUrl("http://localhost:8080/api", "/api/playback/" + uuid + "/master.m3u8?token=x"),
  "http://localhost:8080/api/playback/" + uuid + "/master.m3u8?token=x");
assert.equal(CinemaApi.resolveStreamUrl("/api", "/api/playback/x/master.m3u8?token=y"),
  "/api/playback/x/master.m3u8?token=y");
assert.equal(CinemaApi.resolveStreamUrl("/api", "https://cdn.example.com/m.m3u8"),
  "https://cdn.example.com/m.m3u8");
assert.equal(CinemaApi.resolveStreamUrl("/api", ""), null);
assert.match(CinemaApi.denialMessage(401), /Sign in/);
assert.match(CinemaApi.denialMessage(403), /PLUS/);
assert.match(CinemaApi.denialMessage(409), /processing/);
assert.ok(CinemaApi.isServerId("srv:" + uuid) && !CinemaApi.isServerId(101));
assert.equal(CinemaApi.serverUuid("srv:" + uuid), uuid);
assert.ok(CinemaApi.hueFor("srv:" + uuid) >= 0 && CinemaApi.hueFor("srv:" + uuid) < 360);

// Cinema player quality selector: Auto + the granted rendition ladder,
// fixed quality loads that rendition playlist with the session token, and
// a quality the session did not grant never becomes a guessed URL.
assert.ok(cinema.includes('id="pQuality"'), "cinema player needs a quality selector");
assert.ok(cinema.includes("CinemaApi.qualityOptions(session)"), "selector must come from the session ladder");
assert.ok(cinema.includes("CinemaApi.playlistUrlFor(apiRoot(),currentSession"), "quality switch must use the session playlist URL");
const session = {
  videoId: uuid, streamToken: "tok en", masterPlaylistUrl: "/api/playback/" + uuid + "/master.m3u8?sig=abc",
  renditions: [
    { qualityLabel: "720p", width: 1280, height: 720, bitrateKbps: 2800 },
    { qualityLabel: "360p", width: 640, height: 360, bitrateKbps: 800 },
    { qualityLabel: "720p", width: 1280, height: 720, bitrateKbps: 2800 },
    { qualityLabel: "", width: 0, height: 0, bitrateKbps: 1 },
  ],
};
assert.deepEqual(CinemaApi.qualityOptions(session), [
  { value: "auto", label: "Auto (adaptive)" },
  { value: "360p", label: "360p · 640×360" },
  { value: "720p", label: "720p · 1280×720" },
]);
assert.deepEqual(CinemaApi.qualityOptions(null), [{ value: "auto", label: "Auto (adaptive)" }]);
assert.equal(CinemaApi.playlistUrlFor("http://localhost:8080/api", session, "auto"),
  "http://localhost:8080/api/playback/" + uuid + "/master.m3u8?sig=abc");
assert.equal(CinemaApi.playlistUrlFor("http://localhost:8080/api/", session, "360p"),
  "http://localhost:8080/api/playback/" + uuid + "/360p/index.m3u8?token=tok%20en");
assert.equal(CinemaApi.playlistUrlFor("http://localhost:8080/api", session, "1080p"), null,
  "ungranted quality must not become a guessed URL");
assert.equal(CinemaApi.playlistUrlFor("", session, "360p"), null);
assert.equal(CinemaApi.playlistUrlFor("http://localhost:8080/api", null, "auto"), null);

// Catalogue series: admin-curated titles merge into cinema, the detail
// sheet lists seasons/episodes from the public episode endpoint, and
// film/episode playback goes through the entitlement-checked grants.
for (const endpoint of ["/catalog", "/episodes", "/playback"]) {
  assert.ok(cinema.includes(endpoint), "cinema must call " + endpoint);
}
assert.match(cinema, /StorySpace Originals & Series/, "catalogue titles need their own home rail");
assert.match(cinema, /id="seasonSelect"/, "series detail needs a season selector");
assert.match(cinema, /Episodes are being prepared/, "empty episode list must be honest");
assert.match(cinema, /PLUS subscription required to watch/, "episode list must state the entitlement");
const series = CinemaApi.mapCatalogTitle({
  id: uuid, name: "Quiet Orbit", synopsis: "A radio astronomer.", genres: ["Sci-Fi", "Drama"],
  moods: ["Curious"], language: "English", releaseYear: 2026, ageRating: "13+",
  format: "SERIES", score: 9.1, posterUrl: "http://insecure.example/p.jpg",
  backdropUrl: "https://cdn.example/b.jpg", featured: true, original: true,
});
assert.equal(series.id, "cat:" + uuid);
assert.equal(series.type, "tv");
assert.equal(series.series, true);
assert.equal(series.g, "Sci-Fi");
assert.equal(series.s, 9.1);
assert.equal(series.q, "PLUS");
assert.equal(series.img, "https://cdn.example/b.jpg", "non-https artwork must be dropped");
assert.match(series.cast, /StorySpace Original/);
const film = CinemaApi.mapCatalogTitle({ id: uuid, name: "Salt & Sky", format: "FILM", genres: [], score: 0 });
assert.equal(film.type, "movie");
assert.equal(film.s, null, "zero catalogue score must not render as a rating");
assert.equal(CinemaApi.mapCatalogTitle({ id: uuid }), null);
assert.ok(CinemaApi.isCatalogId("cat:" + uuid) && !CinemaApi.isCatalogId("srv:" + uuid));
assert.equal(CinemaApi.catalogUuid("cat:" + uuid), uuid);

const seasons = CinemaApi.groupEpisodes([
  { id: "e3", seasonNumber: 2, episodeNumber: 1, name: "Return", runtimeSeconds: 2700, thumbnailUrl: "https://cdn.example/t.jpg" },
  { id: "e2", seasonNumber: 1, episodeNumber: 2, name: "", runtimeSeconds: 1500 },
  { id: "e1", seasonNumber: 1, episodeNumber: 1, name: "Pilot", synopsis: "It begins.", releaseDate: "2026-01-01" },
  { id: "bad", seasonNumber: -1, episodeNumber: 1 },
  { seasonNumber: 1, episodeNumber: 3 },
  null,
]);
assert.deepEqual(seasons.map((s) => s.label), ["Season 1", "Season 2"]);
assert.deepEqual(seasons[0].episodes.map((e) => e.id), ["e1", "e2"], "episodes sort within a season");
assert.equal(seasons[0].episodes[1].name, "Episode 2", "unnamed episodes get a numbered label");
assert.equal(seasons[1].episodes[0].runtimeLabel, "45m");
assert.equal(CinemaApi.seasonsLabel(seasons), "2 Seasons · 3 Episodes");
assert.equal(CinemaApi.seasonsLabel([]), "");
assert.deepEqual(CinemaApi.groupEpisodes(null), []);
assert.match(CinemaApi.grantDenialMessage(403, "whatever"), /PLUS subscription/);
assert.equal(CinemaApi.grantDenialMessage(503, "Episode media is not configured."),
  "Episode media is not configured.", "server 503 detail must reach the viewer");

// Next-episode autoplay: queue crosses season boundaries, ends honestly,
// and the player wires Up Next + Next Episode through the same grant path.
assert.equal(CinemaApi.episodeLabel(seasons[0].episodes[0]), "S1 E1");
assert.equal(CinemaApi.episodeLabel({ season: 0, number: 2 }), "Special E2");
assert.equal(CinemaApi.nextEpisode(seasons, "e1").id, "e2");
assert.equal(CinemaApi.nextEpisode(seasons, "e2").id, "e3", "next episode must cross the season boundary");
assert.equal(CinemaApi.nextEpisode(seasons, "e3"), null, "series end must not invent a next episode");
assert.equal(CinemaApi.nextEpisode(seasons, "missing"), null);
assert.equal(CinemaApi.nextEpisode(null, "e1"), null);
for (const marker of ["UP NEXT", "Next Episode", "YOU'RE ALL CAUGHT UP", "showUpNext", "ep:"]) {
  assert.ok(cinema.includes(marker), "cinema autoplay missing " + marker);
}

// Episode progress sync: server resume moves local forward, completed restarts.
assert.equal(CinemaApi.episodeResume(120, null), 120);
assert.equal(CinemaApi.episodeResume(120, { resumePositionSeconds: 600, completed: false }), 600,
  "watching on another device must move resume forward");
assert.equal(CinemaApi.episodeResume(600, { resumePositionSeconds: 120, completed: false }), 600,
  "stale server progress must not rewind local resume");
assert.equal(CinemaApi.episodeResume(1400, { resumePositionSeconds: 0, completed: true }), 0,
  "a completed episode restarts instead of resuming at the credits");
for (const marker of ["/progress", "flushEpisodeProgress", "episodeResume"]) {
  assert.ok(cinema.includes(marker), "cinema episode progress sync missing " + marker);
}

// Episode shelf on Cinema home: account-synced unfinished episodes with
// S/E label, progress and time left; click resumes through the grant path.
const epUuid = "223e4567-e89b-12d3-a456-426614174001";
const shelf = CinemaApi.mapEpisodeShelf([
  { episodeId: epUuid, titleId: uuid, titleName: "Quiet Orbit", seasonNumber: 1,
    episodeNumber: 2, episodeName: "Signal Lost", positionSeconds: 900,
    durationSeconds: 2700, percentWatched: 33.3, updatedAt: "2026-12-30T10:00:00Z" },
  { episodeId: epUuid, titleId: uuid, titleName: "Quiet Orbit", seasonNumber: 1,
    episodeNumber: 2, episodeName: "Signal Lost", positionSeconds: 950,
    durationSeconds: 2700, percentWatched: 35, updatedAt: "2026-12-30T11:00:00Z" },
  { episodeId: "barely", titleId: uuid, titleName: "Quiet Orbit", seasonNumber: 1,
    episodeNumber: 3, positionSeconds: 3, durationSeconds: 2700, percentWatched: 0 },
  { episodeId: "done", titleId: uuid, titleName: "Quiet Orbit", seasonNumber: 1,
    episodeNumber: 4, positionSeconds: 2650, durationSeconds: 2700, percentWatched: 98 },
  { episodeId: "bad", seasonNumber: 1, episodeNumber: 1, positionSeconds: 100 },
  null,
]);
assert.equal(shelf.length, 1, "shelf drops duplicates, barely-started, finished and malformed rows");
assert.equal(shelf[0].cardId, "cat:" + uuid);
assert.equal(shelf[0].label, "S1 E2");
assert.equal(shelf[0].percent, 33);
assert.equal(shelf[0].timeLeftLabel, "30m left");
assert.deepEqual(CinemaApi.mapEpisodeShelf(null), []);
assert.equal(CinemaApi.mapEpisodeContinueWatching(
  { episodeId: "x", titleId: uuid, titleName: "T", seasonNumber: 0, episodeNumber: 1,
    positionSeconds: 600, durationSeconds: null, percentWatched: 0 }).label, "Special E1");
for (const marker of ["/episodes/continue-watching", "Continue Watching · Episodes",
    "data-episode-shelf", "resumeEpisode", "mapEpisodeShelf"]) {
  assert.ok(cinema.includes(marker), "cinema episode shelf missing " + marker);
}

// Playback QoE reporting: measured startup/rebuffer/error/quality events
// for signed-in server playback only, clamped to the server's ranges.
const qoeCtx = { contentType: "VIDEO", contentId: uuid };
assert.deepEqual(CinemaApi.qoePayload(qoeCtx, "STARTUP", { startupMs: 1234.6, positionSeconds: 0 }),
  { contentType: "VIDEO", contentId: uuid, eventType: "STARTUP", startupMs: 1235, positionSeconds: 0 });
assert.equal(CinemaApi.qoePayload(qoeCtx, "STARTUP", { startupMs: 999999 }).startupMs, 120000,
  "startup clamps to the server maximum");
assert.equal(CinemaApi.qoePayload(qoeCtx, "REBUFFER", { rebufferMs: 0 }).rebufferMs, 1);
assert.equal(CinemaApi.qoePayload(qoeCtx, "ERROR", { errorCode: "media err:2" }).errorCode,
  "MEDIA_ERR_2", "error codes sanitize to the server pattern");
assert.equal(CinemaApi.qoePayload(qoeCtx, "QUALITY_SWITCH", { quality: "720p" }).quality, "720p");
assert.equal(CinemaApi.qoePayload(qoeCtx, "QUALITY_SWITCH", { quality: "bad quality!" }), null);
assert.equal(CinemaApi.qoePayload(qoeCtx, "STARTUP", {}), null,
  "an unmeasured startup is never reported");
assert.equal(CinemaApi.qoePayload({ contentType: "DEMO", contentId: "x" }, "STARTUP", { startupMs: 1 }), null);
assert.equal(CinemaApi.qoePayload(null, "STARTUP", { startupMs: 1 }), null);
for (const marker of ["/qoe/events", "startQoe", "reportQoe", "qoePayload"]) {
  assert.ok(cinema.includes(marker), "cinema QoE reporting missing " + marker);
}

// Share cards: creator uploads share their /share/videos/{id} OG page;
// demo/catalogue titles never invent a share link.
assert.equal(CinemaApi.shareUrl("https://story.example/", { serverId: uuid }),
  "https://story.example/share/videos/" + uuid);
assert.equal(CinemaApi.shareUrl("https://story.example", { id: "srv:" + uuid }),
  "https://story.example/share/videos/" + uuid);
assert.equal(CinemaApi.shareUrl("https://story.example", { id: 7 }), "");
assert.equal(CinemaApi.shareUrl("https://story.example", { id: "cat:" + uuid }), "");
assert.equal(CinemaApi.shareUrl("javascript:alert(1)", { serverId: uuid }), "");
assert.equal(CinemaApi.shareUrl("https://story.example/path", { serverId: uuid }), "");
assert.ok(cinema.includes("shareUrl(location.origin,c)"), "cinema share button must use the share-card URL");

// Account recovery: forgot-password request + verification resend,
// honest when email is not connected yet (backend answers 503).
for (const marker of ["/auth/password-reset/request", "/auth/verify-email/request",
    "Forgot password?", "Resend verification email", "resetRequestMessage",
    "verifyRequestMessage", 'src="account-action.js"']) {
  assert.ok(cinema.includes(marker), "cinema account recovery missing " + marker);
}
assert.ok(sw.includes("./verify-email.html") && sw.includes("./reset-password.html"),
  "account-action pages must be in the offline shell");
assert.ok(sw.includes("ignoreSearch"), "offline account-action links must match their precached page");

// Engagement: measured counts only, toggle reactions, visible comments,
// own-comment detection, relative time, server comment-length rule.
assert.deepEqual(CinemaApi.mapEngagementSummary(
  { likeCount: 12.9, dislikeCount: -3, commentCount: "4", myReaction: "LIKE" }),
  { likeCount: 12, dislikeCount: 0, commentCount: 4, myReaction: "LIKE", canModerate: false });
assert.equal(CinemaApi.mapEngagementSummary({ canModerate: true }).canModerate, true);
assert.equal(CinemaApi.mapEngagementSummary({ canModerate: "yes" }).canModerate, false);
assert.equal(CinemaApi.mapEngagementSummary(
  { likeCount: 0, dislikeCount: 0, commentCount: 0, myReaction: "MEH" }).myReaction, null);
assert.equal(CinemaApi.mapEngagementSummary(null), null);
assert.deepEqual(CinemaApi.reactionAction(null, "LIKE"), { method: "PUT", reaction: "LIKE" });
assert.deepEqual(CinemaApi.reactionAction("LIKE", "LIKE"), { method: "DELETE", reaction: null });
assert.deepEqual(CinemaApi.reactionAction("LIKE", "DISLIKE"), { method: "PUT", reaction: "DISLIKE" });
assert.equal(CinemaApi.reactionAction(null, "STAR"), null);
const commentDto = { id: uuid, authorId: "me", authorName: "Jamil", body: "  Nice!  ",
  status: "VISIBLE", createdAt: "2026-12-31T10:00:00Z" };
assert.deepEqual(CinemaApi.mapComment(commentDto, "me"),
  { id: uuid, authorName: "Jamil", body: "Nice!", createdAt: "2026-12-31T10:00:00Z", mine: true,
    parentId: null, replyCount: 0, pinned: false });
assert.equal(CinemaApi.mapComment({ ...commentDto, pinned: true }, "me").pinned, true);
assert.equal(CinemaApi.mapComment({ ...commentDto, pinned: true, parentId: uuid }, "me").pinned, false,
  "replies are never pinned");
const replyDto = { ...commentDto, parentId: uuid, replyCount: 3.9 };
assert.equal(CinemaApi.mapComment(replyDto, "me").parentId, uuid);
assert.equal(CinemaApi.mapComment(replyDto, "me").replyCount, 3);
assert.equal(CinemaApi.mapComment({ ...commentDto, parentId: "junk", replyCount: -2 }, "me").parentId, null);
assert.equal(CinemaApi.mapComment({ ...commentDto, parentId: "junk", replyCount: -2 }, "me").replyCount, 0);
assert.equal(CinemaApi.mapComment({ ...commentDto, status: "HIDDEN" }, "me"), null,
  "hidden comments never render");
assert.equal(CinemaApi.mapComment({ ...commentDto, id: "x" }, "me"), null);
assert.equal(CinemaApi.mapComment({ ...commentDto, body: "   " }, "me"), null);
assert.equal(CinemaApi.mapComment(commentDto, "someone-else").mine, false);
const t0 = Date.parse("2026-12-31T10:00:00Z");
assert.equal(CinemaApi.commentTimeLabel("2026-12-31T10:00:00Z", t0 + 30000), "just now");
assert.equal(CinemaApi.commentTimeLabel("2026-12-31T10:00:00Z", t0 + 5 * 60000), "5m ago");
assert.equal(CinemaApi.commentTimeLabel("2026-12-31T10:00:00Z", t0 + 3 * 3600000), "3h ago");
assert.equal(CinemaApi.commentTimeLabel("2026-12-31T10:00:00Z", t0 + 2 * 86400000), "2d ago");
assert.equal(CinemaApi.commentTimeLabel("junk", t0), "");
assert.equal(CinemaApi.validateCommentBody("  hello  "), "hello");
assert.equal(CinemaApi.validateCommentBody("   "), null);
assert.equal(CinemaApi.validateCommentBody("x".repeat(1001)), null);
assert.ok(!cinema.includes("<redacted>"), "no placeholder text in cinema");
for (const marker of ["loadEngagement", "cinema-engagement.js"]) {
  assert.ok(cinema.includes(marker), "cinema engagement wiring missing " + marker);
}
const engagementModule = read("cinema-engagement.js");
for (const marker of ["/engagement", "/reaction", "/comments",
    "mapEngagementSummary", "data-del-comment", "data-report-comment",
    "data-reply-to", "data-toggle-replies", "data-post-reply", "/replies?page=", "data-pin-comment", "/pin", "Pinned by creator"]) {
  assert.ok(engagementModule.includes(marker),
    "cinema-engagement module missing " + marker);
}
assert.ok(sw.includes('"./cinema-engagement.js"'),
  "SW shell must cache the lazy engagement module");


// Recommendations: personalized shelves keep server order/reasons, cold
// start stays honest, duplicates/empty/malformed shelves drop.
const recVideo = (id, title) => ({ id, title, category: "MUSIC",
  durationSeconds: 300, accessTier: "FREE", channelDisplayName: "Chan",
  channelHandle: "chan", tags: [], createdAt: "2026-12-31T00:00:00Z" });
const rec = CinemaApi.mapRecommendationShelves({ personalized: true, shelves: [
  { key: "for-you", title: "For you", items: [
    { video: recVideo(uuid, "Alpha"), score: 9, reasons: ["Because you watch Music", "  "] },
    { video: recVideo(uuid, "Alpha dup"), score: 8, reasons: [] },
    { video: null, score: 1, reasons: [] } ] },
  { key: "empty", title: "Empty", items: [] },
  { key: "junk", title: "  ", items: [{ video: recVideo(uuid, "X") }] },
] });
assert.equal(rec.personalized, true);
assert.equal(rec.shelves.length, 1);
assert.equal(rec.shelves[0].items.length, 1, "duplicate video in a shelf drops");
assert.equal(rec.shelves[0].items[0].id, "srv:" + uuid);
assert.equal(rec.shelves[0].items[0].why, "Because you watch Music");
assert.equal(rec.shelves[0].items[0].s, null, "no invented rating on recommendations");
assert.deepEqual(CinemaApi.mapRecommendationShelves(null),
  { personalized: false, shelves: [] });
assert.equal(CinemaApi.mapRecommendationShelves(
  { personalized: "yes", shelves: [] }).personalized, false,
  "cold start is never dressed up as personalized");
for (const marker of ["/recommendations?limit=12", "mapRecommendationShelves",
    "recommendationRows", "recommendationShelves=[]"]) {
  assert.ok(cinema.includes(marker), "cinema recommendations missing " + marker);
}

// Related: server order/reasons kept, seed + duplicates + malformed
// dropped, no invented rating, wiring present.
const uuid2 = "223e4567-e89b-12d3-a456-426614174001";
const related = CinemaApi.mapRelatedVideos([
  { video: recVideo(uuid, "Seed itself"), reasons: ["Same channel"] },
  { video: recVideo(uuid2, "Beta"), reasons: ["Same category: Music", ""] },
  { video: recVideo(uuid2, "Beta dup"), reasons: [] },
  { video: null, reasons: [] },
], uuid);
assert.equal(related.length, 1, "seed, duplicate and malformed related rows drop");
assert.equal(related[0].id, "srv:" + uuid2);
assert.equal(related[0].why, "Same category: Music");
assert.equal(related[0].s, null, "no invented rating on related cards");
assert.deepEqual(CinemaApi.mapRelatedVideos(null, uuid), []);
assert.deepEqual(CinemaApi.mapRelatedVideos("junk", uuid), []);
for (const marker of ["/related?limit=12", "mapRelatedVideos", "loadRelated",
    'id="relatedGrid"', "No related creator uploads yet"]) {
  assert.ok(cinema.includes(marker), "cinema related missing " + marker);
}

// Channel page: header mapping keeps measured counts + server viewer
// state only, malformed handles refused, videos dedupe with no ratings.
const channel = CinemaApi.mapChannelPage({ handle: "Dhaka-Films",
  displayName: "Dhaka Films", bio: "Metro stories", subscriberCount: 12,
  subscribed: true, ownChannel: false, createdAt: "2026-12-26T00:00:00Z" });
assert.equal(channel.handle, "dhaka-films");
assert.equal(channel.subscribed, true);
assert.equal(channel.ownChannel, false);
assert.equal(channel.joinedYear, 2026);
assert.equal(channel.avatarUrl, null, "no avatar advertised, no avatar shown");
assert.equal(CinemaApi.mapChannelPage({ handle: "dhaka-films",
  avatarUrl: "/api/channels/dhaka-films/avatar" }).avatarUrl,
  "/api/channels/dhaka-films/avatar");
assert.equal(CinemaApi.mapChannelPage({ handle: "dhaka-films",
  avatarUrl: "https://evil.example/x.png" }).avatarUrl, null,
  "external avatar URLs are never trusted");
assert.equal(CinemaApi.mapChannelPage({ handle: "dhaka-films",
  avatarUrl: "/api/channels/other-chan/avatar" }).avatarUrl, null,
  "another channel's avatar path is refused");
assert.equal(CinemaApi.mapChannelPage({ handle: "bad handle!" }), null);
assert.equal(CinemaApi.mapChannelPage(null), null);
assert.equal(CinemaApi.mapChannelPage({ handle: "ok-handle",
  subscriberCount: -5, subscribed: "yes" }).subscriberCount, 0);
assert.equal(CinemaApi.mapChannelPage({ handle: "ok-handle",
  subscribed: "yes" }).subscribed, false,
  "subscribed is true only when the server said so");
assert.equal(CinemaApi.subscriberLabel(1), "1 subscriber");
assert.equal(CinemaApi.subscriberLabel(0), "0 subscribers");
const channelVideos = CinemaApi.mapChannelVideos([
  { id: uuid, title: "Alpha", durationSeconds: 300, accessTier: "PLUS",
    createdAt: "2026-12-31T00:00:00Z" },
  { id: uuid, title: "Alpha dup" },
  { id: uuid2, title: "  " },
  null,
], channel);
assert.equal(channelVideos.length, 1, "duplicate/malformed channel videos drop");
assert.equal(channelVideos[0].channelHandle, "dhaka-films");
assert.equal(channelVideos[0].s, null, "no invented rating on channel videos");
assert.equal(channelVideos[0].q, "PLUS");
assert.deepEqual(CinemaApi.mapChannelVideos("junk", channel), []);
for (const marker of ["/channels/", "/subscribe", "openChannel",
    "mapChannelPage", "mapChannelVideos", 'id="channelBtn"',
    'id="subscribeBtn"', "This is your channel", "/channels/mine/avatar",
    'id="avatarFile"', "chan-ava"]) {
  assert.ok(cinema.includes(marker), "cinema channel page missing " + marker);
}

// Creator Up Next: first unplayed related card wins, chain prevents
// loops, non-server rows never autoplay, wiring present.
const upNextItems = [
  { id: "srv:" + uuid, serverId: uuid, server: true, t: "Played" },
  { id: "demo-1", server: false, t: "Demo" },
  { id: "srv:" + uuid2, serverId: uuid2, server: true, t: "Next" },
];
assert.equal(CinemaApi.pickUpNext(upNextItems, [uuid]).t, "Next",
  "already-played related video is skipped");
assert.equal(CinemaApi.pickUpNext(upNextItems, ["srv:" + uuid, uuid2]), null,
  "exhausted chain invents no next video");
assert.equal(CinemaApi.pickUpNext(null, []), null);
assert.equal(CinemaApi.pickUpNext([{ id: "srv:x", serverId: "y", server: true }], []), null,
  "mismatched card id never autoplays");
for (const marker of ["showCreatorUpNext", "loadCreatorNext", "pickUpNext",
    "viaAutoplay", "creatorChain", "No more related creator uploads"]) {
  assert.ok(cinema.includes(marker), "cinema creator up-next missing " + marker);
}


// Playlists: rows mapped honestly (watch-later flagged, visibility
// fail-closed to private), items in position order, membership check,
// picker/section wiring present.
const playlistRows = CinemaApi.mapPlaylists([
  { id: "pl-1", name: " Weekend ", visibility: "PUBLIC", watchLater: false, itemCount: 3 },
  { id: "pl-1", name: "Dup" },
  { id: "pl-2", name: "Watch later", visibility: "PRIVATE", watchLater: true, itemCount: 5 },
  { id: "pl-3", name: "Odd", visibility: "FRIENDS", itemCount: -2 },
  { id: "", name: "No id" }, null,
]);
assert.equal(playlistRows.length, 3, "duplicate/malformed playlists drop");
assert.equal(playlistRows[0].name, "Weekend");
assert.equal(playlistRows[0].visibility, "PUBLIC");
assert.equal(playlistRows[1].watchLater, true, "watch-later flagged, stays My List");
assert.equal(playlistRows[2].visibility, "PRIVATE", "unknown visibility fails closed");
assert.equal(playlistRows[2].itemCount, 0);
assert.deepEqual(CinemaApi.mapPlaylists("junk"), []);
const playlistDetail = { items: [
  { videoId: uuid2, title: "Second", position: 2, accessTier: "FREE" },
  { videoId: uuid, title: "First", position: 1, accessTier: "PLUS" },
  { videoId: uuid, title: "First dup", position: 3 },
  { videoId: "x", title: "  ", position: 4 },
]};
const playlistItems = CinemaApi.mapPlaylistItems(playlistDetail);
assert.deepEqual(playlistItems.map(x => x.t), ["First", "Second"],
  "playlist items keep position order, duplicates drop");
assert.equal(playlistItems[0].s, null, "no invented rating on playlist items");
assert.equal(CinemaApi.playlistContains(playlistDetail, uuid), true);
assert.equal(CinemaApi.playlistContains(playlistDetail, "nope"), false);
assert.equal(CinemaApi.playlistContains(null, uuid), false);
for (const marker of ["openPlaylistPicker", "loadPlaylists",
    'id="savePlaylistBtn"', 'id="plSection"', "Your Playlists",
    "cinema-playlists.js"]) {
  assert.ok(cinema.includes(marker), "cinema playlists missing " + marker);
}
const playlistsModule = read("cinema-playlists.js");
for (const marker of ["openPlaylistPicker", "openPlaylist", "/playlists/mine",
    "Save to playlist", "mapPlaylists", "playlistContains", 'id="plList"']) {
  assert.ok(playlistsModule.includes(marker),
    "cinema-playlists module missing " + marker);
}

// Notifications inbox: mapping keeps only well-formed rows and the
// server unread count, bell wiring + lazy module + SW cache present.
const nt = require("./cinema-notifications.js");
const inbox = nt.mapInbox({ unreadCount: 2, items: [
  { id: "n1", type: "VIDEO_LIKE", title: "New like on your video",
    message: "A liked \"X\".", resourceType: "VIDEO", resourceId: uuid,
    read: false, createdAt: "2027-01-01T00:00:00Z" },
  { id: "n2", type: "NEW_UPLOAD", title: "  ", read: false },
  null,
  { id: "n3", type: "VIDEO_COMMENT", title: "New comment", read: true },
]});
assert.deepEqual(inbox.rows.map(r => r.id), ["n1", "n3"],
  "malformed notification rows drop, server order kept");
assert.equal(inbox.unread, 2, "server unread count kept");
assert.equal(inbox.rows[0].resourceId, uuid);
assert.deepEqual(nt.mapInbox(null), { rows: [], unread: 0 });
assert.equal(nt.mapInbox({ unreadCount: -5, items: [] }).unread, 0);
assert.equal(nt.relativeTime(new Date(Date.now() - 5 * 60000).toISOString()), "5m ago");
assert.equal(nt.relativeTime("junk"), "");
for (const marker of ['id="bellBtn"', 'id="bellBadge"', "ensureNotifications",
    "refreshBell", "cinema-notifications.js"]) {
  assert.ok(cinema.includes(marker), "cinema notifications missing " + marker);
}
const ntModule = read("cinema-notifications.js");
for (const marker of ["/notifications", "/notifications/read-all",
    "/discover/videos/", "Mark all read", "mapInbox"]) {
  assert.ok(ntModule.includes(marker),
    "cinema-notifications module missing " + marker);
}
assert.ok(sw.includes('"./cinema-notifications.js"'),
  "SW shell must cache the lazy notifications module");

// Discovery browse: category chips keep measured server counts (busiest
// first, duplicates/invalid drop), pages keep server totals, wiring and
// lazy module present.
const discCats = CinemaApi.mapDiscoveryCategories([
  { category: "MUSIC", videoCount: 3 },
  { category: "gaming", videoCount: 9 },
  { category: "MUSIC", videoCount: 99 },
  { category: "bad cat!", videoCount: 5 },
  { category: "NEWS", videoCount: -1 },
  null,
]);
assert.deepEqual(discCats.map(c => c.category), ["GAMING", "MUSIC", "NEWS"],
  "categories busiest-first, duplicate/invalid drop");
assert.equal(discCats[0].label, "Gaming");
assert.equal(discCats[0].count, 9, "measured count kept, never invented");
assert.equal(discCats[2].count, 0, "negative count clamps to zero");
assert.deepEqual(CinemaApi.mapDiscoveryCategories("junk"), []);
const discPage = CinemaApi.mapDiscoveryPage({ page: 1, totalItems: 30, totalPages: 2, items: [
  { id: uuid, title: "Metro Beats", category: "MUSIC", accessTier: "FREE" },
  { id: uuid, title: "Dup" },
  { id: uuid2, title: "  " },
]});
assert.equal(discPage.items.length, 1, "duplicate/malformed discovery rows drop");
assert.equal(discPage.page, 1);
assert.equal(discPage.totalItems, 30, "server total kept for honest showing-count");
assert.equal(discPage.totalPages, 2);
assert.equal(discPage.items[0].s, null, "no invented rating on discovery cards");
assert.deepEqual(CinemaApi.mapDiscoveryPage(null),
  { items: [], page: 0, totalItems: 0, totalPages: 0 });
const discTags = require("./cinema-discovery.js").mapDiscoveryTags([
  { tag: "Java", videoCount: 2 },
  { tag: "spring boot", videoCount: 5 },
  { tag: "java", videoCount: 99 },
  { tag: "bad tag!", videoCount: 7 },
  { tag: "x", videoCount: 7 },
  { tag: "quiet", videoCount: -3 },
  null,
]);
assert.deepEqual(discTags.map(t => t.tag), ["spring-boot", "java", "quiet"],
  "tags busiest-first, normalized, duplicate/invalid drop");
assert.equal(discTags[0].label, "#spring-boot");
assert.equal(discTags[0].count, 5, "measured tag count kept, never invented");
assert.equal(discTags[2].count, 0, "negative tag count clamps to zero");
assert.deepEqual(require("./cinema-discovery.js").mapDiscoveryTags("junk"), []);
for (const marker of ["loadDiscovery", 'id="discSection"',
    "Browse Creator Uploads", "cinema-discovery.js"]) {
  assert.ok(cinema.includes(marker), "cinema discovery missing " + marker);
}
const discoveryModule = read("cinema-discovery.js");
for (const marker of ["/discover/categories", "/discover/tags?limit=30",
    "mapDiscoveryCategories", "mapDiscoveryTags", "mapDiscoveryPage",
    'id="discChips"', 'id="discTags"', "Popular Tags", "selectTag",
    'id="discMore"', "No creator uploads are published yet"]) {
  assert.ok(discoveryModule.includes(marker),
    "cinema-discovery module missing " + marker);
}
assert.ok(sw.includes('"./cinema-discovery.js"'),
  "service worker shell must cache the discovery module");

// Player controls: speed ladder clamps, seek/volume clamp, key map exact,
// lazy wiring + SW cache present, shortcuts guarded while typing.
const cp = require("./cinema-player.js");
assert.deepEqual(cp.SPEEDS, [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);
assert.equal(cp.validSpeed("1.5"), 1.5);
assert.equal(cp.validSpeed(3), 1, "unlisted speed falls back to normal");
assert.equal(cp.validSpeed("junk"), 1);
assert.equal(cp.stepSpeed(1, 1), 1.25);
assert.equal(cp.stepSpeed(2, 1), 2, "speed clamps at the top");
assert.equal(cp.stepSpeed(0.5, -1), 0.5, "speed clamps at the bottom");
assert.equal(cp.speedLabel(1), "Normal");
assert.equal(cp.speedLabel(1.75), "1.75\u00d7");
assert.equal(cp.seekTarget(50, 10, 55), 55, "seek clamps to duration");
assert.equal(cp.seekTarget(5, -10, 55), 0, "seek floors at zero");
assert.equal(cp.seekTarget(5, 10, NaN), 15, "live duration only floors");
assert.equal(cp.volumeTarget(0.95, 0.1), 1);
assert.equal(cp.volumeTarget(0.05, -0.1), 0);
assert.equal(cp.keyAction(" "), "toggle-play");
assert.equal(cp.keyAction("k"), "toggle-play");
assert.equal(cp.keyAction("ArrowLeft"), "seek-back");
assert.equal(cp.keyAction("l"), "seek-forward");
assert.equal(cp.keyAction("ArrowUp"), "volume-up");
assert.equal(cp.keyAction("m"), "toggle-mute");
assert.equal(cp.keyAction("f"), "toggle-fullscreen");
assert.equal(cp.keyAction(">"), "speed-up");
assert.equal(cp.keyAction(","), "speed-down");
assert.equal(cp.keyAction("5"), "seek-percent:5");
assert.equal(cp.keyAction("Escape"), null, "Escape stays with the shell handler");
assert.equal(cp.keyAction("c"), "toggle-captions");
assert.deepEqual(cp.mapCaptions([
  { language: "EN", label: "English" }, { language: "bn", label: "" },
  { language: "en", label: "dupe" }, { language: "bad!", label: "x" },
  null, { label: "no lang" }]),
  [{ language: "en", label: "English" }, { language: "bn", label: "BN" }],
  "caption list sanitizes, dedupes and labels");
assert.deepEqual(cp.mapCaptions("junk"), []);
assert.equal(cp.captionChoice(cp.mapCaptions([{ language: "bn" }]), "bn"), "bn",
  "remembered caption language is restored");
assert.equal(cp.captionChoice(cp.mapCaptions([{ language: "bn" }]), "en"), "off",
  "an unchosen language never auto-shows");
assert.equal(cp.keyAction("x"), null);
assert.equal(cp.keyAction(""), null);
for (const marker of ["ensurePlayerKeys", "cinema-player.js",
    "loadCaptions(c.serverId)", "clearCaptions()"]) {
  assert.ok(cinema.includes(marker), "cinema player wiring missing " + marker);
}
const playerModule = read("cinema-player.js");
for (const marker of ['id = "pSpeed"', "ss_speed", "isContentEditable",
    "ctrlKey", "loadedmetadata", "aria-live", 'id = "pCaptions"',
    "ss_caption_lang", "loadCaptions", "clearCaptions", "createObjectURL"]) {
  assert.ok(playerModule.includes(marker),
    "cinema-player module missing " + marker);
}
assert.ok(sw.includes('"./cinema-player.js"'),
  "SW shell must cache the lazy player module");

// Channels you follow: mapping keeps server order, drops malformed/dupe
// handles, clamps counts, trusts only the channel's own avatar path;
// lazy wiring + SW cache + guest/empty/error copy present.
const subs = require("./cinema-subscriptions.js");
const mappedSubs = subs.mapSubscribedChannels([
  { handle: "Dhaka-Films", displayName: "Dhaka Films", bio: "Metro",
    subscriberCount: 12, publicVideoCount: 3,
    latestVideo: { id: "v1", title: "Newest", createdAt: "2027-01-01T00:00:00Z" },
    avatarUrl: "/api/channels/dhaka-films/avatar",
    subscribedAt: "2026-12-01T00:00:00Z" },
  { handle: "quiet-chan", displayName: "", subscriberCount: -4,
    publicVideoCount: "junk", latestVideo: null,
    avatarUrl: "https://evil.example/x.png" },
  { handle: "dhaka-films", displayName: "Dupe" },
  { handle: "bad handle!" }, null, { displayName: "No handle" },
]);
assert.equal(mappedSubs.length, 2, "malformed/dupe subscription rows drop");
assert.equal(mappedSubs[0].handle, "dhaka-films");
assert.equal(mappedSubs[0].latestVideo.title, "Newest");
assert.equal(mappedSubs[0].avatarUrl, "/api/channels/dhaka-films/avatar");
assert.equal(mappedSubs[1].displayName, "@quiet-chan");
assert.equal(mappedSubs[1].subscriberCount, 0, "counts clamp at zero");
assert.equal(mappedSubs[1].publicVideoCount, 0);
assert.equal(mappedSubs[1].latestVideo, null);
assert.equal(mappedSubs[1].avatarUrl, null, "external avatar URLs refused");
assert.deepEqual(subs.mapSubscribedChannels("junk"), []);
assert.equal(subs.videoCountLabel(1), "1 video");
assert.equal(subs.videoCountLabel(2), "2 videos");
assert.equal(subs.videoCountLabel(-1), "0 videos");
for (const marker of ["ensureSubscriptions", "cinema-subscriptions.js",
    "loadSubscriptions()", "clearSubscriptions()", 'id="subSection"',
    "Channels You Follow"]) {
  assert.ok(cinema.includes(marker), "cinema subscriptions wiring missing " + marker);
}
const subsModule = read("cinema-subscriptions.js");
for (const marker of ["/channels/mine/subscriptions", "data-sub-open",
    "data-sub-unsub", "Unsubscribe", "openChannel(b.dataset.subOpen)",
    "You don't follow any channels yet", "Sign in to see the channels you follow",
    "could not be loaded right now", "Could not unsubscribe"]) {
  assert.ok(subsModule.includes(marker),
    "cinema-subscriptions module missing " + marker);
}
assert.ok(sw.includes('"./cinema-subscriptions.js"'),
  "SW shell must cache the lazy subscriptions module");

console.log("cinema-smoke: ok (" + entries.length + " cinema titles, " + demoCount + " app demos, backend sync wired)");
