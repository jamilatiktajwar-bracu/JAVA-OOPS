(() => {
  "use strict";
  const button=document.getElementById("ssMobileBackToTop");
  const tools=window.StoryspaceMobilePolishTools;
  const footer=document.querySelector("footer");
  if(!button||!tools||button.dataset.mounted==="true")return;
  button.dataset.mounted="true";
  const media=window.matchMedia?.("(max-width: 760px)");
  const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let footerVisible=false;
  function inputFocused(){return!!document.activeElement?.matches?.("input,textarea,select,[contenteditable=true]")}
  function updateFooterVisibility(){
    if(!footer)return false;
    const rect=footer.getBoundingClientRect();
    return rect.top<window.innerHeight&&rect.bottom>0;
  }
  function refresh(){
    const mobile=media?media.matches:window.innerWidth<=760;
    const show=tools.shouldShowBackToTop(window.scrollY,mobile,560,footerVisible,inputFocused());
    button.hidden=!show;
    button.setAttribute("aria-hidden",String(!show));
    button.tabIndex=show?0:-1;
  }
  if(footer&&"IntersectionObserver"in window){
    const observer=new IntersectionObserver(entries=>{footerVisible=!!entries[0]?.isIntersecting;refresh()},{threshold:0.01,rootMargin:"0px 0px -32px 0px"});
    observer.observe(footer);
  }else if(footer){
    footerVisible=updateFooterVisibility();
    window.addEventListener("scroll",()=>{footerVisible=updateFooterVisibility();refresh()},{passive:true});
  }
  button.addEventListener("click",()=>window.scrollTo({top:0,behavior:tools.motionBehavior(!!reduce?.matches)}));
  window.addEventListener("scroll",refresh,{passive:true});
  media?.addEventListener?.("change",refresh);
  document.addEventListener("storyspace:view-changed",()=>{window.scrollTo({top:0,behavior:tools.motionBehavior(!!reduce?.matches)});refresh()});
  document.addEventListener("focusin",refresh);
  document.addEventListener("focusout",()=>window.setTimeout(refresh,0));
  window.StoryspaceMobilePolish=Object.freeze({refresh});
  refresh();
})();