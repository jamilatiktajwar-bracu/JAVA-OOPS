(() => {
  "use strict";
  const MAX_PRESETS=8,MAX_NAME=28,MAX_QUERY=180;
  const FILTERS=["genre","type","rating","language","year","sort"];
  const clean=(value,max)=>String(value??"").trim().slice(0,max);
  function normalizeFilters(value={}){
    const filters={};
    FILTERS.forEach(key=>{const fallback=key==="sort"?"recommended":"all";filters[key]=clean(value[key]||fallback,40)||fallback;});
    return filters;
  }
  function normalizePreset(value){
    if(!value||typeof value!=="object")return null;
    const id=clean(value.id,96),name=clean(value.name,MAX_NAME),query=clean(value.query,MAX_QUERY);
    if(!id||!name||!query)return null;
    return {id,name,query,filters:normalizeFilters(value.filters),layout:value.layout==="compact"?"compact":"comfortable",createdAt:Math.max(0,Number(value.createdAt)||0)};
  }
  function normalizeList(value){
    const source=Array.isArray(value)?value:[],seenIds=new Set(),seenNames=new Set(),rows=[];
    source.forEach(item=>{const preset=normalizePreset(item);if(!preset)return;const name=preset.name.toLocaleLowerCase();if(seenIds.has(preset.id)||seenNames.has(name))return;seenIds.add(preset.id);seenNames.add(name);rows.push(preset);});
    return rows.sort((a,b)=>b.createdAt-a.createdAt||a.name.localeCompare(b.name)).slice(0,MAX_PRESETS);
  }
  function createPreset(name,query,filters={},layout="comfortable",now=Date.now()){
    const safeName=clean(name,MAX_NAME),safeQuery=clean(query,MAX_QUERY);if(!safeName||!safeQuery)return null;
    const slug=safeName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,28)||"discovery";
    return normalizePreset({id:"preset-"+Math.max(0,Number(now)||0)+"-"+slug,name:safeName,query:safeQuery,filters,layout,createdAt:Math.max(0,Number(now)||0)});
  }
  function upsertPreset(list,preset){
    const normalized=normalizePreset(preset);if(!normalized)return normalizeList(list);
    const rows=normalizeList(list),existing=rows.find(item=>item.name.toLocaleLowerCase()===normalized.name.toLocaleLowerCase());
    const next=existing?{...normalized,id:existing.id,createdAt:existing.createdAt}:normalized;
    return normalizeList([next,...rows.filter(item=>item.id!==next.id)]);
  }
  function removePreset(list,id){return normalizeList(list).filter(item=>item.id!==String(id));}
  function storageKey(profileId){const id=clean(profileId||"guest",96).replace(/[^a-zA-Z0-9_-]/g,"_")||"guest";return "storyspace.discoveryPresets.v1."+id;}
  function summarizeFilters(value={}){
    const f=normalizeFilters(value),labels=[];
    if(f.genre!=="all")labels.push(f.genre);
    if(f.type!=="all")labels.push(f.type==="movie"?"Films":f.type==="series"?"Series":f.type);
    if(f.rating!=="all")labels.push(f.rating);
    if(f.language!=="all")labels.push(f.language);
    if(f.year!=="all")labels.push(f.year);
    if(f.sort!=="recommended")labels.push("Sort: "+f.sort);
    return labels.length?labels.join(" · "):"No extra filters";
  }
  function createBackup(list,exportedAt=Date.now()){
    return {schema:"storyspace-discovery-presets",version:1,exportedAt:Math.max(0,Number(exportedAt)||0),presets:normalizeList(list)};
  }
  function parseBackup(value){
    let data=value;
    if(typeof value==="string"){try{data=JSON.parse(value)}catch{return null}}
    if(!data||typeof data!=="object"||data.schema!=="storyspace-discovery-presets"||data.version!==1||!Array.isArray(data.presets)||data.presets.length>MAX_PRESETS)return null;
    const presets=data.presets.map(normalizePreset);
    if(presets.some(item=>!item)||normalizeList(presets).length!==presets.length)return null;
    return normalizeList(presets);
  }
  function mergePresets(existing,incoming){
    const safeIncoming=Array.isArray(incoming)?incoming.map(normalizePreset):[];
    if(safeIncoming.some(item=>!item))return normalizeList(existing);
    return safeIncoming.reduce((rows,preset)=>upsertPreset(rows,preset),normalizeList(existing));
  }
  window.StoryspaceDiscoveryPresetTools=Object.freeze({MAX_PRESETS,normalizeFilters,normalizePreset,normalizeList,createPreset,upsertPreset,removePreset,storageKey,summarizeFilters,createBackup,parseBackup,mergePresets});
})();