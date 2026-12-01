(() => {
  "use strict";
  const root=document.getElementById("recommendationWhy"),reasonsRoot=document.getElementById("recommendationWhyReasons"),summary=document.getElementById("recommendationWhySummary"),modal=document.getElementById("modalBackdrop");
  if(!root||!reasonsRoot||!summary)return;
  function sourceFor(reason){
    const value=String(reason||"").toLowerCase();
    if(/preferred genre|mood you enjoy|language you prefer/.test(value))return "Your preferences";
    if(/my universe|saved stor/.test(value))return "Saved stories";
    if(/genres you have explored|recent viewing/.test(value))return "Exploration";
    if(/discovery mood|time of day/.test(value))return "Current context";
    if(/continue from|where you left/.test(value))return "Progress";
    if(/fresh pick|beyond your recent/.test(value))return "Discovery balance";
    if(/community/.test(value))return "Community signal";
    return "Catalog context";
  }
  function render(){
    const bridge=window.StoryspaceRecommendationBridge,selected=bridge?.selected?.();
    if(!selected||(modal&&modal.hidden)){root.hidden=true;return;}
    const reasons=bridge?.explain?.(selected)||[];reasonsRoot.replaceChildren();
    reasons.forEach(reason=>{
      const chip=document.createElement("span"),source=sourceFor(reason);
      chip.className="recommendation-reason";chip.setAttribute("role","listitem");
      chip.setAttribute("data-signal-source",source.toLowerCase().replace(/[^a-z0-9]+/g,"-"));
      chip.setAttribute("aria-label",source+": "+reason);
      const label=document.createElement("small");label.className="recommendation-reason-source";label.textContent=source;
      const detail=document.createElement("span");detail.className="recommendation-reason-detail";detail.textContent=reason;
      chip.append(label,detail);reasonsRoot.append(chip);
    });
    reasonsRoot.setAttribute("aria-label",reasons.length+" local recommendation signals");
    summary.textContent=reasons.length
      ?"Built from this local profile's preferences and activity on this device. These are explainable catalog signals, not an external AI score."
      :"A curated pick from the Storyspace catalog. No personal signal was used for this explanation.";
    root.hidden=reasons.length===0;
  }
  document.addEventListener("storyspace:details-opened",render);
  document.addEventListener("storyspace:interest-updated",render);
  document.addEventListener("storyspace:details-tab-changed",render);
  document.addEventListener("storyspace:details-closed",()=>{root.hidden=true;reasonsRoot.replaceChildren();});
  window.StoryspaceRecommendationExplainer=Object.freeze({refresh:render,sourceFor});
})();