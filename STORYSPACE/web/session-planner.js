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
  const budgets=[90,105,120,135,150,180,null];
  function runtimeMinutes(value){
    const raw=String(value||"").trim().toLowerCase();
    if(!raw)return null;
    const hours=raw.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
    const minutes=raw.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/);
    const seconds=raw.match(/(\d+)\s*(?:s|sec|secs|second|seconds)\b/);
    if(!hours&&!minutes&&!seconds)return null;
    const total=(hours?Number(hours[1])*60:0)+(minutes?Number(minutes[1]):0)+(seconds?Number(seconds[1])/60:0);
    return Number.isFinite(total)&&total>0?Math.ceil(total):null;
  }
  function rank(titles,budget=null,includeDemo=false){
    return (Array.isArray(titles)?titles:[]).flatMap(title=>{
      if(!title||typeof title!=="object"||String(title.type||"").toLowerCase()!=="movie"||(!includeDemo&&title.demo))return [];
      const minutes=runtimeMinutes(title.duration||title.runtime);
      const max=budget===null||budget===undefined?null:Number(budget);
      if(minutes===null||(max!==null&&Number.isFinite(max)&&minutes>max))return [];
      return [{title,minutes,score:Number(title.score||title.communityScore)||0}];
    }).sort((a,b)=>{
      const max=budget===null||budget===undefined?null:Number(budget);
      if(max!==null&&Number.isFinite(max)&&max>0){
        const fit=(max-a.minutes)-(max-b.minutes);
        if(fit)return fit;
      }
      return b.score-a.score||a.minutes-b.minutes||String(a.title.title||"").localeCompare(String(b.title.title||""));
    });
  }
  function init(win){
    const doc=win.document,root=doc.getElementById("discoveryStudio");
    if(!root||doc.getElementById("sessionPlanner"))return false;
    const panel=doc.createElement("section");
    panel.id="sessionPlanner";
    panel.className="session-planner";
    panel.setAttribute("aria-labelledby","sessionPlannerTitle");
    const heading=doc.createElement("h3");
    heading.id="sessionPlannerTitle";
    heading.textContent="Plan your next watch";
    const intro=doc.createElement("p");
    intro.className="session-planner-intro";
    intro.textContent="Choose how much time you have. Storyspace will surface films that fit.";
    const budgetGroup=doc.createElement("div");
    budgetGroup.className="session-planner-budgets";
    budgetGroup.setAttribute("role","group");
    budgetGroup.setAttribute("aria-label","Available watch time");
    const status=doc.createElement("p");
    status.className="session-planner-status";
    status.setAttribute("role","status");
    status.setAttribute("aria-live","polite");
    const sampleLabel=doc.createElement("label");
    sampleLabel.className="session-planner-samples";
    const sampleToggle=doc.createElement("input");
    sampleToggle.type="checkbox";
    sampleToggle.id="sessionPlannerSamples";
    const sampleCopy=doc.createElement("span");
    sampleCopy.textContent="Include clearly labelled demo/sample streams";
    sampleLabel.append(sampleToggle,sampleCopy);
    const results=doc.createElement("div");
    results.className="session-planner-results";
    results.setAttribute("aria-label","Films matching the selected watch time");
    let selected=120;
    const buttons=[];
    budgets.forEach(value=>{
      const button=doc.createElement("button");
      button.type="button";
      button.className="session-planner-budget";
      button.textContent=value===null?"Any time":value+" min";
      button.dataset.minutes=value===null?"any":String(value);
      button.setAttribute("aria-pressed",String(value===selected));
      button.addEventListener("click",()=>{
        selected=value;
        buttons.forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
        update();
      });
      buttons.push(button);
      budgetGroup.append(button);
    });
    sampleToggle.addEventListener("change",update);
    panel.append(heading,intro,budgetGroup,sampleLabel,status,results);
    root.append(panel);
    function update(){
      const bridge=win.StoryspaceQueueBridge;
      const catalog=typeof bridge?.catalog==="function"?bridge.catalog():[];
      const canOpen=typeof bridge?.canOpen==="function"?bridge.canOpen:()=>true;
      const available=(Array.isArray(catalog)?catalog:[]).filter(title=>canOpen(title)!==false);
      const matches=rank(available,selected,sampleToggle.checked);
      const shown=matches.slice(0,3);
      status.textContent=matches.length
        ? (shown.length<matches.length?"Showing "+shown.length+" of "+matches.length+" matching titles.":matches.length+" matching "+(matches.length===1?"title":"titles")+".")
        : "No films with a known runtime fit this time. Try a longer window or include demo samples.";
      results.replaceChildren();
      shown.forEach(({title,minutes,score})=>{
        const card=doc.createElement("article");
        card.className="session-planner-card";
        const open=doc.createElement("button");
        open.type="button";
        open.className="session-planner-open";
        open.textContent=String(title.title||title.name||"Untitled story");
        open.setAttribute("aria-label","Open "+open.textContent+" details");
        open.addEventListener("click",()=>win.StoryspaceQueueBridge?.openDetails?.(title));
        const meta=doc.createElement("p");
        meta.className="session-planner-meta";
        const runtime=String(title.duration||title.runtime||minutes+" min");
        meta.textContent=runtime+" · "+(title.demo?"Demo sample":"Feature film")+(score>0?" · ★ "+score:"");
        card.append(open,meta);
        results.append(card);
      });
      if(!matches.length){
        const empty=doc.createElement("p");
        empty.className="session-planner-empty";
        empty.textContent="Your catalogue may not contain a feature film this short yet.";
        results.append(empty);
      }
      panel.dataset.selectedBudget=selected===null?"any":String(selected);
      panel.dataset.matchCount=String(matches.length);
      doc.dispatchEvent(new win.CustomEvent("storyspace:session-planner-updated",{
        detail:{budget:selected,includeDemo:sampleToggle.checked,count:matches.length}
      }));
    }
    doc.addEventListener("storyspace:catalog-updated",update);
    doc.addEventListener("storyspace:profile-updated",update);
    doc.addEventListener("storyspace:profile-changed",update);
    doc.addEventListener("storyspace:kids-mode-changed",update);
    update();
    return true;
  }
  return Object.freeze({budgets:Object.freeze(budgets.slice()),runtimeMinutes,rank,init});
});
