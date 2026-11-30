(() => {
  "use strict";
  const host=document.getElementById("collectionCoverEditor");
  if(!host)return;
  const modes=window.StoryspaceCollectionCovers?.modes||["smart","custom","top-rated","continue"];
  const labels={smart:"Smart mix",custom:"My poster order","top-rated":"Highest rated",continue:"Continue watching"};
  let activeCollection=null,orderedIds=[];
  const catalog=()=>typeof movies!=="undefined"&&Array.isArray(movies)?movies:[];
  const identify=movie=>String(movie?.apiId||movie?.id||"");
  function safePoster(movie){
    const value=typeof art==="function"?art(movie):movie?.poster||movie?.posterUrl||"";
    try{const url=new URL(String(value||""),location.href);if(url.protocol==="https:"||url.origin===location.origin)return url.href}catch{}
    return "";
  }
  function applyOrder(next,focusId){
    if(!activeCollection||!window.storyspaceCollections?.setCoverOrder)return;
    if(window.storyspaceCollections.setCoverOrder(activeCollection.id,next)&&focusId){
      [...host.querySelectorAll("[data-cover-order-id]")].find(node=>node.dataset.coverOrderId===focusId)?.querySelector("button[data-move-cover]")?.focus({preventScroll:true});
    }
  }
  function move(id,direction){
    const index=orderedIds.indexOf(id),target=index+direction;
    if(index<0||target<0||target>=orderedIds.length)return;
    const next=[...orderedIds],item=next.splice(index,1)[0];next.splice(target,0,item);applyOrder(next,id);
  }
  function render(event){
    const collection=event?.detail?.collection||null;
    activeCollection=collection;host.replaceChildren();host.hidden=!collection;if(!collection)return;
    const heading=document.createElement("div");heading.className="cover-editor-heading";
    const title=document.createElement("strong");title.textContent="Cover artwork";
    const hint=document.createElement("span");hint.textContent="Drag posters or use arrows to set your own order";heading.append(title,hint);
    const controls=document.createElement("div");controls.className="cover-editor-controls";
    const label=document.createElement("label");label.htmlFor="collectionCoverModeEdit";label.textContent="Artwork mode";
    const select=document.createElement("select");select.id="collectionCoverModeEdit";
    modes.forEach(mode=>{const option=document.createElement("option");option.value=mode;option.textContent=labels[mode]||mode;select.append(option)});
    select.value=window.StoryspaceCollectionCovers?.normalizeMode(collection.coverMode)||"smart";
    select.addEventListener("change",()=>window.storyspaceCollections?.setCoverMode(collection.id,select.value));
    const reset=document.createElement("button");reset.type="button";reset.className="cover-editor-reset";reset.textContent="Reset smart mix";
    reset.addEventListener("click",()=>window.storyspaceCollections?.setCoverMode(collection.id,"smart"));
    controls.append(label,select,reset);
    const note=document.createElement("p");note.className="cover-editor-note";note.setAttribute("role","status");note.setAttribute("aria-live","polite");
    const list=document.createElement("div");list.className="cover-editor-list";list.setAttribute("role","list");list.setAttribute("aria-label","Collection cover poster order");
    const api=window.StoryspaceCollectionCovers,items=api?.selectArtwork(collection,catalog(),12)||[];
    orderedIds=items.map(identify).filter(Boolean);
    if(!items.length)note.textContent="Add stories to this collection to build its cover artwork.";
    else{
      note.textContent=select.value==="custom"?"Your poster order is saved for this collection.":"Artwork is selected dynamically. Reorder a poster to create a custom cover.";
      items.forEach((movie,index)=>{
        const id=identify(movie),card=document.createElement("article");card.className="cover-editor-card";card.draggable=true;card.dataset.coverOrderId=id;card.setAttribute("role","listitem");
        const poster=document.createElement("img");poster.alt="";poster.loading="lazy";poster.decoding="async";const posterUrl=safePoster(movie);if(posterUrl)poster.src=posterUrl;else poster.hidden=true;
        const copy=document.createElement("div");copy.className="cover-editor-card-copy";
        const name=document.createElement("strong");name.textContent=String(movie.title||movie.name||"Untitled story");
        const meta=document.createElement("small");meta.textContent="Poster "+(index+1);copy.append(name,meta);
        const actions=document.createElement("div");actions.className="cover-editor-card-actions";
        const up=document.createElement("button");up.type="button";up.dataset.moveCover="up";up.textContent="↑";up.disabled=index===0;up.setAttribute("aria-label","Move "+name.textContent+" earlier");up.addEventListener("click",()=>move(id,-1));
        const down=document.createElement("button");down.type="button";down.dataset.moveCover="down";down.textContent="↓";down.disabled=index===items.length-1;down.setAttribute("aria-label","Move "+name.textContent+" later");down.addEventListener("click",()=>move(id,1));
        actions.append(up,down);card.append(poster,copy,actions);
        card.addEventListener("dragstart",event=>{event.dataTransfer?.setData("text/plain",id);if(event.dataTransfer)event.dataTransfer.effectAllowed="move";card.classList.add("is-dragging")});
        card.addEventListener("dragend",()=>card.classList.remove("is-dragging"));
        card.addEventListener("dragover",event=>{event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect="move";card.classList.add("is-drop-target")});
        card.addEventListener("dragleave",()=>card.classList.remove("is-drop-target"));
        card.addEventListener("drop",event=>{event.preventDefault();card.classList.remove("is-drop-target");const from=event.dataTransfer?.getData("text/plain"),next=api?.reorder(orderedIds,from,id);if(next)applyOrder(next,id)});
        list.append(card);
      });
    }
    host.append(heading,controls,list,note);
  }
  document.addEventListener("storyspace:collection-detail-rendered",render);
  document.addEventListener("storyspace:catalog-updated",()=>{if(activeCollection)render({detail:{collection:activeCollection}})});
  window.StoryspaceCollectionCoverEditor=Object.freeze({refresh:()=>render({detail:{collection:activeCollection}})});
})();
