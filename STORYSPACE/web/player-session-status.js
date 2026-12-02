(()=>{"use strict";
const video=document.getElementById("previewVideo"),stage=document.getElementById("playerStage"),backdrop=document.getElementById("playerBackdrop");
if(!video||!stage||!backdrop)return;
let status=stage.querySelector(".ss-player-session-status");
if(!status){status=document.createElement("div");status.className="ss-player-session-status";status.setAttribute("aria-label","Playback status");status.innerHTML='<span class="ss-player-session-dot" aria-hidden="true"></span><span class="ss-player-session-state">READY</span><span class="ss-player-session-time">0:00</span>';stage.append(status)}
const state=status.querySelector(".ss-player-session-state"),time=status.querySelector(".ss-player-session-time");
let lastClock=-1,lastAnnounced="";
const fmt=n=>{if(!Number.isFinite(n)||n<0)return"0:00";const s=Math.floor(n),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?h+":"+String(m).padStart(2,"0")+":"+String(r).padStart(2,"0"):m+":"+String(r).padStart(2,"0")};
function label(){if(video.error)return"STREAM ERROR";if(video.ended)return"FINISHED";if(video.readyState<3&&!video.paused&&!backdrop.hidden)return"BUFFERING";if(video.paused)return video.currentTime>0?"PAUSED":"READY";return video.seekable.length&&(!Number.isFinite(video.duration)||video.duration===Infinity)?"LIVE":"PLAYING"}
function render(force=false){const next=label();status.dataset.state=next.toLowerCase().replace(/\s+/g,"-");state.textContent=next;const current=Math.floor(video.currentTime||0);const duration=video.duration;const clock=Number.isFinite(duration)&&duration>0?fmt(current)+" / "+fmt(duration):fmt(current)+(next==="LIVE"?" · LIVE":"");time.textContent=clock;if(force||current!==lastClock){lastClock=current}if(next!==lastAnnounced){status.setAttribute("aria-label","Playback "+next.toLowerCase()+", "+clock);lastAnnounced=next}}
["play","playing","pause","waiting","stalled","canplay","loadedmetadata","durationchange","timeupdate","ended","error","emptied","seeked"].forEach(name=>video.addEventListener(name,()=>render(["playing","pause","waiting","stalled","ended","error","emptied"].includes(name))));
backdrop.addEventListener("transitionend",e=>{if(e.target===backdrop){status.hidden=backdrop.hidden;if(!backdrop.hidden)render(true)}});
const observer=new MutationObserver(()=>{status.hidden=backdrop.hidden;if(!backdrop.hidden)render(true)});
observer.observe(backdrop,{attributes:true,attributeFilter:["hidden"]});
status.hidden=backdrop.hidden;render(true);
window.StoryspacePlayerSessionStatus=Object.freeze({refresh:()=>render(true),element:status});
})();