"use strict";
const assert=require("node:assert/strict");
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
assert.equal(Core.isReducedMotion("system",true),true,"system motion setting should respect OS preference");
assert.equal(Core.isReducedMotion("system",false),false,"system motion setting should permit full motion when OS allows it");
assert.equal(Core.isReducedMotion("full",true),false,"explicit full motion should override the OS default");
assert.equal(Core.isReducedMotion("reduce",false),true,"explicit reduced motion should always reduce motion");
assert.equal(Core.affectsPreferenceKey(Core.KEYS.accentTheme),true);
assert.equal(Core.affectsPreferenceKey("unrelated.key"),false);
const invalid=Core.normalize({compact:"true",contrast:1,motion:"maybe",textScale:999,accentTheme:"invalid",fontFamily:"comic",contentWidth:"tiny",surfaceTone:"blue"});
assert.deepEqual(invalid,defaults,"unknown or malformed values should fall back safely");
const oldStore=new MemoryStorage({[Core.KEYS.motion]:"1",[Core.KEYS.textScale]:"120",[Core.KEYS.accentTheme]:"ocean"});
assert.equal(Core.read(oldStore).motion,"reduce","older boolean motion values should remain compatible");
assert.equal(Core.read(oldStore).textScale,120);
assert.equal(Core.read(oldStore).accentTheme,"ocean");
assert.equal(Core.reset(store),true);
assert.deepEqual(Core.read(store),defaults,"reset should restore defaults and OS motion");
const blocked={getItem(){throw new Error("blocked")},setItem(){throw new Error("blocked")},removeItem(){throw new Error("blocked")}};
assert.deepEqual(Core.read(blocked),defaults,"private mode should fall back to defaults");
assert.equal(Core.write(blocked,custom),false,"storage failures should be reported without throwing");
assert.equal(Core.reset(blocked),false,"reset storage failures should be reported without throwing");
console.log("Display preferences tests passed: schema validation, persistence, reload, OS motion, legacy migration, reset and storage failure recovery.");
