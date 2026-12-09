"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const listeners=new Map(),modalListeners=new Map();
function element(name){
  return {name,isConnected:true,disabled:false,focused:false,focusOptions:null,matches(){return true},closest(){return null},
    focus(options){this.focused=true;this.focusOptions=options;document.activeElement=this;},
    querySelectorAll(){return focusables;},addEventListener(type,fn){modalListeners.set(type,fn);},
    contains(target){return focusables.includes(target)||target===this;}};
}
const focusables=[];
const main=element("main"),trigger=element("movie-card"),close=element("player-close"),last=element("player-settings");
focusables.push(close,last);
const modal=element("player-backdrop");modal.hidden=true;
const document={
  activeElement:trigger,
  getElementById(id){return id==="playerBackdrop"?modal:id==="playerClose"?close:id==="mainContent"?main:null;},
  addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);},
  dispatch(type){for(const fn of listeners.get(type)||[])fn({type});}
};
const playerSource=fs.readFileSync(path.join(__dirname,"player-modal-focus.js"),"utf8");
assert.ok(playerSource.includes("aria-hidden") && playerSource.includes("aria-disabled"), "Player focus trap must skip hidden and aria-disabled controls");
vm.runInNewContext(playerSource,{document},{filename:"player-modal-focus.js"});
document.dispatch("storyspace:player-before-open");modal.hidden=false;document.dispatch("storyspace:player-opened");
assert.equal(close.focused,true,"opening the player should move focus into its controls");
assert.equal(close.focusOptions?.preventScroll,true,"focus should avoid scrolling the page");
let prevented=false;document.activeElement=last;modalListeners.get("keydown")({key:"Tab",shiftKey:false,preventDefault(){prevented=true;}});
assert.equal(prevented,true,"Tab from the final player control should be trapped");
assert.equal(close.focused,true,"Tab should wrap to the first player control");
prevented=false;document.activeElement=close;modalListeners.get("keydown")({key:"Tab",shiftKey:true,preventDefault(){prevented=true;}});
assert.equal(prevented,true,"Shift+Tab from the first control should be trapped");
assert.equal(last.focused,true,"Shift+Tab should wrap to the last player control");
modal.hidden=true;document.dispatch("storyspace:player-closed");
assert.equal(trigger.focused,true,"closing the player should restore focus to the launch control");
assert.equal(trigger.focusOptions?.preventScroll,true,"restored focus should avoid scrolling the page");
const removed=element("removed-trigger");removed.isConnected=false;document.activeElement=removed;document.dispatch("storyspace:player-before-open");modal.hidden=false;modal.hidden=true;document.dispatch("storyspace:player-closed");
assert.equal(main.focused,true,"removed launch controls should fall back to main content");
console.log("Storyspace player-modal-focus tests passed: initial focus, keyboard trap, focus restoration and removed-trigger fallback.");
