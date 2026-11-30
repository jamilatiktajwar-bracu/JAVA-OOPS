(() => {
  "use strict";
  const host=document.getElementById("universePulse");
  const select=document.getElementById("universeStatusFilter");
  if(!host||!select)return;
  const buttons=[...host.querySelectorAll("[data-universe-status]")];
  const countNodes={
    all:host.querySelector('[data-universe-count="all"]'),
    unstarted:host.querySelector('[data-universe-count="unstarted"]'),
    continue:host.querySelector('[data-universe-count="continue"]'),
    finished:host.querySelector('[data-universe-count="finished"]')
  };
  const progressValue=host.querySelector("#universePulseProgressValue");
  const progressFill=host.querySelector("#universePulseProgressFill");
  const progressTrack=host.querySelector("#universePulseProgressTrack");
  const progressNote=host.querySelector("#universePulseProgressNote");
  const valid=new Set(["all","unstarted","continue","finished"]);
  function classify(movie){
    const progress=Math.max(0,Math.min(100,Number(movie?.progress)||0));
    return progress>=95?"finished":progress>0?"continue":"unstarted";
  }
  function summarize(saved){
    const items=Array.isArray(saved)?saved:[];
    const counts={all:items.length,unstarted:0,continue:0,finished:0};
    let totalProgress=0,watched=0;
    items.forEach(movie=>{
      counts[classify(movie)]++;
      const progress=Math.max(0,Math.min(100,Number(movie?.progress)||0));
      totalProgress+=progress;
      if(progress>0)watched++;
    });
    return {counts,averageProgress:items.length?Math.round(totalProgress/items.length):0,watched};
  }
  function syncActive(){
    const active=valid.has(select.value)?select.value:"all";
    buttons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.universeStatus===active)));
  }
  function render(event){
    const detail=event?.detail||{};
    const saved=Array.isArray(detail.saved)?detail.saved:[];
    const stats=summarize(saved);
    Object.entries(countNodes).forEach(([key,node])=>{if(node)node.textContent=String(stats.counts[key]||0)});
    if(progressValue)progressValue.textContent=stats.averageProgress+"%";
    if(progressFill)progressFill.style.width=stats.averageProgress+"%";
    if(progressTrack){
      progressTrack.setAttribute("aria-valuenow",String(stats.averageProgress));
      progressTrack.setAttribute("aria-valuetext",stats.averageProgress+" percent average watch progress");
    }
    if(progressNote)progressNote.textContent=saved.length
      ?stats.watched+" of "+saved.length+" saved stories have watch progress"
      :"Save a story to start building your watch progress";
    host.hidden=saved.length===0;
    syncActive();
  }
  buttons.forEach(button=>button.addEventListener("click",()=>{
    const value=button.dataset.universeStatus;
    if(!valid.has(value)||select.value===value)return;
    select.value=value;
    select.dispatchEvent(new Event("change",{bubbles:true}));
    syncActive();
  }));
  select.addEventListener("change",syncActive);
  document.addEventListener("storyspace:universe-rendered",render);
  window.StoryspaceUniversePulse=Object.freeze({summarize,refresh:render,syncActive});
})();
