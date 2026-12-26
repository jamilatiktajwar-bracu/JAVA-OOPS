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

console.log("cinema-smoke: ok (" + entries.length + " cinema titles, " + demoCount + " app demos)");
