"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
class FakeElement{
  constructor(value=""){this.value=value;this.dataset={};this.attributes={};this.style={};this.textContent="";this.hidden=false;this.handlers=new Map();this.children=[]}
  addEventListener(name,callback){if(!this.handlers.has(name))this.handlers.set(name,[]);this.handlers.get(name).push(callback)}
  setAttribute(name,value){this.attributes[name]=String(value)}
  dispatchEvent(event){for(const callback of this.handlers.get(event.type)||[])callback(event)}
  click(){this.dispatchEvent({type:"click"})}
}
const listeners=new Map();
const select=new FakeElement("all");
const host=new FakeElement();
const makeButton=value=>{const button=new FakeElement();button.dataset.universeStatus=value;return button};
const buttons=["all","unstarted","continue","finished"].map(makeButton);
const counts=Object.fromEntries(["all","unstarted","continue","finished"].map(key=>[key,new FakeElement()]));
const progressValue=new FakeElement(),progressFill=new FakeElement(),progressTrack=new FakeElement(),progressNote=new FakeElement();
host.querySelectorAll=()=>buttons;
host.querySelector=selector=>selector.startsWith("[data-universe-count=")?counts[selector.match(/"([^"]+)"/)[1]]:
  selector==="#universePulseProgressValue"?progressValue:
  selector==="#universePulseProgressFill"?progressFill:
  selector==="#universePulseProgressTrack"?progressTrack:
  selector==="#universePulseProgressNote"?progressNote:null;
const document={getElementById:id=>id==="universePulse"?host:id==="universeStatusFilter"?select:null,addEventListener:(name,callback)=>listeners.set(name,callback)};
class FakeEvent{constructor(type,options){this.type=type;this.bubbles=!!options?.bubbles}}
const window={};
const source=fs.readFileSync(path.join(__dirname,"universe-pulse.js"),"utf8");
vm.runInNewContext(source,{window,document,Event:FakeEvent},{filename:"universe-pulse.js"});
const api=window.StoryspaceUniversePulse;
const saved=[{id:1,progress:0},{id:2,progress:40},{id:3,progress:95},{id:4,progress:130}];
const stats=api.summarize(saved);
assert.deepEqual(JSON.parse(JSON.stringify(stats.counts)),{all:4,unstarted:1,continue:1,finished:2});
assert.equal(stats.averageProgress,59);
assert.equal(stats.watched,3);
listeners.get("storyspace:universe-rendered")({detail:{saved}});
assert.equal(host.hidden,false);
assert.equal(counts.all.textContent,"4");
assert.equal(counts.unstarted.textContent,"1");
assert.equal(counts.continue.textContent,"1");
assert.equal(counts.finished.textContent,"2");
assert.equal(progressValue.textContent,"59%");
assert.equal(progressFill.style.width,"59%");
assert.equal(progressTrack.attributes["aria-valuetext"],"59 percent average watch progress");
assert.equal(progressNote.textContent,"3 of 4 saved stories have watch progress");
const finished=buttons.find(button=>button.dataset.universeStatus==="finished");
finished.click();
assert.equal(select.value,"finished","quick filter should update shared status selector");
assert.equal(finished.attributes["aria-pressed"],"true","selected quick filter should expose pressed state");
select.value="continue";select.dispatchEvent({type:"change"});
assert.equal(buttons.find(button=>button.dataset.universeStatus==="continue").attributes["aria-pressed"],"true","dropdown changes should sync quick-filter states");
listeners.get("storyspace:universe-rendered")({detail:{saved:[]}});
assert.equal(host.hidden,true,"empty libraries should hide the pulse");
assert.equal(progressValue.textContent,"0%");
assert.equal(progressFill.style.width,"0%");
const mobileCss=fs.readFileSync(path.join(__dirname,"universe-mobile-polish.css"),"utf8");
const page=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
assert.ok(page.includes('href="universe-mobile-polish.css"'),"My Universe mobile stylesheet should be loaded");
assert.ok(mobileCss.includes("#mylistSection .universe-controls"),"My Universe controls should have a dedicated responsive layout");
assert.ok(mobileCss.includes("grid-template-columns:repeat(2,minmax(0,1fr))"),"mobile My Universe controls and saved grid should use two columns");
assert.ok(mobileCss.includes("bottom:calc(78px + env(safe-area-inset-bottom))"),"bulk actions should sit above the mobile navigation safe area");
assert.ok(mobileCss.includes("min-height:44px"),"My Universe controls should have thumb-friendly touch targets");
assert.ok(mobileCss.includes("max-height:min(42vh,320px)"),"bulk toolbar should remain bounded on short screens");
process.stdout.write("Storyspace Universe pulse tests passed: status counts, average progress, quick filters, dropdown sync and empty state.\n");
