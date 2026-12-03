(function attach(root,factory){
"use strict";
const api=factory();
if(typeof module==="object"&&module.exports)module.exports=api;
if(root&&root.document){
  const start=()=>api.mount(root);
  if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
}
})(typeof window!=="undefined"?window:null,function createOfflineStatus(){
"use strict";
const CONNECTION_LABELS=Object.freeze({wifi:"Wi-Fi",cellular:"Mobile data",ethernet:"Ethernet",none:"No network"});
function networkSummary(info={}){
  const type=String(info.connectionType||info.type||"").toLowerCase();
  const effective=String(info.effectiveType||"").toLowerCase();
  const dataSaver=info.saveData===true;
  const limited=["slow-2g","2g","3g"].includes(effective);
  const parts=[];
  if(CONNECTION_LABELS[type])parts.push(CONNECTION_LABELS[type]);
  if(["slow-2g","2g","3g","4g"].includes(effective))parts.push(effective.toUpperCase());
  if(dataSaver)parts.push("Data Saver");
  const hints=[];
  if(limited)hints.push("Limited connection detected; lower video quality may help.");
  if(dataSaver)hints.push("Data Saver is enabled; large media downloads may use more data.");
  return{label:parts.join(" · "),hint:hints.join(" "),limited,dataSaver};
}
function model(online,pending,signedIn,lastSuccess=0,failed=false,network={},backend={configured:true,available:null,message:""}){
  const count=Math.max(0,Number(pending)||0),summary=networkSummary(network);
  const configured=backend?.configured!==false,available=backend?.available===true?true:backend?.available===false?false:null;
  const serviceUnavailable=!configured||backend?.available===false;
  const visible=!online||count>0||serviceUnavailable;
  let title=online?"Connection restored":"Offline mode",message="";
  if(!online)message="Local browsing and your private journal remain available.";
  else if(!configured){title="Live service not configured";message=String(backend?.message||"Connect a deployed StorySpace API to enable cloud accounts and cross-device sync.");}
  else if(backend?.available===false){title="Cloud service unavailable";message=String(backend?.message||"StorySpace could not reach its live backend. Local browsing remains available.");}
  if(count)message+=(message?" · ":"")+count+" account library update"+(count===1?"":"s")+" waiting to sync.";
  if(online&&count&&summary.hint)message+=(message?" · ":"")+summary.hint;
  const healthRetry=!!online&&configured&&backend?.available===false;
  const syncRetry=!!online&&!!signedIn&&count>0;
  return{visible,title,message,retryVisible:healthRetry||syncRetry,retryDisabled:!online||!(healthRetry||syncRetry),lastSuccessAt:Math.max(0,Number(lastSuccess)||0),failed:!!failed,networkLabel:summary.label,limitedConnection:summary.limited,dataSaver:summary.dataSaver,backendConfigured:configured,backendAvailable:available};
}
function mount(win){
  const doc=win?.document,host=doc?.getElementById("ssNetworkStatus");
  if(!doc||!host||host.dataset.mounted==="true")return false;
  host.dataset.mounted="true";
  const $=id=>doc.getElementById(id);
  const title=$("ssNetworkTitle"),message=$("ssNetworkMessage"),syncMeta=$("ssNetworkSyncMeta"),networkMeta=$("ssNetworkConnectionMeta"),button=$("ssNetworkRetry");
  let busy=false,failed=false,nativeOnline=null,nativeNetwork={},retryTimer=null;
  let backend={configured:bridgeValue(win.StoryspaceBackendBridge,"configured",false)===true,available:bridgeValue(win.StoryspaceBackendBridge,"available",null),message:String(bridgeValue(win.StoryspaceBackendBridge,"message","")||"")};
  function bridgeValue(bridge,key,fallback){
    try{return typeof bridge?.[key]==="function"?bridge[key]():fallback;}
    catch{return fallback;}
  }
  const connection=win.navigator.connection||win.navigator.mozConnection||win.navigator.webkitConnection;
  function online(){return nativeOnline===null?win.navigator.onLine!==false:nativeOnline}
  function networkInfo(){
    return{...connection,...nativeNetwork,
      connectionType:nativeNetwork.connectionType||connection?.type,
      effectiveType:nativeNetwork.effectiveType||connection?.effectiveType,
      saveData:typeof nativeNetwork.saveData==="boolean"?nativeNetwork.saveData:connection?.saveData===true};
  }
  function render(){
    const bridge=win.StoryspaceSyncBridge,signed=bridgeValue(bridge,"isSignedIn",false)===true;
    const pending=Math.max(0,Number(bridgeValue(bridge,"pending",0))||0);
    const lastSuccess=Math.max(0,Number(bridgeValue(bridge,"lastSuccess",0))||0);
    const isOnline=online(),current=model(isOnline,pending,signed,lastSuccess,failed,networkInfo(),backend);
    host.hidden=!current.visible;
    title.textContent=current.title;
    message.textContent=current.message;
    syncMeta.textContent=current.lastSuccessAt?"Last successful account sync · "+new Date(current.lastSuccessAt).toLocaleString():signed?"No successful account sync recorded on this device yet.":"Account sync becomes available after sign-in.";
    if(current.failed)syncMeta.textContent+=" · Latest attempt failed; changes remain local.";
    networkMeta.textContent=current.networkLabel;
    networkMeta.hidden=!current.networkLabel;
    button.hidden=!current.retryVisible;
    button.textContent=backend.available===false?"Retry connection":"Retry sync";
    button.disabled=current.retryDisabled||busy;
    host.dataset.offline=String(!isOnline);
    host.dataset.backendConfigured=String(current.backendConfigured);
    host.dataset.backendAvailable=String(current.backendAvailable);
    host.dataset.pending=String(pending);
    host.dataset.failed=String(current.failed);
    host.dataset.limited=String(current.limitedConnection);
    host.dataset.dataSaver=String(current.dataSaver);
  }
  async function retry(){
    const bridge=win.StoryspaceSyncBridge,backendBridge=win.StoryspaceBackendBridge;
    const signed=bridgeValue(bridge,"isSignedIn",false)===true,pending=Math.max(0,Number(bridgeValue(bridge,"pending",0))||0);
    const needsHealthCheck=backend.configured&&backend.available===false,needsSync=signed&&pending>0;
    if(busy||!online()||(!needsHealthCheck&&!needsSync))return;
    busy=true;button.textContent=needsHealthCheck?"Checking service…":"Syncing…";button.disabled=true;
    try{
      if(needsHealthCheck){
        if(typeof backendBridge?.check!=="function")throw new Error("The StorySpace service check is unavailable.");
        await backendBridge.check();
      }
      if(needsSync){
        if(typeof bridge?.sync!=="function")throw new Error("Account sync is unavailable.");
        failed=(await bridge.sync())===false;
      }else failed=false;
    }
    catch{failed=true;}
    finally{busy=false;render();}
  }
  function clearRetry(){
    if(retryTimer!==null){win.clearTimeout(retryTimer);retryTimer=null;}
  }
  function scheduleRetry(){
    if(retryTimer!==null||!online())return;
    retryTimer=win.setTimeout(()=>{retryTimer=null;void retry();},700);
  }
  function handleReconnect(){
    render();
    const bridge=win.StoryspaceSyncBridge;
    if(online()&&Number(bridgeValue(bridge,"pending",0))>0&&bridgeValue(bridge,"isSignedIn",false)===true)scheduleRetry();
    else clearRetry();
  }
  button.addEventListener("click",retry);
  win.addEventListener("online",()=>{nativeOnline=null;handleReconnect();});
  win.addEventListener("offline",()=>{nativeOnline=null;clearRetry();render();});
  win.addEventListener("storyspace:network",event=>{
    const detail=event.detail||{};
    if(typeof detail.connected==="boolean")nativeOnline=detail.connected;
    nativeNetwork=detail;
    if(!online())clearRetry();
    handleReconnect();
  });
  connection?.addEventListener?.("change",render);
  win.addEventListener("storyspace:backend-status",event=>{const detail=event.detail||{};backend={configured:detail.configured!==false,available:detail.available===true,message:String(detail.message||"")};render();});
  win.addEventListener("storage",render);
  doc.addEventListener("storyspace:library-sync-state",event=>{
    if(event.detail?.success===true)failed=false;
    else if(event.detail?.success===false)failed=true;
    render();
  });
  doc.addEventListener("storyspace:profile-updated",render);
  doc.addEventListener("visibilitychange",render);
  render();
  win.StoryspaceOfflineStatus=Object.freeze({refresh:render,model,networkSummary,pending:()=>Math.max(0,Number(bridgeValue(win.StoryspaceSyncBridge,"pending",0))||0),lastSuccess:()=>Math.max(0,Number(bridgeValue(win.StoryspaceSyncBridge,"lastSuccess",0))||0),isOnline:online});
  return true;
}
return Object.freeze({model,networkSummary,mount});
});