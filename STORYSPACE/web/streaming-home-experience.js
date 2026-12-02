(()=>{"use strict";
const sections=["continueSection","trendingSection","freshSection","popularFilmsSection","popularSeriesSection","topSection","originalsSection","demoCinemaSection"];
const labels={continueSection:"Continue watching",topSection:"Top 10 on StorySpace",trendingSection:"Trending this week",originalsSection:"Only on StorySpace"};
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
  const prev=document.createElement("button"),next=document.createElement("button");
  [[prev,"‹","Scroll shelf left"],[next,"›","Scroll shelf right"]].forEach(([button,label,aria])=>{button.type="button";button.className="ss-shelf-arrow";button.textContent=label;button.setAttribute("aria-label",aria)});
  prev.addEventListener("click",()=>row.scrollBy({left:-Math.max(280,row.clientWidth*.78),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
  next.addEventListener("click",()=>row.scrollBy({left:Math.max(280,row.clientWidth*.78),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
  controls.append(prev,next);const heading=section.querySelector(".section-heading");heading?.append(controls);
 }
 const [prev,next]=controls.querySelectorAll("button");
 const sync=()=>{const max=Math.max(0,row.scrollWidth-row.clientWidth-2);prev.disabled=row.scrollLeft<=2;next.disabled=row.scrollLeft>=max};
 if(!row.dataset.ssShelfBound){row.addEventListener("scroll",sync,{passive:true});new ResizeObserver(sync).observe(row);row.dataset.ssShelfBound="1"}
 sync();
}
function enhance(){
 sections.forEach(id=>{const section=document.getElementById(id);if(!section)return;const h=section.querySelector(".section-heading h2");if(h&&labels[id]&&h.textContent!==labels[id])h.textContent=labels[id];updateShelf(section)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enhance,{once:true});else enhance();
const content=document.querySelector(".content-area");
if(content)new MutationObserver(()=>enhance()).observe(content,{childList:true,subtree:true});
window.StoryspaceStreamingHome=Object.freeze({refresh:enhance});
})();