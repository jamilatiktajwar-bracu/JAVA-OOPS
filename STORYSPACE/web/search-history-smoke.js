"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class MockEvent {
  constructor(type, options = {}) { this.type = type; this.bubbles = Boolean(options.bubbles); this.key = options.key; this.newValue = options.newValue; this.defaultPrevented = false; }
  stopPropagation() {}
  preventDefault() { this.defaultPrevented = true; }
}

class Element {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.listeners = new Map();
    this.attributes = {};
    this.dataset = {};
    this.hidden = false;
    this.value = "";
    this.textContent = "";
    this.parent = null;
    this.className = "";
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      contains: name => classes.has(name),
      toggle: (name, force) => {
        const next = force === undefined ? !classes.has(name) : Boolean(force);
        if (next) classes.add(name); else classes.delete(name);
        return next;
      }
    };
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(listener);
  }
  append(...nodes) {
    nodes.forEach(node => { node.parent = this; this.children.push(node); });
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  contains(target) {
    return target === this || this.children.some(child => child.contains ? child.contains(target) : child === target);
  }
  focus() {
    if (document.activeElement === this) return;
    document.activeElement = this;
    this.dispatchEvent(new MockEvent("focus"));
  }
  dispatchEvent(event) {
    event.target = this;
    (this.listeners.get(event.type) || []).forEach(listener => listener(event));
    return true;
  }
}

const local = new Map();
const storage = {
  getItem(key) { return local.has(key) ? local.get(key) : null; },
  setItem(key, value) { local.set(key, String(value)); },
  removeItem(key) { local.delete(key); },
  clear() { local.clear(); }
};
const input = new Element("input");
const searchBox = new Element("div");
const document = {
  activeElement: null,
  listeners: new Map(),
  getElementById(id) { return id === "searchInput" ? input : id === "searchBox" ? searchBox : null; },
  createElement(tag) { return new Element(tag); },
  addEventListener(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(listener);
  },
  dispatchEvent(event) {
    event.target = this;
    (this.listeners.get(event.type) || []).forEach(listener => listener(event));
  }
};
const scheduled = new Map();
let nextTimerId = 0;
const window = {
  localStorage: storage,
  setTimeout(callback, delay) {
    const id = ++nextTimerId;
    scheduled.set(id, { callback, delay });
    return id;
  },
  clearTimeout(id) { scheduled.delete(id); },
  listeners: new Map(),
  addEventListener(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(listener);
  },
  dispatchEvent(event) {
    (this.listeners.get(event.type) || []).forEach(listener => listener(event));
  }
};
const source = fs.readFileSync(path.join(__dirname, "search-history.js"), "utf8");
vm.runInNewContext(source, { window, document, Event: MockEvent, Date, Map, Set, String, Number, JSON, encodeURIComponent }, { filename: "search-history.js" });

(async () => {
  const history = window.StoryspaceSearchHistory;
  assert.ok(history, "search history module should initialize");
  assert.equal(history.record(" "), false, "blank searches should not be saved");
  assert.equal(history.record("a"), false, "single-character searches should not be saved");
  history.record("  Dune   Part Two ");
  history.record("dune part two");
  assert.equal(history.list().length, 1, "duplicate searches should be de-duplicated case-insensitively");
  assert.equal(history.list()[0].query, "dune part two", "the latest spelling should be retained");
  for (let i = 0; i < 10; i++) history.record("search " + i);
  assert.equal(history.list().length, 8, "history should be capped at eight entries");
  assert.equal(history.list()[0].query, "search 9", "the newest search should be first");
  assert.equal(history.list().some(item => item.query === "dune part two"), false, "old entries should be evicted");
  history.remove("search 8");
  assert.equal(history.list().some(item => item.query === "search 8"), false, "individual entries should be removable");
  history.clear();
  assert.equal(history.list().length, 0, "clear should remove all recent searches");

  storage.setItem("storyspace.activeProfile", "profile-kids");
  history.record("Family adventure");
  assert.equal(history.list().length, 1, "active profile should have its own recent searches");
  storage.setItem("storyspace.activeProfile", "guest");
  document.dispatchEvent(new MockEvent("storyspace:profile-updated"));
  history.record("Profile event refresh");
  storage.setItem("storyspace.activeProfile", "profile-kids");
  document.dispatchEvent(new MockEvent("storyspace:profile-changed"));
  assert.equal(history.list()[0].query, "Family adventure", "the canonical profile-changed event should refresh profile-scoped search history");
  assert.equal(searchBox.children.find(child => child.id === "searchHistoryPanel").hidden, true, "canonical profile changes should close stale search history UI");
  storage.setItem("storyspace.activeProfile", "guest");
  document.dispatchEvent(new MockEvent("storyspace:profile-changed"));
  assert.equal(JSON.stringify(history.list().map(entry => entry.query)), JSON.stringify(["Profile event refresh"]), "switching profiles should restore only the guest profile's own searches and never expose the kids profile history");
  assert.equal(searchBox.children.find(child => child.id === "searchHistoryPanel").hidden, true, "local profile changes should close stale search history UI");

  input.value = "old profile secret";
  input.dispatchEvent(new MockEvent("input"));
  assert.ok([...scheduled.values()].some(timer => timer.delay === 650), "typing should schedule a profile-scoped history save");
  storage.setItem("storyspace.activeProfile", "profile-kids");
  window.dispatchEvent(new MockEvent("storage", { key: "storyspace.activeProfile" }));
  assert.equal([...scheduled.values()].some(timer => timer.delay === 650), false, "switching profiles in another tab must cancel the pending old-profile search save");
  assert.equal(history.list()[0].query, "Family adventure", "remote profile changes should refresh the selected profile's history");
  storage.setItem("storyspace.activeProfile", "profile-kids");
  assert.equal(history.list()[0].query, "Family adventure", "profile history should remain available to its owner");
  input.focus();
  const panel = searchBox.children.find(child => child.id === "searchHistoryPanel");
  assert.equal(panel.hidden, false, "focusing an empty search box should show recent searches");
  const recentButton = panel.children[1].children[0].children[0];
  input.dispatchEvent(new MockEvent("keydown", { key: "ArrowDown" }));
  assert.equal(document.activeElement, recentButton, "ArrowDown from the search field should focus the first recent query");
  recentButton.dispatchEvent(new MockEvent("keydown", { key: "ArrowUp" }));
  assert.equal(document.activeElement, input, "ArrowUp from the first recent query should return focus to the search field");
  input.dispatchEvent(new MockEvent("keydown", { key: "ArrowDown" }));
  recentButton.focus();
  recentButton.dispatchEvent(new MockEvent("keydown", { key: "Escape" }));
  assert.equal(document.activeElement, input, "Escape from a history item should close and return focus to search");
  recentButton.dispatchEvent(new MockEvent("click"));
  assert.equal(input.value, "Family adventure", "choosing a recent search should restore its query");
  assert.equal(panel.hidden, true, "choosing a recent search should close the history panel");
  history.record("Guest fallback");
  input.value = "";
  history.open();
  assert.equal(panel.hidden, false, "guest history should be visible before a cross-tab storage reset");
  storage.clear();
  window.dispatchEvent(new MockEvent("storage", { key: null }));
  assert.equal(history.list().length, 0, "clearing localStorage in another tab should refresh search history");
  assert.equal(panel.hidden, true, "storage clear should close a stale recent-search panel");
  assert.equal(input.attributes["aria-expanded"], "false", "storage clear should synchronize the search disclosure state");

  input.value = "Enter commits immediately";
  input.dispatchEvent(new MockEvent("input"));
  const pendingBeforeEnter = [...scheduled.entries()].find(([, timer]) => timer.delay === 650);
  assert.ok(pendingBeforeEnter, "typing should schedule a delayed history save before Enter");
  input.dispatchEvent(new MockEvent("keydown", { key: "Enter" }));
  assert.equal(scheduled.has(pendingBeforeEnter[0]), false, "Enter should cancel the pending debounce timer");
  assert.equal(history.list()[0].query, "Enter commits immediately", "Enter should save the current query immediately");

  process.stdout.write("Storyspace search-history tests passed: sanitizing, deduplication, eight-entry cap, remove, clear, profile isolation, live profile-change refresh and keyboard navigation.\n");
})().catch(error => { console.error(error); process.exitCode = 1; });