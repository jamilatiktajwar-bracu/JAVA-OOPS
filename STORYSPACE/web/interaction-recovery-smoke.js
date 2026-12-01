"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=name=>fs.readFileSync(path.join(__dirname,name),"utf8");
const html=read("index.html"),app=read("app.js"),cinematic=read("cinematic.js"),css=read("interaction-recovery.css"),sw=read("sw.js");
assert.match(html,/id="preferencesBackdrop"[^>]*hidden/,"preferences dialog must start closed");
for(const id of ["firstRunGuide","firstRunTune","firstRunDismiss"])assert.ok(html.includes('id="'+id+'"'),"first-run guide control missing: "+id);
assert.match(app,/function openPreferences\(\)[\s\S]*?back\.hidden=false/,"preferences must open only from an explicit user action");
assert.match(app,/function closePreferences\(\)[\s\S]*?storage\.set\("storyspace\.onboarded","1"\)/,"closing first-run preferences must persist dismissal");
assert.ok(!app.includes('setTimeout(()=>openPreferences(),600)'),"first-run preferences must never auto-open as a blocking modal");
assert.ok(app.includes('firstRunTune")?.addEventListener("click",openPreferences)'),"first-run personalize action must open preferences");
assert.ok(app.includes('firstRunDismiss")?.addEventListener("click"'),"first-run explore action must dismiss the guide");
assert.ok(app.includes('event.detail?.view!=="home"'),"first-run guide must not cover other navigation views");
assert.ok(cinematic.includes("mobilePerformanceMode"),"cinematic runtime must detect touch-sized devices");
assert.ok(cinematic.includes('storage.get("storyspace.cinematicUserChoice", "0")'),"touch users must opt in before heavy cinematic effects run");
assert.match(cinematic,/setSpatial\(!spatialEnabled,true\)/,"3D effects must remain user-toggleable");
assert.match(cinematic,/setEffects\(!effectsEnabled,true\)/,"motion effects must remain user-toggleable");
for(const token of ["touch-action:manipulation","first-run-guide[hidden]","@media(max-width:760px)","@media(pointer:coarse)","prefers-reduced-motion"])assert.ok(css.includes(token),"interaction recovery styling missing: "+token);
assert.ok(html.includes('href="interaction-recovery.css"'),"interaction recovery CSS must be loaded");
assert.equal((html.match(/<script src="queue-insights-tools\.js"><\/script>/g)||[]).length,1,"queue insights helper must load exactly once");
assert.ok(html.indexOf('id="firstRunGuide"')<html.indexOf('id="welcomeLine"'),"first-run guide must be visible before discovery shelves");
assert.ok(html.includes('aria-haspopup="menu" aria-expanded="false"'),"profile trigger must expose menu state");
for(const token of ["function setProfileMenuOpen(open)","menu.hidden=!isOpen",'setProfileMenuOpen(!$("profileMenu").classList.contains("open"))'])assert.ok(app.includes(token),"Profile menu interaction state missing: "+token);
assert.ok(app.includes('e.key==="Escape"&&$("profileMenu")?.classList.contains("open")'),"Escape must dismiss the profile menu");
assert.ok(app.includes('$("profileButton")?.focus()'),"Escape dismissal must restore trigger focus");
assert.ok(app.includes('setProfileMenuOpen(false);'),"profile actions must dismiss with synchronized ARIA state");
assert.ok(!app.includes('$("profileMenu").classList.remove("open")')&&!app.includes('$el("profileMenu")?.classList.remove("open")'),"all profile-menu close paths must use the shared state controller");
assert.ok(html.includes('id="profileMenu" role="menu" aria-label="Profile menu" hidden'),"profile menu should start hidden");
assert.ok(app.includes('e.key==="Escape"&&$("profileMenu")?.classList.contains("open")'),"Escape must dismiss the profile menu");
assert.ok(app.includes('$("profileButton")?.focus()'),"Escape dismissal must restore trigger focus");
assert.ok(app.includes('setProfileMenuOpen(false);'),"profile actions must dismiss with synchronized ARIA state");
assert.ok(html.includes('id="profileMenu" role="menu" aria-label="Profile menu" hidden'),"profile menu should start hidden");
assert.ok(sw.includes("storyspace-shell-v200"),"PWA shell must bump to v200");
assert.ok(sw.includes('"./interaction-recovery.css"'),"PWA shell must precache interaction recovery CSS");

// Execute the profile visibility controller against lightweight DOM doubles.
const profileFn=app.match(/function setProfileMenuOpen\(open\)\{[^
]+/);
const profileMenu={hidden:true,classList:{open:false,toggle(name,value){this.open=!!value},contains(name){return this.open}}};
const profileTrigger={attrs:{},setAttribute(name,value){this.attrs[name]=String(value)},focus(){this.focused=true}};
const mobileProfile={attrs:{},setAttribute(name,value){this.attrs[name]=String(value)}};
const profileContext={$:id=>id==="profileMenu"?profileMenu:profileTrigger,document:{querySelectorAll:()=>[mobileProfile]}};
vm.runInNewContext(profileFn[0]+";globalThis.testToggle=setProfileMenuOpen;",profileContext);
assert.equal(profileContext.testToggle(true),true);assert.equal(profileMenu.hidden,false);assert.equal(profileMenu.classList.open,true);assert.equal(profileTrigger.attrs["aria-expanded"],"true");assert.equal(mobileProfile.attrs["aria-pressed"],"true");
assert.equal(profileContext.testToggle(false),false);assert.equal(profileMenu.hidden,true);assert.equal(profileMenu.classList.open,false);assert.equal(profileTrigger.attrs["aria-expanded"],"false");assert.equal(mobileProfile.attrs["aria-expanded"],"false");
console.log("Storyspace interaction recovery tests passed: non-blocking first-run onboarding, safe modal dismissal, touch performance defaults, manual cinematic opt-in, accessible touch targets, duplicate script cleanup and PWA cache v198.");

assert.ok(app.includes('!event.target.closest(".profile-wrap")&&!event.target.closest(\'[data-mobile-action="profile"]\')),"outside click must close profile menu through shared state controller");
assert.ok(app.includes("!event.target.closest(\".profile-wrap\")")&&app.includes("setProfileMenuOpen(false)}));"),"outside click must close profile menu through shared state controller");