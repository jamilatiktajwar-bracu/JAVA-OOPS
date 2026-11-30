"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const listeners = new Map();
const modal = { hidden: true };
function FocusElement(name) {
  this.name = name;
  this.isConnected = true;
  this.disabled = false;
  this.focusable = true;
  this.hiddenAncestor = false;
  this.focused = false;
  this.focusOptions = null;
}
FocusElement.prototype.matches = function () { return this.focusable; };
FocusElement.prototype.closest = function () { return this.hiddenAncestor ? { hidden: true } : null; };
FocusElement.prototype.focus = function (options) {
  this.focused = true;
  this.focusOptions = options;
  document.activeElement = this;
};
const mainContent = new FocusElement("main");
const trigger = new FocusElement("movie-card");
const closeButton = new FocusElement("modal-close");
const document = {
  activeElement: trigger,
  getElementById(id) {
    return id === "modalBackdrop" ? modal : id === "mainContent" ? mainContent : null;
  },
  addEventListener(name, callback) {
    if (!listeners.has(name)) listeners.set(name, []);
    listeners.get(name).push(callback);
  },
  dispatch(name) {
    for (const callback of listeners.get(name) || []) callback({ type: name });
  }
};

const source = fs.readFileSync(path.join(__dirname, "details-modal-focus.js"), "utf8");
vm.runInNewContext(source, { document }, { filename: "details-modal-focus.js" });

document.dispatch("storyspace:details-before-open");
modal.hidden = false;
// Opening another title inside the same dialog must not replace the original trigger.
document.activeElement = closeButton;
document.dispatch("storyspace:details-before-open");
modal.hidden = true;
document.dispatch("storyspace:details-closed");
assert.equal(trigger.focused, true, "close should restore focus to the original movie-card trigger");
assert.deepEqual(trigger.focusOptions, { preventScroll: true }, "restoration should not jump the page");
assert.equal(closeButton.focused, false, "nested story opens must preserve the first trigger");

const removedTrigger = new FocusElement("removed-card");
removedTrigger.isConnected = false;
document.activeElement = removedTrigger;
document.dispatch("storyspace:details-before-open");
modal.hidden = false;
modal.hidden = true;
document.dispatch("storyspace:details-closed");
assert.equal(mainContent.focused, true, "a removed trigger should fall back to main content");

const hiddenTrigger = new FocusElement("hidden-card");
hiddenTrigger.hiddenAncestor = true;
document.activeElement = hiddenTrigger;
document.dispatch("storyspace:details-before-open");
modal.hidden = false;
modal.hidden = true;
document.dispatch("storyspace:details-closed");
assert.equal(mainContent.focused, true, "a hidden trigger should fall back to main content");

process.stdout.write("Storyspace modal-focus tests passed: trigger restore, nested dialogs, removed and hidden trigger fallback.\n");
