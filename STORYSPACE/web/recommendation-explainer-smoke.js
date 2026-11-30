"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
class FakeElement{
  constructor(){this.children=[];this.hidden=true;this.textContent="";this.attributes={}}
  replaceChildren(...nodes){this.children=[...nodes]}
  append(node){this.children.push(node)}
  setAttribute(name,value){this.attributes[name]=String(value)}
}
const root=new FakeElement(),reasons=new FakeElement(),summary=new FakeElement(),modal={hidden:false};
const listeners=new Map();
const document={
  getElementById(id){return({recommendationWhy:root,recommendationWhyReasons:reasons,recommendationWhySummary:summary,modalBackdrop:modal})[id]||null},
  createElement(){return new FakeElement()},
  addEventListener(name,callback){listeners.set(name,callback)}
};
let selected={id:7,title:"Starlight"};
const window={StoryspaceRecommendationBridge:{selected:()=>selected,explain:()=>["Matches your preferred genre: Sci-Fi","Related to genres you have explored"]}};
const source=fs.readFileSync(path.join(__dirname,"recommendation-explainer.js"),"utf8");
vm.runInNewContext(source,{window,document},{filename:"recommendation-explainer.js"});
listeners.get("storyspace:details-opened")({type:"storyspace:details-opened"});
assert.equal(root.hidden,false,"recommendation explanation should appear when details open");
assert.equal(reasons.children.length,2,"all explanation signals should render");
assert.match(summary.textContent,/profile's preferences and activity/,"explanation should disclose its personalization basis");
listeners.get("storyspace:details-closed")({type:"storyspace:details-closed"});
assert.equal(root.hidden,true,"explanation should hide when details close");
selected=null;
listeners.get("storyspace:details-opened")({type:"storyspace:details-opened"});
assert.equal(root.hidden,true,"missing selection should never display stale explanation");
process.stdout.write("Storyspace recommendation-explainer tests passed: render, signal chips, personalization context and close cleanup.\n");
