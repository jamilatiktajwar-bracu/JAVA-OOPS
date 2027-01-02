"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = fs.readFileSync(path.join(root, "creator-upload.js"), "utf8");
const css = fs.readFileSync(path.join(root, "creator-upload.css"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const upload = require(path.join(root, "creator-upload.js"));

// Pure helpers mirror the server contract (chunk bounds, part math, resume)
assert.equal(upload.contentTypeFor({ name: "a.mp4", type: "video/mp4" }), "video/mp4");
assert.equal(upload.contentTypeFor({ name: "a.mkv", type: "" }), "video/x-matroska",
  "browsers that report no type for .mkv must still upload");
assert.equal(upload.contentTypeFor({ name: "a.mov", type: "application/octet-stream" }), "video/quicktime");
assert.equal(upload.contentTypeFor({ name: "a.avi", type: "video/x-msvideo" }), null,
  "unsupported containers must be rejected before any request");
assert.equal(upload.clampChunk(1), upload.MIN_CHUNK);
assert.equal(upload.clampChunk(999 * 1024 * 1024), upload.MAX_CHUNK);
assert.equal(upload.clampChunk("junk"), upload.DEFAULT_CHUNK);
assert.equal(upload.partCount(10 * 1024 * 1024, 4 * 1024 * 1024), 3);
assert.equal(upload.partCount(0, upload.DEFAULT_CHUNK), 0);
assert.deepEqual(upload.missingParts(5, [1, 3, 3, 99, "x"]), [2, 4, 5],
  "resume must send only parts the server lacks");
assert.deepEqual(upload.missingParts(2, [1, 2]), []);
assert.deepEqual(upload.partRange(3, 10 * 1024 * 1024, 4 * 1024 * 1024),
  { start: 8 * 1024 * 1024, end: 10 * 1024 * 1024 }, "last part is the short remainder");
assert.equal(upload.progressPercent(50, 200), 25);
assert.equal(upload.progressPercent(500, 200), 100);
assert.equal(upload.formatBytes(1536), "1.5 KB");
const saved = { videoId: "v1", sessionId: "s1", fileName: "a.mp4", totalBytes: 100, contentType: "video/mp4" };
assert.equal(upload.matchesSaved(saved, { name: "a.mp4", size: 100, type: "video/mp4" }), true);
assert.equal(upload.matchesSaved(saved, { name: "a.mp4", size: 101, type: "video/mp4" }), false,
  "a different file must never resume into a saved session");
assert.match(upload.errorMessage(503, null), /storage is not connected/i,
  "fail-closed storage must read honestly, not as a generic failure");
assert.equal(upload.validCaptionLanguage(" EN "), "en");
assert.equal(upload.validCaptionLanguage("pt-BR"), "pt-br");
assert.equal(upload.validCaptionLanguage("english!"), null);
assert.equal(upload.validCaptionLanguage(""), null);
assert.match(js, /Add captions \(\.vtt\)/, "library rows must offer caption upload");
assert.match(js, /\/captions\/" \+ encodeURIComponent\(language\)/,
  "caption upload must PUT to the captions route");
assert.equal(upload.errorMessage(400, { error: "Part 2 must be exactly 10 bytes." }),
  "Part 2 must be exactly 10 bytes.", "server detail must surface verbatim");

// Markup + wiring: reachable from the profile menu for any signed-in creator
for (const id of ["creatorUploadAction", "creatorUploadBackdrop", "creatorUploadClose",
  "creatorUploadTitle", "creatorUploadDescription", "creatorUploadCategory",
  "creatorUploadVisibility", "creatorUploadTags", "creatorUploadFile",
  "creatorUploadStart", "creatorUploadPause", "creatorUploadAbort",
  "creatorUploadProgress", "creatorUploadProgressFill", "creatorUploadStatus",
  "creatorUploadResumeHint", "creatorUploadMine", "creatorUploadRefresh"]) {
  assert.match(html, new RegExp('id="' + id + '"'), "upload markup must include " + id);
}
assert.match(html, /<script src="creator-upload\.js" defer><\/script>/, "upload script must load");
assert.match(html, /<link rel="stylesheet" href="creator-upload\.css">/, "upload styles must load");
assert.match(html, /role="progressbar"/, "progress must be announced accessibly");
assert.match(js, /request\("\/videos", \{ method: "POST"/, "must create the video first");
assert.match(js, /\/upload-sessions", \{\s*method: "POST"/, "must open a chunked session");
assert.match(js, /\/parts\/" \+ part/, "parts must PUT to the session part route");
assert.match(js, /\/complete", \{ method: "POST" \}\)/, "must complete the session");
assert.match(js, /method: "DELETE"/, "discard must abort the server session");
assert.match(js, /missingParts\(session\.totalParts, session\.receivedParts\)/,
  "upload loop must skip server-confirmed parts");
assert.match(js, /storyspace\.creatorUpload/, "session pointer must survive a reload");
assert.match(js, /\/videos\/mine/, "library must list the creator's own videos");
assert.match(js, /\/transcode", \{ method: "POST" \}/, "uploaded videos must offer transcoding");
assert.doesNotMatch(js, /\.innerHTML/, "server strings must render via textContent only");
assert.match(css, /\.creator-upload-progress-track/, "progress track must be styled");
assert.match(css, /min-height:44px/, "touch targets must stay 44px");
assert.match(js, /window\.confirm\("Delete/, "video delete must confirm first");
assert.match(js, /request\("\/videos\/" \+ encodeURIComponent\(video\.id\), \{ method: "DELETE" \}\)/,
  "delete must call the owner-scoped DELETE route");
// Edit & publish helpers mirror the server contract
assert.deepEqual(upload.parseTagsInput(" Travel, dhaka vlog, travel ,"), ["travel", "dhaka-vlog"],
  "tags normalize like the server: lowercased, spaces to hyphens, deduplicated");
assert.equal(upload.parseTagsInput("x"), null, "one-character tags must be refused");
assert.equal(upload.parseTagsInput("bad_tag!"), null, "illegal tag characters must be refused");
assert.equal(upload.parseTagsInput("a1,b2,c3,d4,e5,f6,g7,h8,i9,j10,k11"), null,
  "more than 10 tags must be refused");
assert.deepEqual(upload.parseTagsInput(""), []);
const editVideo = { rightsStart: "2027-01-01T00:00:00Z", rightsEnd: null };
const payloads = upload.buildEditPayloads(editVideo, {
  title: "  New title ", description: " About it ", category: "travel",
  tags: "dhaka, vlog", visibility: "public", accessTier: "free"
});
assert.deepEqual(payloads.metadata,
  { title: "New title", description: "About it", category: "TRAVEL", tags: ["dhaka", "vlog"] });
assert.deepEqual(payloads.access,
  { accessTier: "FREE", visibility: "PUBLIC", rightsStart: "2027-01-01T00:00:00Z", rightsEnd: null },
  "editing must send the existing rights window back unchanged");
assert.equal(upload.buildEditPayloads(editVideo, { title: " ", category: "TRAVEL",
  visibility: "PUBLIC", accessTier: "FREE" }), null, "blank title must be refused");
assert.equal(upload.buildEditPayloads(editVideo, { title: "T", category: "NOPE",
  visibility: "PUBLIC", accessTier: "FREE" }), null, "unknown category must be refused");
assert.equal(upload.buildEditPayloads(editVideo, { title: "T", category: "TRAVEL",
  visibility: "FRIENDS", accessTier: "FREE" }), null, "unknown visibility must be refused");
assert.match(upload.editSavedMessage("Trip", "PUBLIC", "READY"), /now public/);
assert.match(upload.editSavedMessage("Trip", "PUBLIC", "PROCESSING"), /once transcoding finishes/,
  "a not-yet-READY public video must not claim to be listed");
assert.match(upload.editSavedMessage("Trip", "PRIVATE", "READY"), /stays private/);
assert.match(js, /"Edit"/, "library rows must offer editing");
assert.match(js, /\/metadata",\s*\n?\s*\{ method: "PUT"/, "edit must PUT metadata");
assert.match(js, /\/access",\s*\n?\s*\{ method: "PUT"/, "edit must PUT visibility/access");
assert.match(js, /Details saved, but visibility\/access could not be updated/,
  "a failed second write must be reported honestly");
assert.match(css, /\.creator-upload-edit-form/, "edit form must be styled");
assert.equal(upload.thumbnailFileError({ type: "image/png", size: 1024 }), null);
assert.match(upload.thumbnailFileError({ type: "image/gif", size: 10 }), /PNG, JPEG or WebP/);
assert.match(upload.thumbnailFileError({ type: "image/png", size: 3 * 1024 * 1024 }), /2 MB/);
assert.match(js, /"Change thumbnail"/, "library rows must offer a custom thumbnail");
assert.match(js, /\/thumbnail",/, "thumbnail upload must call the thumbnail route");
assert.match(js, /"Remove thumbnail"/, "an existing thumbnail must be removable");
assert.match(sw, /storyspace-shell-v363/, "SW shell must bump for the upload UI");
assert.match(sw, /"\.\/creator-upload\.js"/, "SW shell must precache the upload script");
assert.match(sw, /"\.\/creator-upload\.css"/, "SW shell must precache the upload styles");
console.log("Storyspace creator upload smoke tests passed: chunk/part math, resume-only-missing, honest 503, profile-menu wiring, textContent rendering, edit & publish, custom thumbnail, SW v363.");
