"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = fs.readFileSync(path.join(root, "creator-analytics-dashboard.js"), "utf8");
const css = fs.readFileSync(path.join(root, "creator-analytics-dashboard.css"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const dash = require(path.join(root, "creator-analytics-dashboard.js"));

// Pure helpers mirror the server contract (windows, measured figures only)
assert.equal(dash.clampDays(7), 7);
assert.equal(dash.clampDays(90), 90);
assert.equal(dash.clampDays(365), 28, "only the offered windows are requested");
assert.equal(dash.clampDays("junk"), 28);
assert.equal(dash.formatCount(999), "999");
assert.equal(dash.formatCount(1500), "1.5K");
assert.equal(dash.formatCount(2000000), "2M");
assert.equal(dash.formatCount(-5), "0", "negative figures never render");
assert.equal(dash.formatWatchTime(45), "45s");
assert.equal(dash.formatWatchTime(125), "2m 5s");
assert.equal(dash.formatWatchTime(5400), "1.5h");
assert.equal(dash.formatAvgDuration(0), "—", "no views means no invented average");
assert.equal(dash.formatAvgDuration(754), "12:34");
assert.equal(dash.formatPercent(0.426), "43%");
assert.equal(dash.formatPercent(1.7), "100%", "rates clamp to the 0..1 contract");
assert.equal(dash.formatPercent(null), "—");
assert.deepEqual(dash.dailyBarPercents([{ views: 0 }, { views: 10 }, { views: 5 }]),
  [2, 100, 50], "bars scale to the busiest day with a visible baseline");
assert.deepEqual(dash.dailyBarPercents([{ views: 0 }, { views: 0 }]), [2, 2],
  "an all-zero window stays flat instead of inventing shape");

const model = dash.mapDashboard({
  periodDays: 28, channelHandle: "jamil", channelDisplayName: "Jamil",
  subscriberCount: 12, totalVideos: 2, views: 30, uniqueViewers: 20,
  watchSeconds: 3600, averageViewDurationSeconds: 120, completedViews: 9,
  completionRate: 0.3, likeCount: 4, dislikeCount: 1, commentCount: 2,
  daily: [{ date: "2026-12-30", views: 10, watchSeconds: 900 },
          { date: "not-a-date", views: 99, watchSeconds: 1 },
          { date: "2026-12-31", views: -3, watchSeconds: "x" }],
  videos: [{ videoId: "v1", title: "First", status: "READY", views: 25 },
           { title: "No id row", views: 5 },
           { videoId: "v2", title: "  ", views: 5 },
           { videoId: "v3", title: "Second", views: 5 }]
});
assert.equal(model.channelHandle, "jamil");
assert.equal(model.views, 30);
assert.deepEqual(model.daily.map(d => d.date), ["2026-12-30", "2026-12-31"],
  "malformed daily points are dropped, server order kept");
assert.equal(model.daily[1].views, 0, "negative daily views clamp to zero");
assert.deepEqual(model.videos.map(v => v.videoId), ["v1", "v3"],
  "rows without id/title drop; server ranking order is preserved");
assert.equal(dash.mapDashboard(null), null);
assert.match(dash.errorMessage(401, null), /session expired/i);
assert.equal(dash.errorMessage(400, { error: "days must be 1..365" }),
  "days must be 1..365", "server detail must surface verbatim");

// Markup + wiring: reachable from the profile menu next to Upload
for (const id of ["creatorAnalyticsDashAction", "creatorAnalyticsDashBackdrop",
  "creatorAnalyticsDashClose", "creatorAnalyticsDashHeading",
  "creatorAnalyticsDashBody", "creatorAnalyticsDashStatus"]) {
  assert.match(html, new RegExp('id="' + id + '"'), "dashboard markup must include " + id);
}
for (const days of [7, 28, 90]) {
  assert.match(html, new RegExp('data-analytics-days="' + days + '"'),
    "window button for " + days + " days must exist");
}
assert.match(html, /<script src="creator-analytics-dashboard\.js" defer><\/script>/,
  "dashboard script must load");
assert.match(html, /<link rel="stylesheet" href="creator-analytics-dashboard\.css">/,
  "dashboard styles must load");
assert.match(js, /\/analytics\/dashboard\?days=/, "must read the measured dashboard API");
assert.match(js, /Authorization: "Bearer "/, "analytics are owner-scoped, token required");
assert.match(js, /Your own views are excluded/, "self-view exclusion must be stated honestly");
assert.doesNotMatch(js, /\.innerHTML/, "server strings must render via textContent only");
assert.match(css, /\.creator-analytics-dash-chart/, "daily chart must be styled");
assert.match(css, /min-height:44px/, "touch targets must stay 44px");
assert.match(sw, /storyspace-shell-v354/, "SW shell must bump for the dashboard UI");
assert.match(sw, /"\.\/creator-analytics-dashboard\.js"/, "SW shell must precache the dashboard script");
assert.match(sw, /"\.\/creator-analytics-dashboard\.css"/, "SW shell must precache the dashboard styles");
console.log("Storyspace creator analytics dashboard smoke tests passed: windows, measured-only mapping, flat zero chart, profile-menu wiring, textContent rendering, SW v354.");
