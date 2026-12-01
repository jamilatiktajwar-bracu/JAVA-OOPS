"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
function createEnv(initial={},profile="profile-one"){
  const data=new Map(Object.entries(initial));data.set("storyspace.activeProfile",profile);
  const winEvents=new Map(),docEvents=new Map();
  function element(){
    const events=new Map();
    return{attributes:{},value:"1",dataset:{},addEventListener(name,callback){if(!events.has(name))events.set(name,[]);events.get(name).push(callback)},dispatchEvent(event){for(const callback of events.get(event.type)||[])callback(event)},setAttribute(name,value){this.attributes[name]=String(value)}};
  }
  const buttons=[.75,1,1.25,1.5,2].map(speed=>{const button=element();button.dataset.speed=String(speed);return button});
  const group={querySelectorAll:()=>buttons},select=element(),video=element();video.playbackRate=1;
  const document={getElementById(id){return id==="playerSpeedPresets"?group:id==="playerSpeed"?select:id==="previewVideo"?video:null},addEventListener(name,callback){docEvents.set(name,callback)}};
  class FakeEvent{constructor(type,options){this.type=type;this.bubbles=!!options?.bubbles}}
  const window={localStorage:{getItem(key){return data.has(key)?data.get(key):null},setItem(key,value){data.set(key,String(value))}},addEventListener(name,callback){winEvents.set(name,callback)}};
  const source=fs.readFileSync(path.join(__dirname,"player-speed-presets.js"),"utf8");
  vm.runInNewContext(source,{window,document,Event:FakeEvent},{filename:"player-speed-presets.js"});
  return{buttons,select,video,data,api:window.StoryspacePlaybackSpeedPresets,winEvents,docEvents};
}
const first=createEnv();
assert.equal(first.api.current(),1,"1× should be the default");
first.buttons.find(button=>button.dataset.speed==="1.5").dispatchEvent({type:"click"});
assert.equal(first.select.value,"1.5","preset should update selector");
assert.equal(first.video.playbackRate,1.5,"preset should update video playback");
assert.equal(first.data.get("storyspace.playbackSpeed.v1:profile-one"),"1.5","preset should persist per profile");
first.select.value="0.75";first.select.dispatchEvent({type:"change"});
assert.equal(first.video.playbackRate,.75,"native selector changes should update playback");
assert.equal(first.api.current(),.75,"native selector changes should update selected state");
first.video.playbackRate=1.25;first.video.dispatchEvent({type:"ratechange"});
assert.equal(first.select.value,"1.25","external keyboard speed changes should update the selector");
assert.equal(first.buttons.find(button=>button.dataset.speed==="1.25").attributes["aria-pressed"],"true","external keyboard speed changes should update the active preset");
assert.equal(first.data.get("storyspace.playbackSpeed.v1:profile-one"),"1.25","keyboard speed changes should persist the selected preset per profile");
const restored=createEnv({"storyspace.playbackSpeed.v1:profile-one":"1.25"});
restored.video.dispatchEvent({type:"loadedmetadata"});
assert.equal(restored.video.playbackRate,1.25,"saved profile speed should restore when media metadata loads");
assert.equal(restored.select.value,"1.25","saved speed should restore in selector");
assert.equal(restored.buttons.find(button=>button.dataset.speed==="1.25").attributes["aria-pressed"],"true","restored preset should be announced");
process.stdout.write("Storyspace playback-speed tests passed: default, preset selection, selector sync, profile persistence and restore.\n");
