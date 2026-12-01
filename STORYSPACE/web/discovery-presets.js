(() => {
  "use strict";
  const tools=window.StoryspaceDiscoveryPresetTools;
  const root=document.getElementById("discoveryPresets"),form=document.getElementById("discoveryPresetForm");
  const host=document.getElementById("discoveryPresetList"),nameInput=document.getElementById("discoveryPresetName");
  const status=document.getElementById("discoveryPresetStatus"),count=document.getElementById("discoveryPresetCount");
  const exportButton=document.getElementById("discoveryPresetExport"),importButton=document.getElementById("discoveryPresetImport"),importFile=document.getElementById("discoveryPresetFile");
  const searchInput=document.getElementById("searchInput"),searchResults=document.getElementById("searchResultsSection");
  if(!tools||!root||!form||!host||!nameInput||!status||!count||!searchInput||!exportButton||!importButton||!importFile)return;
  const controls={genre:"browseGenre",type:"browseType",rating:"browseRating",language:"browseLanguage",year:"browseYear",sort:"browseSort"};
  const $=id=>document.getElementById(id);
  function profileId(){try{return window.StoryspaceRatingBridge?.profile?.()||"guest"}catch{return"guest"}}
  function key(){return tools.storageKey(profileId())}
  function read(){try{return tools.normalizeList(JSON.parse(window.localStorage.getItem(key())||"[]"))}catch{return[]}}
  function write(rows){try{window.localStorage.setItem(key(),JSON.stringify(tools.normalizeList(rows)));return true}catch{return false}}
  function downloadBackup(){
    const rows=read();if(!rows.length){announce("Save at least one discovery preset before exporting.","error");return}
    try{
      const blob=new Blob([JSON.stringify(tools.createBackup(rows,Date.now()),null,2)],{type:"application/json"});
      const objectUrl=window.URL.createObjectURL(blob),link=document.createElement("a");
      link.href=objectUrl;link.download="storyspace-discovery-presets.json";link.hidden=true;
      document.body.append(link);link.click();link.remove();window.setTimeout(()=>window.URL.revokeObjectURL(objectUrl),1000);
      announce("Exported "+rows.length+" discovery preset"+(rows.length===1?"":"s")+".","success");
    }catch{announce("Could not create the backup file in this browser.","error")}
  }
  async function importBackup(file){
    if(file.size>32768){announce("This backup is too large. Choose a file under 32 KB.","error");return}
    try{
      const imported=tools.parseBackup(await file.text());
      if(!imported||!imported.length){announce("This is not a valid Storyspace discovery preset backup.","error");return}
      const next=tools.mergePresets(read(),imported);
      if(!write(next)){announce("Could not import on this device. Check browser storage permissions.","error");return}
      render();announce("Imported "+imported.length+" preset"+(imported.length===1?"":"s")+". Matching names were updated.","success");
    }catch{announce("Could not read this backup file.","error")}
  }
  function snapshot(){
    const filters={};Object.entries(controls).forEach(([name,id])=>{filters[name]=$(id)?.value||(name==="sort"?"recommended":"all")});
    return {query:searchInput.value.trim(),filters,layout:window.StoryspaceBrowseLayout?.current?.()||"comfortable"};
  }
  function announce(message,state=""){status.textContent=message;if(state)status.dataset.state=state;else delete status.dataset.state}
  function refreshSaveState(){
    const save=form.querySelector('[type="submit"]'),active=!!searchResults&&!searchResults.hidden&&!!searchInput.value.trim();
    if(save)save.disabled=!active;
    if(!active)nameInput.placeholder="Search first, then name this preset";
  }
  function render(){
    const rows=read();host.replaceChildren();count.textContent=String(rows.length);exportButton.disabled=!rows.length;
    if(!rows.length){const empty=document.createElement("p");empty.className="discovery-presets-empty";empty.textContent="No saved searches for this profile yet.";host.append(empty);refreshSaveState();return}
    const fragment=document.createDocumentFragment();
    rows.forEach(preset=>{
      const card=document.createElement("article");card.className="discovery-preset-card";
      const copy=document.createElement("div");copy.className="discovery-preset-copy";
      const title=document.createElement("strong");title.textContent=preset.name;
      const query=document.createElement("code");query.textContent=preset.query;
      const meta=document.createElement("small");meta.textContent=tools.summarizeFilters(preset.filters)+" · "+(preset.layout==="compact"?"Compact cards":"Comfortable cards");
      copy.append(title,query,meta);
      const actions=document.createElement("div");actions.className="discovery-preset-actions";
      const apply=document.createElement("button");apply.type="button";apply.dataset.action="apply";apply.dataset.presetId=preset.id;apply.textContent="Apply";apply.setAttribute("aria-label","Apply saved search "+preset.name);
      const remove=document.createElement("button");remove.type="button";remove.dataset.action="remove";remove.dataset.presetId=preset.id;remove.textContent="Remove";remove.setAttribute("aria-label","Remove saved search "+preset.name);
      actions.append(apply,remove);card.append(copy,actions);fragment.append(card);
    });
    host.append(fragment);refreshSaveState();
  }
  function applyPreset(preset){
    searchInput.value=preset.query;
    searchInput.dispatchEvent(new Event("input",{bubbles:true}));
    Object.entries(controls).forEach(([name,id])=>{
      const control=$(id);if(!control)return;
      const value=preset.filters[name]||(name==="sort"?"recommended":"all");
      if([...control.options].some(option=>option.value===value))control.value=value;
      control.dispatchEvent(new Event("change",{bubbles:true}));
    });
    window.StoryspaceBrowseLayout?.set?.(preset.layout);
    announce("Applied “"+preset.name+"”. Your saved search is ready.","success");
  }
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const current=snapshot(),name=nameInput.value.trim();
    if(!current.query){announce("Run a search before saving a preset.","error");searchInput.focus();return}
    const preset=tools.createPreset(name,current.query,current.filters,current.layout,Date.now());
    if(!preset){announce("Enter a name for this discovery preset.","error");nameInput.focus();return}
    const next=tools.upsertPreset(read(),preset);
    if(!write(next)){announce("Could not save on this device. Check browser storage permissions.","error");return}
    nameInput.value="";announce("Saved “"+preset.name+"” for this local profile.","success");render();
  });
  host.addEventListener("click",event=>{
    const button=event.target.closest("button[data-action][data-preset-id]");
    if(!button||!host.contains(button))return;
    const rows=read(),preset=rows.find(item=>item.id===button.dataset.presetId);if(!preset)return;
    if(button.dataset.action==="apply"){applyPreset(preset);return}
    if(button.dataset.action==="remove"){
      const next=tools.removePreset(rows,preset.id);
      if(!write(next)){announce("Could not remove this preset from local storage.","error");return}
      announce("Removed “"+preset.name+"”.","success");render();
    }
  });
  exportButton.addEventListener("click",downloadBackup);
  importButton.addEventListener("click",()=>importFile.click());
  importFile.addEventListener("change",event=>{const input=event.currentTarget,file=input.files?.[0];input.value="";if(file)void importBackup(file);});
  searchInput.addEventListener("input",refreshSaveState);
  document.addEventListener("storyspace:view-changed",render);
  document.addEventListener("storyspace:account-updated",render);
  window.addEventListener("storage",event=>{if(event.key===key())render()});
  window.StoryspaceDiscoveryPresets=Object.freeze({refresh:render,list:read,apply:id=>{const preset=read().find(item=>item.id===String(id));if(preset)applyPreset(preset)}});
  render();
})();