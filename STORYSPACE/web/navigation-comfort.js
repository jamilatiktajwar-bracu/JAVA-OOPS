/* StorySpace navigation comfort: quick search and contextual back-to-top. */
(() => {
  "use strict";
  const init=()=>{
    const search=document.getElementById("searchInput");
    if(!search)return;
    const topbar=document.getElementById("topbar");
    const button=document.createElement("button");
    button.type="button";
    button.className="ss-back-to-top";
    button.setAttribute("aria-label","Back to top");
    button.title="Back to top";
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 14 6-6 6 6M12 8v12"/></svg>';
    button.addEventListener("click",()=>window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));
    document.body.append(button);
    let queued=false;
    const update=()=>{
      queued=false;
      button.classList.toggle("is-visible",window.scrollY>520);
      button.tabIndex=window.scrollY>520?0:-1;
      button.setAttribute("aria-hidden",window.scrollY>520?"false":"true");
    };
    window.addEventListener("scroll",()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});
    update();
    document.addEventListener("keydown",event=>{
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
      const target=event.target;
      const tag=target?.tagName;
      if(target?.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(tag))return;
      if(event.key==="/"&&!document.querySelector("#playerBackdrop:not([hidden]),.details-modal:not([hidden]),[role=dialog]:not([hidden])")){
        event.preventDefault();search.focus();search.select();
      }else if(event.key==="Escape"&&document.activeElement===search){
        if(search.value){search.value="";search.dispatchEvent(new Event("input",{bubbles:true}));}
        else search.blur();
      }
    });
    if(topbar) document.documentElement.style.setProperty("--ss-topbar-height",topbar.offsetHeight+"px");
    window.addEventListener("resize",()=>{if(topbar)document.documentElement.style.setProperty("--ss-topbar-height",topbar.offsetHeight+"px")},{passive:true});
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();