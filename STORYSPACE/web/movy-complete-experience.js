(()=>{"use strict";
const ORDER=["continueSection","watchlistSection","topSection","upcomingSection","trendingSection","freshSection","originalsSection","quality4kSection","topRatedSection","platformCollectionsSection","ssPopularGenres","popularFilmsSection","popularSeriesSection"];
const LABELS={continueSection:"Continue watching",watchlistSection:"Watchlist",topSection:"Top 10 on StorySpace",upcomingSection:"Current & upcoming TV shows",trendingSection:"Trending this week",freshSection:"Recently added",originalsSection:"Only on StorySpace",quality4kSection:"Recently added in 4K",topRatedSection:"Top rated",popularFilmsSection:"Popular movies",popularSeriesSection:"Popular series"};
function homeHost(){return document.querySelector(".content-area")}
function arrangeHome(){
 const host=homeHost();if(!host)return;
 let cursor=host.firstElementChild;
 ORDER.forEach(id=>{const node=document.getElementById(id);if(!node||node.parentElement!==host)return;if(node===cursor){cursor=cursor.nextElementSibling;return}host.insertBefore(node,cursor)});
}
function arrangeKidsFirst(){
 const host=homeHost(),kids=document.getElementById("kidsSection"),welcome=document.getElementById("kidsWelcome");
 const before=document.getElementById("continueSection");
 if(!host||!kids||kids.hidden||!before||before.parentElement!==host)return;
 if(welcome&&!welcome.hidden&&welcome.parentElement===host)host.insertBefore(welcome,before);
 host.insertBefore(kids,before);
}
function setNavLabels(){
 const navLabels={home:"Home",series:"TV Shows",movies:"Movies",new:"New",mylist:"My List"};
 document.querySelectorAll(".main-nav .nav-link[data-view]").forEach(el=>{const label=navLabels[el.dataset.view];if(label)el.textContent=label});
 const mobileLabels={"home":"Home","mylist":"My List","continue":"Continue"};
 document.querySelectorAll(".mobile-nav-item[data-mobile-view]").forEach(el=>{const label=mobileLabels[el.dataset.mobileView];if(label){const span=el.querySelector("span");if(span)span.textContent=label}});
}
function labelSectionHeadings(){
 Object.entries(LABELS).forEach(([id,label])=>{const section=document.getElementById(id),heading=section?.querySelector(".section-heading h2");if(heading)heading.textContent=label});
 const play=document.getElementById("heroPlay"),info=document.getElementById("heroInfo");
 if(play)play.innerHTML='<span class="play-symbol" aria-hidden="true">▶</span> Play now';
 if(info)info.innerHTML='<span class="info-symbol" aria-hidden="true">ⓘ</span> More info';
 const eyebrow=document.querySelector("#hero .eyebrow");if(eyebrow)eyebrow.textContent="FEATURED";
 const upload=document.getElementById("openMediaHub");if(upload)upload.hidden=true;
}
function refreshRows(){
 const continueRow=document.getElementById("continueRow"),continueSection=document.getElementById("continueSection");
 if(continueRow&&continueSection)continueSection.dataset.hasItems=String(!!continueRow.querySelector(".movie-card"));
}
function refresh(){
 arrangeHome();arrangeKidsFirst();setNavLabels();labelSectionHeadings();refreshRows();
}
function observeRows(){
 if(!("MutationObserver"in window))return;
 const kids=document.getElementById("kidsSection");if(kids)new MutationObserver(arrangeKidsFirst).observe(kids,{attributes:true,attributeFilter:["hidden"]});
 ["continueRow","watchlistRow","topRow","upcomingRow","trendingRow","freshRow"].forEach(id=>{
  const row=document.getElementById(id);if(!row)return;
  new MutationObserver(refreshRows).observe(row,{childList:true,subtree:true});
 });
}
function init(){
 refresh();observeRows();
 document.addEventListener("storyspace:catalog-updated",refresh);
 document.addEventListener("storyspace:view-changed",event=>{if(event.detail?.view==="home")refresh()});
 document.addEventListener("storyspace:interest-updated",refresh);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
window.StoryspaceMovyExperience=Object.freeze({refresh,arrangeHome});
})();