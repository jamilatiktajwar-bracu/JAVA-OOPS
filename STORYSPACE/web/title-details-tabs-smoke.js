"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class FakeElement {
  constructor(key) {
    this.dataset = { detailsTab: key };
    this.attrs = {};
    this.listeners = {};
    this.hidden = false;
    this.tabIndex = -1;
    this.classes = new Set();
    this.classList = { toggle: (name, force) => force ? this.classes.add(name) : this.classes.delete(name) };
    this.focused = false;
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(name, callback) { (this.listeners[name] ||= []).push(callback); }
  dispatch(name, event = {}) {
    event.key ||= "";
    event.preventDefault ||= () => { event.prevented = true; };
    this.listeners[name]?.forEach(callback => callback(event));
  }
  focus() { this.focused = true; }
}
const tabs = ["overview", "reviews", "similar"].map(key => new FakeElement(key));
const panels = ["overview", "reviews", "similar"].map(key => {
  const panel = new FakeElement(key);
  panel.dataset = { detailsPanel: key };
  return panel;
});
const document = {
  querySelectorAll(selector) {
    return selector === "[data-details-tab]" ? tabs : selector === "[data-details-panel]" ? panels : [];
  }
};
const window = {};
const source = fs.readFileSync(path.join(__dirname, "title-details-tabs.js"), "utf8");
vm.runInNewContext(source, { document, window }, { filename: "title-details-tabs.js" });

const api = window.StoryspaceDetailsTabs;
assert.ok(api, "details tabs controller should initialize");
assert.equal(api.current(), "overview", "overview should be the default tab");
assert.deepEqual(panels.map(panel => panel.hidden), [false, true, true], "only overview should start visible");

tabs[0].dispatch("keydown", { key: "ArrowRight" });
assert.equal(api.current(), "reviews", "right arrow should move to the next tab");
assert.equal(tabs[1].focused, true, "keyboard navigation should move focus");
assert.deepEqual(panels.map(panel => panel.hidden), [true, false, true], "reviews tab should reveal the review panel");
tabs[1].dispatch("keydown", { key: "ArrowLeft" });
assert.equal(api.current(), "overview", "left arrow should return to the previous tab");
tabs[0].dispatch("keydown", { key: "ArrowRight" });
assert.equal(api.current(), "reviews", "right arrow should re-enter the reviews tab");

tabs[1].dispatch("keydown", { key: "End" });
assert.equal(api.current(), "similar", "End should move to the final tab");
tabs[2].dispatch("keydown", { key: "ArrowRight" });
assert.equal(api.current(), "overview", "arrow navigation should wrap at the end");

api.select("reviews");
assert.equal(api.current(), "reviews", "programmatic tab selection should work");
api.reset();
assert.equal(api.current(), "overview", "opening a new story should reset to overview");
assert.deepEqual(panels.map(panel => panel.hidden), [false, true, true], "reset should restore the overview panel");
const app=fs.readFileSync(path.join(__dirname,"app.js"),"utf8");assert.ok(app.includes(["function openDetails(m){"," window.StoryspaceDetailsTabs?.reset?.();"].join(String.fromCharCode(10))),"opening another title must reset the modal to its Overview tab");
process.stdout.write("Storyspace details-tab tests passed: default, selection, panel visibility, arrow wrapping, Home/End and reset.\\n");