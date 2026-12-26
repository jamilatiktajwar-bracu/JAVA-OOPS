"use strict";
const assert = require("node:assert/strict");
const player = require("./stream-player.js");

// Native HLS detection
assert.equal(player.supportsNativeHls(() => "probably"), true);
assert.equal(player.supportsNativeHls(() => "maybe"), true);
assert.equal(player.supportsNativeHls(() => ""), false);
assert.equal(player.supportsNativeHls(null), false);

// Master playlist parsing (variants sorted by bandwidth)
const master = [
  "#EXTM3U",
  "#EXT-X-VERSION:3",
  '#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720,CODECS="avc1.64001f,mp4a.40.2"',
  "720p/index.m3u8?token=abc",
  '#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360',
  "360p/index.m3u8?token=abc",
  "",
].join("\n");
const variants = player.parseMasterPlaylist(master);
assert.equal(variants.length, 2);
assert.equal(variants[0].height, 360);
assert.equal(variants[1].uri, "720p/index.m3u8?token=abc");
assert.deepEqual(player.parseMasterPlaylist("not a playlist"), []);

// Quality selector from the session rendition ladder
const session = {
  videoId: "v-1",
  streamToken: "tok en",
  masterPlaylistUrl: "/api/playback/v-1/master.m3u8?token=tok%20en",
  renditions: [
    { qualityLabel: "720p", width: 1280, height: 720, bitrateKbps: 2800 },
    { qualityLabel: "360p", width: 640, height: 360, bitrateKbps: 800 },
  ],
};
const options = player.qualityOptions(session);
assert.deepEqual(options.map((o) => o.value), ["auto", "360p", "720p"]);
assert.match(options[2].label, /1280×720/);
assert.equal(player.playlistUrlFor("/api", session, "auto"), session.masterPlaylistUrl);
assert.equal(
  player.playlistUrlFor("/api", session, "360p"),
  "/api/playback/v-1/360p/index.m3u8?token=tok%20en");
assert.equal(player.playlistUrlFor("/api", null, "auto"), null);

// Entitlement / denial states stay specific and honest
assert.match(player.denialMessage(401), /Sign in/);
assert.match(player.denialMessage(403, "This video requires a PLUS subscription."), /PLUS/);
assert.match(player.denialMessage(409), /processing/);
assert.match(player.denialMessage(503), /not configured/);
assert.match(player.denialMessage(404), /not be found/);

// Resume labels + heartbeat cadence
assert.equal(player.formatClock(3661), "1:01:01");
assert.equal(player.formatClock(65), "1:05");
assert.equal(
  player.resumeLabel({ percentWatched: 42.4, durationSeconds: 600, positionSeconds: 254 }),
  "42% watched · 5:46 left");
assert.equal(player.heartbeatDue(0, 10000), true);
assert.equal(player.heartbeatDue(5000, 12000), false);

console.log("Storyspace stream player smoke tests passed: HLS detection, playlist parsing, quality ladder, denial states, resume + heartbeat.");
