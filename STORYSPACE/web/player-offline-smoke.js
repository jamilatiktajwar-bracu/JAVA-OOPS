"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

class FakeElement {
  constructor(id="") {
    this.id=id;this.listeners={};this.children=[];this.attributes={};
    this.hidden=false;this.disabled=false;this.textContent="";this.className="";
    this.src="";this.currentSrc="";this.currentTime=0;this.duration=100;this.paused=true;
  }
  addEventListener(type,listener){(this.listeners[type]??=[]).push(listener)}
  removeEventListener(type,listener){this.listeners[type]=(this.listeners[type]||[]).filter(item=>item!==listener)}
  setAttribute(name,value){this.attributes[name]=String(value)}
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=[...children]}
  load(){}
  play(){this.paused=false;return Promise.resolve()}
  async trigger(type){
    for(const listener of [...(this.listeners[type]||[])])await listener({type,target:this});
  }
}

class MockResponse {
  constructor(body,{status=200,statusText="OK",headers={},type="basic"}={}) {
    this.body=body;this.status=status;this.statusText=statusText;this.headers=new Headers(headers);
    this.type=type;this.ok=status>=200&&status<300;
  }
  clone(){return new MockResponse(this.body,{status:this.status,statusText:this.statusText,headers:this.headers,type:this.type})}
  async blob(){return new Blob([this.body])}
}

class OfflineCacheMock {
  constructor(){this.entries=new Map()}
  key(request){return typeof request==="string"?request:request.url}
  async match(request){const value=this.entries.get(this.key(request));return value?value.clone():undefined}
  async put(request,response){this.entries.set(this.key(request),response.clone())}
  async delete(request){return this.entries.delete(this.key(request))}
  async keys(){return [...this.entries.keys()].map(url=>({url}))}
}

async function createHarness({locks=true,cache:sharedCache=null,channelHub=null}={}) {
  const elements=new Map();
  for(const id of ["previewVideo","playerOfflineToggle","playerOfflineStatus","playerOfflineClearAll","playerOfflineLibraryStatus","playerOfflineLibrary","playerClose"])elements.set(id,new FakeElement(id));
  const document={
    getElementById:id=>elements.get(id)||null,
    createElement:tag=>new FakeElement(tag)
  };
  const cache=sharedCache||new OfflineCacheMock(),caches={open:async()=>cache};
  const MockBroadcastChannel=channelHub?class{
    constructor(name){this.name=name;this.listeners=[];if(!channelHub.has(name))channelHub.set(name,new Set());channelHub.get(name).add(this)}
    addEventListener(type,listener){if(type==="message")this.listeners.push(listener)}
    postMessage(data){for(const peer of channelHub.get(this.name)||[])if(peer!==this)queueMicrotask(()=>peer.listeners.forEach(listener=>listener({data})))}
    close(){channelHub.get(this.name)?.delete(this)}
  }:undefined;
  let lockCalls=0,activeLocks=0,maxActiveLocks=0,lockTail=Promise.resolve(),fetchCalls=0,confirmResult=true;
  let storageEstimate={quota:1024*1024*1024,usage:0};
  const navigator={onLine:true,storage:{estimate:async()=>({...storageEstimate})}};
  if(locks)navigator.locks={request:async(name,options,callback)=>{
    lockCalls++;
    const previous=lockTail;
    let release;
    lockTail=new Promise(resolve=>{release=resolve});
    await previous;
    activeLocks++;maxActiveLocks=Math.max(maxActiveLocks,activeLocks);
    try{return await callback({name,mode:options.mode})}
    finally{activeLocks--;release()}
  }};
  const window={caches,addEventListener(){},confirm:()=>confirmResult};
  const video=elements.get("previewVideo");
  video.src="https://media.example.test/film-one.mp4?access=private-token";
  video.currentSrc=video.src;
  const context={
    document,window,navigator,caches,BroadcastChannel:MockBroadcastChannel,queueMicrotask,location:{href:"https://storyspace.example.test/"},
    URL,Headers,Blob,Response:MockResponse,console,setTimeout,clearTimeout,
    fetch:async()=>{
      fetchCalls++;
      const body="sample-video-bytes";
      return new MockResponse(body,{headers:{"content-length":String(Buffer.byteLength(body)),"content-type":"video/mp4"}});
    }
  };
  const source=fs.readFileSync(path.join(__dirname,"player-offline.js"),"utf8");
  vm.runInNewContext(source,context,{filename:"player-offline.js"});
  await window.StoryspaceOfflinePlayback.sync();
  return {
    app:window.StoryspaceOfflinePlayback,elements,cache,video,
    get lockCalls(){return lockCalls},get maxActiveLocks(){return maxActiveLocks},
    get fetchCalls(){return fetchCalls},
    setConfirm(value){confirmResult=value},
    setStorageEstimate(value){storageEstimate={...value}},
    setEntryAge(url,timestamp){
      const response=cache.entries.get(url);if(!response)throw new Error("Cannot date a missing cache entry");
      const headers=new Headers(response.headers);headers.set("x-storyspace-cached-at",String(timestamp));
      cache.entries.set(url,new MockResponse(response.body,{status:response.status,statusText:response.statusText,headers,type:response.type}));
    }
  };
}

(async()=>{
  // A restored connection must not reload an actively playing, healthy video.
  const resilienceSource=fs.readFileSync(path.join(__dirname,"player-resilience.js"),"utf8");
  assert.match(resilienceSource,/online[\s\S]*?active\(\)\s*&&\s*\(stalledAt>0\|\|video\.error\)\s*&&\s*video\.readyState<3/,"online recovery must only restart a stalled or errored video");
  assert.doesNotMatch(resilienceSource,/online[\s\S]*?if\(active\(\)\)\{recover\(/,"online event must not interrupt healthy playback");

  const h=await createHarness();
  const button=h.elements.get("playerOfflineToggle");
  const clear=h.elements.get("playerOfflineClearAll");
  const library=h.elements.get("playerOfflineLibrary");
  const summary=h.elements.get("playerOfflineLibraryStatus");

  assert.equal(button.disabled,false,"supported browser should permit offline management");
  assert.equal(library.hidden,true,"empty offline library should be hidden");
  await button.trigger("click");
  assert.equal(h.cache.entries.size,1,"save action should persist the complete video response");
  assert.match(summary.textContent,/1 saved offline video/);
  assert.equal(library.children.length,1,"saved video should appear in the accessible library");
  assert.equal(library.children[0].children[0].children[0].textContent,"Offline video 1");
  assert.equal(library.children[0].children[0].children[0].textContent.includes("media.example"),false);
  assert.equal(library.children[0].children[0].children[0].textContent.includes("private-token"),false);

  const removeOne=library.children[0].children[1];
  assert.equal(removeOne.attributes["aria-label"],"Remove offline video 1");
  await removeOne.trigger("click");
  assert.equal(h.cache.entries.size,0,"individual remove should delete only the selected cached video");

  h.video.src="https://media.example.test/film-two.mp4?token=secret-two";
  h.video.currentSrc=h.video.src;
  await h.video.trigger("loadedmetadata");
  await button.trigger("click");
  h.video.src="https://media.example.test/film-three.mp4?token=secret-three";
  h.video.currentSrc=h.video.src;
  await h.video.trigger("loadedmetadata");
  await button.trigger("click");
  assert.equal(h.cache.entries.size,2,"separate media URLs should create separate offline entries");
  assert.equal(library.children.length,2,"offline library should list each saved video");
  assert.doesNotMatch(summary.textContent,/secret-two|secret-three|media\.example/,"offline library summary must not reveal media URLs or query parameters");

  h.setConfirm(false);
  await clear.trigger("click");
  assert.equal(h.cache.entries.size,2,"cancelling clear-all must preserve offline videos");
  h.setConfirm(true);
  await clear.trigger("click");
  assert.equal(h.cache.entries.size,0,"confirmed clear-all should remove every local cached video");
  assert.match(summary.textContent,/No offline videos saved/);
  assert.equal(h.fetchCalls,3,"remove and clear actions must not send requests to the media server");
  assert.ok(h.lockCalls>=5,"all cache mutations should use the cross-tab lock");
  assert.equal(h.maxActiveLocks,1,"offline cache mutations must never overlap inside the test lock");

  // Least-recently-used eviction removes only the oldest entry when one item is enough.
  h.video.src="https://media.example.test/oldest.mp4";h.video.currentSrc=h.video.src;
  await h.video.trigger("loadedmetadata");await button.trigger("click");
  h.video.src="https://media.example.test/recent.mp4";h.video.currentSrc=h.video.src;
  await h.video.trigger("loadedmetadata");await button.trigger("click");
  const [oldestUrl,recentUrl]=[...h.cache.entries.keys()];
  h.setEntryAge(oldestUrl,1);h.setEntryAge(recentUrl,Date.now());
  h.setStorageEstimate({quota:120,usage:36});
  h.video.src="https://media.example.test/newest.mp4";h.video.currentSrc=h.video.src;
  await h.video.trigger("loadedmetadata");await button.trigger("click");
  assert.equal(h.cache.entries.size,2,"quota recovery should keep the new video and the recent offline copy");
  assert.equal(h.cache.entries.has(oldestUrl),false,"quota recovery should evict the least-recently-used copy first");
  assert.equal(h.cache.entries.has(recentUrl),true,"quota recovery should preserve the more recently used copy");

  // A video larger than the per-origin budget must not evict any existing copy.
  const retainedBeforeOversize=[...h.cache.entries.keys()];
  h.setStorageEstimate({quota:30,usage:0});
  h.video.src="https://media.example.test/too-large-for-budget.mp4";h.video.currentSrc=h.video.src;
  await h.video.trigger("loadedmetadata");await button.trigger("click");
  assert.equal(h.cache.entries.size,retainedBeforeOversize.length,"an oversized offline save must preserve every existing copy");
  for(const url of retainedBeforeOversize)assert.equal(h.cache.entries.has(url),true,"failed oversized save must not remove a retained offline copy");


  // Offline library changes in one tab should refresh the other open tab.
  const channelHub=new Map(),sharedCache=new OfflineCacheMock();
  const tabA=await createHarness({cache:sharedCache,channelHub});
  const tabB=await createHarness({cache:sharedCache,channelHub});
  const flushChannelTasks=async()=>{for(let i=0;i<4;i++)await new Promise(resolve=>setTimeout(resolve,0))};
  await tabA.elements.get("playerOfflineToggle").trigger("click");
  await flushChannelTasks();
  assert.equal(tabB.elements.get("playerOfflineLibrary").children.length,1,"saving in one tab should refresh the other tab's offline library");
  assert.equal(tabB.elements.get("playerOfflineToggle").textContent,"Remove offline copy","the other tab's current-video action should reflect the newly saved copy");
  await tabB.elements.get("playerOfflineLibrary").children[0].children[1].trigger("click");
  await flushChannelTasks();
  assert.equal(tabA.elements.get("playerOfflineLibrary").children.length,0,"removing in one tab should clear the other tab's stale library entry");
  assert.equal(tabA.elements.get("playerOfflineToggle").textContent,"Save for offline","the other tab's action should return to the save state");

  const legacy=await createHarness({locks:false});
  assert.equal(legacy.elements.get("playerOfflineToggle").disabled,true,"unsafe browsers should not be allowed to mutate offline storage");
  assert.match(legacy.elements.get("playerOfflineStatus").textContent,/Update this browser/);
  await legacy.elements.get("playerOfflineToggle").trigger("click");
  assert.equal(legacy.cache.entries.size,0,"unsupported browsers must fail closed for offline cache writes");

  process.stdout.write("Storyspace offline player runtime tests passed: save, list, private URL redaction, per-item remove, cancel-safe clear-all, exclusive locks, LRU eviction, oversize preservation, live cross-tab library refresh and unsupported-browser handling.\n");
})().catch(error=>{console.error(error);process.exitCode=1});
