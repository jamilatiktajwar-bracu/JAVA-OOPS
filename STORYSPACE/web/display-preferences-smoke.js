"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const Core=require("./display-preferences-core.js");

class MemoryStorage{
 constructor(seed={}){this.values=new Map(Object.entries(seed));}
 getItem(key){return this.values.has(key)?this.values.get(key):null;}
 setItem(key,value){this.values.set(key,String(value));}
 removeItem(key){this.values.delete(key);}
}
const defaults=Core.normalize({});
assert.deepEqual(defaults,{compact:false,contrast:false,motion:"system",textScale:100,accentTheme:"aurora",fontFamily:"studio",contentWidth:"standard",surfaceTone:"black"});
const custom={compact:true,contrast:true,motion:"reduce",textScale:130,accentTheme:"ember",fontFamily:"serif",contentWidth:"wide",surfaceTone:"charcoal"};
const store=new MemoryStorage();
assert.equal(Core.write(store,custom),true,"valid preferences should persist");
assert.deepEqual(Core.read(store),custom,"all preference values should survive a reload");
assert.equal(JSON.parse(store.getItem(Core.BUNDLE_KEY)).version,2,"preferences should use a versioned storage bundle");
assert.equal(Core.isReducedMotion("system",true),true);
assert.equal(Core.isReducedMotion("system",false),false);
assert.equal(Core.isReducedMotion("full",true),false);
assert.equal(Core.isReducedMotion("reduce",false),true);
assert.equal(Core.affectsPreferenceKey(Core.BUNDLE_KEY),true);
assert.equal(Core.affectsPreferenceKey("unrelated.key"),false);
const invalid=Core.normalize({compact:"true",contrast:1,motion:"maybe",textScale:999,accentTheme:"invalid",fontFamily:"comic",contentWidth:"tiny",surfaceTone:"blue"});
assert.deepEqual(invalid,defaults);
const oldStore=new MemoryStorage({[Core.KEYS.motion]:"1",[Core.KEYS.textScale]:"120",[Core.KEYS.accentTheme]:"ocean"});
assert.equal(Core.read(oldStore).motion,"reduce","older boolean motion values should remain compatible");
assert.equal(Core.read(oldStore).textScale,120);
assert.equal(Core.read(oldStore).accentTheme,"ocean");
assert.deepEqual(Core.getPreset("reading"),{...defaults,contrast:true,motion:"reduce",textScale:120,fontFamily:"serif",contentWidth:"wide",surfaceTone:"charcoal"});
assert.equal(Core.getPresetName(Core.getPreset("accessible")),"accessible");
assert.equal(Core.reset(store),true);
assert.deepEqual(Core.read(store),defaults);
const blocked={getItem(){throw new Error("blocked")},setItem(){throw new Error("blocked")},removeItem(){throw new Error("blocked")}};
assert.deepEqual(Core.read(blocked),defaults);
assert.equal(Core.write(blocked,custom),false);
assert.equal(Core.reset(blocked),false);
console.log("Display preference storage tests passed: atomic bundle, validation, reload, legacy migration, presets, OS motion, reset and storage failures.");

class FakeClassList{
 constructor(){this.values=new Set();}
 add(name){this.values.add(name);}
 remove(name){this.values.delete(name);}
 contains(name){return this.values.has(name);}
 toggle(name,force){if(force===undefined)force=!this.contains(name);if(force)this.add(name);else this.remove(name);return force;}
}
class FakeElement{
 constructor(id,doc){
  this.id=id;this.doc=doc;this.hidden=false;this.open=false;this.checked=false;this.disabled=false;this.value="";
  this.dataset={};this.style={setProperty:(key,value)=>{this.style[key]=value;}};
  this.attrs={};this.listeners={};this.classList=new FakeClassList();this.isConnected=true;
  this.textContent="";this.children=[];this.scrollHeight=100;
 }
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
 dispatch(type,extra={}){
  const event={type,target:this,currentTarget:this,preventDefault(){this.defaultPrevented=true;},...extra};
  for(const fn of this.listeners[type]||[])fn(event);
  return event;
 }
 setAttribute(key,value){this.attrs[key]=String(value);}
 getAttribute(key){return this.attrs[key]??null;}
 removeAttribute(key){delete this.attrs[key];}
 focus(){this.doc.activeElement=this;this.focusCount=(this.focusCount||0)+1;}
 closest(selector){
  if(selector==="[hidden]"&&this.hidden)return this;
  if(this.doc.profileMenu?.contains(this)&&this.doc.profileMenu.hidden)return this.doc.profileMenu;
  return null;
 }
 contains(other){return this===other||this.children.includes(other);}
 querySelector(selector){if(selector==="span")return this.span||null;return null;}
 querySelectorAll(selector){
  if(selector==="[data-display-preset]")return this.presets||[];
  if(selector.includes("button:not")||selector.includes("select:not")||selector.includes("input:not")||selector.includes("[tabindex]"))return this.focusables||[];
  return [];
 }
}
function makeEnvironment(native=true){
 const doc={listeners:{},elements:{},activeElement:null};
 doc.addEventListener=(type,fn)=>(doc.listeners[type]??=[]).push(fn);
 doc.dispatch=(type,event)=>{for(const fn of doc.listeners[type]||[])fn(event);};
 doc.getElementById=id=>doc.elements[id]||null;
 doc.querySelectorAll=selector=>selector==='[data-mobile-action="profile"]'?(doc.mobileButtons||[]):[];
 doc.body=new FakeElement("body",doc);
 doc.documentElement=new FakeElement("html",doc);
 doc.documentElement.scrollHeight=1800;doc.activeElement=doc.body;
 const ids=["displaySettingsDialog","displaySettingsOpen","displaySettingsQuickOpen","profileMenu","profileButton","ssDisplayStatus","ssCompactMode","ssHighContrast","ssMotionPreference","ssTextSize","ssAccentTheme","ssFontFamily","ssContentWidth","ssSurfaceTone","ssDisplayReset","ssDisplayClose","ssScrollProgress","ssBackTop"];
 ids.forEach(id=>doc.elements[id]=new FakeElement(id,doc));
 const dialog=doc.elements.displaySettingsDialog,menu=doc.elements.profileMenu,trigger=doc.elements.profileButton;
 dialog.presets=["cinema","reading","accessible","compact"].map(name=>{const button=new FakeElement(name,doc);button.dataset.displayPreset=name;return button;});
 dialog.focusables=[doc.elements.ssTextSize,doc.elements.ssDisplayReset,doc.elements.ssDisplayClose];
 if(native){
  dialog.showModal=function(){this.open=true;};
  dialog.close=function(){this.open=false;this.dispatch("close");};
 }
 doc.profileMenu=menu;menu.children=[doc.elements.displaySettingsOpen];
 const mobile=new FakeElement("mobileProfile",doc);doc.mobileButtons=[mobile];
 const progress=doc.elements.ssScrollProgress;progress.span=new FakeElement("progressFill",doc);
 const storage=new MemoryStorage(),windowListeners={},mediaListeners={};
 const media={matches:false,addEventListener:(name,fn)=>{mediaListeners[name]=fn;},addListener:fn=>{mediaListeners.change=fn;}};
 const win={
  localStorage:storage,StoryspaceDisplayPreferencesCore:Core,innerHeight:700,scrollY:0,
  matchMedia:()=>media,addEventListener:(name,fn)=>(windowListeners[name]??=[]).push(fn),
  requestAnimationFrame:fn=>fn(),setTimeout:fn=>fn(),scrollTo:()=>{},
  emit:(name,event)=>{for(const fn of windowListeners[name]||[])fn(event);},
  get media(){return media;}
 };
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,"display-preferences-controller.js"),"utf8"),{window:win,document:doc,console});
 return {doc,win,storage,dialog,menu,trigger,mobile,media,mediaListeners};
}
{
 const env=makeEnvironment(true),{doc,win,storage,dialog,menu,trigger,mobile}=env;
 menu.hidden=false;menu.classList.add("open");trigger.setAttribute("aria-expanded","true");
 doc.elements.displaySettingsOpen.dispatch("click");
 assert.equal(dialog.open,true,"settings action should open the native dialog");
 assert.equal(menu.hidden,true,"opening settings should close the profile menu");
 assert.equal(trigger.getAttribute("aria-expanded"),"false");
 assert.equal(mobile.getAttribute("aria-expanded"),"false","mobile profile state should stay synchronized");
 doc.elements.ssTextSize.value="130";doc.elements.ssTextSize.dispatch("change");
 assert.equal(doc.documentElement.dataset.ssTextScale,"130","text size should update the UI root immediately");
 assert.equal(JSON.parse(storage.getItem(Core.BUNDLE_KEY)).preferences.textScale,130,"settings should save as one versioned bundle");
 doc.elements.ssAccentTheme.value="ember";doc.elements.ssAccentTheme.dispatch("change");
 assert.equal(doc.documentElement.dataset.ssTheme,"ember");
 doc.elements.ssFontFamily.value="serif";doc.elements.ssFontFamily.dispatch("change");
 assert.equal(doc.documentElement.dataset.ssFont,"serif");
 doc.elements.ssContentWidth.value="wide";doc.elements.ssContentWidth.dispatch("change");
 assert.equal(doc.documentElement.classList.contains("ss-wide-layout"),true);
 doc.elements.ssSurfaceTone.value="charcoal";doc.elements.ssSurfaceTone.dispatch("change");
 assert.equal(doc.documentElement.classList.contains("ss-charcoal-surface"),true);
 doc.elements.ssCompactMode.checked=true;doc.elements.ssCompactMode.dispatch("change");
 assert.equal(doc.documentElement.classList.contains("ss-compact-mode"),true);
 doc.elements.ssHighContrast.checked=true;doc.elements.ssHighContrast.dispatch("change");
 assert.equal(doc.documentElement.classList.contains("ss-high-contrast"),true);
 doc.elements.ssMotionPreference.value="reduce";doc.elements.ssMotionPreference.dispatch("change");
 assert.equal(doc.documentElement.classList.contains("ss-reduce-motion"),true);
 const reading=dialog.presets.find(item=>item.dataset.displayPreset==="reading");reading.dispatch("click");
 assert.equal(doc.documentElement.dataset.ssFont,"serif");
 assert.equal(doc.documentElement.dataset.ssTextScale,"120");
 assert.equal(doc.elements.ssMotionPreference.value,"reduce");
 assert.equal(reading.getAttribute("aria-pressed"),"true","active preset should expose its pressed state");
 const remote={...Core.DEFAULTS,accentTheme:"ocean",textScale:110};
 Core.write(storage,remote);win.emit("storage",{key:Core.BUNDLE_KEY});
 assert.equal(doc.documentElement.dataset.ssTheme,"ocean","other-tab changes should apply");
 assert.equal(doc.documentElement.dataset.ssTextScale,"110");
 doc.elements.ssDisplayReset.dispatch("click");
 assert.equal(doc.documentElement.dataset.ssTheme,"aurora");
 assert.equal(doc.documentElement.dataset.ssTextScale,"100");
 assert.equal(doc.documentElement.classList.contains("ss-compact-mode"),false);
 assert.equal(storage.getItem(Core.BUNDLE_KEY),null,"reset should remove the saved bundle");
 doc.elements.ssDisplayClose.dispatch("click");
 assert.equal(dialog.open,false);
 assert.equal(doc.activeElement,trigger,"close should restore focus to the profile trigger");
}
{
 const env=makeEnvironment(false),{doc,dialog,trigger}=env;
 doc.elements.displaySettingsOpen.dispatch("click");
 assert.equal(dialog.classList.contains("ss-display-fallback-open"),true,"older WebViews should receive a fixed visible dialog");
 assert.equal(doc.body.classList.contains("ss-display-dialog-open"),true,"fallback dialog should lock page scrolling");
 dialog.dispatch("keydown",{key:"Escape"});
 assert.equal(dialog.classList.contains("ss-display-fallback-open"),false,"Escape should close the fallback dialog");
 assert.equal(doc.body.classList.contains("ss-display-dialog-open"),false);
 assert.equal(doc.activeElement,trigger,"fallback close should restore focus");
}
{
 const env=makeEnvironment(true),{doc,dialog}=env;
 const quick=doc.elements.displaySettingsQuickOpen;
 doc.activeElement=quick;
 quick.dispatch("click");
 assert.equal(dialog.open,true,"persistent header shortcut should open display preferences");
 doc.elements.ssDisplayClose.dispatch("click");
 assert.equal(doc.activeElement,quick,"closing from the header shortcut should restore focus");
}
console.log("Display preference controller tests passed: open/close, mobile state sync, live UI effects, atomic save, 8 controls, presets, cross-tab sync, reset, focus and legacy WebView fallback.");
