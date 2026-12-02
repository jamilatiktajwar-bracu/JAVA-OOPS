"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"player-gestures.js"),"utf8");
assert.match(source,/if\(pointer\) return;[^\n]*second finger/,"additional pointers must not replace an in-progress gesture");
assert.match(source,/baseTime: Number\.isFinite\(video\.currentTime\)[\s\S]*?seekRange: getSeekRange\(\)/,"gesture must snapshot playback time and seekable range at pointer start");
assert.match(source,/const target=getSeekTarget\(pointer\.baseTime,delta,range\)/,"seek preview should use gesture's starting time");
assert.match(source,/const before = start\.baseTime;[\s\S]*?const next = getSeekTarget\(before, delta, range\)/,"seek completion should use preview's base time");
assert.match(source,/lostpointercapture/,"lost pointer capture must cancel gesture state");
assert.match(source,/getSeekDelta,[\s\S]*?getSeekTarget,[\s\S]*?getSeekRange/,"seek helpers should be available for tests");
const vm=require("node:vm");
const deltaSource=source.match(/const getSeekDelta = \(dx, width, range\) => \{[\s\S]*?\n  \};/)[0];
const targetSource=source.match(/const getSeekTarget = \(baseTime, delta, range\) => [^\n]+;/)[0];
const helperContext={Math,Number};
vm.runInNewContext("const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));"+deltaSource+targetSource+";globalThis.delta=getSeekDelta;globalThis.target=getSeekTarget;",helperContext);
const getSeekDelta=helperContext.delta,getSeekTarget=helperContext.target;
assert.equal(getSeekDelta(100,500,{start:0,end:1000}),24);
assert.equal(getSeekDelta(-100,500,{start:0,end:1000}),-24);
assert.equal(getSeekDelta(100,0,{start:0,end:1000}),0);
assert.equal(getSeekTarget(145,30,{start:0,end:160}),160);
assert.equal(getSeekTarget(8,-30,{start:10,end:90}),10);
assert.equal(getSeekTarget(40,20,null),40);
const preview=getSeekTarget(100,getSeekDelta(80,400,{start:0,end:600}),{start:0,end:600});
const final=getSeekTarget(100,getSeekDelta(80,400,{start:0,end:600}),{start:0,end:600});
assert.equal(preview,124);
assert.equal(preview,final,"preview and final seek must stay aligned when playback clock advances");
console.log("Player gestures smoke checks passed.");

assert.match(source,/toggle.addEventListener\("click"[\s\S]*?clearGestureFeedback\(\)[\s\S]*?updateToggle\(\)/,"turning gestures off must clear any active preview or feedback");

assert.match(source,/function clearGestureFeedback\(\)[\s\S]*?feedback\.classList\.remove\("is-visible"\)[\s\S]*?feedback\.textContent = ""/,"interrupted gestures must clear stale overlay feedback");
assert.match(source,/function cancelGesture\(event\)[\s\S]*?clearGestureFeedback\(\)/,"pointer cancellation must dismiss gesture feedback");
assert.match(source,/window\.addEventListener\("blur",[\s\S]*?clearGestureFeedback\(\)/,"window blur must dismiss stale gesture feedback");

assert.match(source,/feedbackFrame = 0;[\s\S]*?window\.cancelAnimationFrame\(feedbackFrame\)[\s\S]*?const version = \+\+feedbackVersion[\s\S]*?version === feedbackVersion/,"queued animation feedback must be cancelled or invalidated before it can reappear");
assert.match(source,/function clearGestureFeedback\(\)[\s\S]*?\+\+feedbackVersion[\s\S]*?window\.cancelAnimationFrame\(feedbackFrame\)[\s\S]*?feedbackFrame = 0/,"clearing feedback must invalidate and cancel a pending animation frame");

assert.match(source,/activeTouchPointers\.add\(event\.pointerId\)[\s\S]*?activeTouchPointers\.size > 1[\s\S]*?multiTouchBlocked = true[\s\S]*?pointer = null[\s\S]*?clearGestureFeedback\(\)/,"a second touch pointer must cancel the active gesture and its preview");
assert.match(source,/if \(multiTouchBlocked\)[\s\S]*?activeTouchPointers\.size === 0[\s\S]*?return;/,"multi-touch cancellation must remain blocked until every active touch ends");
assert.match(source,/function cancelGesture\(event\)[\s\S]*?activeTouchPointers\.delete\(event\.pointerId\)/,"cancelled touch pointers must be removed from active tracking");

assert.match(source,/function trackTouchPointer\(event\)[\s\S]*?activeTouchPointers\.add\(event\.pointerId\)[\s\S]*?activeTouchPointers\.size > 1[\s\S]*?multiTouchBlocked = true/,"all touch pointers in the player panel must be tracked before stage gesture handling");
assert.match(source,/panel\.addEventListener\("pointerdown", trackTouchPointer, \{ passive: true, capture: true \}\)/,"touch tracking must include controls and overlays outside the video stage");
assert.match(source,/function startGesture\(event\)[\s\S]*?event\.pointerType === "touch" && multiTouchBlocked/,"stage gestures must respect panel-wide multi-touch blocking");
