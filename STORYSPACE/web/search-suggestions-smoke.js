"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
class FakeElement {
  constructor(tag) { this.tagName=tag.toUpperCase();this.children=[];this.listeners=new Map();this.attributes={};this.dataset={};this.hidden=false;this.value="";this.textContent=""; }
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=[...nodes]}
  setAttribute(name,value){this.attributes[name]=String(value)}
  removeAttribute(name){delete this.attributes[name]}
  addEventListener(name,callback){if(!this.listeners.has(name))this.listeners.set(name,[]);this.listeners.get(name).push(callback)}
  dispatch(name,event={}){event.target||=this;event.preventDefault||=(()=>{});event.stopPropagation||=(()=>{});for(const callback of this.listeners.get(name)||[])callback(event)}
  dispatchEvent(event){this.dispatch(event.type,event)}
  contains(target){return this===target||this.children.some(child=>child.contains?.(target))}
  focus(){document.activeElement=this;this.dispatch("focus")}
  scrollIntoView(options){this.lastScroll=options}
}
const input=new FakeElement("input"),searchBox=new FakeElement("div");searchBox.append(input);
const document={activeElement:null,getElementById(id){return id==="searchInput"?input:id==="searchBox"?searchBox:null},createElement(tag){return new FakeElement(tag)},addEventListener(){}};
const catalog=[{id:1,title:"Starline",genre:"Sci-Fi",year:2026},{id:2,title:"Star Voyager",genre:"Adventure",year:2025},{id:3,title:"Quiet Harbor",genre:"Drama",year:2024},{id:4,title:"অন্ধকারের ওপারে",genre:"রহস্য",year:2026}];
const window={StoryspaceQueueBridge:{catalog:()=>catalog}};
class FakeEvent{constructor(type,options){this.type=type;this.bubbles=!!options?.bubbles}}
const source=fs.readFileSync(path.join(__dirname,"search-suggestions.js"),"utf8");
vm.runInNewContext(source,{window,document,Event:FakeEvent},{filename:"search-suggestions.js"});
const listbox=searchBox.children.find(child=>child.id==="searchSuggestions");
assert.ok(listbox,"suggestion listbox should be created");
assert.equal(input.attributes["aria-autocomplete"],"list","input should announce list autocomplete");
assert.equal(window.StoryspaceSearchSuggestions.normalize("রহস্য"),"রহস্য","normalization must retain Bengali letters");
input.value="star";input.dispatch("input");
assert.equal(listbox.hidden,false,"matching title suggestions should open");
assert.equal(listbox.children.length,2,"matching titles should be ranked and shown");
input.dispatch("keydown",{key:"ArrowDown"});
assert.equal(input.attributes["aria-activedescendant"],"searchSuggestionOption0","ArrowDown should activate first suggestion");
assert.equal(listbox.children[0].attributes["aria-selected"],"true","active suggestion should expose selected state");
assert.equal(listbox.children[0].lastScroll?.block,"nearest","active item should scroll into view without jumping");
input.dispatch("keydown",{key:"End"});
assert.equal(input.attributes["aria-activedescendant"],"searchSuggestionOption1","End should move to the last suggestion");
input.dispatch("keydown",{key:"Home"});
assert.equal(input.attributes["aria-activedescendant"],"searchSuggestionOption0","Home should move to the first suggestion");
input.dispatch("keydown",{key:"Enter"});
assert.equal(input.value,"Star Voyager","Enter should choose the first ranked suggestion");
assert.equal(listbox.hidden,true,"choosing a suggestion should close the listbox");
input.value="star";input.dispatch("input");input.dispatch("keydown",{key:"Escape"});
assert.equal(listbox.hidden,true,"Escape should dismiss suggestions");
assert.equal(input.value,"star","Escape should not erase the current query");
input.value="quiet";input.dispatch("input");listbox.children[0].dispatch("click");
assert.equal(input.value,"Quiet Harbor","pointer selection should choose a title");
assert.equal(listbox.hidden,true,"pointer selection should close suggestions");
input.value="রহস্য";input.dispatch("input");assert.equal(listbox.hidden,false,"Bengali queries should show matching stories");assert.equal(listbox.children[0].children[0].textContent,"অন্ধকারের ওপারে","Bengali title suggestions should be selectable");
input.value="zzzz";input.dispatch("input");
assert.equal(listbox.hidden,true,"no-result queries should not leave an empty popover open");
const app=fs.readFileSync(path.join(__dirname,"app.js"),"utf8"),slash=String.fromCharCode(92),quote=String.fromCharCode(34);
assert.ok(app.includes("replace(/[^"+slash+"p{L}"+slash+"p{M}"+slash+"p{N}+]+/gu,"+quote+" "+quote+")"),"main search matching must retain combining marks in non-Latin scripts");
process.stdout.write("Storyspace search-suggestion tests passed: matching, keyboard navigation, selection, Escape and empty results.\n");
