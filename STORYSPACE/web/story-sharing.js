/* Shareable Storyspace detail links. */
(() => {
  "use strict";
  const byId=id=>document.getElementById(id);
  const shareButton=byId("modalShare");
  let toastTimer=0;
  let deepLinkOpened=false;

  function announce(message){
    const toast=byId("toast");
    if(!toast)return;
    toast.textContent=message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer=window.setTimeout(()=>toast.classList.remove("show"),2400);
  }

  function tokenFor(title){
    return title?.apiId!==undefined&&title?.apiId!==null
      ? "api:"+String(title.apiId)
      : "local:"+String(title?.id??"");
  }

  function shareUrlFor(title){
    const url=new URL(window.location.href);
    url.searchParams.set("story",tokenFor(title));
    return url.href;
  }

  async function copyText(text){
    if(navigator.clipboard?.writeText&&window.isSecureContext){
      await navigator.clipboard.writeText(text);
      return;
    }
    const field=document.createElement("textarea");
    field.value=text;
    field.setAttribute("readonly","");
    field.style.position="fixed";
    field.style.opacity="0";
    field.style.pointerEvents="none";
    document.body.append(field);
    field.select();
    let copied=false;
    try{copied=document.execCommand("copy")}finally{field.remove()}
    if(!copied)throw new Error("Clipboard unavailable");
  }

  async function shareSelected(){
    const bridge=window.StoryspaceQueueBridge;
    const title=bridge?.selected?.();
    if(!title)return;
    const url=shareUrlFor(title);
    const payload={
      title:"Storyspace · "+String(title.title||"A story worth sharing"),
      text:String(title.description||"Discover this story on Storyspace.").slice(0,220),
      url
    };
    if(typeof navigator.share==="function"){
      try{
        await navigator.share(payload);
        announce("Share sheet opened");
        return;
      }catch(error){
        if(error?.name==="AbortError")return;
      }
    }
    try{
      await copyText(url);
      announce("Story link copied to clipboard");
    }catch{
      announce("Could not copy automatically. Open the share link from your browser address bar.");
    }
  }

  shareButton?.addEventListener("click",shareSelected);

  function openSharedStory(){
    if(deepLinkOpened)return;
    const params=new URLSearchParams(window.location.search);
    const token=params.get("story");
    if(!token)return;
    const bridge=window.StoryspaceQueueBridge;
    const catalog=bridge?.catalog?.();
    if(!bridge||!Array.isArray(catalog))return;
    let title=null;
    if(token.startsWith("api:")){
      const id=token.slice(4);
      title=catalog.find(item=>item?.apiId!==undefined&&String(item.apiId)===id)||null;
    }else if(token.startsWith("local:")){
      const id=token.slice(6);
      title=catalog.find(item=>(item?.apiId===undefined||item?.apiId===null)&&String(item?.id)===id)||null;
    }
    if(!title)return;
    deepLinkOpened=true;
    if(typeof bridge.canOpen==="function"&&!bridge.canOpen(title)){
      announce("This story is not available in the current profile");
      return;
    }
    bridge.openDetails(title);
  }

  document.addEventListener("storyspace:catalog-updated",openSharedStory);
  openSharedStory();
})();