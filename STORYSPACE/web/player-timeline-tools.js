(function attach(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.StoryspacePlayerTimelineTools=api;
})(typeof window!=="undefined"?window:null,function createPlayerTimelineTools(){
  "use strict";
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function getSeekWindow(duration,seekable){
    const total=Number(duration);
    try{
      const count=Number(seekable?.length)||0;
      if(count>0){
        const index=count-1,start=Number(seekable.start(index)),end=Number(seekable.end(index));
        if(Number.isFinite(start)&&Number.isFinite(end)&&end>start)return {start,end,live:!Number.isFinite(total)||start>0};
      }
    }catch{
      // A broken TimeRanges implementation should not block normal VOD seeking.
    }
    return Number.isFinite(total)&&total>0?{start:0,end:total,live:false}:null;
  }
  function getSeekRatio(clientX,rect){
    const left=Number(rect?.left)||0,width=Number(rect?.width)||0;
    if(!Number.isFinite(width)||width<=0)return 0;
    return clamp((Number(clientX)-left)/width,0,1);
  }
  function getTimelineOffset(ratio,seekRect,timelineRect,bubbleWidth=64){
    const width=Math.max(0,Number(timelineRect?.width)||0);
    if(!width)return 0;
    const seekLeft=(Number(seekRect?.left)||0)-(Number(timelineRect?.left)||0);
    const seekWidth=Math.max(0,Number(seekRect?.width)||0);
    const desired=seekLeft+clamp(Number(ratio)||0,0,1)*seekWidth;
    const half=Math.min(width/2,Math.max(0,Number(bubbleWidth)||0)/2);
    return Math.round(clamp(desired,half,width-half)*100)/100;
  }
  return Object.freeze({getSeekWindow,getSeekRatio,getTimelineOffset});
});
