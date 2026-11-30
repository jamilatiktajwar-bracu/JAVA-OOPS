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
  const balances=["comfort","balanced","explore"];
  function normalizeBalance(value){return balances.includes(value)?value:"balanced"}
  function summarizeTaste(savedIds,history,catalog){
    const ids=new Set(Array.isArray(savedIds)?savedIds.map(String):[]),lookup=new Map();
    (Array.isArray(catalog)?catalog:[]).forEach(movie=>{lookup.set(String(movie.apiId||movie.id),movie);if(movie.id!==undefined)lookup.set(String(movie.id),movie)});
    const counts=new Map();
    const add=(movie,weight)=>{
      const raw=Array.isArray(movie?.genres)?movie.genres:String(movie?.genre||movie?.genres||"").split(/[|,;/]/);
      raw.forEach(value=>{const genre=String(value&&typeof value==="object"?value.name||"":value||"").trim();if(genre)counts.set(genre,(counts.get(genre)||0)+weight)});
    };
    ids.forEach(id=>add(lookup.get(id),2));
    const recent=(Array.isArray(history)?history:[]).slice(0,100);
    recent.forEach(entry=>add(lookup.get(String(entry?.id)),1));
    return {savedCount:ids.size,activityCount:recent.length,genres:[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3).map(([name])=>name)};
  }
  function init(win){
    const doc=win.document,panel=doc.getElementById("discoveryTastePanel");
    if(!panel)return false;
    const buttons=[...panel.querySelectorAll("[data-discovery-balance]")],status=doc.getElementById("discoveryTasteStatus"),signals=doc.getElementById("discoveryTasteSignals");
    function context(){
      const prefs=typeof personalized!=="undefined"?personalized.preferences:{};
      const saved=typeof state!=="undefined"&&state.list?[...state.list]:[];
      const history=typeof personalized!=="undefined"?personalized.history:[];
      const catalog=typeof movies!=="undefined"?movies:[];
      return {balance:normalizeBalance(prefs?.balance),summary:summarizeTaste(saved,history,catalog)};
    }
    function render(){
      const {balance,summary}=context();
      buttons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.discoveryBalance===balance)));
      if(status){const names={comfort:"Comfort favours familiar interests from this profile.",balanced:"Balanced blends familiar genres with fresh discoveries.",explore:"Explore gives more weight to stories beyond recent viewing."};status.textContent=names[balance]}
      if(signals){
        signals.replaceChildren();
        const prefix=doc.createElement("span");prefix.textContent=summary.savedCount+" saved · "+summary.activityCount+" recent activity signals";signals.append(prefix);
        if(summary.genres.length){
          const wrap=doc.createElement("div");wrap.className="discovery-taste-tags";
          summary.genres.forEach(genre=>{const chip=doc.createElement("span");chip.className="discovery-taste-tag";chip.textContent=genre;wrap.append(chip)});
          signals.append(wrap);
        }else{const empty=doc.createElement("span");empty.textContent="Save or explore stories to build this profile’s taste signals.";signals.append(empty)}
      }
    }
    buttons.forEach(button=>button.addEventListener("click",()=>{
      const balance=normalizeBalance(button.dataset.discoveryBalance);
      if(typeof personalized==="undefined"||!personalized.preferences)return;
      if(personalized.preferences.balance===balance){render();return}
      personalized.preferences.balance=balance;
      if(typeof savePrefs==="function")savePrefs();
      if(typeof renderHome==="function")renderHome();
      doc.dispatchEvent(new CustomEvent("storyspace:discovery-balance-changed",{detail:{balance}}));render();
    }));
    ["storyspace:profile-updated","storyspace:interest-updated","storyspace:catalog-updated"].forEach(name=>doc.addEventListener(name,render));
    doc.addEventListener("storyspace:view-changed",event=>{
      panel.hidden=Boolean(event?.detail?.view&&event.detail.view!=="home");
      if(!panel.hidden)render();
    });
    win.StoryspaceDiscoveryPersonalization=Object.freeze({refresh:render,normalizeBalance,summarizeTaste});
    render();return true;
  }
  return Object.freeze({balances,normalizeBalance,summarizeTaste,init});
});
