(() => {
  "use strict";
  const host=document.getElementById("collectionInsights");
  if(!host)return;
  function durationMinutes(value) {
    if(typeof value==="number")return Number.isFinite(value)&&value>0?value:null;
    const text=String(value||"").trim().toLowerCase();
    if(!text)return null;
    const hour=text.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
    const minute=text.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/);
    if(hour||minute)return (hour?Number(hour[1])*60:0)+(minute?Number(minute[1]):0);
    if(/^\d+(?:\.\d+)?$/.test(text))return Number(text)>0?Number(text):null;
    const clock=text.match(/^(\d{1,2}):(\d{2})$/);
    if(clock)return Number(clock[1])*60+Number(clock[2]);
    return null;
  }
  function movieMinutes(movie) {
    const fields=[movie?.durationMinutes,movie?.runtimeMinutes,movie?.runtime,movie?.duration];
    for(const value of fields){const minutes=durationMinutes(value);if(minutes!==null)return minutes}
    return null;
  }
  function genresFor(movie) {
    const raw=movie?.genres??movie?.genre??movie?.category??[];
    const values=Array.isArray(raw)?raw:String(raw||"").split(/[|,]/);
    return values.map(value=>typeof value==="object"?value?.name:value).map(value=>String(value||"").trim()).filter(Boolean);
  }
  function summarize(collection,movies) {
    const items=Array.isArray(movies)?movies:[];
    const progress=items.map(movie=>Math.max(0,Math.min(100,Number(movie.progress)||0)));
    const genres=new Set(items.flatMap(genresFor).map(value=>value.toLowerCase()));
    const runtimes=items.map(movieMinutes).filter(value=>value!==null&&Number.isFinite(value));
    return {
      savedCount:Array.isArray(collection?.items)?collection.items.length:0,
      visibleCount:items.length,
      genreCount:genres.size,
      inProgress:progress.filter(value=>value>0&&value<95).length,
      finished:progress.filter(value=>value>=95).length,
      runtimeMinutes:runtimes.length?runtimes.reduce((sum,value)=>sum+value,0):null,
      runtimeCoverage:runtimes.length
    };
  }
  function formatRuntime(minutes) {
    if(!Number.isFinite(minutes)||minutes<=0)return "Not available";
    const total=Math.round(minutes),hours=Math.floor(total/60),remaining=total%60;
    return hours?hours+"h "+remaining+"m":remaining+"m";
  }
  function render(event) {
    const detail=event?.detail||{},collection=detail.collection,movies=detail.movies;
    if(!collection){host.replaceChildren();host.hidden=true;return}
    const stats=summarize(collection,movies);
    const cards=[
      ["Saved",String(stats.savedCount),"stories in this shelf"],
      ["Genres",String(stats.genreCount),"distinct genres"],
      ["In progress",String(stats.inProgress),"stories underway"],
      ["Finished",String(stats.finished),"95% or more watched"],
      ["Est. runtime",formatRuntime(stats.runtimeMinutes),stats.runtimeCoverage+" titles with runtime data"]
    ];
    if(!stats.runtimeCoverage)cards[4][2]="No runtime data available";
    host.replaceChildren();
    cards.forEach(([label,value,note])=>{
      const card=document.createElement("div");card.className="collection-insight";
      const title=document.createElement("span");title.className="collection-insight-label";title.textContent=label;
      const metric=document.createElement("strong");metric.className="collection-insight-value";metric.textContent=value;
      const caption=document.createElement("small");caption.className="collection-insight-note";caption.textContent=note;
      card.append(title,metric,caption);host.append(card);
    });
    host.hidden=false;
    host.setAttribute("aria-label","Insights for "+collection.name);
  }
  document.addEventListener("storyspace:collection-detail-rendered",render);
  window.StoryspaceCollectionInsights=Object.freeze({summarize,formatRuntime});
})();
