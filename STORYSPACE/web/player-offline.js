(() => {
  "use strict";
  const video=document.getElementById("previewVideo");
  const button=document.getElementById("playerOfflineToggle");
  const status=document.getElementById("playerOfflineStatus");
  const libraryClear=document.getElementById("playerOfflineClearAll");
  const libraryStatus=document.getElementById("playerOfflineLibraryStatus");
  const libraryList=document.getElementById("playerOfflineLibrary");
  if(!video||!button||!status||!("caches" in window))return;
  const CACHE="storyspace-offline-media-v1",MAX_BYTES=250*1024*1024,OFFLINE_CACHE_LOCK="storyspace-offline-cache:"+CACHE;
  const CHANGE_KEY="storyspace:offline-library-change",CHANNEL_NAME="storyspace-offline-library";
  let channel=null,localChangeVersion=0;
  try{if(typeof BroadcastChannel==="function")channel=new BroadcastChannel(CHANNEL_NAME)}catch{}
  let sourceUrl="",objectUrl="",busy=false,switching=false;
  const supportsSafeCacheWrites=typeof navigator.locks?.request==="function";
  const currentUrl=()=>{try{const value=sourceUrl||video.currentSrc||video.src;const url=new URL(value,location.href);return /^https:$/.test(url.protocol)||url.origin===location.origin?url.href:""}catch{return ""}};
  const announce=value=>{status.textContent=value};
  function notifyLibraryChange(reason){
    const update={type:"library-changed",cache:CACHE,reason};
    if(channel){try{channel.postMessage(update)}catch{}return}
    try{window.localStorage?.setItem(CHANGE_KEY,JSON.stringify({...update,version:++localChangeVersion,at:Date.now()}))}catch{}
  }
  function receiveLibraryChange(update){
    if(update?.type==="library-changed"&&update.cache===CACHE)void sync();
  }
  const formatBytes=bytes=>{let value=Math.max(0,Number(bytes)||0),unit=0;const units=["B","KB","MB","GB"];while(value>=1024&&unit<units.length-1){value/=1024;unit++}return value.toFixed(unit===0?0:1)+" "+units[unit]};
  const responseSize=response=>{const size=Number(response?.headers.get("x-storyspace-cached-bytes")||response?.headers.get("content-length"));return Number.isSafeInteger(size)&&size>0?size:0};
  async function withOfflineCacheLock(task){
    if(!supportsSafeCacheWrites)throw new Error("Update this browser to safely manage offline videos across tabs.");
    return navigator.locks.request(OFFLINE_CACHE_LOCK,{mode:"exclusive"},task);
  }
  async function cacheFor(url){const cache=await caches.open(CACHE);return{cache,response:await cache.match(url)}}
  async function readOfflineEntries(){
    const cache=await caches.open(CACHE),requests=await cache.keys();
    const entries=[];
    for(const request of requests){
      const response=await cache.match(request);if(!response)continue;
      entries.push({request,response,size:responseSize(response),savedAt:Math.max(0,Number(response.headers.get("x-storyspace-cached-at"))||0)});
    }
    entries.sort((a,b)=>b.savedAt-a.savedAt);
    return entries;
  }
  async function removeOfflineEntry(url){
    const removed=await withOfflineCacheLock(async()=>{
      const cache=await caches.open(CACHE);
      return cache.delete(url);
    });
    if(removed)notifyLibraryChange("removed");
    return removed;
  }
  async function refreshOfflineLibrary(){
    if(!libraryClear||!libraryStatus)return;
    try{
      const entries=await readOfflineEntries();
      const bytes=entries.reduce((sum,item)=>sum+item.size,0),knownSizes=entries.filter(item=>item.size>0).length;
      libraryClear.hidden=entries.length===0;
      libraryClear.disabled=busy||!supportsSafeCacheWrites||entries.length===0;
      if(libraryList){
        libraryList.replaceChildren();
        libraryList.hidden=entries.length===0;
        entries.forEach((entry,index)=>{
          const row=document.createElement("div");row.className="player-offline-entry";row.setAttribute("role","listitem");
          const info=document.createElement("span");info.className="player-offline-entry-info";
          const title=document.createElement("strong");title.textContent="Offline video "+(index+1);
          const details=document.createElement("small");details.textContent=entry.size?formatBytes(entry.size):"Size unavailable";
          info.append(title,details);
          const remove=document.createElement("button");remove.type="button";remove.className="secondary-button player-offline-entry-remove";remove.textContent="Remove";remove.setAttribute("aria-label","Remove offline video "+(index+1));remove.disabled=busy||!supportsSafeCacheWrites;
          remove.addEventListener("click",async()=>{
            if(busy||!supportsSafeCacheWrites)return;
            if(!window.confirm("Remove this saved offline video from this device? The original media on the server will not be deleted."))return;
            busy=true;
            try{
              const removed=await removeOfflineEntry(entry.request);
              announce(removed?"Offline video removed from this device.":"This offline video was already removed in another tab.");
            }catch(error){announce(error.message||"Could not remove this offline video.")}
            finally{busy=false;await sync()}
          });
          row.append(info,remove);libraryList.append(row);
        });
      }
      if(!entries.length)libraryStatus.textContent="No offline videos saved on this device.";
      else{
        const total=knownSizes===entries.length?formatBytes(bytes):formatBytes(bytes)+" known";
        libraryStatus.textContent=entries.length+" saved offline video"+(entries.length===1?"":"s")+" · "+total+" on this device"+(knownSizes===entries.length?".":" · some file sizes are unavailable.");
      }
    }catch{
      libraryClear.hidden=true;
      if(libraryList){libraryList.replaceChildren();libraryList.hidden=true}
      libraryStatus.textContent="Offline storage details are unavailable in this browser.";
    }
  }
  async function sync(){
    const url=currentUrl();
    button.disabled=busy||!url||!supportsSafeCacheWrites;
    if(busy){await refreshOfflineLibrary();return}
    if(!url){button.textContent="Save offline";announce("Offline copies require a secure media URL.");await refreshOfflineLibrary();return}
    try{
      const {response}=await cacheFor(url);
      button.textContent=response?"Remove offline copy":"Save for offline";
      announce(!supportsSafeCacheWrites?"Update this browser to safely manage offline videos across tabs.":response?"Saved on this device · available without a connection":"Save this video on this device for offline playback.");
    }catch{button.disabled=true;announce("Offline storage is unavailable in this browser.")}
    await refreshOfflineLibrary();
  }
  async function touchCached(url){
    return withOfflineCacheLock(async()=>{
      const {cache,response}=await cacheFor(url);if(!response)return null;
      const headers=new Headers(response.headers);headers.set("x-storyspace-cached-at",String(Date.now()));
      const size=responseSize(response);if(size)headers.set("x-storyspace-cached-bytes",String(size));
      await cache.put(url,new Response(response.clone().body,{status:response.status,statusText:response.statusText,headers}));
      notifyLibraryChange("updated");
      return response;
    });
  }
  async function evictForQuota(cache,requiredBytes,keepUrl){
    const estimate=await navigator.storage?.estimate?.().catch(()=>null);
    const quota=Number(estimate?.quota),usage=Number(estimate?.usage);
    const budget=Number.isFinite(quota)&&quota>0?Math.min(500*1024*1024,quota*.35):500*1024*1024;
    const entries=[];
    for(const request of await cache.keys()){
      if(request.url===keepUrl)continue;
      const response=await cache.match(request);if(!response)continue;
      const bytes=responseSize(response);
      const savedAt=Math.max(0,Number(response.headers.get("x-storyspace-cached-at"))||0);
      entries.push({request,bytes,savedAt});
    }
    let total=entries.reduce((sum,item)=>sum+item.bytes,0);
    entries.sort((a,b)=>a.savedAt-b.savedAt);
    let free=Number.isFinite(quota)&&quota>0&&Number.isFinite(usage)?quota-usage:Infinity;
    // Refuse a video that cannot fit by itself before evicting any existing offline copy.
    if(requiredBytes>budget)throw new Error("This video is larger than the offline storage budget for this device. Keep your saved videos and free space or choose a smaller file.");
    const reclaimForBudget=Math.max(0,total+requiredBytes-budget);
    const reclaimForQuota=Number.isFinite(free)?Math.max(0,requiredBytes*1.15-free):0;
    const requiredReclaim=Math.max(reclaimForBudget,reclaimForQuota);
    const reclaimable=entries.reduce((sum,item)=>sum+item.bytes,0);
    if(requiredReclaim>reclaimable)throw new Error("Device storage is full and existing offline videos cannot free enough space. Your saved videos were kept.");
    while(entries.length&&(total+requiredBytes>budget||free<requiredBytes*1.15)){
      const oldest=entries.shift();await cache.delete(oldest.request);total=Math.max(0,total-oldest.bytes);
      const next=await navigator.storage?.estimate?.().catch(()=>null);
      if(Number.isFinite(Number(next?.quota))&&Number.isFinite(Number(next?.usage)))free=Number(next.quota)-Number(next.usage);
    }
    if(total+requiredBytes>budget||free<requiredBytes*1.15)throw new Error("Device storage is full. Remove another offline video or free device space.");
  }
  async function saveOffline(){
    const url=currentUrl();if(!url)throw new Error("This media URL cannot be saved for offline playback.");
    const response=await fetch(url,{method:"GET",credentials:"omit",cache:"no-store"});
    if(!response.ok||response.status!==200||!["basic","cors"].includes(response.type))throw new Error("The media server did not provide a complete, cacheable video response.");
    const size=Number(response.headers.get("content-length"));
    if(!Number.isSafeInteger(size)||size<1||size>MAX_BYTES)throw new Error("Offline copies are limited to videos up to 250 MB with a known file size.");
    await withOfflineCacheLock(async()=>{
      const cache=await caches.open(CACHE);await evictForQuota(cache,size,url);
      const headers=new Headers(response.headers);headers.set("x-storyspace-cached-at",String(Date.now()));headers.set("x-storyspace-cached-bytes",String(size));
      const cachedResponse=new Response(response.clone().body,{status:response.status,statusText:response.statusText,headers});
      try{await cache.put(url,cachedResponse.clone())}catch(error){
        if(error?.name!=="QuotaExceededError")throw error;
        await evictForQuota(cache,size,url);await cache.put(url,cachedResponse.clone());
      }
    });
    sourceUrl=url;
    notifyLibraryChange("saved");
    announce("Offline copy saved · "+Math.round(size/1024/1024)+" MB");
  }
  async function switchToCached(){
    if(navigator.onLine||objectUrl)return;
    const url=currentUrl();if(!url)return;
    const {response}=await cacheFor(url);if(!response)return;
    try{await touchCached(url)}catch{/* Playback remains available when recency metadata cannot be updated. */}
    const blob=await response.blob();sourceUrl=url;objectUrl=URL.createObjectURL(blob);
    const position=Number(video.currentTime)||0,wasPlaying=!video.paused;
    switching=true;video.src=objectUrl;video.load();
    const restorePosition=()=>{if(!switching)return;switching=false;video.removeEventListener("loadedmetadata",restorePosition);video.removeEventListener("error",failRestore);clearTimeout(restoreTimer);if(Number.isFinite(position)&&position>=0&&Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Math.min(position,Math.max(0,video.duration-.1));if(wasPlaying)video.play().catch(()=>announce("Offline copy ready · press Play to continue"));};
    const failRestore=()=>{if(!switching)return;switching=false;video.removeEventListener("loadedmetadata",restorePosition);video.removeEventListener("error",failRestore);clearTimeout(restoreTimer);if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl="";}video.src=url;video.load();announce("Saved offline video could not be opened · try again");};
    const restoreTimer=setTimeout(failRestore,10000);
    video.addEventListener("loadedmetadata",restorePosition,{once:true});video.addEventListener("error",failRestore,{once:true});
    announce("Connection lost · opening saved offline copy…");
  }
  function restoreNetwork(){
    if(!objectUrl||!navigator.onLine||!sourceUrl)return;
    const url=sourceUrl,position=Number(video.currentTime)||0,wasPlaying=!video.paused,old=objectUrl;objectUrl="";
    switching=true;video.src=url;video.load();
    const restorePosition=()=>{if(!switching)return;switching=false;video.removeEventListener("loadedmetadata",restorePosition);video.removeEventListener("error",failRestore);clearTimeout(restoreTimer);if(Number.isFinite(position)&&position>=0&&Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Math.min(position,Math.max(0,video.duration-.1));if(wasPlaying)video.play().catch(()=>announce("Network stream ready · press Play to continue"));URL.revokeObjectURL(old);};
    const failRestore=()=>{if(!switching)return;switching=false;video.removeEventListener("loadedmetadata",restorePosition);video.removeEventListener("error",failRestore);clearTimeout(restoreTimer);video.src=old;video.load();objectUrl=old;announce("Network stream unavailable · continuing with saved offline copy");};
    const restoreTimer=setTimeout(failRestore,10000);
    video.addEventListener("loadedmetadata",restorePosition,{once:true});video.addEventListener("error",failRestore,{once:true});
    announce("Connection restored · reconnecting to network stream…");
  }
  button.addEventListener("click",async()=>{
    if(busy||!supportsSafeCacheWrites)return;
    busy=true;button.disabled=true;
    try{
      const url=currentUrl();if(!url)throw new Error("Select a supported video before saving it offline.");
      const {response}=await cacheFor(url);
      if(response){
        const removed=await removeOfflineEntry(url);
        announce(removed?"Offline copy removed from this device":"Offline copy was already removed in another tab.");
      }else await saveOffline();
    }
    catch(error){announce(error.message||"Could not update the offline copy.")}
    finally{busy=false;await sync()}
  });
  libraryClear?.addEventListener("click",async()=>{
    if(busy||!supportsSafeCacheWrites)return;
    try{
      const entries=await readOfflineEntries();if(!entries.length){await refreshOfflineLibrary();return}
      if(!window.confirm("Remove all "+entries.length+" saved offline videos from this device? The original media on the server will not be deleted."))return;
      busy=true;button.disabled=true;libraryClear.disabled=true;
      const removed=await withOfflineCacheLock(async()=>{
        const cache=await caches.open(CACHE);let count=0;
        for(const request of await cache.keys())if(await cache.delete(request))count++;
        return count;
      });
      if(removed)notifyLibraryChange("cleared");
      announce("Removed "+removed+" offline video"+(removed===1?"":"s")+" from this device.");
    }catch(error){announce(error.message||"Could not clear saved offline videos.")}
    finally{busy=false;await sync()}
  });
  video.addEventListener("play",()=>{if(!navigator.onLine)return;const url=currentUrl();if(url)touchCached(url).catch(()=>{})});
  video.addEventListener("loadedmetadata",()=>{if(!objectUrl)sourceUrl=video.currentSrc||video.src;sync()});
  video.addEventListener("emptied",()=>{if(switching)return;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=""}sync()});
  document.getElementById("playerClose")?.addEventListener("click",()=>{if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=""}sourceUrl="";switching=false;sync()});
  window.addEventListener("offline",()=>switchToCached().catch(error=>announce(error.message||"Offline recovery failed")));
  window.addEventListener("online",restoreNetwork);
  channel?.addEventListener("message",event=>receiveLibraryChange(event.data));
  window.addEventListener("storage",event=>{
    if(event.key!==CHANGE_KEY||!event.newValue)return;
    try{receiveLibraryChange(JSON.parse(event.newValue))}catch{}
  });
  window.addEventListener("focus",()=>{void sync()});
  sync();
  if(!navigator.onLine)switchToCached().catch(error=>announce(error.message||"Offline recovery failed"));
  window.StoryspaceOfflinePlayback=Object.freeze({sync,switchToCached,restoreNetwork});
})();
