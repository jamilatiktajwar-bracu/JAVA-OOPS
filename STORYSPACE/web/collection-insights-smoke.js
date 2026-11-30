"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
class FakeElement{
  constructor(){this.children=[];this.hidden=true;this.attributes={};this.textContent="";this.className=""}
  replaceChildren(...nodes){this.children=[...nodes]}
  append(...nodes){this.children.push(...nodes)}
  setAttribute(name,value){this.attributes[name]=String(value)}
}
const host=new FakeElement(),listeners=new Map();
const document={
  getElementById(id){return id==="collectionInsights"?host:null},
  createElement(){return new FakeElement()},
  addEventListener(name,callback){listeners.set(name,callback)}
};
const window={};
const source=fs.readFileSync(path.join(__dirname,"collection-insights.js"),"utf8");
vm.runInNewContext(source,{window,document},{filename:"collection-insights.js"});
const api=window.StoryspaceCollectionInsights;
const collection={id:"c1",name:"Weekend picks",items:["1","2","missing"]};
const movies=[
  {id:"1",genre:["Drama","Sci-Fi"],duration:"1h 30m",progress:45},
  {id:"2",genres:[{name:"Drama"}],runtime:"95 min",progress:100}
];
const stats=api.summarize(collection,movies);
assert.equal(stats.savedCount,3);
assert.equal(stats.visibleCount,2);
assert.equal(stats.genreCount,2);
assert.equal(stats.inProgress,1);
assert.equal(stats.finished,1);
assert.equal(stats.runtimeMinutes,185);
assert.equal(api.formatRuntime(stats.runtimeMinutes),"3h 5m");
listeners.get("storyspace:collection-detail-rendered")({detail:{collection,movies}});
assert.equal(host.hidden,false,"insights should show for an active collection");
assert.equal(host.children.length,5,"five collection insight metrics should render");
assert.equal(host.attributes["aria-label"],"Insights for Weekend picks");
assert.equal(host.children[4].children[1].textContent,"3h 5m");
listeners.get("storyspace:collection-detail-rendered")({detail:{collection:null,movies:[]}});
assert.equal(host.hidden,true,"insights should clear when collection details close");
assert.equal(host.children.length,0);
assert.equal(api.formatRuntime(null),"Not available");
process.stdout.write("Storyspace collection-insights tests passed: saved count, genre mix, progress, runtime estimate and reset.\n");
