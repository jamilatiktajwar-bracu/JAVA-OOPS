"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const js = fs.readFileSync(path.join(root, "admin-observability.js"), "utf8");
const css = fs.readFileSync(path.join(root, "admin-catalogue-cms.css"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const obs = require(path.join(root, "admin-observability.js"));

// Pure formatter / verdict behaviour
assert.equal(obs.formatMs(null), "—");
assert.equal(obs.formatMs(850), "850 ms");
assert.equal(obs.formatMs(2500), "2.50 s");
assert.equal(obs.formatPercent(null), "—");
assert.equal(obs.formatPercent(1.26), "1.3%");
assert.equal(obs.formatUptime(90061), "1d 1h");
assert.equal(obs.formatUptime(125), "2m 5s");
assert.equal(obs.healthVerdict(null).level, "unknown");
assert.equal(obs.healthVerdict({ startups: 0 }).level, "unknown", "no startups must not invent a verdict");
assert.equal(obs.healthVerdict({ startups: 100, errorRatePercent: 0.2, p95StartupMs: 900 }).level, "good");
assert.equal(obs.healthVerdict({ startups: 100, errorRatePercent: 2, p95StartupMs: 900 }).level, "warn");
assert.equal(obs.healthVerdict({ startups: 100, errorRatePercent: 9, p95StartupMs: 900 }).level, "bad");
assert.equal(obs.healthVerdict({ startups: 100, errorRatePercent: 0, p95StartupMs: 12000 }).level, "bad");
assert.deepEqual(
  obs.topRoutes([{ route: "GET /a", requests: 3 }, { route: "GET /b", requests: 9 }, null, {}], 2)
    .map(r => r.route),
  ["GET /b", "GET /a"]);
assert.equal(obs.serverErrorRate({ totalRequests: 200, statusClasses: { "5xx": 4 } }), 2);
assert.equal(obs.serverErrorRate({ totalRequests: 0, statusClasses: {} }), null);

// Markup + wiring
for (const id of ["adminObservability", "adminObsRefresh", "adminObsDays", "adminObsStatus",
  "adminObsVerdict", "adminQoeSummary", "adminQoeErrors", "adminRequestSummary", "adminRequestRoutes"]) {
  assert.match(html, new RegExp('id="' + id + '"'), "observability markup must include " + id);
}
assert.match(html, /<script src="admin-observability\.js" defer><\/script>/, "dashboard script must load");
assert.match(js, /bridge\(\)\.api\("\/admin\/qoe\/summary\?days=" \+ days\)/, "must load admin QoE summary");
assert.match(js, /bridge\(\)\.api\("\/admin\/metrics\/requests"\)/, "must load admin request metrics");
assert.match(js, /role !== "ADMIN"/, "dashboard must stay admin-only in the client too");
assert.doesNotMatch(js, /\.innerHTML/, "server strings must render via textContent only");
assert.doesNotMatch(js, /method:\s*"(POST|PUT|PATCH|DELETE)"/, "dashboard is read-only");
assert.match(app, /StoryspaceAdminObservability\?\.refresh\(\)/, "opening the admin console must load observability");
assert.match(css, /\.admin-obs-verdict/, "verdict badge must be styled");
assert.match(sw, /storyspace-shell-v358/, "SW shell must bump for the new dashboard");
assert.match(sw, /"\.\/admin-observability\.js"/, "SW shell must precache the dashboard script");
console.log("Storyspace admin observability smoke tests passed: formatters, honest health verdict, top routes, admin-only read-only wiring, textContent rendering, SW v355.");
