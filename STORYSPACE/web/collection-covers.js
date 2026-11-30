(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.StoryspaceCollectionCovers=api;
})(typeof window!=="undefined"?window:null,function(){
  "use strict";
  const styles=Object.freeze(["mosaic","spotlight","triptych","minimal"]);
  const modes=Object.freeze(["smart","custom","top-rated","continue"]);
  const limits=Object.freeze({mosaic:4,spotlight:1,triptych:3,minimal:0});
  const idOf=value=>String(value&&typeof value==="object"?(value.apiId||value.id):value??"");
  const genresOf=movie=>(Array.isArray(movie?.genres)?movie.genres:String(movie?.genre||movie?.genres||"").split(/[|,;/]/))
    .map(value=>String(value&&typeof value==="object"?value.name||"":value||"").trim().toLowerCase()).filter(Boolean);
  const scoreOf=movie=>Number(movie?.score||movie?.communityScore||movie?.rating||0)||0;
  const progressOf=movie=>Math.max(0,Math.min(100,Number(movie?.progress)||0));
  function normalize(value){return styles.includes(value)?value:"mosaic"}
  function normalizeMode(value){return modes.includes(value)?value:"smart"}
  function imageLimit(value){return limits[normalize(value)]}
  function normalizeOrder(order,items){
    const ids=(Array.isArray(items)?items:[]).map(idOf).filter(Boolean);
    const allowed=new Set(ids),seen=new Set(),result=[];
    (Array.isArray(order)?order:[]).forEach(value=>{
      const id=idOf(value);
      if(id&&allowed.has(id)&&!seen.has(id)){seen.add(id);result.push(id)}
    });
    ids.forEach(id=>{if(!seen.has(id)){seen.add(id);result.push(id)}});
    return result;
  }
  function reorder(order,fromId,toId){
    if(!Array.isArray(order))return null;
    const next=order.map(idOf).filter(Boolean),from=next.indexOf(String(fromId)),to=next.indexOf(String(toId));
    if(from<0||to<0||from===to)return null;
    const [moved]=next.splice(from,1);next.splice(to,0,moved);return next;
  }
  function selectArtwork(collection,catalog,limit=4){
    const ids=Array.isArray(collection?.items)?collection.items.map(idOf).filter(Boolean):[];
    const byId=new Map();
    (Array.isArray(catalog)?catalog:[]).forEach(movie=>{
      const id=idOf(movie);
      if(id&&!byId.has(id))byId.set(id,movie);
      if(movie?.id!==undefined&&!byId.has(String(movie.id)))byId.set(String(movie.id),movie);
    });
    const candidates=ids.map(id=>byId.get(id)).filter(Boolean);
    const mode=normalizeMode(collection?.coverMode),order=normalizeOrder(collection?.coverOrder,ids);
    if(mode==="custom"){
      const position=new Map(order.map((id,index)=>[id,index]));
      candidates.sort((a,b)=>(position.get(idOf(a))??9999)-(position.get(idOf(b))??9999));
    }else if(mode==="top-rated"){
      candidates.sort((a,b)=>scoreOf(b)-scoreOf(a)||progressOf(b)-progressOf(a)||String(a.title||"").localeCompare(String(b.title||"")));
    }else if(mode==="continue"){
      const active=candidates.filter(movie=>progressOf(movie)>0&&progressOf(movie)<95);
      active.sort((a,b)=>progressOf(b)-progressOf(a)||scoreOf(b)-scoreOf(a));
      const used=new Set(active.map(idOf));
      candidates.splice(0,candidates.length,...active,...candidates.filter(movie=>!used.has(idOf(movie))));
    }else{
      const remaining=[...candidates],selected=[],seenGenres=new Set();
      while(remaining.length){
        let bestIndex=0,bestValue=-Infinity;
        remaining.forEach((movie,index)=>{
          const genres=genresOf(movie),fresh=genres.some(genre=>!seenGenres.has(genre));
          const unfinished=progressOf(movie)>0&&progressOf(movie)<95?1.25:0;
          const value=scoreOf(movie)*.62+unfinished+(movie.original?.2:0)+(fresh?.9:0);
          if(value>bestValue){bestValue=value;bestIndex=index}
        });
        const [chosen]=remaining.splice(bestIndex,1);selected.push(chosen);genresOf(chosen).forEach(genre=>seenGenres.add(genre));
      }
      candidates.splice(0,candidates.length,...selected);
    }
    return candidates.slice(0,Math.max(0,Math.min(24,Number(limit)||0)));
  }
  return Object.freeze({styles,modes,normalize,normalizeMode,imageLimit,normalizeOrder,reorder,selectArtwork});
});
