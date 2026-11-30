/* Side-by-side Storyspace catalog comparison. */
(() => {
  "use strict";
  const byId=id=>document.getElementById(id), maxTitles=3;
  let selected=[],toastTimer=0;
  const keyFor=title=>title?.apiId!==undefined&&title?.apiId!==null?"api:"+String(title.apiId):"local:"+String(title?.id??"");
  const selectedKeys=()=>new Set(selected.map(keyFor));
  function announce(message){const toast=byId("toast");if(!toast)return;toast.textContent=message;toast.classList.add("show");window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>toast.classList.remove("show"),2300)}
  function titleName(title){return String(title?.title||title?.name||"Untitled story")}
  function textValue(value){if(Array.isArray(value))value=value.join(", ");const text=String(value??"").trim();return text||"Not listed"}
  function metadataValue(title,field){
    const score=title.score??title.communityScore,progress=Number(title.progress)||0;
    const values={
      format:textValue(title.type??title.format).replace(/^./,c=>c.toUpperCase()),
      year:textValue(title.year??title.releaseYear),
      genre:textValue(title.genre??title.genres),
      maturity:textValue(title.rating??title.ageRating),
      score:score!==null&&score!==undefined&&score!==""&&Number.isFinite(Number(score))?Number(score).toFixed(1):"Not rated",
      duration:textValue(title.duration),
      language:textValue(title.language),
      progress:progress>0?Math.round(Math.max(0,Math.min(100,progress)))+"% watched":"Not started",
      original:title.original?"Yes":"No"
    };
    return values[field];
  }
  function syncModalButton(){const title=window.StoryspaceQueueBridge?.selected?.(),button=byId("modalCompare");if(!button)return;const chosen=!!title&&selectedKeys().has(keyFor(title));button.textContent=chosen?"✓ Added to compare":"＋ Add to compare";button.setAttribute("aria-pressed",String(chosen))}
  function renderTray(){
    const tray=byId("ssCompareTray"),list=byId("ssCompareSelected");if(!tray||!list)return;
    tray.hidden=selected.length===0;byId("ssCompareCount").textContent=selected.length+" of "+maxTitles+" stories selected";byId("ssCompareOpen").disabled=selected.length<2;list.replaceChildren();
    selected.forEach(title=>{const chip=document.createElement("span");chip.className="ss-compare-chip";const name=document.createElement("span");name.textContent=titleName(title);const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.setAttribute("aria-label","Remove "+titleName(title)+" from comparison");remove.addEventListener("click",()=>removeTitle(keyFor(title)));chip.append(name,remove);list.append(chip)});
    syncModalButton();
  }
  function removeTitle(key){selected=selected.filter(title=>keyFor(title)!==key);renderTray();if(byId("ssCompareDialog")?.open)renderTable()}
  function toggleSelected(){const title=window.StoryspaceQueueBridge?.selected?.();if(!title)return;const key=keyFor(title);if(selectedKeys().has(key)){removeTitle(key);announce("Removed from comparison");return}if(selected.length>=maxTitles){announce("Compare up to three stories at a time");return}selected.push(title);renderTray();announce(titleName(title)+" added to comparison")}
  function cell(tag,value,className){const node=document.createElement(tag);node.textContent=value;if(className)node.className=className;return node}
  function renderTable(){
    const host=byId("ssCompareTableHost");if(!host)return;host.replaceChildren();
    const table=document.createElement("table");table.className="ss-compare-table";const caption=cell("caption","Side-by-side comparison for "+selected.length+" selected stories.");table.append(caption);
    const thead=document.createElement("thead"),head=document.createElement("tr");head.append(cell("th","DETAIL"));
    selected.forEach(title=>{const th=cell("th",titleName(title));th.scope="col";const remove=document.createElement("button");remove.type="button";remove.className="ss-compare-title-copy";remove.textContent="Remove";remove.addEventListener("click",()=>removeTitle(keyFor(title)));th.append(remove);head.append(th)});
    thead.append(head);table.append(thead);
    const rows=[["Format","format"],["Release year","year"],["Genre","genre"],["Audience rating","maturity"],["Story score","score"],["Duration","duration"],["Language","language"],["Watch progress","progress"],["Storyspace original","original"]];
    const tbody=document.createElement("tbody");
    rows.forEach(([label,field])=>{const row=document.createElement("tr"),heading=cell("th",label);heading.scope="row";row.append(heading);selected.forEach(title=>{const value=metadataValue(title,field);row.append(cell("td",value,field==="score"&&value!=="Not rated"?"ss-compare-highlight":""))});tbody.append(row)});
    table.append(tbody);host.append(table);
  }
  function openComparison(){
    const bridge=window.StoryspaceQueueBridge;
    if(bridge?.canOpen){const allowed=selected.filter(title=>bridge.canOpen(title));if(allowed.length!==selected.length){selected=allowed;renderTray();announce("Some titles are hidden by this profile's Kids Mode")}}
    if(selected.length<2){announce("Choose at least two stories to compare");return}
    renderTable();const dialog=byId("ssCompareDialog");if(typeof dialog?.showModal==="function")dialog.showModal();else dialog?.setAttribute("open","");byId("ssCompareClose")?.focus();
  }
  byId("modalCompare")?.addEventListener("click",toggleSelected);
  byId("ssCompareOpen")?.addEventListener("click",openComparison);
  byId("ssCompareClear")?.addEventListener("click",()=>{selected=[];renderTray();announce("Comparison cleared");if(byId("ssCompareDialog")?.open)renderTable()});
  byId("ssCompareClose")?.addEventListener("click",()=>byId("ssCompareDialog")?.close?.());
  byId("ssCompareDone")?.addEventListener("click",()=>byId("ssCompareDialog")?.close?.());
  byId("ssCompareDialog")?.addEventListener("click",event=>{if(event.target===byId("ssCompareDialog"))byId("ssCompareDialog").close?.()});
  document.addEventListener("storyspace:details-opened",syncModalButton);
  document.addEventListener("storyspace:catalog-updated",()=>{const catalog=window.StoryspaceQueueBridge?.catalog?.()||[],byKey=new Map(catalog.map(title=>[keyFor(title),title]));selected=selected.map(title=>byKey.get(keyFor(title))||title);renderTray()});
  renderTray();
})();