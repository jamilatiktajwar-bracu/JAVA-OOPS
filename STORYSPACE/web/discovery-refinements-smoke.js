"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root={hidden:false,children:[],replaceChildren(...items){this.children=items},querySelectorAll(selector){return selector==="button"?this.children.filter(x=>x.type==="button"):[]}};
function button(){const events=new Map();return{type:"",textContent:"",attrs:{},listeners:events,addEventListener(t,f){events.set(t,f)},setAttribute(k,v){this.attrs[k]=String(v)},focused:false,focus(){this.focused=true},click(){events.get("click")?.({type:"click"})}}}
const controls=new Map();
function control(value,label){const listeners=new Map();return{value,selectedOptions:[{textContent:label||value}],listeners,addEventListener(t,f){listeners.set(t,f)},dispatchEvent(e){listeners.get(e.type)?.(e)}}}
controls.set("browseGenre",control("science-fiction","Science Fiction"));
controls.set("browseType",control("all","All formats"));
controls.set("browseRating",control("all","All ratings"));
controls.set("browseLanguage",control("all","All languages"));
controls.set("browseYear",control("2024","2024"));
controls.set("browseSort",control("recommended","Recommended"));
const search={value:'genre:"science fiction" year:2024 mood:cozy title',listeners:new Map(),focused:false,focus(){this.focused=true},addEventListener(t,f){this.listeners.set(t,f)},dispatchEvent(e){this.listeners.get(e.type)?.(e)}};
const document={getElementById(id){return id==="activeBrowseFilters"?root:id==="searchInput"?search:controls.get(id)||null},createElement:button,addEventListener(){}};
const window={setTimeout(fn){fn()}};
class FakeEvent{constructor(type,opts={}){this.type=type;this.bubbles=!!opts.bubbles}}
const source=fs.readFileSync(path.join(__dirname,"discovery-refinements.js"),"utf8");
new vm.Script(source,{filename:"discovery-refinements.js"});
vm.runInNewContext(source,{window,document,Event:FakeEvent},{filename:"discovery-refinements.js"});
const api=window.StoryspaceDiscoveryRefinements;
assert.deepEqual(JSON.parse(JSON.stringify(api.tokenize(search.value))),['genre:"science fiction"',"year:2024","mood:cozy","title"]);
assert.deepEqual(JSON.parse(JSON.stringify(api.parseFilter('genre:"science fiction"'))),{key:"genre",value:"science fiction"});
assert.equal(root.children.length,6,"three query filters, two dropdown filters and a clear-all action should render");
assert.equal(root.children[0].textContent,"Genre: Science Fiction  ×");
root.children[2].click();
assert.equal(search.value,'year:2024 mood:cozy title');assert.equal(root.children.length,5);
const keyboardChip=root.children[0];let prevented=false;keyboardChip.listeners.get("keydown")?.({key:"Delete",preventDefault(){prevented=true}});
assert.equal(prevented,true,"Delete should be handled as a filter-removal shortcut");assert.equal(controls.get("browseGenre").value,"all");assert.equal(root.children.length,4);
const clear=root.children[root.children.length-1];assert.equal(clear.textContent,"Clear all");assert.equal(clear.attrs["aria-label"],"Clear all active filters");
clear.click();
assert.equal(search.value,"title","clear all should preserve ordinary search terms");
assert.equal(controls.get("browseGenre").value,"all");assert.equal(controls.get("browseYear").value,"all");assert.equal(controls.get("browseSort").value,"recommended");
assert.equal(root.children.length,0);assert.equal(root.hidden,true);assert.equal(search.focused,true,"clear all should return keyboard focus to search");
process.stdout.write("Storyspace discovery refinement tests passed: quoted filters, removable chips, preserved keywords, dropdown reset and clear-all action.\n");

assert.match(fs.readFileSync(path.join(__dirname,"discovery-refinements.js"),"utf8"),/function clearAll\(\)[\s\S]*?isClearing=true[\s\S]*?isClearing=false[\s\S]*?render\(\)/,"clear-all should batch filter changes and render the chips once");
assert.match(fs.readFileSync(path.join(__dirname,"discovery-refinements.js"),"utf8"),/addEventListener\("change",\(\)=>\{if\(!isClearing\)render\(\)\}\)/,"filter change events should not repeatedly rebuild chips during clear-all");

assert.match(fs.readFileSync(path.join(__dirname,"discovery-refinements.js"),"utf8"),/addEventListener\("keydown",event=>\{if\(event\.key!=="Delete"&&event\.key!=="Backspace"\)/,"active filter chips should support keyboard deletion");
