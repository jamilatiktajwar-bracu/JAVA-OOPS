(() => {
"use strict";
const root=document.getElementById("activeBrowseFilters"); if(!root)return;
const controls=[["browseGenre","Genre"],["browseType","Format"],["browseRating","Age"],["browseLanguage","Language"],["browseYear","Year"],["browseSort","Sort"]];
const searchInput=document.getElementById("searchInput"),resetButton=document.getElementById("resetBrowseFilters"),emptyReset=document.getElementById("emptySearchReset");
const FILTER_TOKEN=/^(genre|mood|language|type|year):(.+)$/i;
let isClearing=false;
function tokenize(query){return String(query||"").match(/(?:[a-z]+:(?:"[^"]+"|'[^']+'|\S+)|"[^"]+"|'[^']+'|\S+)/gi)||[]}
function parseFilter(token){const match=String(token||"").match(FILTER_TOKEN);return match?{key:match[1].toLowerCase(),value:match[2].replace(/^["']|["']$/g,"")}:null}
function removeAndRefocus(remove,index){remove();window.setTimeout(()=>{const remaining=root.querySelectorAll("button");(remaining[Math.min(index,remaining.length-1)]||searchInput)?.focus?.()},0)}
function makeChip(label,value,remove,index){const button=document.createElement("button");button.type="button";button.className="active-filter-chip";button.textContent=label+": "+value+"  ×";button.setAttribute("aria-label","Remove "+label+" filter "+value);button.addEventListener("click",()=>removeAndRefocus(remove,index));button.addEventListener("keydown",event=>{if(event.key!=="Delete"&&event.key!=="Backspace")return;event.preventDefault();button.click()});return button}
function clearAll(){
 isClearing=true;
 controls.forEach(([id])=>{const control=document.getElementById(id);if(!control)return;const next=id==="browseSort"?"recommended":"all";if(control.value!==next){control.value=next;control.dispatchEvent(new Event("change",{bubbles:true}))}});
 if(searchInput){const next=tokenize(searchInput.value).filter(token=>!parseFilter(token)).join(" ");if(next!==searchInput.value){searchInput.value=next;searchInput.dispatchEvent(new Event("input",{bubbles:true}))}}
 isClearing=false;
 render();
 window.setTimeout(()=>searchInput?.focus?.(),0);
}
function render(){
 const chips=[];
 controls.forEach(([id,label])=>{const control=document.getElementById(id);if(!control||!control.value||control.value==="all"||(id==="browseSort"&&control.value==="recommended"))return;const value=control.selectedOptions?.[0]?.textContent||control.value;chips.push(makeChip(label,value,()=>{control.value=id==="browseSort"?"recommended":"all";control.dispatchEvent(new Event("change",{bubbles:true}))},chips.length))});
 const tokens=tokenize(searchInput?.value||"");
 tokens.forEach((token,index)=>{const filter=parseFilter(token);if(!filter)return;const label=filter.key[0].toUpperCase()+filter.key.slice(1);chips.push(makeChip(label,filter.value,()=>{searchInput.value=tokens.filter((_,i)=>i!==index).join(" ");searchInput.dispatchEvent(new Event("input",{bubbles:true}))},chips.length))});
 if(chips.length){const clear=document.createElement("button");clear.type="button";clear.className="active-filter-clear";clear.textContent="Clear all";clear.setAttribute("aria-label","Clear all active filters");clear.addEventListener("click",clearAll);chips.push(clear)}
 root.replaceChildren(...chips);root.hidden=chips.length===0;
 if(emptyReset)emptyReset.hidden=chips.length===0;
}
controls.forEach(([id])=>document.getElementById(id)?.addEventListener("change",()=>{if(!isClearing)render()}));
searchInput?.addEventListener("input",()=>{if(!isClearing)render()});resetButton?.addEventListener("click",()=>window.setTimeout(render,0));
emptyReset?.addEventListener("click",clearAll);
document.addEventListener("storyspace:view-changed",render);render();
window.StoryspaceDiscoveryRefinements=Object.freeze({refresh:render,tokenize,parseFilter,clearAll});
})();