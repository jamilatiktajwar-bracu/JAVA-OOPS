"use strict";
const assert = require("node:assert/strict");
const { summarize, timestamp, dayStamp } = require("./viewing-insights.js");

const nowDate = new Date(2026, 10, 30, 12, 0, 0);
const now = nowDate.getTime();
const daysAgo = days => new Date(2026, 10, 30 - days, 12, 0, 0).getTime();
const catalog = [
  { id: 1, apiId: 101, title: "Signal Beyond", genre: "Sci-Fi, Mystery", progress: 54 },
  { id: 2, title: "Root & Star", genre: "Drama", progress: 97 },
  { id: 3, title: "Neon Orchard", genres: ["Sci-Fi", "Music"], progress: 0 },
  { id: 4, title: "Tiny North", genre: "Family", progress: 0 }
];
const model = summarize({
  now,
  catalog,
  savedIds: [1, 2, "unknown", 1],
  resumePoints: { "3": { currentTime: 300, duration: 600 } },
  history: [
    { id: 1, count: 4, kind: "play", at: now },
    { id: 2, count: 2, kind: "details", at: daysAgo(1) },
    { id: 3, count: 1, kind: "save", at: daysAgo(3) },
    { id: 4, count: 1, kind: "details", at: daysAgo(2) },
    { id: 999, count: 1, kind: "view", at: daysAgo(4) },
    { id: 1, count: 3, kind: "details", at: daysAgo(6) },
    { id: null, count: 99, at: now }
  ]
});

assert.equal(model.explored, 5, "unique activity ids, including titles not in the current catalog");
assert.equal(model.interactions, 9, "latest record keeps the maximum known interaction count");
assert.equal(model.saved, 3, "saved IDs are deduplicated and unknown saves remain counted");
assert.equal(model.inProgress, 1, "saved in-progress titles are counted from profile progress");
assert.equal(model.completed, 1, "95 percent completion threshold");
assert.equal(model.topGenres[0].name, "Sci-Fi", "genre affinity combines title history and interaction counts");
assert.equal(model.activity.reduce((sum, item) => sum + item.count, 0), 5, "last-touch chart counts unique title records");
assert.equal(model.recent[0].title, "Signal Beyond", "recent activity sorts by latest timestamp");
assert.equal(model.recent[0].action, "Started a preview", "play activity uses clear action wording");

const resumed = summarize({
  now,
  catalog,
  savedIds: [3],
  resumePoints: { "3": { currentTime: 300, duration: 600 } },
  history: [{ id: 3, at: now, count: 1 }]
});
assert.equal(resumed.inProgress, 1, "resume points can supply progress when catalog progress is missing");
assert.equal(timestamp(1764504000), 1764504000000, "seconds timestamps normalize to milliseconds");
assert.equal(timestamp(-1), 0, "negative timestamps are ignored");
assert.equal(dayStamp(nowDate), "2026-11-30", "local day stamps are stable");
assert.equal(summarize({ now, catalog, history: [], savedIds: [] }).explored, 0, "empty profiles remain safe");
console.log("Storyspace viewing insights tests passed: profile-safe metrics, title mapping, genre weighting, last-touch week, completion and timestamp normalization.");