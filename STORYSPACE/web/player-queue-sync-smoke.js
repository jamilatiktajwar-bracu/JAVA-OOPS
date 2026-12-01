"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"player-queue.js"),"utf8");

class FakeElement{
  constructor(id=""){
    this.id=id;this.children=[];this.listeners={};this.attrs={};this.dataset={};
    this.hidden=false;this.disabled=false;this.textContent="";this.value="";
    this.classList={states:new Set(),toggle:(name,force)=>{if(force)this.classList.states.add(name);else this.classList.states.delete(name)},contains:name=>this.classList.states.has(name)};
  }
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
  setAttribute(name,value){this.attrs[name]=String(value)}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=[...nodes]}
  focus(){this.focused=true}
}
const catalog=[
  {id:"film-one",title:"First story",type:"movie",year:2024,poster:""},
  {id:"film-two",title:"Second story",type:"series",year:2025,poster:""}
];
const shared=new Map(),tabs=[];
function makeTab(){
  const elements=new Map();
  const ids=["storyspaceQueue","queueList","queueDock","queueCount","queueDockCount","queueEmpty","queueClear","queuePlay","queueShuffle","queueRepeat","queueClose","queueExport","queueImport","queueImportFile","queuePlayFit","queueBudget","modalQueueAdd","demoQueueAll","previewVideo"];
  ids.forEach(id=>elements.set(id,new FakeElement(id)));
  const windowListeners={};
  const win={
    StoryspaceQueueBridge:{catalog:()=>catalog,play:()=>{}},
    addEventListener(type,fn){(windowListeners[type]??=[]).push(fn)},
    dispatch(type,event={}){for(const fn of [...(windowListeners[type]||[])])fn(event)}
  };
  const document={getElementById:id=>elements.get(id)||null,createElement:tag=>new FakeElement(tag),addEventListener(){}};
  let writes=0,tab;
  const storage={
    getItem(key){return shared.has(key)?shared.get(key):null},
    setItem(key,value){
      value=String(value);const oldValue=shared.has(key)?shared.get(key):null;
      if(oldValue===value)return;
      shared.set(key,value);writes++;
      for(const peer of tabs)if(peer!==tab)peer.window.dispatch("storage",{key,oldValue,newValue:value,storageArea:storage});
    }
  };
  tab={window:win,document,elements,storage,get writes(){return writes}};
  tabs.push(tab);
  vm.runInNewContext(source,{window:win,document,localStorage:storage},{filename:"player-queue.js"});
  return tab;
}
const a=makeTab(),b=makeTab();
const writesBefore=b.writes;
a.window.StoryspaceQueue.add(catalog[0]);
assert.equal(b.window.StoryspaceQueue.count(),1,"another tab should receive queue additions");
assert.equal(b.window.StoryspaceQueue.getItems()[0].id,"film-one");
assert.equal(b.writes,writesBefore,"remote queue updates must not echo writes back to other tabs");
b.window.StoryspaceQueue.add(catalog[1]);
assert.equal(a.window.StoryspaceQueue.count(),2,"additions from a second tab should refresh the first tab");
a.elements.get("queueShuffle").onclick();
assert.equal(b.window.StoryspaceQueue.shuffle(),true,"shuffle preference should synchronize between tabs");
b.elements.get("queueRepeat").onclick();
assert.equal(a.window.StoryspaceQueue.repeatAll(),true,"repeat preference should synchronize between tabs");
const actions=b.elements.get("queueList").children[0].children[2];
actions.children[4].onclick();
assert.equal(a.window.StoryspaceQueue.count(),1,"removing an item should refresh the other tab");
a.window.dispatch("focus");
assert.equal(a.window.StoryspaceQueue.count(),1,"focus reconciliation should preserve the latest shared queue");
console.log("Storyspace Smart Queue cross-tab tests passed: add/remove synchronization, queue preference updates, focus reconciliation and no write-back loops.");
