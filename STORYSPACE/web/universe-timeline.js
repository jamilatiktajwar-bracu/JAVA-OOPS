(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root&&root.document){
    const start=()=>api.init(root);
    if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",start,{once:true});
    else start();
  }
})(typeof window!=="undefined"?window:null,function(){
  "use strict";
  const DAY=24*60*60*1000;
  const FUTURE_TOLERANCE=5*60*1000;
  const windows=new Set(["all","week","month","older","undated"]);
  function normalizeTimestamp(value,now=Date.now()){
    if(value===null||value===undefined||value==="")return null;
    let stamp;
    if(typeof value==="number"||(typeof value==="string"&&value.trim()!==""&&Number.isFinite(Number(value)))){
      stamp=Number(value);
      if(stamp>0&&stamp<100000000000)stamp*=1000;
    }else if(typeof value==="string"){
      stamp=Date.parse(value);
    }else return null;
    if(!Number.isFinite(stamp)||stamp<=0||stamp>now+FUTURE_TOLERANCE)return null;
    return stamp;
  }
  function matches(savedAt,movie,windowName="all",now=Date.now()){
    const selected=windows.has(windowName)?windowName:"all";
    if(selected==="all")return true;
    const id=movie&&movie.id!==undefined?String(movie.id):"";
    const stamp=id?normalizeTimestamp(savedAt&&savedAt[id],now):null;
    if(selected==="undated")return stamp===null;
    if(stamp===null)return false;
    if(selected==="week")return stamp>=now-7*DAY;
    if(selected==="month")return stamp>=now-30*DAY;
    return selected==="older"&&stamp<now-30*DAY;
  }
  function summarize(titles,savedAt,now=Date.now()){
    const items=Array.isArray(titles)?titles:[];
    const counts={all:items.length,week:0,month:0,older:0,undated:0};
    items.forEach(movie=>{
      if(matches(savedAt,movie,"undated",now))counts.undated++;
      else{
        if(matches(savedAt,movie,"week",now))counts.week++;
        if(matches(savedAt,movie,"month",now))counts.month++;
        if(matches(savedAt,movie,"older",now))counts.older++;
      }
    });
    return counts;
  }
  function readSavedAt(win){
    try{
      const raw=JSON.parse(win.localStorage.getItem("storyspace.savedAt")||"{}");
      return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
    }catch{return {}}
  }
  function init(win){
    const doc=win.document,host=doc.getElementById("universeTimeline");
    if(!host)return false;
    const buttons=[...host.querySelectorAll("[data-saved-window]")];
    const note=doc.getElementById("universeTimelineNote");
    let active="all";
    try{
      const stored=win.localStorage.getItem("storyspace.universeSavedWindow.v1");
      if(windows.has(stored))active=stored;
    }catch{}
    const sync=()=>buttons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.savedWindow===active)));
    const setWindow=value=>{
      if(!windows.has(value))return false;
      active=value;
      try{win.localStorage.setItem("storyspace.universeSavedWindow.v1",active)}catch{}
      sync();
      win.StoryspaceUniverseBridge?.refresh?.();
      return true;
    };
    buttons.forEach(button=>button.addEventListener("click",()=>setWindow(button.dataset.savedWindow)));
    function render(event){
      const saved=Array.isArray(event?.detail?.saved)?event.detail.saved:[];
      const visible=Array.isArray(event?.detail?.visible)?event.detail.visible:[];
      const counts=summarize(saved,readSavedAt(win));
      Object.entries(counts).forEach(([key,value])=>{
        const node=host.querySelector('[data-saved-count="'+key+'"]');
        if(node)node.textContent=String(value);
      });
      host.hidden=saved.length===0;
      if(note){
        const amount=counts[active]||0;
        const label={all:"all save dates",week:"the last 7 days",month:"the last 30 days",older:"more than 30 days ago",undated:"stories with no recorded save date"}[active];
        note.textContent=amount+" of "+saved.length+" saved "+(saved.length===1?"story":"stories")+" from "+label+" · "+visible.length+" currently shown";
      }
      sync();
    }
    doc.addEventListener("storyspace:universe-rendered",render);
    win.StoryspaceUniverseTimeline=Object.freeze({
      matches(movie){return matches(readSavedAt(win),movie,active)},
      setWindow,
      summarize:(titles,now)=>summarize(titles,readSavedAt(win),now),
      get window(){return active}
    });
    sync();
    win.StoryspaceUniverseBridge?.refresh?.();
    return true;
  }
  return Object.freeze({windows:[...windows],normalizeTimestamp,matches,summarize,init});
});
