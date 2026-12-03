/* Storyspace display & accessibility preferences — one controller, one storage schema. */
(()=>{"use strict";
const Core=window.StoryspaceDisplayPreferencesCore;
if(!Core){console.error("Storyspace display preference core is missing.");return;}
const root=document.documentElement;
const byId=id=>document.getElementById(id);
const motionMedia=typeof window.matchMedia==="function"?window.matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};
const storage=()=>{try{return window.localStorage;}catch{return null;}};
let preferences=Core.read(storage());
let focusReturn=null;
const dialog=byId("displaySettingsDialog");
const openButton=byId("displaySettingsOpen");
const profileMenu=byId("profileMenu");
const profileButton=byId("profileButton");
const status=byId("ssDisplayStatus");
const controls={
  compact:byId("ssCompactMode"),
  contrast:byId("ssHighContrast"),
  motion:byId("ssMotionPreference"),
  scale:byId("ssTextSize"),
  theme:byId("ssAccentTheme"),
  font:byId("ssFontFamily"),
  width:byId("ssContentWidth"),
  surface:byId("ssSurfaceTone")
};
function reducedMotion(){
  return Core.isReducedMotion(preferences.motion,Boolean(motionMedia.matches));
}
function renderControls(){
  if(controls.compact)controls.compact.checked=preferences.compact;
  if(controls.contrast)controls.contrast.checked=preferences.contrast;
  if(controls.motion)controls.motion.value=preferences.motion;
  if(controls.scale)controls.scale.value=String(preferences.textScale);
  if(controls.theme)controls.theme.value=preferences.accentTheme;
  if(controls.font)controls.font.value=preferences.fontFamily;
  if(controls.width)controls.width.value=preferences.contentWidth;
  if(controls.surface)controls.surface.value=preferences.surfaceTone;
}
function announce(message){
  if(status)status.textContent=message;
}
function applyPreferences(){
  const motionReduced=reducedMotion();
  root.classList.toggle("ss-compact-mode",preferences.compact);
  root.classList.toggle("ss-high-contrast",preferences.contrast);
  root.classList.toggle("ss-reduce-motion",motionReduced);
  root.classList.toggle("ss-wide-layout",preferences.contentWidth==="wide");
  root.classList.toggle("ss-charcoal-surface",preferences.surfaceTone==="charcoal");
  root.style.setProperty("--ss-text-scale",String(preferences.textScale/100));
  root.dataset.ssTextScale=String(preferences.textScale);
  root.dataset.ssTheme=preferences.accentTheme;
  root.dataset.ssFont=preferences.fontFamily;
  root.dataset.ssWidth=preferences.contentWidth;
  root.dataset.ssSurface=preferences.surfaceTone;
  root.dataset.ssMotion=preferences.motion;
  renderControls();
}
function savePreferences(){
  const saved=Core.write(storage(),preferences);
  applyPreferences();
  announce(saved?"Saved on this device · changes apply immediately":"Storage is unavailable · changes remain active for this session");
}
function update(key,value){
  preferences=Core.normalize({...preferences,[key]:value});
  savePreferences();
}
function closeProfileMenu(){
  if(profileMenu){
    profileMenu.classList.remove("open");
    profileMenu.hidden=true;
  }
  profileButton?.setAttribute("aria-expanded","false");
}
function openSettings(){
  if(!dialog)return;
  const active=document.activeElement;
  focusReturn=profileMenu&&!profileMenu.hidden?profileButton:(active&&active!==document.body?active:openButton);
  closeProfileMenu();
  if(typeof dialog.showModal==="function"){
    if(!dialog.open)dialog.showModal();
  }else dialog.setAttribute("open","");
  renderControls();
  window.requestAnimationFrame?.(()=>{controls.scale?.focus({preventScroll:true});});
  announce("Preferences loaded · changes save automatically");
}
function closeSettings(){
  if(typeof dialog?.close==="function"&&dialog.open)dialog.close();
  else dialog?.removeAttribute("open");
}
function resetSettings(){
  const cleared=Core.reset(storage());
  preferences=Core.normalize(Core.DEFAULTS);
  applyPreferences();
  announce(cleared?"All display preferences reset":"Reset applied for this session · device storage is unavailable");
}
openButton?.addEventListener("click",openSettings);
controls.compact?.addEventListener("change",event=>update("compact",event.currentTarget.checked));
controls.contrast?.addEventListener("change",event=>update("contrast",event.currentTarget.checked));
controls.motion?.addEventListener("change",event=>update("motion",event.currentTarget.value));
controls.scale?.addEventListener("change",event=>update("textScale",Number(event.currentTarget.value)));
controls.theme?.addEventListener("change",event=>update("accentTheme",event.currentTarget.value));
controls.font?.addEventListener("change",event=>update("fontFamily",event.currentTarget.value));
controls.width?.addEventListener("change",event=>update("contentWidth",event.currentTarget.value));
controls.surface?.addEventListener("change",event=>update("surfaceTone",event.currentTarget.value));
byId("ssDisplayReset")?.addEventListener("click",resetSettings);
byId("ssDisplayClose")?.addEventListener("click",closeSettings);
dialog?.addEventListener("click",event=>{if(event.target===dialog)closeSettings();});
dialog?.addEventListener("close",()=>{
  const target=focusReturn;
  focusReturn=null;
  if(target&&target.isConnected&&!target.hidden)target.focus({preventScroll:true});
});
function onMotionChange(){
  if(preferences.motion==="system"){
    applyPreferences();
    announce(motionMedia.matches?"Following system setting · reduced motion is on":"Following system setting · full motion is allowed");
  }
}
if(typeof motionMedia.addEventListener==="function")motionMedia.addEventListener("change",onMotionChange);
else if(typeof motionMedia.addListener==="function")motionMedia.addListener(onMotionChange);
window.addEventListener("storage",event=>{
  if(!Core.affectsPreferenceKey(event.key))return;
  preferences=Core.read(storage());
  applyPreferences();
  announce("Display preferences updated in another tab");
});
document.addEventListener("keydown",event=>{
  if(event.altKey&&event.shiftKey&&event.key.toLowerCase()==="d"){
    if(event.repeat||event.target?.matches?.("input,textarea,select,[contenteditable='true']"))return;
    event.preventDefault();
    if(dialog?.open)closeSettings();else openSettings();
  }
});
const progress=byId("ssScrollProgress");
const progressFill=progress?.querySelector("span");
const backTop=byId("ssBackTop");
let framePending=false,lastPercent=-1;
function updateScrollControls(){
  framePending=false;
  const maxScroll=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
  const percent=maxScroll>0?Math.min(100,Math.max(0,(window.scrollY/maxScroll)*100)):0;
  const rounded=Math.round(percent);
  if(progressFill&&rounded!==lastPercent){
    progressFill.style.width=percent.toFixed(2)+"%";
    progress?.setAttribute("aria-valuenow",String(rounded));
    lastPercent=rounded;
  }
  if(backTop){
    const visible=window.scrollY>420;
    backTop.hidden=!visible;
    backTop.classList.toggle("is-visible",visible);
    backTop.setAttribute("aria-hidden",String(!visible));
  }
}
function scheduleScrollUpdate(){
  if(framePending)return;
  framePending=true;
  if(typeof window.requestAnimationFrame==="function")window.requestAnimationFrame(updateScrollControls);
  else window.setTimeout(updateScrollControls,16);
}
window.addEventListener("scroll",scheduleScrollUpdate,{passive:true});
window.addEventListener("resize",scheduleScrollUpdate,{passive:true});
window.addEventListener("pageshow",scheduleScrollUpdate);
backTop?.addEventListener("click",()=>{
  window.scrollTo({top:0,behavior:reducedMotion()?"auto":"smooth"});
});
applyPreferences();
announce("Display preferences ready");
scheduleScrollUpdate();
})();