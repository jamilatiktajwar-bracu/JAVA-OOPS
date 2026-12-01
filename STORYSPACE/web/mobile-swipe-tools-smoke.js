"use strict";
const assert=require("node:assert/strict"),tools=require("./mobile-swipe-tools.js");
assert.equal(tools.direction(-120,8),"next");assert.equal(tools.direction(120,-10),"previous");
assert.equal(tools.direction(-40,0),"");assert.equal(tools.direction(-140,90),"");assert.equal(tools.direction(-100,90),"");
const routes=["home","mylist","continue"];
assert.equal(tools.nextView(routes,"home","next"),"mylist");assert.equal(tools.nextView(routes,"continue","next"),"");assert.equal(tools.nextView(routes,"mylist","previous"),"home");
assert.equal(tools.shouldTrack({closest(selector){return selector==="#mainContent"?{}:null}}),true);
assert.equal(tools.shouldTrack({closest(selector){return selector==="#mainContent"?{}:selector.includes("button")?{}:null}}),false);
console.log("Storyspace mobile swipe tests passed: thresholds, direction, route bounds and interactive-target exclusions.");

// Mobile search action must be idempotent: repeated activation should never close an already-open search.
const navSource=require("node:fs").readFileSync(require("node:path").join(__dirname,"mobile-bottom-nav.js"),"utf8");
assert.match(navSource,/searchBox && !searchBox\.classList\.contains\("open"\)[\s\S]*?search-toggle/,"mobile search button must only open a closed search box");
console.log("Mobile navigation regression passed: search action opens idempotently.");
