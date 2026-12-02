"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createEnvironment(saved = null, storageThrows = false) {
  const stored = new Map();
  if (saved) stored.set("storyspace.browseLayout.v1", saved);
  const listeners = new Map();
  const classes = new Set();
  const grid = {
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains(name) { return classes.has(name); }
    }
  };
  const status = { textContent: "" };
  const button = {
    attributes: {},
    textContent: "",
    handlers: {},
    addEventListener(name, callback) { this.handlers[name] = callback; },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    click() { this.handlers.click?.({ type: "click" }); }
  };
  const window = {
    localStorage: {
      getItem(key) { if (storageThrows) throw new Error("storage unavailable"); return stored.has(key) ? stored.get(key) : null; },
      setItem(key, value) { if (storageThrows) throw new Error("storage unavailable"); stored.set(key, String(value)); }
    },
    addEventListener(name, callback) { listeners.set(name, callback); },
    dispatchStorage(key, value) { listeners.get("storage")?.({ key, newValue: value }); }
  };
  const document = {
    getElementById(id) { return id === "searchGrid" ? grid : id === "browseLayoutToggle" ? button : id === "browseLayoutStatus" ? status : null; }
  };
  const source = fs.readFileSync(path.join(__dirname, "browse-layout.js"), "utf8");
  vm.runInNewContext(source, { window, document }, { filename: "browse-layout.js" });
  return { window, grid, button, status, stored, api: window.StoryspaceBrowseLayout };
}

const env = createEnvironment();
assert.ok(env.api, "browse layout controller should initialize");
assert.equal(env.api.current(), "comfortable", "comfortable grid should be default");
assert.equal(env.button.attributes["aria-pressed"], "false", "comfortable grid should not be pressed");
env.button.click();
assert.equal(env.api.current(), "compact", "toggle should activate compact grid");
assert.equal(env.grid.classList.contains("movie-grid-compact"), true, "compact class should be applied");
assert.equal(env.button.attributes["aria-pressed"], "true", "compact state should be announced");
assert.equal(env.stored.get("storyspace.browseLayout.v1"), "compact", "layout preference should persist");
assert.equal(env.status.textContent, "Compact cards view enabled.", "layout changes should be announced to assistive technology");
env.button.click();
assert.equal(env.api.current(), "comfortable", "second toggle should restore comfortable grid");
assert.equal(env.status.textContent, "Comfortable cards view enabled.", "restoring comfortable mode should announce the new state");

const noStorage = createEnvironment(null, true);
noStorage.button.click();
assert.equal(noStorage.api.current(), "compact", "toggle should work even when localStorage is blocked");
noStorage.button.click();
assert.equal(noStorage.api.current(), "comfortable", "second toggle should use live UI state without storage");

const restored = createEnvironment("compact");
assert.equal(restored.api.current(), "compact", "saved preference should be restored after reload");
restored.window.dispatchStorage("storyspace.browseLayout.v1", "comfortable");
assert.equal(restored.api.current(), "comfortable", "storage events should synchronize open tabs");
restored.window.dispatchStorage(null, null);
assert.equal(restored.api.current(), "comfortable", "clearing localStorage in another tab should restore the default layout");
restored.window.dispatchStorage("storyspace.browseLayout.v1", "compact");
assert.equal(restored.api.current(), "compact", "a later explicit preference should still synchronize after storage clear");
const responsiveCss=fs.readFileSync(path.join(__dirname,"browse-layout.css"),"utf8");
assert.ok(responsiveCss.includes("#searchGrid.movie-grid:not(.movie-grid-compact)"),"comfortable Browse results should have a dedicated mobile layout");
assert.ok(responsiveCss.includes("grid-template-columns:repeat(2,minmax(0,1fr))"),"mobile Browse should keep two columns");
assert.ok(responsiveCss.includes("aspect-ratio:4/3"),"mobile Browse cards should have a taller readable ratio");
assert.ok(responsiveCss.includes("width:40px;height:40px;min-width:40px;min-height:40px"),"small-screen quick actions should meet a 40px touch target");
assert.ok(responsiveCss.includes("@media(max-width:420px) and (hover:none)"),"larger quick actions should only apply to narrow touch devices");
const visualCss=fs.readFileSync(path.join(__dirname,"browse-visual-refinement.css"),"utf8");
assert.ok(visualCss.includes(":focus-within"),"Browse cards should expose visible keyboard focus");
assert.ok(visualCss.includes("@media(hover:hover) and (pointer:fine)"),"poster hover motion should be limited to precise pointer devices");
assert.ok(visualCss.includes("prefers-reduced-motion:reduce"),"Browse poster motion should respect reduced-motion preferences");
process.stdout.write("Storyspace browse-layout tests passed: default, toggle, ARIA state, persistence, restore and tab sync.\n");
