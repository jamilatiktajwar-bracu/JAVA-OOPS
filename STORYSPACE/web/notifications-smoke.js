"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

class FakeElement{
  constructor(id=""){this.id=id;this.hidden=false;this.disabled=false;this.textContent="";this.className="";this.dataset={};this.children=[];this.attributes={};this.listeners={};}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=[...nodes]}
  setAttribute(name,value){this.attributes[name]=String(value)}
  addEventListener(name,handler){this.listeners[name]=handler}
}
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));

(async()=>{
  const ids=["activityPanel","serverNotificationList","serverNotificationSection","serverNotificationBadge","activityButton","notificationsMarkAll","serverNotificationStatus"];
  const elements=new Map(ids.map(id=>[id,new FakeElement(id)]));
  const documentListeners={};
  const document={getElementById:id=>elements.get(id)||null,createElement:tag=>new FakeElement(tag),addEventListener:(name,handler)=>{documentListeners[name]=handler}};
  let inbox={unreadCount:2,items:[
    {id:"notice-1",type:"NEW_FOLLOWER",title:"New follower",message:"A member followed your profile.",read:false,createdAt:"2026-11-30T05:00:00Z"},
    {id:"notice-2",type:"REVIEW_APPROVED",title:"Review approved",message:"Your review is now public.",read:false,createdAt:"2026-11-30T05:01:00Z"}
  ]};
  const calls=[];
  const api=async(route,options={})=>{
    calls.push([route,options.method||"GET"]);
    if(route==="/notifications"&&(!options.method||options.method==="GET"))return inbox;
    if(route==="/notifications/notice-1/read"){
      inbox.items[0].read=true;inbox.unreadCount=1;return inbox.items[0];
    }
    if(route==="/notifications/read-all"){
      const count=inbox.unreadCount;inbox.items.forEach(item=>item.read=true);inbox.unreadCount=0;return {markedRead:count};
    }
    throw new Error("Unexpected API request: "+route);
  };
  let account={id:"member-1"};
  const window={StoryspaceCommunityBridge:{account:()=>account,api},setTimeout};
  const source=fs.readFileSync(path.join(__dirname,"notifications.js"),"utf8");
  vm.runInNewContext(source,{window,document,Date,encodeURIComponent,Promise,Number,String,Math});
  await flush();
  const badge=elements.get("serverNotificationBadge"),list=elements.get("serverNotificationList");
  assert.equal(badge.hidden,false,"unread count badge should appear after inbox load");
  assert.equal(badge.textContent,"2","badge should show the unread notification count");
  assert.equal(list.children.length,2,"inbox should render each account notification");
  const unread=list.children.find(item=>item.className.includes("unread"));
  assert.ok(unread,"unread notification should have a distinct style");
  await unread.listeners.click();
  await flush();
  assert.equal(badge.textContent,"1","marking one notification read should update the badge");
  await elements.get("notificationsMarkAll").listeners.click();
  await flush();
  assert.equal(badge.hidden,true,"mark-all-read should hide the zero-count badge");
  assert.ok(calls.some(([route])=>route==="/notifications/read-all"),"mark-all-read should call the API");
  account=null;
  documentListeners["storyspace:account-updated"]({detail:{signedIn:false}});
  assert.equal(elements.get("serverNotificationSection").hidden,true,"sign-out should hide the private inbox");
  assert.equal(badge.hidden,true,"sign-out should clear the private unread badge");
  process.stdout.write("Storyspace notification UI smoke tests passed: rendering, unread count, individual read, mark all read and sign-out privacy.\\n");
})().catch(error=>{console.error(error);process.exitCode=1});
