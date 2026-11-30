"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function createEnvironment(saved = null) {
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
      getItem(key) { return stored.has(key) ? stored.get(key) : null; },
      setItem(key, value) { stored.set(key, String(value)); }
    },
    addEventListener(name, callback) { listeners.set(name, callback); },
    dispatchStorage(key, value) { listeners.get("storage")?.({ key, newValue: value }); }
  };
  const document = {
    getElementById(id) { return id === "searchGrid" ? grid : id === "browseLayoutToggle" ? button : null; }
  };
  const source = fs.readFileSync(path.join(__dirname, "browse-layout.js"), "utf8");
  vm.runInNewContext(source, { window, document }, { filename: "browse-layout.js" });
  return { window, grid, button, stored, api: window.StoryspaceBrowseLayout };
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
env.button.click();
assert.equal(env.api.current(), "comfortable", "second toggle should restore comfortable grid");

const restored = createEnvironment("compact");
assert.equal(restored.api.current(), "compact", "saved preference should be restored after reload");
restored.window.dispatchStorage("storyspace.browseLayout.v1", "comfortable");
assert.equal(restored.api.current(), "comfortable", "storage events should synchronize open tabs");
process.stdout.write("Storyspace browse-layout tests passed: default, toggle, ARIA state, persistence, restore and tab sync.\n");
