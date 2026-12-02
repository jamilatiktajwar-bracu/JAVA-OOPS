(() => {
  "use strict";
  const sectionId="tasteRecommendations";
  let section=null, scheduled=false;
  const $=id=>document.getElementById(id);
  function ensureSection(){
    if(section&&section.isConnected)return section;
    const anchor=$("topSection")||$("originalsSection");
    if(!anchor?.parentElement)return null;
    section=$(sectionId);
    if(!section){
      section=document.createElement("section");
      section.id=sectionId;section.className="movie-section taste-recommendations";
      section.setAttribute("aria-labelledby","tasteRecommendationsTitle");
      const heading=document.createElement("div");heading.className="section-heading";
      const copy=document.createElement("div");
      const kicker=document.createElement("span");kicker.className="section-kicker";kicker.textContent="A LITTLE MORE YOU";
      const title=document.createElement("h2");title.id="tasteRecommendationsTitle";title.textContent="Picked for your taste";
      const subtitle=document.createElement("p");subtitle.className="section-subtitle";subtitle.textContent="A transparent mix of your interests, saved stories and viewing activity.";
      copy.append(kicker,title,subtitle);heading.append(copy);
      const status=document.createElement("p");status.id="tasteRecommendationsStatus";status.className="taste-recommendations-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
      const row=document.createElement("div");row.id="tasteRecommendationsRow";row.className="taste-recommendations-row";
      section.append(heading,status,row);
    }
    anchor.insertAdjacentElement("afterend",section);
    return section;
  }
  function render(){
    scheduled=false;
    const bridge=window.StoryspaceQueueBridge;
    const catalog=bridge?.catalog?.();
    const host=ensureSection();
    if(!host||!Array.isArray(catalog))return;
    const row=$("tasteRecommendationsRow"),status=$("tasteRecommendationsStatus");
    if(!row||!status)return;
    const items=catalog.map(item=>{
      if(!item||item.demo||item.isDemo||!bridge.canOpen?.(item))return null;
      const reasons=window.StoryspaceRecommendationBridge?.explain?.(item)||[];
      const progress=Math.max(0,Math.min(100,Number(item.progress)||0));
      const score=window.StoryspaceRecommendationBridge?.rank?.(item)??(reasons.length*10+(progress>0&&progress<95?5:0)+Math.min(10,Number(item.score||item.communityScore)||0));
      return {item,reasons,score};
    }).filter(Boolean).sort((a,b)=>b.score-a.score||String(a.item.title||"").localeCompare(String(b.item.title||"")));
    const picks=items.slice(0,8);
    row.replaceChildren();
    if(!picks.length){host.hidden=true;return;}
    host.hidden=false;
    status.textContent="Ranked from local profile signals. No external AI score or hidden popularity ranking is used.";
    picks.forEach(({item,reasons},index)=>{
      const button=document.createElement("button");button.type="button";button.className="taste-pick-card";
      button.setAttribute("aria-label","View details for "+String(item.title||"Untitled story"));
      const poster=document.createElement("span");poster.className="taste-pick-poster";
      if(item.poster){const img=document.createElement("img");img.src=String(item.poster);img.alt="";img.loading="lazy";img.decoding="async";img.onerror=()=>{img.remove();poster.classList.add("is-empty")};poster.append(img)}else poster.classList.add("is-empty");
      const body=document.createElement("span");body.className="taste-pick-copy";
      const title=document.createElement("strong");title.textContent=String(item.title||"Untitled story");
      const meta=document.createElement("small");meta.textContent=[item.year||item.releaseYear,item.genre||item.genres].flat().filter(Boolean).join(" · ")||"StorySpace pick";
      const why=document.createElement("span");why.className="taste-pick-reason";why.textContent=reasons[0]||"A balanced catalog pick";
      body.append(title,meta,why);button.append(poster,body);
      button.addEventListener("click",()=>bridge.openDetails?.(item));
      row.append(button);
    });
  }
  function schedule(){if(scheduled)return;scheduled=true;window.requestAnimationFrame(render)}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",schedule,{once:true});else schedule();
  ["storyspace:interest-updated","storyspace:profile-updated","storyspace:profile-changed","storyspace:catalog-updated","storyspace:history-updated"].forEach(name=>document.addEventListener(name,schedule));
  document.addEventListener("storyspace:view-changed",event=>{if(!event.detail?.view||event.detail.view==="home")schedule()});
  window.StoryspaceTasteRecommendations=Object.freeze({refresh:schedule});
})();
