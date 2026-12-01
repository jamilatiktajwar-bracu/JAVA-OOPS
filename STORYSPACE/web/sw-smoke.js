"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

(async()=>{
  const listeners=new Map(),deleted=[];
  let claimed=false,skippedWaiting=false;
  const names=["storyspace-shell-v140","storyspace-shell-v141","storyspace-shell-v146","storyspace-shell-v147","storyspace-shell-v148","storyspace-shell-v213","storyspace-shell-v214","storyspace-shell-v215","storyspace-shell-v216","storyspace-shell-v217","storyspace-shell-v218","storyspace-shell-v219","storyspace-shell-v220","storyspace-shell-v221","storyspace-shell-v222","storyspace-shell-v223","storyspace-shell-v224","storyspace-shell-v225","storyspace-shell-v226","storyspace-shell-v227","storyspace-shell-v228","storyspace-shell-v229","storyspace-shell-v230","storyspace-shell-v231","storyspace-shell-v232","storyspace-runtime-v2","storyspace-runtime-v3","storyspace-offline-media-v1","another-app-cache"];
  const caches={keys:async()=>[...names],delete:async name=>{deleted.push(name);return true}};
  const self={
    addEventListener:(type,listener)=>listeners.set(type,listener),
    skipWaiting:async()=>{skippedWaiting=true},
    clients:{claim:async()=>{claimed=true}}
  };
  const source=fs.readFileSync(path.join(__dirname,"sw.js"),"utf8");
  const activeShell=source.match(/const SHELL_CACHE = "([^"]+)"/)?.[1];
  assert.ok(source.includes('"./player-timeline-tools.js"'),"player timeline helpers must be part of the offline shell");
  assert.ok(source.includes('"./profile-menu-a11y.js"'),"profile menu keyboard support must be part of the offline shell");
  assert.ok(source.includes('"./player-mobile-comfort.css"'),"mobile player ergonomics must be part of the offline shell");
  assert.ok(source.includes('"./browse-visual-refinement.css"'),"Browse visual refinements must be part of the offline shell");
  assert.ok(source.includes('"./universe-mobile-polish.css"'),"My Universe mobile controls must be part of the offline shell");
  const index=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
  assert.ok(index.includes('href="player-mobile-comfort.css"'),"mobile player ergonomics stylesheet must be linked");
  const mobileCss=fs.readFileSync(path.join(__dirname,"player-mobile-comfort.css"),"utf8");
  assert.ok(mobileCss.includes("min-height:44px"),"mobile player controls must have touch-friendly targets");
  assert.ok(mobileCss.includes("orientation:landscape"),"short landscape player layouts must be handled");
  assert.ok(activeShell,"service worker must declare an active shell cache");
  const profileCss=fs.readFileSync(path.join(__dirname,"styles.css"),"utf8");
  assert.ok(profileCss.includes(".profiles-panel{"),"profile manager must have dedicated layout styling");
  assert.ok(profileCss.includes("env(safe-area-inset-top)"),"profile manager should account for device safe areas");
  assert.ok(profileCss.includes("min-height:46px"),"profile switching controls should have comfortable touch targets");
  names.push(activeShell);
  vm.runInNewContext(source,{self,caches,Promise,URL,Response,fetch:async()=>new Response("")},{filename:"sw.js"});
  const activate=listeners.get("activate");
  assert.equal(typeof activate,"function","service worker must register an activate handler");
  let activation;
  activate({waitUntil(promise){activation=promise}});
  await activation;
  assert.equal(claimed,true,"new service worker should claim existing clients after activation");
  assert.equal(skippedWaiting,false,"activation must not unexpectedly trigger install-time skipWaiting");
  assert.equal(deleted.includes("storyspace-shell-v140"),true,"previous shell caches should be removed");
  assert.equal(deleted.includes("storyspace-shell-v214"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v219"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v220"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v221"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v222"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v223"),true,"latest previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v230"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v231"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v232"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v233"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v234"),true,"immediately previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v224"),true,"latest previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v218"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v217"),true,"previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v215"),true,"latest previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v141"),true,"previous shell caches should be removed");
  assert.equal(deleted.includes("storyspace-shell-v146"),true,"most recent previous shell cache should be removed");
  assert.equal(deleted.includes("storyspace-shell-v147"),true,"previous report shell should be removed");
  assert.equal(deleted.includes("storyspace-shell-v148"),true,"previous community shell should be removed");
  assert.equal(deleted.includes("storyspace-runtime-v2"),true,"obsolete runtime caches should be removed");
  assert.equal(deleted.includes(activeShell),false,"active shell cache must survive activation");
  assert.equal(deleted.includes("storyspace-runtime-v3"),false,"active runtime cache must survive activation");
  assert.equal(deleted.includes("storyspace-offline-media-v1"),false,"offline media must survive a service-worker update");
  assert.equal(deleted.includes("another-app-cache"),false,"unrelated application caches must not be touched");
  process.stdout.write("Storyspace service-worker runtime tests passed: old shell/runtime cleanup, current cache preservation, offline media retention and client claiming.\n");
})().catch(error=>{console.error(error);process.exitCode=1});
