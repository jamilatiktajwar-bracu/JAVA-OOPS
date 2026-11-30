"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
class FakeElement {
  constructor(doc,name,{tag="button",left=0,top=0,width=40,height=40,disabled=false,hidden=false,ariaDisabled=false,connected=true,inert=false,ariaHidden=false,contentEditable=false,candidate=true}={}) {
    this.doc=doc;this.name=name;this.tagName=tag.toUpperCase();this.rect={left,top,width,height};
    this.disabled=disabled;this.hidden=hidden;this.ariaDisabled=ariaDisabled;this.isConnected=connected;
    this.inert=inert;this.ariaHidden=ariaHidden;this.contentEditable=contentEditable;this.candidate=candidate;
    this.parentElement=null;this.attributes={};this.focusCount=0;this.clickCount=0;this.scrollCalls=[];
  }
  matches(selector) {
    if(selector===":disabled")return this.disabled;
    if(selector==="[contenteditable='true']")return this.contentEditable;
    if(selector==="input,textarea,select,[contenteditable='true']")return ["INPUT","TEXTAREA","SELECT"].includes(this.tagName)||this.contentEditable;
    if(selector==="button,[role='button'],a[href]")return this.tagName==="BUTTON"||this.attributes.role==="button"||this.tagName==="A";
    if(selector.includes("button:not([disabled])"))return this.candidate;
    if(selector===".profile-menu:not([hidden])")return this.name==="menu"&&!this.hidden;
    if(selector===".profile-button")return this.name==="profileButton";
    return false;
  }
  closest(selector) {
    let node=this;
    while(node){
      if(selector==="[contenteditable='true']"&&node.contentEditable)return node;
      if(selector.includes("[hidden],[inert")&&(node.hidden||node.inert||node.ariaHidden))return node;
      node=node.parentElement;
    }
    return null;
  }
  getAttribute(name) {
    if(name==="aria-disabled")return this.ariaDisabled?"true":null;
    if(name==="role")return this.attributes.role||null;
    return this.attributes[name]??null;
  }
  getBoundingClientRect(){return this.rect}
  focus(){this.focusCount++;this.doc.activeElement=this}
  click(){this.clickCount++}
  scrollIntoView(options){this.scrollCalls.push(options)}
}
function createEnvironment(items=[],{reducedMotion=false}={}) {
  const handlers={};
  const overlays={playerBackdrop:{hidden:true},profileAccessGate:{hidden:true}};
  const doc={
    activeElement:null,
    addEventListener(type,fn){(handlers[type]??=[]).push(fn)},
    dispatch(type,event){for(const fn of handlers[type]||[])fn(event)},
    querySelectorAll(){return items},
    querySelector(selector){if(selector===".profile-menu:not([hidden])")return items.find(item=>item.name==="menu"&&!item.hidden)||null;if(selector===".profile-button")return items.find(item=>item.name==="profileButton")||null;return null},
    getElementById(id){return overlays[id]||null}
  };
  const context={document:doc,window:{},getComputedStyle:element=>({visibility:element.visibility||"visible"}),matchMedia:()=>({matches:reducedMotion})};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"tv-navigation.js"),"utf8"),context,{filename:"tv-navigation.js"});
  return {doc,items,nav:context.window.StoryspaceTVNavigation,overlays};
}
function keyEvent(key,target) {
  return {key,target,defaultPrevented:false,altKey:false,ctrlKey:false,metaKey:false,prevented:false,stopped:false,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true}};
}

// Candidate discovery excludes unavailable, inaccessible, hidden and detached controls.
{
  const env=createEnvironment(),{doc}=env;
  const good=new FakeElement(doc,"good");
  const disabled=new FakeElement(doc,"disabled",{disabled:true});
  const ariaDisabled=new FakeElement(doc,"ariaDisabled",{ariaDisabled:true});
  const hidden=new FakeElement(doc,"hidden",{hidden:true});
  const detached=new FakeElement(doc,"detached",{connected:false});
  const noBox=new FakeElement(doc,"noBox",{width:0});
  const ancestorHidden=new FakeElement(doc,"ancestorHidden");ancestorHidden.parentElement=new FakeElement(doc,"hiddenParent",{hidden:true,candidate:false});
  const inertChild=new FakeElement(doc,"inertChild");inertChild.parentElement=new FakeElement(doc,"inertParent",{inert:true,candidate:false});
  env.items.push(good,disabled,ariaDisabled,hidden,detached,noBox,ancestorHidden,inertChild);
  const visibleCandidates=env.nav.candidates();
  assert.equal(visibleCandidates.length,1,"hidden, inert and disconnected controls must be skipped");
  assert.equal(visibleCandidates[0].name,"good");
}

// Spatial movement picks the nearest candidate in the requested half-plane.
{
  const env=createEnvironment();
  const current=new FakeElement(env.doc,"current",{left:100,top:100});
  const nearest=new FakeElement(env.doc,"nearest",{left:160,top:100});
  const farther=new FakeElement(env.doc,"farther",{left:250,top:100});
  const diagonal=new FakeElement(env.doc,"diagonal",{left:130,top:165});
  env.items.push(current,nearest,farther,diagonal);env.doc.activeElement=current;
  assert.equal(env.nav.move("right"),true);
  assert.equal(env.doc.activeElement,nearest,"D-pad arrows should move to the nearest spatial neighbor");
}

// When no control exists in the requested direction, navigation wraps to the opposite edge.
{
  const env=createEnvironment();
  const rightEdge=new FakeElement(env.doc,"rightEdge",{left:500});
  const leftEdge=new FakeElement(env.doc,"leftEdge",{left:10});
  const middle=new FakeElement(env.doc,"middle",{left:250});
  env.items.push(leftEdge,middle,rightEdge);env.doc.activeElement=rightEdge;
  assert.equal(env.nav.move("right"),true);
  assert.equal(env.doc.activeElement,leftEdge,"navigation should wrap at the directional edge");
}

// Empty or single-control surfaces stay stable.
{
  const env=createEnvironment();
  assert.equal(env.nav.move("right"),false);
  const only=new FakeElement(env.doc,"only");env.items.push(only);env.doc.activeElement=only;
  assert.equal(env.nav.move("left"),false);
}

// Keyboard listeners consume only handled D-pad events; text input keeps native editing keys.
{
  const env=createEnvironment();
  const current=new FakeElement(env.doc,"current",{left:0});
  const next=new FakeElement(env.doc,"next",{left:100});
  env.items.push(current,next);env.doc.activeElement=current;
  const arrow=keyEvent("ArrowRight",current);env.doc.dispatch("keydown",arrow);
  assert.equal(env.doc.activeElement,next);
  assert.equal(arrow.prevented,true);assert.equal(arrow.stopped,true);
  const input=new FakeElement(env.doc,"search",{tag:"input"});
  env.items.unshift(input);env.doc.activeElement=input;
  const editing=keyEvent("ArrowRight",input);env.doc.dispatch("keydown",editing);
  assert.equal(editing.prevented,false,"text inputs must retain arrow-key editing");
}

// Select/Enter invokes the focused action and Escape restores profile-menu focus.
{
  const env=createEnvironment();
  const action=new FakeElement(env.doc,"action");env.items.push(action);
  const enter=keyEvent("Enter",action);env.doc.dispatch("keydown",enter);
  assert.equal(action.clickCount,1);assert.equal(enter.prevented,true);
  const menu=new FakeElement(env.doc,"menu",{candidate:false});menu.hidden=false;
  const profileButton=new FakeElement(env.doc,"profileButton",{candidate:false});
  env.items.push(menu,profileButton);
  const escape=keyEvent("Escape",action);env.doc.dispatch("keydown",escape);
  assert.equal(menu.hidden,true);assert.equal(env.doc.activeElement,profileButton);assert.equal(escape.prevented,true);
}

// Dialog overlays suspend remote focus movement, and reduced-motion disables smooth scrolling.
{
  const env=createEnvironment([],{reducedMotion:true});
  const current=new FakeElement(env.doc,"current");
  const next=new FakeElement(env.doc,"next",{left:100});
  env.items.push(current,next);env.doc.activeElement=current;
  env.overlays.playerBackdrop.hidden=false;
  const blocked=keyEvent("ArrowRight",current);env.doc.dispatch("keydown",blocked);
  assert.equal(env.doc.activeElement,current);assert.equal(blocked.prevented,false);
  env.overlays.playerBackdrop.hidden=true;
  env.doc.dispatch("focusin",{target:next});
  assert.equal(next.scrollCalls.length,1);
  assert.equal(next.scrollCalls[0].block,"nearest");
  assert.equal(next.scrollCalls[0].inline,"nearest");
  assert.equal(next.scrollCalls[0].behavior,"auto","reduced-motion focus scrolling must be immediate");
}
process.stdout.write("Storyspace TV navigation runtime tests passed: spatial focus, directional wrap, disabled/hidden filtering, text input safety, Select/Back behavior, dialog guards and reduced-motion scrolling.\n");
