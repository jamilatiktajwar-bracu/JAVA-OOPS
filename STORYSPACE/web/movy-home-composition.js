(()=>{"use strict";
const ORDER=["continueSection","watchlistSection","topSection","upcomingSection","trendingSection","platformCollectionsSection","freshSection","quality4kSection","topRatedSection","originalsSection","popularFilmsSection","popularSeriesSection","ssPopularGenres","demoCinemaSection"];
function arrange(){
 const hero=document.getElementById("hero"),host=hero?.parentElement;if(!host)return;
 let cursor=hero.nextElementSibling;
 ORDER.forEach(id=>{const node=document.getElementById(id);if(!node||node.parentElement!==host)return;if(node===cursor){cursor=cursor.nextElementSibling;return}host.insertBefore(node,cursor)});
}
function refresh(){
 arrange();
 const bridge=window.StoryspaceQueueBridge,items=bridge?.catalog?.()||[];
 const saved=bridge?.saved?.()||[];
 const watchlist=document.getElementById("watchlistSection");
 if(watchlist){watchlist.hidden=!saved.length;bridge?.render?.("watchlistRow",saved)}
 const genres=document.getElementById("ssPopularGenresList");
 if(genres){
  const counts=new Map();
  items.filter(item=>!item.demo).forEach(item=>{
   const values=Array.isArray(item.genre||item.genres)?(item.genre||item.genres):String(item.genre||item.genres||"").split(/[,/|]/);
   values.map(value=>String(value).trim()).filter(Boolean).forEach(value=>counts.set(value,(counts.get(value)||0)+1));
  });
  const next=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,18);
  const signature=next.map(([name,count])=>name+":"+count).join("|");
  if(genres.dataset.signature!==signature){
   genres.dataset.signature=signature;
   const fragment=document.createDocumentFragment();
   next.forEach(([name,count])=>{const button=document.createElement("button");button.type="button";button.className="ss-genre-chip";button.dataset.genreQuery=name;button.dataset.discovery=name;button.textContent=name;button.setAttribute("aria-label","Browse "+name+" stories, "+count+" titles");fragment.append(button)});
   genres.replaceChildren(fragment);
  }
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",refresh,{once:true});else refresh();
document.addEventListener("storyspace:catalog-updated",refresh);
document.addEventListener("storyspace:interest-updated",refresh);
document.addEventListener("storyspace:view-changed",event=>{if(event.detail?.view==="home")refresh()});
window.StoryspaceHomeComposition=Object.freeze({refresh});
})();