"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = name => fs.readFileSync(path.join(__dirname, name), "utf8");
const runtime = read("profile-menu-a11y.js");
const html = read("index.html");
const sw = read("sw.js");
const profileCss = read("profile-mobile-refinement.css");
const profileSurfaceCss = read("profile-surface-polish.css");
assert.ok(html.indexOf('<script src="app.js" defer></script>') < html.indexOf('<script src="profile-menu-a11y.js" defer></script>'), "deferred profile menu keyboard layer must load after the application controller");
assert.match(html, /id="profileMenu" role="menu"/, "profile panel must retain its menu semantics");
assert.ok(sw.includes('"./profile-menu-a11y.js"'), "PWA shell must cache the profile menu keyboard layer");
assert.ok(html.includes('href="profile-mobile-refinement.css"'), "mobile profile refinements must be linked");
assert.ok(html.includes('href="profile-surface-polish.css"'), "profile surface accessibility styles must be linked");
for (const token of ["68dvh", "overscroll-behavior:contain", "min-height:44px", "safe"]) {
  if (token === "safe") continue;
  assert.ok(profileCss.includes(token), "mobile profile refinement missing: " + token);
}
assert.ok(profileCss.includes("position:sticky"), "profile identity row should stay visible while scrolling");
assert.ok(profileCss.includes("calc(100dvh"), "mobile profile menu should respect the visible safe area");
assert.ok(profileCss.includes("min-height:46px"), "mobile profile actions should have comfortable touch targets");
assert.ok(profileCss.includes("touch-action:manipulation"), "mobile profile actions should avoid delayed touch handling");
for (const token of ['"ArrowDown"', '"ArrowUp"', '"Home"', '"End"', 'event.key === "Tab"', 'event.key === "Tab"']) {
  assert.ok(runtime.includes(token), "keyboard behavior missing: " + token);
}

const listeners = {};
const docListeners = {};
const active = { value: null };
function makeItem(name, hidden = false) {
  return {
    name, hidden, attrs: {}, tabIndex: -1,
    setAttribute(key, value) { this.attrs[key] = String(value); },
    getAttribute(key) { return this.attrs[key] ?? null; },
    focus() { active.value = this; },
    closest(selector) { return selector === "button" ? this : null; }
  };
}
const first = makeItem("first"), second = makeItem("second"), hidden = makeItem("hidden", true), third = makeItem("third");
const items = [first, second, hidden, third];
const menu = {
  hidden: true, dataset: {}, attrs: {},
  classList: {
    open: false,
    contains(name) { return name === "open" && this.open; }
  },
  setAttribute(key, value) { this.attrs[key] = String(value); },
  querySelectorAll() { return items; },
  contains(target) { return items.includes(target); },
  addEventListener(type, fn) { listeners["menu:" + type] = fn; }
};
const trigger = {
  attrs: {},
  setAttribute(key, value) { this.attrs[key] = String(value); },
  contains(target) { return target === this; },
  focus() { active.value = this; },
  addEventListener(type, fn) { listeners["trigger:" + type] = fn; },
  click() {
    menu.classList.open = !menu.classList.open;
    menu.hidden = !menu.classList.open;
    listeners["trigger:click"]?.();
  }
};
const document = {
  getElementById(id) { return id === "profileMenu" ? menu : trigger; },
  addEventListener(type, fn) { (docListeners[type] ||= []).push(fn); }
};
vm.runInNewContext(runtime, { document }, { filename: "profile-menu-a11y.js" });
assert.equal(first.attrs.role, "menuitem");
assert.equal(first.tabIndex, -1);
trigger.click();
assert.equal(menu.hidden, false, "trigger should open the menu");
assert.equal(active.value, first, "opening should focus the first available menu item");
assert.equal(first.tabIndex, 0);
assert.equal(hidden.tabIndex, -1, "hidden menu items must not enter the roving tab order");

function key(target, keyName, shiftKey = false) {
  let prevented = false;
  listeners["menu:keydown"]({
    target, key: keyName, shiftKey,
    preventDefault() { prevented = true; }
  });
  return prevented;
}
assert.equal(key(first, "ArrowDown"), true);
assert.equal(active.value, second, "ArrowDown should advance focus");
assert.equal(key(second, "ArrowDown"), true);
assert.equal(active.value, third, "hidden items must be skipped");
assert.equal(key(third, "ArrowDown"), true);
assert.equal(active.value, first, "ArrowDown should wrap to the first item");
assert.equal(key(first, "ArrowUp"), true);
assert.equal(active.value, third, "ArrowUp should wrap to the last item");
assert.equal(key(third, "Home"), true);
assert.equal(active.value, first, "Home should focus the first item");
assert.equal(key(first, "End"), true);
assert.equal(active.value, third, "End should focus the last item");

key(third, "Tab", true);
assert.equal(menu.hidden, true, "Shift+Tab should close the menu before returning to its trigger");
assert.ok(items.every(item => item.tabIndex === -1), "closed menu items must be removed from the tab order");

trigger.click();
const outside = { closest() { return null; } };
docListeners.focusin[0]({ target: outside });
assert.equal(menu.hidden, true, "moving focus outside should close the menu");
assert.ok(items.every(item => item.tabIndex === -1), "focus dismissal must reset roving tab stops");

trigger.click();
assert.equal(menu.hidden, false, "menu should reopen for Escape regression");
let escapePrevented = false;
listeners["menu:keydown"]({ target: first, key: "Escape", preventDefault() { escapePrevented = true; } });
assert.equal(escapePrevented, true, "Escape should prevent its default action");
assert.equal(menu.hidden, true, "Escape should close the profile menu");
assert.equal(active.value, trigger, "Escape should return focus to the profile trigger");
assert.ok(items.every(item => item.tabIndex === -1), "Escape dismissal should remove menu items from the tab order");
console.log("Storyspace profile menu accessibility tests passed: roving focus, Arrow/Home/End navigation, hidden-item skipping, Shift+Tab dismissal and outside-focus closure.");

assert.ok(profileSurfaceCss.includes("forced-colors:active"), "profile menu must remain legible in high-contrast mode");
assert.ok(profileSurfaceCss.includes("aria-disabled"), "disabled profile actions must have a clear non-interactive state");
assert.ok(profileSurfaceCss.includes("env(safe-area-inset-bottom)"), "profile menu height must account for device safe areas");
assert.ok(profileSurfaceCss.includes("pointer:fine"), "hover styling must be limited to precise pointer devices");
