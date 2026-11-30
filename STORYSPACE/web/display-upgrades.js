/* Storyspace display preferences and reading-orientation controls. */
(() => {
  "use strict";
  const root=document.documentElement, byId=id=>document.getElementById(id);
  const media=typeof window.matchMedia==="function"?window.matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};
  const settings={compact:false,contrast:false,motionOverride:null};
  const keys={compact:"storyspace.ui.compact",contrast:"storyspace.ui.highContrast",motion:"storyspace.ui.reduceMotion"};
  function readPreferences(){try{settings.compact=localStorage.getItem(keys.compact)==="1";settings.contrast=localStorage.getItem(keys.contrast)==="1";const motion=localStorage.getItem(keys.motion);settings.motionOverride=motion===null?null:motion==="1"}catch{/* Storage restrictions must not block the UI. */}}
  function reducedMotion(){return settings.motionOverride===null?Boolean(media.matches):settings.motionOverride}
  function applyPreferences(){
    root.classList.toggle("ss-compact-mode",settings.compact);
    root.classList.toggle("ss-high-contrast",settings.contrast);
    root.classList.toggle("ss-reduce-motion",reducedMotion());
    const compact=byId("ssCompactMode"),contrast=byId("ssHighContrast"),motion=byId("ssReduceMotion");
    if(compact)compact.checked=settings.compact;
    if(contrast)contrast.checked=settings.contrast;
    if(motion)motion.checked=reducedMotion();
  }
  function persistPreferences(){try{localStorage.setItem(keys.compact,settings.compact?"1":"0");localStorage.setItem(keys.contrast,settings.contrast?"1":"0");if(settings.motionOverride===null)localStorage.removeItem(keys.motion);else localStorage.setItem(keys.motion,settings.motionOverride?"1":"0")}catch{/* Preferences remain applied for this session. */}applyPreferences()}
  readPreferences();applyPreferences();
  const dialog=byId("displaySettingsDialog"),openButton=byId("displaySettingsOpen");
  function openSettings(){byId("profileMenu")?.classList.remove("open");if(!dialog)return;if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");byId("ssCompactMode")?.focus()}
  openButton?.addEventListener("click",openSettings);
  byId("ssCompactMode")?.addEventListener("change",event=>{settings.compact=event.currentTarget.checked;persistPreferences()});
  byId("ssHighContrast")?.addEventListener("change",event=>{settings.contrast=event.currentTarget.checked;persistPreferences()});
  byId("ssReduceMotion")?.addEventListener("change",event=>{settings.motionOverride=event.currentTarget.checked;persistPreferences()});
  byId("ssDisplayReset")?.addEventListener("click",()=>{settings.compact=false;settings.contrast=false;settings.motionOverride=null;try{Object.values(keys).forEach(key=>localStorage.removeItem(key))}catch{/* Reset still applies in this session. */}applyPreferences()});
  dialog?.addEventListener("click",event=>{if(event.target===dialog)dialog.close?.()});
  const onMotionChange=()=>{if(settings.motionOverride===null)applyPreferences()};
  if(typeof media.addEventListener==="function")media.addEventListener("change",onMotionChange);else if(typeof media.addListener==="function")media.addListener(onMotionChange);
  document.addEventListener("keydown",event=>{if(event.altKey&&event.shiftKey&&event.key.toLowerCase()==="d"){if(event.target?.matches?.("input,textarea,select,[contenteditable='true']"))return;event.preventDefault();openSettings()}});
  const progress=byId("ssScrollProgress"),fill=progress?.querySelector("span"),backTop=byId("ssBackTop");
  let framePending=false,lastPercent=-1;
  function updateScrollControls(){
    framePending=false;
    const maxScroll=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    const percent=maxScroll>0?Math.min(100,Math.max(0,(window.scrollY/maxScroll)*100)):0,rounded=Math.round(percent);
    if(fill&&rounded!==lastPercent){fill.style.width=percent.toFixed(2)+"%";progress?.setAttribute("aria-valuenow",String(rounded));lastPercent=rounded}
    if(backTop){const visible=window.scrollY>420;backTop.hidden=!visible&&!backTop.classList.contains("is-visible");backTop.classList.toggle("is-visible",visible)}
  }
  function scheduleScrollUpdate(){if(framePending)return;framePending=true;window.requestAnimationFrame(updateScrollControls)}
  window.addEventListener("scroll",scheduleScrollUpdate,{passive:true});
  window.addEventListener("resize",scheduleScrollUpdate,{passive:true});
  window.addEventListener("pageshow",scheduleScrollUpdate);
  backTop?.addEventListener("click",()=>window.scrollTo({top:0,behavior:reducedMotion()?"auto":"smooth"}));
  scheduleScrollUpdate();
})();