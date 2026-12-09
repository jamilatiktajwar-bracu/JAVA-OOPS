"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class FakeElement {
  constructor(name, dataset = {}) {
    this.name = name;
    this.dataset = dataset;
    this.attributes = {};
    this.listeners = new Map();
    this.children = [];
    this.value = "";
    this.tagName = "";
    this.type = "";
    this.hidden = false;
    this.tabIndex = 0;
    this.classList = {
      values: new Set(),
      add: value => this.classList.values.add(value),
      remove: value => this.classList.values.delete(value),
      contains: value => this.classList.values.has(value),
      toggle: (value, force) => {
        const enabled = force === undefined ? !this.classList.values.has(value) : !!force;
        if (enabled) this.classList.values.add(value);
        else this.classList.values.delete(value);
        return enabled;
      }
    };
  }
  addEventListener(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(callback);
  }
  dispatch(type, props = {}) {
    const event = { type, target: this, preventDefault() { this.defaultPrevented = true; }, ...props };
    for (const callback of this.listeners.get(type) || []) callback(event);
    return event;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  closest(selector) {
    if (selector === "button" && this.isButton) return this;
    if (selector === '.profile-wrap' || selector === '[data-mobile-action="profile"]') return null;
    return null;
  }
  contains(target) { return this === target || this.children.includes(target); }
  querySelectorAll(selector) {
    if (selector === "[data-mobile-view]") return this.children.filter(child => child.dataset.mobileView);
    if (selector === "button:not([disabled])") return this.children.filter(child => child.isButton && !child.disabled);
    return [];
  }
  querySelector(selector) {
    if (selector === '[data-mobile-action="search"]') return this.children.find(child => child.dataset.mobileAction === "search") || null;
    if (selector === '[data-mobile-action="profile"]') return this.children.find(child => child.dataset.mobileAction === "profile") || null;
    return null;
  }
  focus() { document.activeElement = this; this.dispatch("focus"); }
  blur() { if (document.activeElement === this) document.activeElement = null; this.dispatch("blur"); }
  click() {
    if (this === searchToggle) searchBox.classList.toggle("open");
    this.dispatch("click");
  }
}

const pendingTimers = [];
const docListeners = new Map();
const document = {
  activeElement: null,
  body: new FakeElement("body"),
  addEventListener(type, callback) {
    if (!docListeners.has(type)) docListeners.set(type, []);
    docListeners.get(type).push(callback);
  },
  getElementById(id) { return ({ mobileBottomNav: nav, profileMenu, profileButton, searchInput, searchBox })[id] || null; },
  querySelector(selector) { return selector === ".search-toggle" ? searchToggle : null; }
};
const routedViews = [];
const window = { StoryspaceMobileSwipeTools: null, showView(view) { routedViews.push(view); }, matchMedia(query) { return { matches: query === "(max-width: 760px)" }; }, setTimeout(callback) { pendingTimers.push(callback); } };
const nav = new FakeElement("mobileBottomNav");
nav.isNav = true;
nav.contains = target => nav.children.includes(target);
const discover = new FakeElement("discover", { mobileView: "home" });
discover.isButton = true;
const mobileSearch = new FakeElement("mobileSearch", { mobileAction: "search" });
mobileSearch.isButton = true;
const library = new FakeElement("library", { mobileView: "mylist" });
library.isButton = true;
const continueButton = new FakeElement("continue", { mobileView: "continue" });
continueButton.isButton = true;
const profileNav = new FakeElement("profileNav", { mobileAction: "profile" });
profileNav.isButton = true;
nav.children = [discover, mobileSearch, library, continueButton, profileNav];
const searchBox = new FakeElement("searchBox");
const searchInput = new FakeElement("searchInput");
const searchToggle = new FakeElement("searchToggle");
const profileMenu = new FakeElement("profileMenu");
const profileButton = new FakeElement("profileButton");
profileButton.click = function () {
  profileMenu.classList.toggle("open");
  profileMenu.hidden = !profileMenu.classList.contains("open");
  this.dispatch("click");
};

const source = fs.readFileSync(path.join(__dirname, "mobile-bottom-nav.js"), "utf8");
vm.runInNewContext(source, { window, document }, { filename: "mobile-bottom-nav.js" });
const emitDocument = (type, props = {}) => {
  for (const callback of docListeners.get(type) || []) callback({ type, target: props.target || new FakeElement("outside"), ...props });
};
const clickMobileSearch = () => nav.dispatch("click", { target: mobileSearch });

assert.equal(mobileSearch.getAttribute("aria-expanded"), "false", "search starts collapsed");
assert.equal(mobileSearch.getAttribute("aria-pressed"), "false", "search starts unpressed");
clickMobileSearch();
assert.equal(searchBox.classList.contains("open"), true, "mobile Search opens the shared search box");
assert.equal(mobileSearch.getAttribute("aria-expanded"), "true", "mobile Search announces its expanded state");
assert.equal(mobileSearch.getAttribute("aria-pressed"), "true", "mobile Search announces its pressed state");
assert.equal(mobileSearch.getAttribute("aria-current"), "page", "open search is the active mobile destination");
clickMobileSearch();
assert.equal(searchBox.classList.contains("open"), false, "second mobile Search press closes the search box");
assert.equal(mobileSearch.getAttribute("aria-expanded"), "false", "closed search resets expanded state");
assert.equal(mobileSearch.getAttribute("aria-pressed"), "false", "closed search resets pressed state");
assert.equal(discover.getAttribute("aria-current"), "page", "closing an empty search restores the current view");
assert.equal(document.activeElement, mobileSearch, "closing mobile Search should restore focus to the visible dock control");

searchToggle.click();
assert.equal(mobileSearch.getAttribute("aria-expanded"), "true", "desktop search toggle synchronizes mobile expanded state");
searchToggle.click();
assert.equal(mobileSearch.getAttribute("aria-expanded"), "false", "desktop search close synchronizes mobile expanded state");

emitDocument("storyspace:view-changed", { detail: { view: "mylist" } });
assert.equal(library.getAttribute("aria-current"), "page", "underlying view is selected before search");
searchInput.value = "star";
emitDocument("storyspace:view-changed", { detail: { view: "search" } });
assert.equal(mobileSearch.getAttribute("aria-current"), "page", "search results remain the active destination while a query exists");
assert.equal(mobileSearch.getAttribute("aria-expanded"), "false", "results do not falsely announce the search panel as open");
searchBox.classList.remove("open");
searchInput.value = "";
searchInput.dispatch("keydown", { key: "Escape" });
assert.equal(library.getAttribute("aria-current"), "page", "clearing a dismissed search restores the previous view");
assert.equal(mobileSearch.getAttribute("aria-current"), null, "clearing a dismissed search removes its active state");
pendingTimers.splice(0);
document.activeElement = searchInput;
searchInput.value = "";
searchBox.classList.remove("open");
searchInput.dispatch("keydown", { key: "Escape" });
pendingTimers.splice(0).forEach(callback => callback());
assert.equal(document.activeElement, mobileSearch, "Escape should return focus to the visible mobile Search control");

emitDocument("storyspace:view-changed", { detail: { view: "mylist" } });
assert.equal(library.getAttribute("aria-current"), "page", "view changes update the active mobile destination");
assert.equal(window.StoryspaceMobileNavigation.currentView, "mylist", "navigation exposes the latest non-search view");
nav.dispatch("click", { target: continueButton });
assert.deepEqual(routedViews, ["continue"], "Continue dock destination must invoke the application view router");
assert.equal(continueButton.getAttribute("aria-current"), "page", "Continue dock destination must become active after navigation");
document.activeElement = searchInput;
searchInput.tagName = "INPUT";
searchInput.type = "search";
emitDocument("focusin", { target: searchInput });
assert.equal(document.body.classList.contains("mobile-keyboard-focused"), true, "text entry focus should hide the mobile dock while the keyboard is open");
document.activeElement = discover;
emitDocument("focusout", { target: searchInput });
pendingTimers.splice(0).forEach(callback => callback());
assert.equal(document.body.classList.contains("mobile-keyboard-focused"), false, "dock should return after focus leaves text entry");
const checkboxInput = new FakeElement("checkbox");
checkboxInput.tagName = "INPUT";
checkboxInput.type = "checkbox";
document.activeElement = checkboxInput;
emitDocument("focusin", { target: checkboxInput });
assert.equal(document.body.classList.contains("mobile-keyboard-focused"), false, "non-text controls should not hide the mobile dock");

const appSource = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
assert.ok(appSource.includes("window.showView=showView;"), "application view router must be exposed for dock destinations without a top navigation link");
const navCss = fs.readFileSync(path.join(__dirname, "mobile-bottom-nav.css"), "utf8");
for (const token of ["forced-colors:active", "pointer:fine", "orientation:landscape", "safe-area-inset-left", "min-height:44px", "aria-current"]) {
  assert.ok(navCss.includes(token), "mobile navigation styling missing: " + token);
}
console.log("Storyspace mobile navigation tests passed: search toggle symmetry, desktop/mobile ARIA synchronization, query state, Escape cleanup, view changes and keyboard-aware dock visibility.");
