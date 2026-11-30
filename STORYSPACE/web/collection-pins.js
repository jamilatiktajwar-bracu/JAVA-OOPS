(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.StoryspaceCollectionPins=api;
})(typeof window!=="undefined"?window:null,function(){
  "use strict";
  // Stable pinned-first ordering keeps each pin group predictable.
  const isPinned=item=>item?.pinned===true;
  function summarize(items){
    const source=Array.isArray(items)?items:[];
    return {total:source.length,pinned:source.filter(isPinned).length,unpinned:source.filter(item=>!isPinned(item)).length};
  }
  function order(items,pinnedOnly=false){
    const source=Array.isArray(items)?items:[];
    return source.map((item,index)=>({item,index}))
      .filter(entry=>!pinnedOnly||isPinned(entry.item))
      .sort((a,b)=>Number(isPinned(b.item))-Number(isPinned(a.item))||a.index-b.index)
      .map(entry=>entry.item);
  }
  function toggle(items,id){
    if(!Array.isArray(items))return null;
    const item=items.find(entry=>String(entry?.id)===String(id));
    if(!item)return null;
    item.pinned=!isPinned(item);
    return {id:String(item.id),pinned:item.pinned};
  }
  // Reject cross-group moves so pinned and unpinned shelf order stays intentional.
  function reorder(items,fromId,toId){
    if(!Array.isArray(items))return null;
    const from=items.findIndex(item=>String(item?.id)===String(fromId));
    const to=items.findIndex(item=>String(item?.id)===String(toId));
    if(from<0||to<0||from===to||isPinned(items[from])!==isPinned(items[to]))return null;
    const pinned=items.filter(isPinned);
    const unpinned=items.filter(item=>!isPinned(item));
    const group=isPinned(items[from])?pinned:unpinned;
    const start=group.findIndex(item=>String(item.id)===String(fromId));
    const end=group.findIndex(item=>String(item.id)===String(toId));
    const [moved]=group.splice(start,1);
    group.splice(end,0,moved);
    return [...pinned,...unpinned];
  }
  return Object.freeze({isPinned,summarize,order,toggle,reorder});
});
