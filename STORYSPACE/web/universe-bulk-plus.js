(function attach(factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(typeof window!=="undefined"){window.StoryspaceUniverseBulkPlus=api;api.mount(window);}
})(function createUniverseBulkPlus(){
  "use strict";
  function normalizeSavedAt(value){
    if(value===undefined||value===null||value==="")return null;
    const raw=String(value).trim(),numeric=typeof value==="number"||/^\d+$/.test(raw)?Number(value):NaN;
    const date=Number.isFinite(numeric)&&numeric>0?new Date(numeric<1e12?numeric*1000:numeric):new Date(raw);
    return Number.isNaN(date.getTime())?null:date.toISOString();
  }
  function serializeSelection(titles,options={}){
    const list=Array.isArray(titles)?titles:[];
    return {
      format:"storyspace-universe-selection",version:1,exportedAt:new Date(options.now||Date.now()).toISOString(),
      profile:String(options.profileName||"Local profile"),
      titles:list.map(movie=>({
        id:movie.id,apiId:movie.apiId??null,title:String(movie.title||movie.name||"Untitled story"),
        type:String(movie.type||movie.format||""),year:movie.year||movie.releaseYear||null,
        genre:Array.isArray(movie.genres)?movie.genres.join(", "):String(movie.genre||movie.genres||""),
        language:String(movie.language||""),rating:String(movie.rating||movie.ageRating||""),
        score:Number(movie.score||movie.communityScore)||null,
        progress:Math.max(0,Math.min(100,Number(movie.progress)||0)),
        savedAt:normalizeSavedAt(options.savedAt?.[String(movie.id)])
      }))
    };
  }
  function mount(target){
    const doc=target?.document,toolbar=doc?.getElementById("universeBulkActions");
    if(!toolbar||toolbar.dataset.bulkPlusMounted==="true")return;
    toolbar.dataset.bulkPlusMounted="true";
    const bridge=target.StoryspaceUniverseBridge;
    const moviesList=()=>typeof movies!=="undefined"&&Array.isArray(movies)?movies:[];
    const selected=()=>bridge?.getSelected?.()||[];
    const selectedTitles=()=>selected().map(id=>moviesList().find(movie=>movie.id===id)).filter(Boolean);
    const toast=message=>{if(typeof showToast==="function")showToast(message)};
    const selectUnfinished=doc.getElementById("universeSelectUnfinished");
    const selectUnstarted=doc.getElementById("universeSelectUnstarted");
    const addWatchLater=doc.getElementById("universeAddWatchLater");
    const exportSelected=doc.getElementById("universeExportSelected");
    const status=doc.createElement("p");status.className="universe-bulk-plus-status";
    status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    toolbar.append(status);

    selectUnfinished?.addEventListener("click",()=>{
      const visible=bridge?.getVisible?.()||[];
      const ids=visible.filter(movie=>Number(movie.progress)>0&&Number(movie.progress)<95).map(movie=>movie.id);
      bridge?.setMode?.(true);bridge?.setSelection?.(ids);
      status.textContent=ids.length+" unfinished title"+(ids.length===1?"":"s")+" selected in the current view.";
      toast("Selected "+ids.length+" unfinished stor"+(ids.length===1?"y":"ies"));
    });
    selectUnstarted?.addEventListener("click",()=>{
      const visible=bridge?.getVisible?.()||[];
      const ids=visible.filter(movie=>(Number(movie.progress)||0)<=0).map(movie=>movie.id);
      bridge?.setMode?.(true);bridge?.setSelection?.(ids);
      status.textContent=ids.length+" not-started title"+(ids.length===1?"":"s")+" selected in the current view.";
      toast("Selected "+ids.length+" not-started stor"+(ids.length===1?"y":"ies"));
    });
    addWatchLater?.addEventListener("click",()=>{
      const titles=selectedTitles(),watchLater=target.storyspaceWatchLater;
      if(!titles.length||!watchLater?.add){toast("Select at least one visible saved story first");return;}
      let added=0,already=0;
      titles.forEach(movie=>{
        if(watchLater.has(movie.apiId??movie.id)){already++;return;}
        if(watchLater.add(movie.apiId??movie.id))added++;
      });
      status.textContent=added+" added to Watch Later"+(already?" · "+already+" already there":"")+".";
      toast(added+" added to Watch Later"+(already?" · "+already+" already saved":""));
    });
    exportSelected?.addEventListener("click",()=>{
      const titles=selectedTitles();
      if(!titles.length){toast("Select at least one title to export");return;}
      const payload=serializeSelection(titles,{
        profileName:typeof activeLocalProfile!=="undefined"?activeLocalProfile?.name:"Local profile",
        savedAt:typeof savedAt!=="undefined"?savedAt:{}
      });
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
      const url=URL.createObjectURL(blob),link=doc.createElement("a");
      link.href=url;link.download="storyspace-universe-selection.json";
      doc.body.append(link);link.click();link.remove();
      target.setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent=titles.length+" selected title"+(titles.length===1?"":"s")+" exported.";
      toast("Exported "+titles.length+" selected stor"+(titles.length===1?"y":"ies"));
    });

    function sync(){
      const count=selected().length,has=count>0;
      if(addWatchLater)addWatchLater.disabled=!has;
      if(exportSelected)exportSelected.disabled=!has;
      if(selectUnfinished)selectUnfinished.disabled=!(bridge?.getVisible?.()||[]).some(movie=>Number(movie.progress)>0&&Number(movie.progress)<95);
      if(selectUnstarted)selectUnstarted.disabled=!(bridge?.getVisible?.()||[]).some(movie=>(Number(movie.progress)||0)<=0);
    }
    doc.addEventListener("storyspace:universe-rendered",sync);
    doc.addEventListener("storyspace:profile-updated",()=>{status.textContent="";sync()});
    doc.addEventListener("storyspace:view-changed",sync);
    sync();
  }
  return {normalizeSavedAt,serializeSelection,mount};
});