(() => {
  "use strict";
  const group=document.getElementById("playerSpeedPresets");
  const select=document.getElementById("playerSpeed");
  const video=document.getElementById("previewVideo");
  const savedNote=document.getElementById("playerSpeedSavedNote");
  if(!group||!select||!video)return;
  const buttons=[...group.querySelectorAll("[data-speed]")];
  const allowed=buttons.map(button=>Number(button.dataset.speed)).filter(speed=>Number.isFinite(speed));
  const MIN_RATE=.25,MAX_RATE=2;
  const profileId=()=>{try{return window.localStorage.getItem("storyspace.activeProfile")||"guest"}catch{return "guest"}};
  const storageKey=()=>"storyspace.playbackSpeed.v1:"+encodeURIComponent(profileId());
  const validRate=value=>Number.isFinite(value)&&value>=MIN_RATE&&value<=MAX_RATE;
  function ensureOption(speed){
    const value=String(speed);
    let option=[...(select.options||[])].find(item=>Math.abs(Number(item.value)-speed)<.001);
    if(!option){
      option=document.createElement("option");
      option.value=value;option.textContent=value+"×";
      select.add(option);
    }
    return option;
  }
  function readSaved(){
    try{const speed=Number(window.localStorage.getItem(storageKey()));return validRate(speed)?speed:null}catch{return null}
  }
  function save(speed){try{window.localStorage.setItem(storageKey(),String(speed))}catch{}}
  function announce(speed){if(savedNote)savedNote.textContent="Playback speed "+speed+"× · saved on this profile"}
  function sync(persist=false){
    const current=Number(video.playbackRate);
    const valid=validRate(current);
    if(valid){
      ensureOption(current);
      select.value=String(current);
      if(persist){save(current);announce(current)}
    }
    buttons.forEach(button=>{
      const active=valid&&Math.abs(Number(button.dataset.speed)-current)<.001;
      button.setAttribute("aria-pressed",String(active));
    });
    return valid?current:null;
  }
  function applySaved(){
    const saved=readSaved();
    if(saved===null){
      ensureOption(1);
      select.value="1";
      try{video.playbackRate=1}catch{}
      sync();
      return;
    }
    ensureOption(saved);
    select.value=String(saved);
    try{video.playbackRate=saved}catch{}
    sync();announce(saved);
  }
  buttons.forEach(button=>button.addEventListener("click",()=>{
    const speed=Number(button.dataset.speed);
    if(!allowed.some(value=>Math.abs(value-speed)<.001))return;
    ensureOption(speed);
    select.value=String(speed);
    select.dispatchEvent(new Event("change",{bubbles:true}));
    try{video.playbackRate=speed}catch{}
    save(speed);sync(true);
  }));
  select.addEventListener("change",()=>{
    const speed=Number(select.value);
    if(!validRate(speed))return;
    ensureOption(speed);
    try{video.playbackRate=speed}catch{}
    save(speed);sync(true);
  });
  video.addEventListener("ratechange",()=>sync(true));
  video.addEventListener("loadedmetadata",applySaved);
  window.addEventListener("storage",event=>{if(event.key==="storyspace.activeProfile"||event.key===null||event.key===storageKey())applySaved()});
  document.addEventListener("storyspace:profile-changed",applySaved);
  sync();
  window.StoryspacePlaybackSpeedPresets=Object.freeze({
    refresh:sync,applySaved,current:()=>Number(video.playbackRate||1),storageKey
  });
})();
