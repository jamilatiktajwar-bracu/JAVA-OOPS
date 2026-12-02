"use strict";
const fs=require("node:fs"),path=require("node:path");
const assert=require("node:assert/strict"),tools=require("./mobile-swipe-tools.js");
assert.equal(tools.direction(-120,8),"next");assert.equal(tools.direction(120,-10),"previous");
assert.equal(tools.direction(-40,0),"");assert.equal(tools.direction(-140,90),"");assert.equal(tools.direction(-100,90),"");
assert.equal(tools.shouldCancelSwipe(4,18),true);
assert.equal(tools.shouldCancelSwipe(12,18),true);
assert.equal(tools.shouldCancelSwipe(18,18),false);
assert.equal(tools.shouldCancelSwipe(30,18),false);
assert.equal(tools.shouldCancelSwipe(-8,-22),true);
assert.equal(tools.shouldCancelSwipe(0,17),false);
const routes=["home","mylist","continue"];
assert.equal(tools.nextView(routes,"home","next"),"mylist");assert.equal(tools.nextView(routes,"continue","next"),"");assert.equal(tools.nextView(routes,"mylist","previous"),"home");
assert.equal(tools.shouldTrack({closest(selector){return selector==="#mainContent"?{}:null}}),true);
assert.equal(tools.shouldTrack({closest(selector){return selector==="#mainContent"?{}:selector.includes("button")?{}:null}}),false);
console.log("Storyspace mobile swipe tests passed: thresholds, direction, route bounds and interactive-target exclusions.");

// Mobile search delegates to the shared toggle; its dedicated smoke test covers open, close and focus behavior.
const navSource=require("node:fs").readFileSync(require("node:path").join(__dirname,"mobile-bottom-nav.js"),"utf8");
assert.match(navSource,/searchToggle\?\.click\(\);[\s\S]*?syncSearchState\(\)/,"mobile search must delegate to the shared toggle and synchronize state");
console.log("Mobile navigation regression passed: search action delegates to the shared toggle.");

const navSourceForMultiTouch = fs.readFileSync(path.join(__dirname, "mobile-bottom-nav.js"), "utf8");
assert.match(navSourceForMultiTouch,/event\.touches\?\.length !== 1[\s\S]*?swipeStart = null/,"multi-touch start must cancel swipe navigation");
assert.match(navSourceForMultiTouch,/event\.changedTouches\?\.length !== 1 \|\| \(event\.touches\?\.length \|\| 0\) !== 0[\s\S]*?swipeStart = null/,"multi-touch end must cancel swipe navigation");
console.log("Multi-touch navigation safety assertions passed.");
assert.ok(navSourceForMultiTouch.includes("const dx = touch.clientX - swipeStart.x;") && navSourceForMultiTouch.includes("if (swipeTools.shouldCancelSwipe(dx, dy)) swipeStart = null;"),"vertical scrolling must use the tested cancellation rule");

assert.match(navSourceForMultiTouch,/if \(profileButton\?\.getAttribute\("aria-current"\) === "page"\)[\s\S]*?setActive\(currentView\);[\s\S]*?syncSearchState\(\)/,"closing the profile menu outside must restore the underlying active navigation view");
console.log("Profile navigation state regression assertion passed.");

// Swipe navigation is restricted to the viewport where the mobile dock is available.
assert.ok(navSourceForMultiTouch.includes("if (mobileViewport && !mobileViewport.matches)") && navSourceForMultiTouch.includes("swipeStart = null;"),"desktop touch must not start mobile swipe navigation");
assert.ok(navSourceForMultiTouch.includes("if ((mobileViewport && !mobileViewport.matches) || searchIsOpen()") && navSourceForMultiTouch.includes("swipeStart = null;"),"resizing to desktop during a swipe must cancel navigation");
console.log("Responsive swipe guard assertions passed.");

// Temporary search/profile panels must suppress background swipe navigation.
assert.ok(navSourceForMultiTouch.includes("if (searchIsOpen() || profileMenu?.classList.contains(\"open\"))") && navSourceForMultiTouch.includes("swipeStart = null;"),"opening search or profile must block background swipe navigation");
assert.ok(navSourceForMultiTouch.includes("document.addEventListener(\"touchmove\"") && navSourceForMultiTouch.includes("if (searchIsOpen() || profileMenu?.classList.contains(\"open\"))"),"opening a temporary panel mid-swipe must cancel navigation");
assert.ok(navSourceForMultiTouch.includes("document.addEventListener(\"touchend\"") && navSourceForMultiTouch.includes("if ((mobileViewport && !mobileViewport.matches) || searchIsOpen() || profileMenu?.classList.contains(\"open\"))"),"temporary panels must be rechecked before a swipe navigates");
console.log("Temporary-panel swipe suppression assertions passed.");

// Closing the profile menu through its shared trigger (including focus-based keyboard dismissal)
// must restore the underlying mobile tab, not leave Profile marked as the current page.
assert.match(navSourceForMultiTouch,/profileTrigger\?\.addEventListener\("click",[\s\S]*?if \(!open && profileButton\?\.getAttribute\("aria-current"\) === "page"\)[\s\S]*?setActive\(currentView\);[\s\S]*?syncSearchState\(\)/,"keyboard-triggered profile dismissal must restore the underlying mobile tab");
console.log("Keyboard profile dismissal regression assertion passed.");

// The mobile profile action must mirror the shared profile menu state after every dismissal path.
assert.match(navSourceForMultiTouch,/function buttonState\(open\)[\s\S]*?profileButton\?\.setAttribute\("aria-pressed", String\(open\)\)[\s\S]*?profileButton\?\.setAttribute\("aria-expanded", String\(open\)\)/,"mobile profile action needs one shared expanded/pressed state sync");
assert.match(navSourceForMultiTouch,/profileTrigger\?\.addEventListener\("click",[\s\S]*?buttonState\(open\)/,"trigger-driven and keyboard dismissal must synchronize the mobile profile action");
assert.match(navSourceForMultiTouch,/document\.addEventListener\("click",[\s\S]*?buttonState\(false\)/,"outside-click dismissal must reset mobile profile action state");
console.log("Mobile profile state regression assertions passed.");

// Programmatic menu state changes must also synchronize the mobile dock controls.
assert.match(navSourceForMultiTouch,/new MutationObserver\(\(\) => buttonState\(!!profileMenu\.classList\.contains\("open"\) && !profileMenu\.hidden\)\)/,"profile menu attribute changes must synchronize mobile action state");
assert.match(navSourceForMultiTouch,/profileMenuObserver\?\.observe\(profileMenu, \{ attributes: true, attributeFilter: \["class", "hidden"\] \}\)/,"observer must watch both visibility attributes on the profile menu");
console.log("Programmatic profile dismissal synchronization assertions passed.");

// Programmatic closes must clear both pressed state and the temporary Profile current-page marker.
assert.match(navSourceForMultiTouch,/function syncProfileMenuState\(\)[\s\S]*?buttonState\(open\)[\s\S]*?if \(!open && profileButton\?\.getAttribute\("aria-current"\) === "page"\)[\s\S]*?setActive\(currentView\);[\s\S]*?syncSearchState\(\)/,"programmatic menu dismissal must restore the underlying tab and synchronize the dock");
assert.match(navSourceForMultiTouch,/new MutationObserver\(syncProfileMenuState\)/,"menu attribute observer must run the complete dismissal synchronization");
console.log("Programmatic profile tab restoration assertions passed.");
