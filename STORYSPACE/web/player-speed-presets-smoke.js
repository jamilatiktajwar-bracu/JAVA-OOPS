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
    return{
      attributes:{},value:"1",dataset:{},textContent:"",
      addEventListener(name,callback){if(!events.has(name))events.set(name,[]);events.get(name).push(callback)},
      dispatchEvent(event){for(const callback of events.get(event.type)||[])callback(event)},
      setAttribute(name,value){this.attributes[name]=String(value)}
    };
  }
  const buttons=[.75,1,1.25,1.5,2].map(speed=>{const button=element();button.dataset.speed=String(speed);return button});
  const group={querySelectorAll:()=>buttons},select=element(),video=element(),note=element();
  select.options=[.75,1,1.25,1.5,2].map(speed=>({value:String(speed)}));
  select.add=function(option){this.options.push(option)};
  video.playbackRate=1;
  const document={
    getElementById(id){return id==="playerSpeedPresets"?group:id==="playerSpeed"?select:id==="previewVideo"?video:id==="playerSpeedSavedNote"?note:null},
    createElement(){return element()},
    addEventListener(name,callback){docEvents.set(name,callback)}
  };
  class FakeEvent{constructor(type,options){this.type=type;this.bubbles=!!options?.bubbles}}
  const window={
    localStorage:{getItem(key){return data.has(key)?data.get(key):null},setItem(key,value){data.set(key,String(value))}},
    addEventListener(name,callback){winEvents.set(name,callback)},
    dispatchStorage(key){winEvents.get("storage")?.({key,newValue:null})}
  };
  const source=fs.readFileSync(path.join(__dirname,"player-speed-presets.js"),"utf8");
  vm.runInNewContext(source,{window,document,Event:FakeEvent},{filename:"player-speed-presets.js"});
  return{buttons,select,video,note,data,api:window.StoryspacePlaybackSpeedPresets,winEvents,docEvents};
}
const first=createEnv();
assert.equal(first.api.current(),1,"1× should be the default");
first.buttons.find(button=>button.dataset.speed==="1.5").dispatchEvent({type:"click"});
assert.equal(first.select.value,"1.5","preset should update selector");
assert.equal(first.video.playbackRate,1.5,"preset should update video playback");
assert.equal(first.data.get("storyspace.playbackSpeed.v1:profile-one"),"1.5","preset should persist per profile");
assert.equal(first.note.textContent,"Playback speed 1.5× · saved on this profile","preset changes should be announced accessibly");
first.select.value="0.75";first.select.dispatchEvent({type:"change"});
assert.equal(first.video.playbackRate,.75,"native selector changes should update playback");
assert.equal(first.api.current(),.75,"native selector changes should update selected state");
first.video.playbackRate=1.25;first.video.dispatchEvent({type:"ratechange"});
assert.equal(first.select.value,"1.25","external keyboard speed changes should update the selector");
assert.equal(first.buttons.find(button=>button.dataset.speed==="1.25").attributes["aria-pressed"],"true","external keyboard speed changes should update the active preset");
assert.equal(first.data.get("storyspace.playbackSpeed.v1:profile-one"),"1.25","keyboard speed changes should persist the selected preset per profile");
first.video.playbackRate=1.75;first.video.dispatchEvent({type:"ratechange"});
assert.equal(first.select.value,"1.75","non-preset keyboard speed should update selector");
assert.equal(first.select.options.some(option=>option.value==="1.75"),true,"non-preset speed should receive a selector option");
assert.equal(first.buttons.every(button=>button.attributes["aria-pressed"]==="false"),true,"no preset should appear active for a custom speed");
assert.equal(first.api.current(),1.75,"current speed should report the actual video rate");
assert.equal(first.data.get("storyspace.playbackSpeed.v1:profile-one"),"1.75","non-preset speed should persist per profile");
assert.equal(first.note.textContent,"Playback speed 1.75× · saved on this profile","keyboard speed changes should be announced");
const restored=createEnv({"storyspace.playbackSpeed.v1:profile-one":"1.75"});
restored.video.dispatchEvent({type:"loadedmetadata"});
assert.equal(restored.video.playbackRate,1.75,"custom saved profile speed should restore when media metadata loads");
assert.equal(restored.select.value,"1.75","custom saved speed should restore in selector");
assert.equal(restored.select.options.some(option=>option.value==="1.75"),true,"custom restored speed should be available in selector");
assert.equal(restored.buttons.every(button=>button.attributes["aria-pressed"]==="false"),true,"custom restored speed should not falsely activate a preset");
assert.equal(restored.note.textContent,"Playback speed 1.75× · saved on this profile","restored speed should be announced accessibly");

const profileSwitch=createEnv({"storyspace.playbackSpeed.v1:profile-one":"1.75"});
profileSwitch.video.playbackRate=1.75;
profileSwitch.data.set("storyspace.activeProfile","profile-two");
profileSwitch.winEvents.get("storage")?.({key:"storyspace.activeProfile",newValue:"profile-two"});
assert.equal(profileSwitch.video.playbackRate,1,"switching to a profile without a saved speed should restore the 1× default");
assert.equal(profileSwitch.select.value,"1","profile switch should also reset the native speed selector");
profileSwitch.video.playbackRate=1.5;
profileSwitch.data.clear();
profileSwitch.winEvents.get("storage")?.({key:null,newValue:null});
assert.equal(profileSwitch.video.playbackRate,1,"clearing browser storage in another tab should reset playback speed");
assert.equal(profileSwitch.select.value,"1","storage clear should reset the visible speed selector");
\nconst markup=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
assert.match(markup,/id="playerSpeedSavedNote" role="status" aria-live="polite" aria-atomic="true"/,"speed status should expose a polite atomic live region");
process.stdout.write("Storyspace playback-speed tests passed: preset selection, selector sync, keyboard preset/custom rates, profile persistence and custom-rate restore.\n");
