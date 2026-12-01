(function attach(factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(typeof window!=="undefined"){
    window.StoryspaceDiscoveryStudioPlus=api;
    api.mount(window);
  }
})(function createDiscoveryStudioPlus(){
  "use strict";
  const normalizeMode=value=>["because","fresh","continue","wildcard"].includes(value)?value:"because";
  function genreTokens(movie){
    const raw=Array.isArray(movie?.genres)?movie.genres:[movie?.genre||movie?.genres||""];
    return [...new Set(raw.flatMap(value=>String(value||"").split(/[,|;/]/))
      .map(value=>value.trim()).filter(Boolean))];
  }
  function analyzeTaste(options={}){
    const catalog=Array.isArray(options.catalog)?options.catalog:[];
    const events=Array.isArray(options.events)&&options.events.length?options.events:(Array.isArray(options.history)?options.history:[]);
    const savedIds=new Set((Array.isArray(options.savedIds)?options.savedIds:[]).map(String));
    const byId=new Map();
    catalog.forEach(movie=>{
      if(!movie||typeof movie!=="object")return;
      [movie.id,movie.apiId].forEach(id=>{if(id!==undefined&&id!==null)byId.set(String(id),movie)});
    });
    const seenIds=new Set(savedIds),signals=new Map();
    events.forEach(event=>{
      if(!event||event.id===undefined||event.id===null)return;
      const id=String(event.id),movie=byId.get(id);
      seenIds.add(id);
      if(!movie)return;
      genreTokens(movie).forEach(name=>{
        const key=name.toLocaleLowerCase(),record=signals.get(key)||{name,signal:0,events:0,saved:0};
        record.signal+=1;record.events+=1;signals.set(key,record);
      });
    });
    savedIds.forEach(id=>{
      const movie=byId.get(id);
      if(!movie)return;
      genreTokens(movie).forEach(name=>{
        const key=name.toLocaleLowerCase(),record=signals.get(key)||{name,signal:0,events:0,saved:0};
        record.signal+=0.5;record.saved+=1;signals.set(key,record);
      });
    });
    const catalogCounts=new Map();
    catalog.filter(movie=>movie&&!movie.demo).forEach(movie=>{
      genreTokens(movie).forEach(name=>{
        const key=name.toLocaleLowerCase(),record=catalogCounts.get(key)||{name,count:0};
        record.count+=1;catalogCounts.set(key,record);
      });
    });
    const lanes=[...catalogCounts.entries()].map(([key,catalogRecord])=>{
      const signal=signals.get(key)||{name:catalogRecord.name,signal:0,events:0,saved:0},available=catalogRecord.count;
      const unseen=catalog.filter(movie=>movie&&!movie.demo&&!genreTokens(movie).every(()=>false)&&
        genreTokens(movie).some(name=>name.toLocaleLowerCase()===key)&&
        !seenIds.has(String(movie.id))&&!seenIds.has(String(movie.apiId??"")));
      return {name:signal.name,signal:Math.round(signal.signal*10)/10,events:signal.events,saved:signal.saved,available,unseen:unseen.length};
    });
    const familiar=lanes.filter(item=>item.signal>0).sort((a,b)=>b.signal-a.signal||b.unseen-a.unseen);
    const fresh=lanes.filter(item=>item.unseen>0).sort((a,b)=>(a.signal/(a.available||1))-(b.signal/(b.available||1))||b.unseen-a.unseen||a.name.localeCompare(b.name));
    return {seenIds,lanes,familiar:familiar.slice(0,4),fresh:fresh.slice(0,5),events:events.length};
  }
  function pickRecommendation(options={}){
    const mode=normalizeMode(options.mode),catalog=Array.isArray(options.catalog)?options.catalog:[];
    const taste=options.taste||analyzeTaste(options),seen=taste.seenIds||new Set();
    const dismissed=new Set((Array.isArray(options.dismissedIds)?options.dismissedIds:[]).map(String));
    const allowed=movie=>movie&&!movie.demo&&(!options.isAllowed||options.isAllowed(movie));
    const score=movie=>Number(typeof options.scoreOf==="function"?options.scoreOf(movie):movie?.score)||0;
    const progress=movie=>Math.max(0,Math.min(100,Number(movie?.progress)||0));
    let candidates=catalog.filter(allowed).filter(movie=>!dismissed.has(String(movie.id))&&!dismissed.has(String(movie.apiId??"")));
    if(mode==="continue"){
      const inProgress=candidates.filter(movie=>progress(movie)>0&&progress(movie)<95)
        .sort((a,b)=>(Number(options.resumePoints?.[String(b.apiId||b.id)]?.updatedAt)||0)-
          (Number(options.resumePoints?.[String(a.apiId||a.id)]?.updatedAt)||0));
      if(inProgress.length)return {movie:inProgress[0],reason:"Pick up where you left off",mode,genre:genreTokens(inProgress[0])[0]||""};
      candidates=candidates.filter(movie=>!seen.has(String(movie.id))&&!seen.has(String(movie.apiId??"")));
    }else if(mode==="because"){
      const preferred=(taste.familiar||[]).slice(0,2).map(item=>item.name.toLocaleLowerCase());
      const matches=candidates.filter(movie=>genreTokens(movie).some(name=>preferred.includes(name.toLocaleLowerCase()))&&
        !seen.has(String(movie.id))&&!seen.has(String(movie.apiId??"")));
      if(matches.length){
        matches.sort((a,b)=>score(b)-score(a));
        return {movie:matches[0],reason:"A fresh story in a genre you explore",mode,genre:genreTokens(matches[0]).find(name=>preferred.includes(name.toLocaleLowerCase()))||""};
      }
      candidates=candidates.filter(movie=>!seen.has(String(movie.id))&&!seen.has(String(movie.apiId??"")));
    }else if(mode==="fresh"){
      const freshLanes=taste.fresh||[];
      for(const lane of freshLanes){
        const matches=candidates.filter(movie=>genreTokens(movie).some(name=>name.toLocaleLowerCase()===lane.name.toLocaleLowerCase())&&
          !seen.has(String(movie.id))&&!seen.has(String(movie.apiId??"")));
        if(matches.length){matches.sort((a,b)=>score(b)-score(a));return {movie:matches[0],reason:"A new lane beyond your usual picks",mode,genre:lane.name};}
      }
      candidates=candidates.filter(movie=>!seen.has(String(movie.id))&&!seen.has(String(movie.apiId??"")));
    }else{
      candidates=candidates.filter(movie=>!seen.has(String(movie.id))&&!seen.has(String(movie.apiId??"")));
      candidates.sort((a,b)=>{
        const signal=movie=>genreTokens(movie).reduce((sum,name)=>{
          const item=taste.lanes?.find(lane=>lane.name.toLocaleLowerCase()===name.toLocaleLowerCase());
          return sum+(item?.signal||0);
        },0);
        return (score(b)-signal(b)*.35)-(score(a)-signal(a)*.35);
      });
      if(candidates.length)return {movie:candidates[Math.max(0,Number(options.rotate)||0)%candidates.length],reason:"A wildcard outside your saved orbit",mode,genre:genreTokens(candidates[0])[0]||""};
    }
    candidates.sort((a,b)=>score(b)-score(a));
    if(candidates.length)return {movie:candidates[0],reason:mode==="continue"?"No active story found · try something new":"A fresh pick from the catalog",mode,genre:genreTokens(candidates[0])[0]||""};
    return {movie:null,reason:"Explore a few stories to unlock more personal picks",mode,genre:""};
  }

  function mount(target){
    const doc=target?.document,quick=doc?.getElementById("quickDiscovery");
    if(!quick||doc.getElementById("discoveryStudioPlus"))return;
    const root=doc.createElement("section");
    root.id="discoveryStudioPlus";root.className="discovery-studio-plus";
    root.setAttribute("aria-labelledby","discoveryStudioPlusTitle");
    const header=doc.createElement("div");header.className="discovery-plus-header";
    const intro=doc.createElement("div"),kicker=doc.createElement("span"),title=doc.createElement("h3"),copy=doc.createElement("p");
    kicker.className="section-kicker";kicker.textContent="DISCOVERY STUDIO · PERSONAL MIX";
    title.id="discoveryStudioPlusTitle";title.textContent="Find your next story";
    copy.textContent="A living mix shaped by your saved stories, recent activity and what you have not explored yet.";
    intro.append(kicker,title,copy);
    const status=doc.createElement("p");status.className="discovery-plus-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    header.append(intro,status);
    const modes=doc.createElement("div");modes.className="discovery-plus-modes";modes.setAttribute("role","group");modes.setAttribute("aria-label","Recommendation style");
    const labels=[["because","Because you like"],["fresh","New territory"],["continue","Continue"],["wildcard","Wildcard"]];
    let mode="because",rotate=0,current=null;
    const modeButtons=new Map();
    labels.forEach(([value,label])=>{
      const button=doc.createElement("button");button.type="button";button.className="discovery-plus-mode";button.dataset.discoveryMode=value;
      button.textContent=label;button.setAttribute("aria-pressed",String(value===mode));
      button.addEventListener("click",()=>{mode=value;rotate=0;render();});
      modes.append(button);modeButtons.set(value,button);
    });
    const feature=doc.createElement("article");feature.className="discovery-plus-feature";
    const featureCopy=doc.createElement("div");featureCopy.className="discovery-plus-feature-copy";
    const badge=doc.createElement("span");badge.className="discovery-plus-feature-kicker";
    const featureTitle=doc.createElement("h4");const meta=doc.createElement("p");
    const reason=doc.createElement("p");reason.className="discovery-plus-reason";
    const actions=doc.createElement("div");actions.className="discovery-plus-actions";
    const open=doc.createElement("button");open.type="button";open.className="discovery-plus-primary";open.textContent="Explore story";
    const save=doc.createElement("button");save.type="button";save.className="discovery-plus-secondary";
    const skip=doc.createElement("button");skip.type="button";skip.className="discovery-plus-quiet";skip.textContent="Not for me";
    actions.append(open,save,skip);
    featureCopy.append(badge,featureTitle,meta,reason,actions);
    const art=doc.createElement("div");art.className="discovery-plus-art";art.setAttribute("aria-hidden","true");
    feature.append(art,featureCopy);
    const tasteGrid=doc.createElement("div");tasteGrid.className="discovery-plus-taste-grid";
    const familiarLane=doc.createElement("section"),freshLane=doc.createElement("section");
    familiarLane.className=freshLane.className="discovery-plus-lane";
    const familiarHeading=doc.createElement("h4"),freshHeading=doc.createElement("h4");
    familiarHeading.textContent="Your familiar lanes";freshHeading.textContent="New territory to explore";
    const familiarChips=doc.createElement("div"),freshChips=doc.createElement("div");
    familiarChips.className=freshChips.className="discovery-plus-chips";
    familiarLane.append(familiarHeading,familiarChips);freshLane.append(freshHeading,freshChips);
    tasteGrid.append(familiarLane,freshLane);
    root.append(header,modes,feature,tasteGrid);
    quick.insertAdjacentElement("afterend",root);

    function key(){return "storyspace.discoveryStudio.dismissed.v1."+
      String(typeof activeLocalProfile!=="undefined"&&activeLocalProfile?.id||"guest").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48);}
    function dismissed(){try{const value=JSON.parse(target.localStorage.getItem(key())||"[]");return Array.isArray(value)?value.map(String):[]}catch{return[]}}
    function dismiss(id){const values=dismissed().filter(value=>value!==String(id));values.unshift(String(id));try{target.localStorage.setItem(key(),JSON.stringify(values.slice(0,100)))}catch{}}
    function catalog(){return typeof movies!=="undefined"&&Array.isArray(movies)?movies:[]}
    function context(){
      const events=typeof personalized!=="undefined"?personalized.activityLog||[]:[];
      const history=typeof personalized!=="undefined"?personalized.history||[]:[];
      const savedIds=typeof state!=="undefined"&&state.list?[...state.list]:[];
      const allowed=typeof kidsSafe==="function"?kidsSafe:()=>true;
      const taste=analyzeTaste({catalog:catalog(),events,history,savedIds});
      return {events,history,savedIds,taste,allowed};
    }
    function makeChip(label,lane,type,count){
      const button=doc.createElement("button");button.type="button";button.className="discovery-plus-chip";
      button.textContent=label+(count>0?" · "+count:"");button.title=type==="familiar"?"Explore this familiar genre · "+count+" unseen stories":"Explore a less-visited genre · "+count+" unseen stories";
      button.addEventListener("click",()=>{
        const input=doc.getElementById("searchInput");
        if(input&&typeof search==="function"){input.value="genre:"+label.toLocaleLowerCase();search(input.value);input.focus();}
      });
      lane.append(button);
    }
    function render(){
      const view=typeof state!=="undefined"?state.view:"home";
      root.hidden=view!=="home";
      if(root.hidden)return;
      const ctx=context(),taste=ctx.taste;
      catalog().filter(movie=>movie&&!movie.demo).forEach(()=>{});
      modeButtons.forEach((button,value)=>button.setAttribute("aria-pressed",String(value===mode)));
      const result=pickRecommendation({
        mode,catalog:catalog(),taste,dismissedIds:dismissed(),isAllowed:ctx.allowed,
        scoreOf:movie=>typeof scoreTitle==="function"?scoreTitle(movie):movie.score,
        resumePoints:typeof resumePoints!=="undefined"?resumePoints:{},rotate
      });
      current=result.movie;
      featureCopy.hidden=!current;art.hidden=!current;
      if(current){
        badge.textContent=mode==="because"?"A MATCH FOR YOUR TASTE":mode==="fresh"?"STEP OUTSIDE YOUR ORBIT":mode==="continue"?"PICK UP YOUR JOURNEY":"A WILDCARD PICK";
        featureTitle.textContent=current.title||current.name||"Untitled story";
        meta.textContent=[current.year||current.releaseYear,current.genre||current.genres,current.duration||current.format].filter(Boolean).join(" · ");
        reason.textContent=result.reason+(result.genre?" · "+result.genre:"");
        const poster=typeof safeAssetUrl==="function"?safeAssetUrl(current.poster||current.posterUrl):"";
        art.style.backgroundImage=poster?'url("'+poster.replace(/["\\]/g,"")+'")':"";
        open.disabled=false;save.disabled=false;
        const saved=typeof state!=="undefined"&&state.list?.has(current.id);
        save.textContent=saved?"＋ Add to Watch Later":"＋ Save to My Universe";
        skip.disabled=false;
        status.textContent="One profile-aware pick is ready.";
      }else{
        badge.textContent="YOUR DISCOVERY MIX";featureTitle.textContent="Your next story is waiting";
        meta.textContent="Try another discovery style or explore a genre below.";
        reason.textContent=result.reason;art.style.backgroundImage="";
        open.disabled=true;save.disabled=true;skip.disabled=true;status.textContent="No eligible picks in this lane right now.";
      }
      familiarChips.replaceChildren();freshChips.replaceChildren();
      (taste.familiar.length?taste.familiar.slice(0,4):taste.lanes.slice(0,3)).forEach(item=>makeChip(item.name,familiarChips,"familiar",item.unseen));
      taste.fresh.slice(0,4).forEach(item=>makeChip(item.name,freshChips,"fresh",item.unseen));
      familiarLane.hidden=!familiarChips.childElementCount;freshLane.hidden=!freshChips.childElementCount;
      if(!familiarChips.childElementCount)familiarChips.append(Object.assign(doc.createElement("p"),{className:"discovery-plus-empty",textContent:"Your taste map will grow as you explore."}));
      if(!freshChips.childElementCount)freshChips.append(Object.assign(doc.createElement("p"),{className:"discovery-plus-empty",textContent:"You have explored the available lanes. Check back as the catalog grows."}));
    }
    open.addEventListener("click",()=>{if(current&&typeof openDetails==="function")openDetails(current)});
    save.addEventListener("click",()=>{
      if(!current)return;
      const saved=typeof state!=="undefined"&&state.list?.has(current.id);
      if(saved)target.storyspaceWatchLater?.add(current.apiId??current.id);
      else if(typeof toggleList==="function")toggleList(current);
      render();
    });
    skip.addEventListener("click",()=>{
      if(!current)return;
      dismiss(current.apiId??current.id);rotate++;render();
    });
    ["storyspace:catalog-updated","storyspace:interest-updated","storyspace:profile-data-updated","storyspace:profile-updated","storyspace:watchlater-updated"].forEach(name=>doc.addEventListener(name,render));
    doc.addEventListener("storyspace:view-changed",render);
    target.addEventListener("storage",event=>{if(event.key?.startsWith("storyspace.discoveryStudio.dismissed.v1."))render()});
    render();
  }
  return {genreTokens,analyzeTaste,pickRecommendation,normalizeMode,mount};
});