"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const root=__dirname;
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");

const slash=String.fromCharCode(92),quote=String.fromCharCode(34);
assert.ok(app.includes("replace(/("+slash+"p{Script=Latin})"+slash+"p{M}+/gu,"+quote+"$1"+quote+")"),"search should strip accent marks attached to Latin letters only");
assert.ok(app.includes("replace(/[^"+slash+"p{L}"+slash+"p{M}"+slash+"p{N}+]+/gu,"+quote+" "+quote+")"),"search should preserve Bengali and other scripts combining marks");
const helper=app.match(/function discoveryQueryFor\(key,value\)\{[^\n]+\}/);
assert.ok(helper,"multi-word browse navigation must use the shared query-token helper");
const helperContext={};
vm.runInNewContext(helper[0]+";globalThis.build=discoveryQueryFor;",helperContext);
assert.equal(helperContext.build("genre","Science Fiction"),'genre:"Science Fiction"');
assert.equal(helperContext.build("genre","Sci-Fi"),"genre:Sci-Fi");
assert.equal(helperContext.build("genre",'Mystery "Noir"'), 'genre:"Mystery \\"Noir\\\""');
assert.equal(app.split('discoveryQueryFor("genre",genre)').length-1,2,"Browse genre rail and empty-state shortcuts must both use quoted query tokens");

assert.ok(app.includes("function openDetails(m){\n window.StoryspaceDetailsTabs?.reset?.();"),"opening another title must reset Details to Overview");
assert.equal((app.match(/storyspace:player-before-open/g)||[]).length,2,"both title and episode playback paths must save the launch focus");
assert.equal((app.match(/storyspace:player-opened/g)||[]).length,2,"both playback paths must focus the player after opening");
assert.ok(app.includes('new CustomEvent("storyspace:player-closed")'),"closing Player must restore focus to the launch control");
assert.ok(app.includes('function closeDetails(){const modal=$("modalBackdrop");if(!modal||modal.hidden)return;'),"repeated Details close calls must not steal the launch focus during Player open");
assert.ok(html.includes('<script src="player-modal-focus.js" defer></script>'),"player focus controller must be deferred and loaded once from the app shell");
assert.ok(sw.includes('"./player-modal-focus.js"')&&/const SHELL_CACHE = "storyspace-shell-v(\\d+)"/.test(sw)&&Number(sw.match(/const SHELL_CACHE = "storyspace-shell-v(\\d+)"/)?.[1])>=324,"player focus controller must be available from the current offline shell");

assert.ok(app.includes("const synced=await syncAccount();"),"Login must inspect the account-sync result");
assert.ok(app.includes('if(!synced||!personalized.token||!personalized.account)throw new Error('),"Login must not report success when account sync fails");
assert.ok(app.includes("personalized.token=previousSession.token;personalized.account=previousSession.account;"),"Login errors must restore the previous in-memory session");
assert.ok(app.includes('if(previousSession.token)storage.set("storyspace.token",previousSession.token);else storage.remove("storyspace.token");'),"Login errors must restore or clear persisted token state consistently");
assert.ok(app.includes('storage.set("storyspace.myUniverse",JSON.stringify([...state.list]));savePrefs();updateAccountUI();renderHome();'),"Login rollback must restore the guest library and refresh account UI");

const smartViews=fs.readFileSync(path.join(root,"universe-smart-views.js"),"utf8");
assert.ok(app.includes('profileId:()=>String(activeLocalProfile?.id||"guest")'),"the application must expose the selected local profile through the Universe bridge");
assert.ok(smartViews.includes("win.StoryspaceUniverseBridge?.profileId?.()"),"Smart Views must use the selected profile id instead of a module-local variable");
assert.ok(smartViews.includes("shouldRefreshStorageEvent(e.key,storageKey())"),"My Universe Smart Views must handle browser storage reset events");
assert.ok(smartViews.includes('e.key===null?"Saved views cleared after device storage was reset."'),"My Universe must explain why saved views disappeared after a storage reset");

const cardStart=app.indexOf("function card(m)");
const cardEnd=app.indexOf("\nfunction ",cardStart+1);
const cardSource=app.slice(cardStart,cardEnd>cardStart?cardEnd:undefined);
assert.ok(cardSource.includes('image.loading="lazy"'),"catalogue poster images must load lazily");
assert.ok(cardSource.includes('image.decoding="async"'),"catalogue poster images must decode asynchronously");
assert.ok(cardSource.includes('image.fetchPriority="low"'),"catalogue poster images must not compete with critical content");
assert.ok(app.includes("let searchDebounceTimer=0;")&&app.includes('window.setTimeout(()=>{if($("searchInput").value===query)search(query)},100)'),"search input must debounce rapid typing");
assert.ok(app.includes("let scrollFramePending=false;")&&app.includes("window.requestAnimationFrame("),"scroll-driven UI work must be frame-coalesced");
assert.ok(html.includes('href="performance-stability.css"'),"runtime performance stylesheet must be linked");
assert.ok(sw.includes('"./performance-stability.css"'),"runtime performance stylesheet must be precached for offline use");

console.log("Storyspace interaction-path regression tests passed: Unicode and multi-word Browse/Search, Details reset, Player focus lifecycle, Smart Views storage recovery and Login session rollback.");
