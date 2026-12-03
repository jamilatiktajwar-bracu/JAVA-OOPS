(()=>{"use strict";
const sections=["continueSection","trendingSection","freshSection","popularFilmsSection","popularSeriesSection","topSection","originalsSection","demoCinemaSection","topRatedSection","upcomingSection","quality4kSection","platformCollectionsSection"];
const labels={continueSection:"Continue watching",topSection:"Top 10 on StorySpace",trendingSection:"Trending this week",originalsSection:"Only on StorySpace",topRatedSection:"Top rated",upcomingSection:"Coming soon",quality4kSection:"4K picks",platformCollectionsSection:"Explore collections"};
function updateShelf(section){
 const row=section.querySelector(".movie-row");if(!row)return;
 if(section.id==="topSection"){
  [...row.children].forEach((card,index)=>{
   let rank=card.querySelector(".ss-top-rank");
   if(!rank){rank=document.createElement("span");rank.className="ss-top-rank";rank.setAttribute("aria-label","Top 10 rank "+(index+1));card.append(rank)}
   rank.textContent=String(index+1);rank.setAttribute("aria-label","Top 10 rank "+(index+1));
  });
 }
 let controls=section.querySelector(".ss-shelf-controls");
 if(!controls){
  controls=document.createElement("div");controls.className="ss-shelf-controls";
  const status=document.createElement("span");status.className="ss-shelf-count";status.setAttribute("aria-live","off");
  const progress=document.createElement("span");progress.className="ss-shelf-progress";progress.setAttribute("role","progressbar");progress.setAttribute("aria-label","Shelf scroll position");progress.setAttribute("aria-valuemin","0");progress.setAttribute("aria-valuemax","100");progress.setAttribute("aria-valuenow","0");
  const fill=document.createElement("span");fill.className="ss-shelf-progress-fill";progress.append(fill);
  const prev=document.createElement("button"),next=document.createElement("button");
  [[prev,"‹","Scroll shelf left"],[next,"›","Scroll shelf right"]].forEach(([button,label,aria])=>{button.type="button";button.className="ss-shelf-arrow";button.textContent=label;button.setAttribute("aria-label",aria)});
  prev.addEventListener("click",()=>row.scrollBy({left:-Math.max(280,row.clientWidth*.78),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
  next.addEventListener("click",()=>row.scrollBy({left:Math.max(280,row.clientWidth*.78),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
  controls.append(status,progress,prev,next);const heading=section.querySelector(".section-heading");heading?.append(controls);
 }
 const [status,progress,prev,next]=controls.children;
 const fill=progress?.firstElementChild;
 if(!row.hasAttribute("aria-label"))row.setAttribute("aria-label",(section.querySelector(".section-heading h2")?.textContent||"Story")+" titles");
 const sync=()=>{
  const max=Math.max(0,row.scrollWidth-row.clientWidth-2),percent=max?Math.round(row.scrollLeft/max*100):100;
  prev.disabled=row.scrollLeft<=2;next.disabled=row.scrollLeft>=max;
  if(progress){progress.setAttribute("aria-valuenow",String(percent));progress.hidden=max<=2}
  if(fill)fill.style.width=percent+"%";
  const cards=[...row.children].filter(card=>card.getBoundingClientRect().width>0);
  if(status){if(!cards.length)status.textContent="0 titles";else{const first=cards.findIndex(card=>card.offsetLeft+card.offsetWidth>row.scrollLeft+row.offsetLeft+1);const start=Math.max(0,first);let end=start;while(end<cards.length&&cards[end].offsetLeft<row.scrollLeft+row.offsetLeft+row.clientWidth)end++;status.textContent=(start+1)+"–"+Math.max(start+1,end)+" of "+cards.length}}
 };
 if(!row.dataset.ssShelfBound){row.addEventListener("scroll",sync,{passive:true});if("ResizeObserver"in window)new ResizeObserver(sync).observe(row);row.dataset.ssShelfBound="1"}
 sync();;
}

function buildPopularGenres(){
 const host=document.getElementById("ssPopularGenresList");if(!host)return;
 const items=window.StoryspaceQueueBridge?.catalog?.()||[];
 const signature=items.filter(item=>!item.demo).map(item=>String(item.id??item.title??"")+"|"+String(item.genre||item.genres||"")).join(";");
 if(host.dataset.signature===signature)return;
 host.dataset.signature=signature;
 const counts=new Map();
 items.filter(item=>!item.demo).forEach(item=>String(item.genre||item.genres||"").split(/[,/|]/).map(value=>value.trim()).filter(Boolean).forEach(genre=>counts.set(genre,(counts.get(genre)||0)+1)));
 const genres=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,14);
 if(!genres.length){host.replaceChildren();return;}
 const fragment=document.createDocumentFragment();
 genres.forEach(([genre,count])=>{const button=document.createElement("button");button.type="button";button.className="ss-genre-chip";button.dataset.genreQuery=genre;button.textContent=genre;button.setAttribute("aria-label","Browse "+genre+" stories, "+count+" titles");fragment.append(button)});
 host.replaceChildren(fragment);
}
document.addEventListener("click",event=>{
 const chip=event.target.closest("[data-genre-query]");if(!chip)return;
 const input=document.getElementById("searchInput");if(!input)return;
 input.value='genre:"'+chip.dataset.genreQuery.replace(/"/g,"")+'"';
 input.dispatchEvent(new Event("input",{bubbles:true}));
 input.focus();
});

function enhance(){
 buildPopularGenres();
 sections.forEach(id=>{const section=document.getElementById(id);if(!section)return;const h=section.querySelector(":scope > .section-heading h2");if(h&&labels[id]&&h.textContent!==labels[id])h.textContent=labels[id];if(id!=="platformCollectionsSection")updateShelf(section)});document.querySelectorAll(".ss-platform-shelf").forEach(updateShelf);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enhance,{once:true});else enhance();
let enhanceQueued=false;
function scheduleEnhance(){
 if(enhanceQueued)return;
 enhanceQueued=true;
 const run=()=>{enhanceQueued=false;enhance()};
 if(typeof requestAnimationFrame==="function")requestAnimationFrame(run);else queueMicrotask(run);
}
const content=document.querySelector(".content-area");
if(content){
 const observer=new MutationObserver(records=>{
  const matches=node=>{
   if(!node||node.nodeType!==1)return false;
   return node.matches?.(".movie-row,.ss-platform-shelf,#platformCollectionsRows,#ssPopularGenresList")||
    !!node.querySelector?.(".movie-row,.ss-platform-shelf,#platformCollectionsRows,#ssPopularGenresList");
  };
  const relevant=records.some(record=>{
   const target=record.target.nodeType===1?record.target:record.target.parentElement;
   return !!target&&(target.closest?.(".movie-row")||target.id==="platformCollectionsRows"||target.id==="ssPopularGenresList"||
    [...record.addedNodes].some(matches));
  });
  if(relevant)scheduleEnhance();
 });
 observer.observe(content,{childList:true,subtree:true});
}
document.addEventListener("storyspace:catalog-updated",scheduleEnhance);
document.addEventListener("storyspace:interest-updated",scheduleEnhance);
window.StoryspaceStreamingHome=Object.freeze({refresh:enhance,schedule:scheduleEnhance});
})();