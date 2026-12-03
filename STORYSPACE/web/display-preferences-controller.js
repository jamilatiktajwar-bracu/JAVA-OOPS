/* Single display-preference controller, with native-dialog and WebView fallbacks. */
(()=>{"use strict";
const Core=window.StoryspaceDisplayPreferencesCore;
if(!Core){console.error("Storyspace display preference core is missing.");return;}
const root=document.documentElement,byId=id=>document.getElementById(id);
const motionMedia=typeof window.matchMedia==="function"?window.matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};
const storage=()=>{try{return window.localStorage;}catch{return null;}};
let preferences=Core.read(storage()),focusReturn=null;
const dialog=byId("displaySettingsDialog"),openButton=byId("displaySettingsOpen"),quickOpenButton=byId("displaySettingsQuickOpen");
const profileMenu=byId("profileMenu"),profileButton=byId("profileButton"),status=byId("ssDisplayStatus");
const nativeDialog=!!dialog&&typeof dialog.showModal==="function"&&typeof dialog.close==="function";
const controls={
 compact:byId("ssCompactMode"),contrast:byId("ssHighContrast"),motion:byId("ssMotionPreference"),
 scale:byId("ssTextSize"),theme:byId("ssAccentTheme"),font:byId("ssFontFamily"),
 width:byId("ssContentWidth"),surface:byId("ssSurfaceTone")
};
function reducedMotion(){return Core.isReducedMotion(preferences.motion,Boolean(motionMedia.matches));}
function renderControls(){
 if(controls.compact)controls.compact.checked=preferences.compact;
 if(controls.contrast)controls.contrast.checked=preferences.contrast;
 if(controls.motion)controls.motion.value=preferences.motion;
 if(controls.scale)controls.scale.value=String(preferences.textScale);
 if(controls.theme)controls.theme.value=preferences.accentTheme;
 if(controls.font)controls.font.value=preferences.fontFamily;
 if(controls.width)controls.width.value=preferences.contentWidth;
 if(controls.surface)controls.surface.value=preferences.surfaceTone;
 const preset=Core.getPresetName(preferences);
 dialog?.querySelectorAll("[data-display-preset]").forEach(button=>{
  const active=button.dataset.displayPreset===preset;
  button.setAttribute("aria-pressed",String(active));
  button.classList.toggle("is-active",active);
 });
}
function announce(message){if(status)status.textContent=message;}
function applyPreferences(){
 root.classList.toggle("ss-compact-mode",preferences.compact);
 root.classList.toggle("ss-high-contrast",preferences.contrast);
 root.classList.toggle("ss-reduce-motion",reducedMotion());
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
function update(key,value){preferences=Core.normalize({...preferences,[key]:value});savePreferences();}
function applyPreset(name){
 const preset=Core.getPreset(name);if(!preset)return;
 preferences=preset;savePreferences();
 announce(name[0].toUpperCase()+name.slice(1)+" preset applied · saved on this device");
}
function closeProfileMenu(){
 if(profileMenu){profileMenu.classList.remove("open");profileMenu.hidden=true;}
 profileButton?.setAttribute("aria-expanded","false");
 document.querySelectorAll('[data-mobile-action="profile"]').forEach(button=>{
  button.setAttribute("aria-expanded","false");button.setAttribute("aria-pressed","false");button.removeAttribute("aria-current");
 });
}
function restoreFocus(){
 const target=focusReturn;focusReturn=null;
 if(target&&target.isConnected&&!target.hidden&&!target.closest?.("[hidden]")){
  target.focus?.({preventScroll:true});return;
 }
 if(profileButton?.isConnected)profileButton.focus?.({preventScroll:true});
}
function openSettings(){
 if(!dialog)return false;
 const active=document.activeElement;
 const menuOpen=!!profileMenu&&!profileMenu.hidden&&profileMenu.classList.contains("open");
 focusReturn=menuOpen?profileButton:(active&&active!==document.body&&!profileMenu?.contains?.(active)?active:profileButton);
 closeProfileMenu();
 if(nativeDialog){if(!dialog.open)dialog.showModal();}
 else{
  dialog.setAttribute("open","");
  dialog.classList.add("ss-display-fallback-open");
  dialog.setAttribute("aria-modal","true");
  document.body.classList.add("ss-display-dialog-open");
 }
 renderControls();
 const first=controls.scale||controls.compact;
 if(typeof window.requestAnimationFrame==="function")window.requestAnimationFrame(()=>first?.focus?.({preventScroll:true}));
 else first?.focus?.({preventScroll:true});
 announce("Preferences loaded · changes save automatically");
 return true;
}
function closeSettings(){
 if(!dialog)return;
 if(nativeDialog&&dialog.open){dialog.close();return;}
 dialog.removeAttribute("open");
 dialog.classList.remove("ss-display-fallback-open");
 dialog.removeAttribute("aria-modal");
 document.body.classList.remove("ss-display-dialog-open");
 restoreFocus();
}
function resetSettings(){
 const cleared=Core.reset(storage());
 preferences=Core.normalize(Core.DEFAULTS);
 applyPreferences();
 announce(cleared?"All display preferences reset":"Reset applied for this session · device storage is unavailable");
}
openButton?.addEventListener("click",openSettings);
quickOpenButton?.addEventListener("click",openSettings);
controls.compact?.addEventListener("change",event=>update("compact",event.currentTarget.checked));
controls.contrast?.addEventListener("change",event=>update("contrast",event.currentTarget.checked));
controls.motion?.addEventListener("change",event=>update("motion",event.currentTarget.value));
controls.scale?.addEventListener("change",event=>update("textScale",Number(event.currentTarget.value)));
controls.theme?.addEventListener("change",event=>update("accentTheme",event.currentTarget.value));
controls.font?.addEventListener("change",event=>update("fontFamily",event.currentTarget.value));
controls.width?.addEventListener("change",event=>update("contentWidth",event.currentTarget.value));
controls.surface?.addEventListener("change",event=>update("surfaceTone",event.currentTarget.value));
dialog?.querySelectorAll("[data-display-preset]").forEach(button=>button.addEventListener("click",()=>applyPreset(button.dataset.displayPreset)));
byId("ssDisplayReset")?.addEventListener("click",resetSettings);
byId("ssDisplayClose")?.addEventListener("click",closeSettings);
dialog?.addEventListener("click",event=>{if(event.target===dialog)closeSettings();});
dialog?.addEventListener("close",()=>{
 dialog.classList.remove("ss-display-fallback-open");
 document.body.classList.remove("ss-display-dialog-open");
 restoreFocus();
});
dialog?.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&!nativeDialog){event.preventDefault();closeSettings();return;}
 if(event.key!=="Tab"||nativeDialog)return;
 const items=[...dialog.querySelectorAll('button:not([disabled]),select:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])')]
  .filter(item=>!item.hidden&&!item.closest("[hidden]"));
 if(!items.length){event.preventDefault();return;}
 const first=items[0],last=items[items.length-1],active=document.activeElement;
 if(event.shiftKey&&active===first){event.preventDefault();last.focus();}
 else if(!event.shiftKey&&active===last){event.preventDefault();first.focus();}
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
 preferences=Core.read(storage());applyPreferences();
 announce("Display preferences updated in another tab");
});
document.addEventListener("keydown",event=>{
 if(event.altKey&&event.shiftKey&&event.key.toLowerCase()==="d"){
  if(event.repeat||event.target?.matches?.("input,textarea,select,[contenteditable='true']"))return;
  event.preventDefault();if(dialog?.open||dialog?.classList.contains("ss-display-fallback-open"))closeSettings();else openSettings();
 }
});
const progress=byId("ssScrollProgress"),progressFill=progress?.querySelector("span"),backTop=byId("ssBackTop");
let framePending=false,lastPercent=-1;
function updateScrollControls(){
 framePending=false;
 const maxScroll=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
 const percent=maxScroll>0?Math.min(100,Math.max(0,(window.scrollY/maxScroll)*100)):0,rounded=Math.round(percent);
 if(progressFill&&rounded!==lastPercent){progressFill.style.width=percent.toFixed(2)+"%";progress?.setAttribute("aria-valuenow",String(rounded));lastPercent=rounded;}
 if(backTop){const visible=window.scrollY>420;backTop.hidden=!visible;backTop.classList.toggle("is-visible",visible);backTop.setAttribute("aria-hidden",String(!visible));}
}
function scheduleScrollUpdate(){
 if(framePending)return;framePending=true;
 if(typeof window.requestAnimationFrame==="function")window.requestAnimationFrame(updateScrollControls);
 else window.setTimeout(updateScrollControls,16);
}
window.addEventListener("scroll",scheduleScrollUpdate,{passive:true});
window.addEventListener("resize",scheduleScrollUpdate,{passive:true});
window.addEventListener("pageshow",scheduleScrollUpdate);
backTop?.addEventListener("click",()=>window.scrollTo({top:0,behavior:reducedMotion()?"auto":"smooth"}));
applyPreferences();announce("Display preferences ready");scheduleScrollUpdate();
})();