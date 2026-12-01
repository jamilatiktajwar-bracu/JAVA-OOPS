"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
let nextFrame = 1;
const frames = new Map();
const window = {
  requestAnimationFrame(callback) { const id = nextFrame++; frames.set(id, callback); return id; },
  cancelAnimationFrame(id) { frames.delete(id); },
  setTimeout(callback) { const id = nextFrame++; frames.set(id, callback); return id; },
  clearTimeout(id) { frames.delete(id); }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "discovery-performance.js"), "utf8"), { window, document: {} });
const tools = window.StoryspacePerformance;
let computes = 0;
const memo = tools.memoize(item => item.id, item => { computes++; return item.value * 2; }, 2);
assert.equal(memo({ id: "a", value: 2 }), 4);
assert.equal(memo({ id: "a", value: 9 }), 4, "memoized values should be reused by key");
memo({ id: "b", value: 3 }); memo({ id: "c", value: 4 });
assert.equal(memo.size(), 2, "memo cache must stay bounded");
memo({ id: "a", value: 5 });
assert.equal(computes, 4, "least-recently-used entries should be evicted");
let calls = [];
const schedule = tools.frameScheduler(value => calls.push(value));
schedule("first"); schedule("latest");
assert.equal(frames.size, 1, "multiple updates in one frame should coalesce");
const [frameId, runFrame] = [...frames.entries()][0];
frames.delete(frameId); runFrame();
assert.deepEqual(calls, ["latest"], "frame scheduler should keep the latest input");
schedule("cancel"); schedule.cancel();
assert.equal(frames.size, 0, "scheduled work should be cancellable");
process.stdout.write("Storyspace performance tests passed: bounded memoization, LRU eviction, frame coalescing and cancellation.\\n");
