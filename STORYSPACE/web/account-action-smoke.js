"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const Action = require("./account-action.js");

const token = "AbC-123_xYzAbC-123_xYzAbC-123_xYzAbC-123_xY"; // 43-char base64url shape
assert.equal(Action.tokenFromSearch("?token=" + token), token);
assert.equal(Action.tokenFromSearch("?token=" + token + "&next=/x"), token);
assert.equal(Action.tokenFromSearch(""), "");
assert.equal(Action.tokenFromSearch("?token=short"), "");
assert.equal(Action.tokenFromSearch("?token=" + "a".repeat(201)), "");
assert.equal(Action.tokenFromSearch("?token=" + encodeURIComponent("bad token with spaces!!")), "");
assert.equal(Action.tokenFromSearch("?other=" + token), "");

assert.equal(Action.passwordProblem("strong-pass-1", "strong-pass-1"), "");
assert.match(Action.passwordProblem("short", "short"), /8–72/);
assert.match(Action.passwordProblem("x".repeat(73), "x".repeat(73)), /8–72/);
assert.match(Action.passwordProblem("strong-pass-1", "strong-pass-2"), /do not match/);

assert.equal(Action.confirmErrorMessage(401, "This link is invalid. Request a new one."),
  "This link is invalid. Request a new one.");
assert.match(Action.confirmErrorMessage(401, "This link has expired or was already used. Request a new one."),
  /expired/);
assert.doesNotMatch(Action.confirmErrorMessage(500, "jdbc:postgresql://secret-host"),
  /secret-host/, "server internals must never reach the page");
assert.match(Action.confirmErrorMessage(429, ""), /Too many/);
assert.match(Action.confirmErrorMessage(503, ""), /not configured/);
assert.match(Action.confirmErrorMessage(0, ""), /stays valid/);

assert.match(Action.resetRequestMessage(202), /If an account exists/);
assert.match(Action.resetRequestMessage(503), /not connected yet, so no link was sent/);
assert.match(Action.resetRequestMessage(429), /Too many/);
assert.match(Action.verifyRequestMessage(200), /48 hours/);
assert.match(Action.verifyRequestMessage(503), /not connected yet, so nothing was sent/);

// Landing pages: token hygiene + wiring.
for (const [file, kind, endpoint] of [
  ["verify-email.html", "verify", "verify-email/confirm"],
  ["reset-password.html", "reset", "password-reset/confirm"],
]) {
  const html = fs.readFileSync(path.join(__dirname, file), "utf8");
  assert.ok(html.includes('name="referrer" content="no-referrer"'), file + " must not leak the token via Referer");
  assert.ok(html.includes("noindex"), file + " must stay out of search indexes");
  assert.ok(html.includes('src="account-action.js"'), file + " must load the action logic");
  assert.ok(html.includes('init("' + kind + '")'), file + " must init as " + kind);
  assert.ok(!/localStorage|sessionStorage/.test(html), file + " must never persist the token");
}
const logic = fs.readFileSync(path.join(__dirname, "account-action.js"), "utf8");
assert.ok(logic.includes("replaceState"), "token must be stripped from the address bar/history");
assert.ok(logic.includes("verify-email/confirm") && logic.includes("password-reset/confirm"),
  "both confirm endpoints must be wired");
assert.ok(!/console\./.test(logic), "the token must never be logged");
const reset = fs.readFileSync(path.join(__dirname, "reset-password.html"), "utf8");
assert.ok(reset.includes('autocomplete="new-password"'), "reset form needs new-password autocomplete");
assert.ok(reset.includes('id="confirmPassword"'), "reset form needs a confirm field");

console.log("account-action-smoke: ok");
