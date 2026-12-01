(function attach(root,factory){"use strict";const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.StoryspaceQueueInsights=api;})(typeof window!=="undefined"?window:null,function createQueueInsights(){"use strict";
function parseMinutes(value){
  if(typeof value==="number"&&Number.isFinite(value)&&value>0)return Math.ceil(value);
  const text=String(value||"").trim().toLowerCase();
  if(!text||/season|demo clip|unknown|n\/a/.test(text))return null;
  const hours=Number(text.match(/(\\d+(?:\\.\\d+)?)\\s*h(?:ours?)?/i)?.[1]||0);
  const minutes=Number(text.match(/(\\d+(?:\\.\\d+)?)\\s*m(?:in(?:utes?)?)?/i)?.[1]||0);
  const seconds=Number(text.match(/(\\d+(?:\\.\\d+)?)\\s*s(?:ec(?:onds?)?)?/i)?.[1]||0);
  if(hours||minutes||seconds)return Math.max(1,Math.ceil(hours*60+minutes+seconds/60));
  return null;
}
function formatMinutes(value){
  const minutes=Math.max(0,Math.floor(Number(value)||0));
  const hours=Math.floor(minutes/60),rest=minutes%60;
  return hours?(rest?hours+"h "+rest+"m":hours+"h"):minutes+"m";
}
function summarize(items,budget=0){
  const rows=Array.isArray(items)?items:[];
  let totalMinutes=0,unknownCount=0,films=0,series=0,other=0,fitMinutes=0;
  const known=[];
  rows.forEach((item,index)=>{
    if(!item||typeof item!=="object"){unknownCount++;return}
    const minutes=parseMinutes(item.duration??item.runtimeMinutes??item.runtime);
    const type=String(item.type||"").toLowerCase();
    if(type==="movie"||type==="film")films++;else if(type==="series"||type==="tv")series++;else other++;
    if(minutes===null){unknownCount++;return}
    totalMinutes+=minutes;
    known.push({id:String(item.apiId??item.id??index),index,minutes});
  });
  const limit=Math.max(0,Number(budget)||0),fitIds=[];
  if(limit>0){
    for(const item of known){
      if(item.minutes<=limit-fitMinutes){fitIds.push(item.id);fitMinutes+=item.minutes;}
    }
  }
  return{count:rows.length,knownCount:known.length,unknownCount,totalMinutes,films,series,other,fitIds,fitCount:fitIds.length,fitMinutes,overBudgetCount:limit?known.length-fitIds.length:0,budget:limit};
}
return Object.freeze({parseMinutes,formatMinutes,summarize});
});