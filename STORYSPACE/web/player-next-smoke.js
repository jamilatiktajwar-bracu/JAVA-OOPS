"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
function el(){const handlers=new Map();return{hidden:false,textContent:"",checked:false,style:{width:""},attributes:{},addEventListener(type,fn){if(!handlers.has(type))handlers.set(type,[]);handlers.get(type).push(fn)},dispatch(type,extra={}){for(const fn of handlers.get(type)||[])fn({type,target:this,...extra})},setAttribute(k,v){this.attributes[k]=String(v)},removeAttribute(){},click(){this.dispatch("click")}}}
const video=el(),backdrop=el(),panel=el(),title=el(),poster=el(),progress=el(),meta=el(),countdown=el(),play=el(),dismiss=el(),auto=el();
const ids={previewVideo:video,playerBackdrop:backdrop,playerUpNext:panel,playerUpNextTitle:title,playerUpNextPoster:poster,playerUpNextProgress:progress,playerUpNextMeta:meta,playerUpNextCountdown:countdown,playerUpNextPlay:play,playerUpNextDismiss:dismiss,playerAutoNext:auto};
const windowListeners=new Map(),docListeners=new Map(),timers=new Map();let timerId=0;const data=new Map();
const document={hidden:false,getElementById:id=>ids[id]||null,addEventListener(type,fn){docListeners.set(type,fn)}};
const window={StoryspaceQueue:null,addEventListener(type,fn){windowListeners.set(type,fn)}};
const context={document,window,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))},setTimeout(fn,delay){const id=++timerId;timers.set(id,{fn,delay});return id},clearTimeout(id){timers.delete(id)}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"player-next.js"),"utf8"),context,{filename:"player-next.js"});
const api=window.StoryspacePlayerNext;
assert.ok(api,"up-next controller should initialize");
const first={id:"1",type:"film",title:"Current"},second={id:"2",type:"film",title:"Next",poster:"poster.jpg",genre:"Drama",year:2024};
api.setContext(first,[first,second],()=>{});
api.show();assert.equal(panel.hidden,false,"up-next panel should appear when context has a recommendation");assert.equal(auto.checked,false,"auto-next defaults off");assert.equal(timers.size,0,"auto-next timer should not run while disabled");
windowListeners.get("storage")({key:"storyspace.autoNext",newValue:"1"});assert.equal(auto.checked,true,"remote auto-next preference should update checkbox");assert.equal(timers.size,1,"enabling from another tab should start countdown");
document.hidden=true;docListeners.get("visibilitychange")();assert.equal(timers.size,0,"countdown should pause while tab is hidden");
document.hidden=false;docListeners.get("visibilitychange")();assert.equal(timers.size,1,"countdown should resume when tab becomes visible");
const staleTick=[...timers.values()][0].fn;windowListeners.get("storage")({key:"storyspace.autoNext",newValue:"0"});assert.equal(auto.checked,false,"remote disabling should update checkbox");staleTick();assert.equal(panel.hidden,false,"a stale countdown callback must not advance after auto-next is disabled");assert.equal(timers.size,0,"remote disabling should stop timer");assert.match(countdown.textContent,/Auto-play is off/,"disabled state should be explained in UI");windowListeners.get("storage")({key:"storyspace.autoNext",newValue:"1"});assert.equal(timers.size,1,"remote enabling should restart countdown before storage clear");windowListeners.get("storage")({key:null,newValue:null});assert.equal(auto.checked,false,"clearing localStorage in another tab should restore auto-next default");assert.equal(timers.size,0,"storage clear should stop an active auto-next countdown");assert.match(countdown.textContent,/Auto-play is off/,"storage clear should explain that auto-play is disabled");
dismiss.click();assert.equal(panel.hidden,true,"dismiss should close the panel");console.log("Storyspace player-next smoke checks passed: cross-tab auto-next toggle, pause/resume visibility, countdown and dismiss.");

const playerMarkup=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
assert.match(playerMarkup,/id="playerUpNextCountdown" aria-live="off"/,"per-second countdown updates must not repeatedly interrupt screen-reader announcements");
console.log("Player countdown accessibility assertion passed: visual timer is excluded from live announcements.");
