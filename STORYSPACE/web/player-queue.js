(() => {
  "use strict";
  const $=id=>document.getElementById(id),panel=$("storyspaceQueue"),list=$("queueList"),dock=$("queueDock"),bridge=()=>window.StoryspaceQueueBridge,insights=window.StoryspaceQueueInsights;
  let queue=[],played=[],plannedQueue=null,autoPlayQueue=false,shuffle=false,repeatAll=false,sessionBudget=0;
  try{const raw=JSON.parse(localStorage.getItem("storyspace.smartQueue")||"[]");if(Array.isArray(raw))queue=raw.filter(x=>x&&typeof x.id==="string").slice(0,100)}catch{}
  try{const prefs=JSON.parse(localStorage.getItem("storyspace.queuePrefs")||"{}");shuffle=!!prefs.shuffle;repeatAll=!!prefs.repeatAll;sessionBudget=[0,60,90,120,180,240,300].includes(Number(prefs.sessionBudget))?Number(prefs.sessionBudget):0}catch{}
  function catalog(){return bridge()?.catalog?.()||[]}
  function get(id){return catalog().find(m=>String(m.apiId||m.id)===id)}
  function persist(){try{localStorage.setItem("storyspace.smartQueue",JSON.stringify(queue));localStorage.setItem("storyspace.queuePrefs",JSON.stringify({shuffle,repeatAll,sessionBudget}))}catch{}}
  function hydrateFromStorage(key=null){
    if(key===null||key==="storyspace.smartQueue"){
      try{
        const stored=JSON.parse(localStorage.getItem("storyspace.smartQueue")||"[]");
        if(Array.isArray(stored)){
          const seen=new Set();
          queue=stored.filter(entry=>{
            if(!entry||typeof entry.id!=="string"||seen.has(entry.id))return false;
            seen.add(entry.id);return true;
          }).slice(0,100);
        }else queue=[];
      }catch{queue=[]}
    }
    if(key===null||key==="storyspace.queuePrefs"){
      try{
        const prefs=JSON.parse(localStorage.getItem("storyspace.queuePrefs")||"{}");
        shuffle=!!prefs.shuffle;repeatAll=!!prefs.repeatAll;
        sessionBudget=[0,60,90,120,180,240,300].includes(Number(prefs.sessionBudget))?Number(prefs.sessionBudget):0;
      }catch{shuffle=false;repeatAll=false;sessionBudget=0}
    }
    render(false);
  }
  function shuffleQueue(){for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}}
  function render(persistState=true){list.replaceChildren();queue=queue.filter(q=>get(q.id));const count=queue.length;updateInsights();$("queueCount").textContent=count;$("queueDockCount").textContent=count;dock.setAttribute("aria-label","Open Smart Queue, "+count+" "+(count===1?"title":"titles"));$("queueEmpty").hidden=count>0;$("queueClear").disabled=!count;$("queuePlay").disabled=!count;$("queueShuffle").disabled=count<2;$("queueShuffle").setAttribute("aria-pressed",String(shuffle));$("queueShuffle").classList.toggle("is-active",shuffle);$("queueRepeat").setAttribute("aria-pressed",String(repeatAll));$("queueRepeat").classList.toggle("is-active",repeatAll);
    queue.forEach((entry,i)=>{const m=get(entry.id),li=document.createElement("li");li.className="queue-item";const img=document.createElement("img");img.className="queue-poster";img.alt="";img.loading="lazy";img.src=m.poster||"";const copy=document.createElement("div"),title=document.createElement("div"),meta=document.createElement("div");title.className="queue-title";title.textContent=m.title||m.name||"Untitled";meta.className="queue-meta";meta.textContent=(m.type||"title")+" · "+(m.year||"");copy.append(title,meta);const actions=document.createElement("div");actions.className="queue-item-actions";
      const play=document.createElement("button");play.className="secondary-button queue-play-item";play.type="button";play.textContent="▶";play.title="Play this title now";play.setAttribute("aria-label","Play "+(m.title||m.name||"title")+" now");play.onclick=()=>{plannedQueue=null;autoPlayQueue=false;played=[];updateInsights();bridge()?.play?.(m);close()};
      const next=document.createElement("button");next.className="secondary-button queue-play-next";next.type="button";next.textContent="↥";next.title="Move to top and play next";next.setAttribute("aria-label","Play "+(m.title||m.name||"title")+" next");next.onclick=()=>{if(i===0){toast("Already first in queue");return}queue.splice(i,1);queue.unshift(entry);persist();render();toast("Moved to play next")};
      const up=document.createElement("button");up.className="secondary-button";up.type="button";up.textContent="↑";up.title="Move earlier";up.setAttribute("aria-label","Move "+(m.title||m.name||"title")+" earlier in queue");up.disabled=i===0;up.onclick=()=>{[queue[i-1],queue[i]]=[queue[i],queue[i-1]];persist();render()};
      const down=document.createElement("button");down.className="secondary-button";down.type="button";down.textContent="↓";down.title="Move later";down.setAttribute("aria-label","Move "+(m.title||m.name||"title")+" later in queue");down.disabled=i===count-1;down.onclick=()=>{[queue[i+1],queue[i]]=[queue[i],queue[i+1]];persist();render()};
      const remove=document.createElement("button");remove.className="secondary-button";remove.type="button";remove.textContent="×";remove.title="Remove from queue";remove.setAttribute("aria-label","Remove "+(m.title||m.name||"title")+" from queue");remove.onclick=()=>{queue.splice(i,1);persist();render()};
      actions.append(play,next,up,down,remove);li.append(img,copy,actions);list.append(li)
    });if(persistState)persist();dispatchQueueUpdated({count,ids:queue.map(entry=>entry.id)})}
  function dispatchQueueUpdated(detail){
    if(typeof document.dispatchEvent!=="function")return;
    let event=null;
    if(typeof CustomEvent==="function")event=new CustomEvent("storyspace:queue-updated",{detail});
    else if(typeof document.createEvent==="function"){
      event=document.createEvent("CustomEvent");
      event.initCustomEvent("storyspace:queue-updated",false,false,detail);
    }
    if(event)document.dispatchEvent(event);
  }
  function updateInsights(){
    if(!insights)return;
    const budgetSelect=$("queueBudget"),runtimeLabel=$("queueRuntimeSummary"),formatLabel=$("queueFormatSummary"),budgetHint=$("queueBudgetSummary"),playFit=$("queuePlayFit");
    if(!budgetSelect||!runtimeLabel||!formatLabel||!budgetHint||!playFit)return;
    if(budgetSelect.dataset.ready!=="true"){budgetSelect.value=String(sessionBudget);budgetSelect.dataset.ready="true";}
    const rows=queue.map(entry=>get(entry.id)).filter(Boolean),summary=insights.summarize(rows,sessionBudget);
    runtimeLabel.textContent=summary.knownCount?insights.formatMinutes(summary.totalMinutes)+" estimated"+(summary.unknownCount?" · "+summary.unknownCount+" unknown":""):"Runtime unavailable";
    formatLabel.textContent=[summary.films?summary.films+" films":null,summary.series?summary.series+" series":null,summary.other?summary.other+" other":null].filter(Boolean).join(" · ")||"No titles yet";
    budgetSelect.disabled=!rows.length;
    if(summary.budget){
      budgetHint.textContent=summary.fitCount+" title"+(summary.fitCount===1?"":"s")+" fit in "+summary.budget+" min · "+insights.formatMinutes(summary.fitMinutes)+(summary.unknownCount?" · "+summary.unknownCount+" unknown runtime excluded":"");
    }else{
      budgetHint.textContent=summary.unknownCount?summary.unknownCount+" title"+(summary.unknownCount===1?" has":"s have")+" no runtime estimate. Choose a budget to build a time-fit session.":"Choose a session budget to see what fits.";
    }
    playFit.disabled=!summary.fitCount||!summary.budget||!!plannedQueue;
    playFit.textContent=plannedQueue?"Time-fit session playing":summary.fitCount?"Play "+summary.fitCount+" fitting title"+(summary.fitCount===1?"":"s"):"Choose a budget";
    playFit.setAttribute("aria-label",playFit.textContent);
  }
  function startTimeFitSession(){
    if(!insights||plannedQueue)return;
    const rows=queue.map(entry=>({entry,item:get(entry.id)})).filter(row=>row.item);
    const budget=sessionBudget,summary=insights.summarize(rows.map(row=>row.item),budget);
    if(!summary.fitIds.length){toast("No titles with known runtime fit this budget");return}
    const selected=new Set(summary.fitIds);
    plannedQueue=rows.filter(row=>selected.has(String(row.item.apiId??row.item.id))).map(row=>({...row.entry}));
    autoPlayQueue=true;played=[];
    updateInsights();close();playFirst();
  }
  function toast(message){if(typeof window.showToast==="function")window.showToast(message)}
  function add(m){if(!m)return;const id=String(m.apiId||m.id);if(queue.some(q=>q.id===id)){open();dock.focus();return}if(queue.length>=100){toast("Queue limit reached · 100 titles");return}queue.push({id,addedAt:Date.now()});persist();render();toast("Added to Smart Queue")}
  function addAll(items){if(!Array.isArray(items))return;let added=0,skipped=0;items.forEach(m=>{if(!m)return;const id=String(m.apiId||m.id);if(queue.some(q=>q.id===id)||queue.length>=100){skipped++;return}queue.push({id,addedAt:Date.now()});added++});persist();render();if(added||skipped)toast("Queued "+added+" · skipped "+skipped+" (duplicates/limit)")}
  function open(){panel.hidden=false;dock.setAttribute("aria-expanded","true");render()}
  function close(){panel.hidden=true;dock.setAttribute("aria-expanded","false")}
  function exportPlaylist(){const payload={format:"storyspace-playlist",version:1,exportedAt:new Date().toISOString(),items:queue.map(entry=>{const m=get(entry.id);return{id:entry.id,title:m?.title||m?.name||"Untitled",addedAt:entry.addedAt||Date.now()}})};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="storyspace-playlist.json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Playlist exported")}
  function importPlaylist(data){if(!data||data.format!=="storyspace-playlist"||data.version!==1||!Array.isArray(data.items)){toast("Invalid Storyspace playlist");return}let added=0,skipped=0;for(const item of data.items.slice(0,200)){if(!item||typeof item.id!=="string"||!get(item.id)||queue.some(q=>q.id===item.id)){skipped++;continue}if(queue.length>=100){skipped++;continue}queue.push({id:item.id,addedAt:Number(item.addedAt)||Date.now()});added++}persist();render();toast("Imported "+added+" · skipped "+skipped)}
  function playFirst(){
    const source=plannedQueue||queue;
    if(!source.length){
      if(plannedQueue){plannedQueue=null;autoPlayQueue=false;played=[];render();toast("Time-fit session complete");}
      return;
    }
    const entry=source.shift(),item=get(entry.id);
    if(!item){playFirst();return}
    if(autoPlayQueue)played.push({id:String(item.apiId||item.id),addedAt:entry.addedAt||Date.now()});
    if(!plannedQueue){persist();render();}
    bridge()?.play?.(item);
  }
  dock.onclick=()=>panel.hidden?open():close();
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden){close();dock.focus();}});$("queueClose").onclick=close;$("queueClear").onclick=()=>{queue=[];played=[];plannedQueue=null;autoPlayQueue=false;persist();render()};$("queueShuffle").onclick=()=>{shuffle=!shuffle;if(shuffle)shuffleQueue();persist();render();toast(shuffle?"Queue shuffled":"Shuffle off")};$("queueRepeat").onclick=()=>{repeatAll=!repeatAll;persist();render();toast(repeatAll?"Repeat all on":"Repeat all off")};$("queueExport").onclick=exportPlaylist;$("queueImport").onclick=()=>$("queueImportFile").click();$("queueImportFile").onchange=async event=>{const file=event.target.files?.[0];if(!file)return;if(file.size>1024*1024){toast("Playlist file is too large");event.target.value="";return}try{importPlaylist(JSON.parse(await file.text()))}catch{toast("Could not read playlist file")}event.target.value=""};$("queuePlay").onclick=()=>{plannedQueue=null;autoPlayQueue=true;played=[];if(shuffle)shuffleQueue();playFirst()};$("queuePlayFit").onclick=startTimeFitSession;$("queueBudget").addEventListener("change",event=>{sessionBudget=Number(event.currentTarget.value)||0;persist();updateInsights();});$("modalQueueAdd")?.addEventListener("click",()=>add(bridge()?.selected?.()));$("demoQueueAll")?.addEventListener("click",()=>{addAll(catalog().filter(m=>m.demo));open()});
  window.StoryspaceQueue={add,addAll,open,close,playNext:playFirst,getItems:()=>queue.map(q=>get(q.id)).filter(Boolean),count:()=>queue.length,autoPlay:()=>autoPlayQueue,shuffle:()=>shuffle,repeatAll:()=>repeatAll,exportPlaylist,importPlaylist};
  window.addEventListener("storage",event=>{
    if(event.key===null||event.key==="storyspace.smartQueue"||event.key==="storyspace.queuePrefs")hydrateFromStorage(event.key);
  });
  window.addEventListener("focus",()=>hydrateFromStorage());
  $("previewVideo")?.addEventListener("ended",()=>{if(!autoPlayQueue)return;if(plannedQueue){if(plannedQueue.length){playFirst();return}plannedQueue=null;autoPlayQueue=false;played=[];render();toast("Time-fit session complete");return}if(queue.length){playFirst();return}if(repeatAll&&played.length){queue=played;played=[];if(shuffle)shuffleQueue();persist();playFirst();return}autoPlayQueue=false;played=[];toast("Playlist finished")});render()
})();