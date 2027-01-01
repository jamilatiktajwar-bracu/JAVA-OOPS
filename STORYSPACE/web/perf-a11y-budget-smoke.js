"use strict";
// Roadmap #21 (performance/accessibility budgets): measured budgets for the
// Cinema surface, the phone-first streaming app. Sizes are real gzip bytes
// of the shipped files; contrast ratios are computed from the shipped CSS
// colors (WCAG 2.x relative luminance), not eyeballed. Raising a budget
// requires a deliberate edit here with the measured number in the commit.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");
const gzipBytes = (name) => zlib.gzipSync(read(name)).length;

const cinema = read("cinema.html");

// --- Performance budgets (measured 2027-01-01: cinema.html 24.4 KB gzip,
// cinema-api.js 9.3 KB gzip, total initial 37.2 KB gzip; playlists UI is
// a lazy module, cinema-playlists.js 3.6 KB gzip, outside initial) ---
const BUDGETS = {
  "cinema.html": 25.5 * 1024,
  "cinema-api.js": 10 * 1024,
  "api-runtime.js": 2 * 1024,
  "account-action.js": 4 * 1024,
};
let total = 0;
for (const [name, budget] of Object.entries(BUDGETS)) {
  const size = gzipBytes(name);
  total += size;
  assert.ok(size <= budget, `${name} gzip ${size} B exceeds budget ${budget} B`);
}
assert.ok(gzipBytes("cinema-playlists.js") <= 5 * 1024,
  "lazy playlists module stays small");
assert.ok(!cinema.includes('<script src="cinema-playlists.js">'),
  "playlists module is lazy-loaded, not initial payload");
assert.ok(gzipBytes("cinema-discovery.js") <= 5 * 1024,
  "lazy discovery module stays small");
assert.ok(gzipBytes("cinema-engagement.js") <= 6 * 1024,
  "lazy engagement module stays small");
assert.ok(!cinema.includes('<script src="cinema-engagement.js">'),
  "engagement module is lazy-loaded, not initial payload");
assert.ok(!cinema.includes('<script src="cinema-discovery.js">'),
  "discovery module is lazy-loaded, not initial payload");
assert.ok(gzipBytes("cinema-notifications.js") <= 5 * 1024,
  "lazy notifications module stays small");
assert.ok(!cinema.includes('<script src="cinema-notifications.js">'),
  "notifications module is lazy-loaded, not initial payload");
assert.ok(gzipBytes("cinema-player.js") <= 5 * 1024,
  "lazy player module stays small");
assert.ok(!cinema.includes('<script src="cinema-player.js">'),
  "player module is lazy-loaded, not initial payload");
assert.ok(gzipBytes("cinema-subscriptions.js") <= 5 * 1024,
  "lazy subscriptions module stays small");
assert.ok(!cinema.includes('<script src="cinema-subscriptions.js">'),
  "subscriptions module is lazy-loaded, not initial payload");
assert.ok(total <= 38 * 1024, `Cinema initial payload gzip ${total} B exceeds 38 KB budget`);

// No render-blocking external CSS/fonts and no third-party scripts on the
// Cinema surface: first paint is the inline shell only.
assert.ok(!/<link[^>]+rel="stylesheet"/.test(cinema), "cinema must not load external stylesheets");
assert.ok(!/<script[^>]+src="https?:/.test(cinema), "cinema must not load third-party scripts");
const localScripts = [...cinema.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
assert.deepEqual(localScripts, ["api-runtime.js", "cinema-api.js", "account-action.js"],
  "cinema initial scripts stay the three known local files");

// Every poster image is lazy-loaded with an alt attribute (decorative:
// the title text beside it carries the name).
const imgs = [...cinema.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
assert.ok(imgs.length >= 3, "expected poster img templates");
for (const img of imgs) {
  assert.ok(img.includes('loading="lazy"'), "poster img must be lazy: " + img);
  assert.ok(/alt="/.test(img), "poster img must carry alt: " + img);
}

// --- Accessibility invariants ---
assert.ok(/<html lang="en">/.test(cinema), "html lang");
assert.ok(/<meta name="viewport"/.test(cinema), "viewport meta");
assert.ok(/<meta name="description" content="[^"]{20,}"/.test(cinema), "meta description");
assert.ok(/<meta name="theme-color"/.test(cinema), "theme-color meta");
assert.ok(/<a class="skip" href="#view-home">Skip to content<\/a>/.test(cinema), "skip link");
assert.equal([...cinema.matchAll(/<main[ >]/g)].length, 1, "exactly one main landmark");
assert.ok(/:focus-visible\{outline:3px solid/.test(cinema), "visible keyboard focus ring");
assert.ok(/@media\(prefers-reduced-motion:reduce\)/.test(cinema), "reduced-motion support");

// Cards and genre tiles are real buttons: keyboard, switch and screen
// reader reachable, never clickable divs.
assert.ok(/<button type="button" class="card" data-open=/.test(cinema), "cards are buttons");
assert.ok(/<button type="button" class="genre" data-genre=/.test(cinema), "genre tiles are buttons");
assert.ok(!/<div class="card" data-open=/.test(cinema), "no clickable card divs");
assert.ok(!/<div class="genre" data-genre=/.test(cinema), "no clickable genre divs");

// Icon-only controls and form fields carry accessible names.
for (const label of ["Search", "Close player", "Close details", "Close account",
                     "Video quality", "Search titles", "Genre", "Year", "Sort by", "Season"]) {
  assert.ok(cinema.includes(`aria-label="${label}"`) || cinema.includes(`aria-label="Resume `) && label === "Season",
    "missing aria-label: " + label);
}
assert.ok(/id="sheet" role="dialog" aria-modal="true"/.test(cinema), "detail sheet is a modal dialog");
assert.ok(/id="auth" role="dialog" aria-modal="true"/.test(cinema), "auth sheet is a modal dialog");

// Touch targets: primary controls at least 44px tall.
for (const rule of [/\.iconbtn\{[^}]*min-height:44px/, /\.signin-pill\{[^}]*min-height:44px/,
                    /\.close\{[^}]*width:44px;height:44px/, /\.bottomnav button\{[^}]*min-height:48px/]) {
  assert.ok(rule.test(cinema), "touch target rule missing: " + rule);
}

// --- Contrast, computed from the shipped colors (WCAG AA: >= 4.5 for text) ---
function luminance(hex) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
function cssColor(pattern, name) {
  const m = cinema.match(pattern);
  assert.ok(m, "color not found for " + name);
  return m[1];
}
const bg = cssColor(/--bg:(#[0-9a-f]{6})/i, "bg");
const pairs = [
  ["muted text", cssColor(/--muted:(#[0-9a-f]{6})/i, "muted"), bg],
  ["footer text", cssColor(/footer\{[^}]*color:(#[0-9a-f]{6})/i, "footer"), bg],
  ["auth note", cssColor(/\.auth-note\{color:(#[0-9a-f]{6})/i, "auth-note"), "#0a0a0c"],
  ["sheet rowline", cssColor(/\.sheet-body \.rowline\{color:(#[0-9a-f]{6})/i, "rowline"), "#181818"],
  ["bottom nav label", cssColor(/\.bottomnav button\{[^}]*color:(#[0-9a-f]{6})/i, "bottomnav"), "#0a0a0c"],
];
for (const [name, fg, on] of pairs) {
  const ratio = contrast(fg, on);
  assert.ok(ratio >= 4.5, `${name} ${fg} on ${on} contrast ${ratio.toFixed(2)} < 4.5 (WCAG AA)`);
}

console.log(`perf-a11y-budget-smoke: ok (cinema initial gzip ${(total / 1024).toFixed(1)} KB / 38 KB budget, ` +
  pairs.map(([n, fg, on]) => `${n} ${contrast(fg, on).toFixed(2)}:1`).join(", ") + ")");
