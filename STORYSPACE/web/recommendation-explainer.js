(() => {
  "use strict";
  const root=document.getElementById("recommendationWhy");
  const reasonsRoot=document.getElementById("recommendationWhyReasons");
  const summary=document.getElementById("recommendationWhySummary");
  const modal=document.getElementById("modalBackdrop");
  if(!root||!reasonsRoot||!summary)return;
  function render(){
    const bridge=window.StoryspaceRecommendationBridge;
    const selected=bridge?.selected?.();
    if(!selected||(modal&&modal.hidden)){root.hidden=true;return}
    const reasons=bridge?.explain?.(selected)||[];
    reasonsRoot.replaceChildren();
    reasons.forEach(reason=>{
      const chip=document.createElement("span");
      chip.className="recommendation-reason";
      chip.setAttribute("role","listitem");
      chip.textContent=reason;
      reasonsRoot.append(chip);
    });
    summary.textContent=reasons.length
      ?"These are the main signals behind this pick, based on this profile's preferences and activity."
      :"A curated pick from the Storyspace catalog.";
    root.hidden=reasons.length===0;
  }
  document.addEventListener("storyspace:details-opened",render);
  document.addEventListener("storyspace:interest-updated",render);
  document.addEventListener("storyspace:details-closed",()=>{root.hidden=true});
  window.StoryspaceRecommendationExplainer=Object.freeze({refresh:render});
})();
