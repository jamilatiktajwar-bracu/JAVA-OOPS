"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const observerInstances = [];
class Focusable {
  constructor(name, parent = null) {
    this.name = name;
    this.parent = parent;
    this.isConnected = true;
    this.disabled = false;
    this.hiddenAncestor = false;
    this.focused = false;
  }
  matches() { return !this.disabled; }
  closest() { return this.hiddenAncestor ? { hidden: true } : null; }
  focus(options) {
    this.focused = true;
    this.options = options;
    document.activeElement = this;
  }
}
class DialogRoot {
  constructor(id) {
    this.id = id;
    this.hidden = true;
    this.close = new Focusable(id + "-close", this);
    this.dialog = new Focusable(id + "-dialog", this);
  }
  closest() { return null; }
  contains(target) { return target === this.close || target === this.dialog; }
  querySelector(selector) {
    if (selector === ".modal-close") return this.close;
    if (selector === '[role="dialog"]') return this.dialog;
    if (selector.startsWith("button")) return this.close;
    return null;
  }
}
const ids = ["adminBackdrop", "subscriptionBackdrop", "authBackdrop", "profilesBackdrop", "preferencesBackdrop"];
const roots = Object.fromEntries(ids.map(id => [id, new DialogRoot(id)]));
const mainContent = new Focusable("main");
const document = {
  activeElement: null,
  documentElement: {},
  getElementById(id) { return roots[id] || (id === "mainContent" ? mainContent : null); }
};
class MutationObserverMock {
  constructor(callback) { this.callback = callback; observerInstances.push(this); }
  observe(target, options) { this.target = target; this.options = options; }
}
const window = {};
const appSource = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
assert.ok(appSource.includes("[inert]") && appSource.includes("aria-hidden"), "global modal focus trap must ignore inert and hidden content");
assert.ok(appSource.includes("aria-disabled"), "global modal focus trap must skip aria-disabled controls");
const source = fs.readFileSync(path.join(__dirname, "dialog-focus-manager.js"), "utf8");
assert.ok(source.includes("aria-disabled"), "dialog focus restoration must reject aria-disabled controls");
vm.runInNewContext(source, { document, MutationObserver: MutationObserverMock, window }, { filename: "dialog-focus-manager.js" });
assert.equal(observerInstances.length, 1, "dialog manager must observe visibility changes");
assert.equal(Array.from(observerInstances[0].options.attributeFilter).join(","), "hidden,inert,aria-hidden");
const sync = () => observerInstances[0].callback([]);

const externalTrigger = new Focusable("open-auth");
document.activeElement = externalTrigger;
roots.authBackdrop.hidden = false;
sync();
assert.equal(document.activeElement, roots.authBackdrop.close, "opening an account dialog should focus its close control");

roots.subscriptionBackdrop.hidden = false;
sync();
assert.equal(document.activeElement, roots.subscriptionBackdrop.close, "new top-level dialogs should receive initial focus");
roots.subscriptionBackdrop.hidden = true;
sync();
assert.equal(document.activeElement, roots.authBackdrop.close, "closing a stacked dialog should restore focus inside the underlying dialog");
roots.authBackdrop.hidden = true;
sync();
assert.equal(document.activeElement, externalTrigger, "closing the last dialog should restore its external launch control");

const removedTrigger = new Focusable("removed-trigger");
document.activeElement = removedTrigger;
roots.preferencesBackdrop.hidden = false;
sync();
assert.equal(document.activeElement, roots.preferencesBackdrop.close, "preferences dialog should receive initial focus");
removedTrigger.isConnected = false;
roots.preferencesBackdrop.hidden = true;
sync();
assert.equal(document.activeElement, mainContent, "removed launch controls should fall back to main content");

assert.equal(window.StoryspaceDialogFocus.managedDialogs, 5, "all non-player, non-details modal surfaces should be registered");
assert.equal(window.StoryspaceDialogFocus.openDialogId, null, "closed dialogs should report no open surface");
process.stdout.write("Storyspace dialog focus tests passed: initial focus, stacked dialog restoration, removed trigger fallback and modal registration.\\n");
