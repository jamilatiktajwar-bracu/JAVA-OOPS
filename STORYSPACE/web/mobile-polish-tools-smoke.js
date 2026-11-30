"use strict";
const assert=require("node:assert/strict"),tools=require("./mobile-polish-tools.js");
assert.equal(tools.shouldShowBackToTop(600,true),true);assert.equal(tools.shouldShowBackToTop(200,true),false);assert.equal(tools.shouldShowBackToTop(900,false),false);assert.equal(tools.shouldShowBackToTop(560,true),true);assert.equal(tools.motionBehavior(true),"auto");assert.equal(tools.motionBehavior(false),"smooth");
console.log("Storyspace mobile polish tests passed: mobile-only threshold and reduced-motion behavior.");
