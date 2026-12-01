"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root={hidden:false,children:[],replaceChildren(...items){this.children=items}};
function button(){const events=new Map();return{textContent:"",attrs:{},listeners:events,addEventListener(t,f){events.set(t,f)},setAttribute(k,v){this.attrs[k]=String(v)},click(){events.get("click")?.({type:"click"})}}}
const createElement=()=>button();
const search={value:'genre:"science fiction" year:2024 mood:cozy title',listeners:new Map(),addEventListener(t,f){this.listeners.set(t,f)},dispatchEvent(e){this.listeners.get(e.type)?.(e)}};
const document={getElementById(id){return id==="activeBrowseFilters"?root:id==="searchInput"?search:null},createElement,addEventListener(){}};
const window={setTimeout(fn){fn()}};
class FakeEvent{constructor(type,opts={}){this.type=type;this.bubbles=!!opts.bubbles}}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"discovery-refinements.js"),"utf8"),{window,document,Event:FakeEvent},{filename:"discovery-refinements.js"});
const api=window.StoryspaceDiscoveryRefinements;
assert.deepEqual(JSON.parse(JSON.stringify(api.tokenize(search.value))),['genre:"science fiction"',"year:2024","mood:cozy","title"]);
assert.deepEqual(JSON.parse(JSON.stringify(api.parseFilter('genre:"science fiction"'))),{key:"genre",value:"science fiction"});
assert.equal(root.children.length,3);assert.equal(root.children[0].textContent,"Genre: science fiction  ×");
root.children[0].click();
assert.equal(search.value,'year:2024 mood:cozy title');assert.equal(root.children.length,2);
search.value='type:"limited series" language:"বাংলা"';search.dispatchEvent(new FakeEvent("input"));assert.equal(root.children.length,2);
process.stdout.write("Storyspace discovery refinement tests passed: quoted filters, removable chips and preserved query tokens.\n");