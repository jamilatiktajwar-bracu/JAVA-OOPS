/* Account-scoped community notifications inside the activity panel. */
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const bridge=()=>window.StoryspaceCommunityBridge;
  const call=(path,options)=>bridge().api(path,options||{});
  const panel=$("activityPanel");
  const list=$("serverNotificationList");
  const section=$("serverNotificationSection");
  const badge=$("serverNotificationBadge");
  let request=0;

  function el(tag,text,className){
    const node=document.createElement(tag);
    if(text!==undefined&&text!==null)node.textContent=String(text);
    if(className)node.className=className;
    return node;
  }
  function signedIn(){return !!bridge()?.account?.()}
  function setBadge(count){
    const value=Math.max(0,Number(count)||0);
    badge.hidden=value===0;
    badge.textContent=value>99?"99+":String(value);
    badge.setAttribute("aria-label",value+" unread notification"+(value===1?"":"s"));
    $("activityButton")?.setAttribute("aria-label",value?"Notifications, "+value+" unread":"Notifications and recent activity");
  }
  function dateLabel(value){
    const date=value?new Date(value):null;
    return date&&!Number.isNaN(date.getTime())?date.toLocaleString():"Recently";
  }
  function status(message,error=false){
    const host=$("serverNotificationStatus");
    if(!host)return;
    host.textContent=message;
    host.dataset.state=error?"error":"";
  }
  async function refresh(){
    const current=++request;
    if(!signedIn()){
      section.hidden=true;list.replaceChildren();setBadge(0);return;
    }
    section.hidden=false;
    status("Loading account notifications…");
    try{
      const inbox=await call("/notifications");
      if(current!==request)return;
      const items=Array.isArray(inbox?.items)?inbox.items:[];
      setBadge(inbox?.unreadCount);
      list.replaceChildren();
      if(!items.length){
        list.append(el("p","No community notifications yet.","activity-empty"));
      }else{
        items.forEach(item=>{
          const button=el("button",undefined,"server-notification-item"+(item.read?"":" unread"));
          button.type="button";
          button.setAttribute("aria-label",(item.read?"Read: ":"Unread: ")+String(item.title||"Notification")+". "+String(item.message||""));
          const title=el("b",item.title||"Storyspace update");
          const message=el("span",item.message||"");
          const meta=el("small",(item.read?"Read":"Unread")+" · "+dateLabel(item.createdAt));
          button.append(title,message,meta);
          if(!item.read){
            button.addEventListener("click",async()=>{
              button.disabled=true;
              try{await call("/notifications/"+encodeURIComponent(String(item.id))+"/read",{method:"POST"});await refresh()}
              catch(error){button.disabled=false;status(error.message||"Could not mark notification as read.",true)}
            });
          }
          list.append(button);
        });
      }
      status(items.length?"Latest account activity.":"You're all caught up.");
    }catch(error){
      if(current!==request)return;
      list.replaceChildren(el("p","Account notifications are temporarily unavailable.","activity-empty"));
      status(error.message||"Could not load notifications.",true);
    }
  }
  $("notificationsMarkAll")?.addEventListener("click",async()=>{
    const button=$("notificationsMarkAll");
    if(!signedIn())return;
    button.disabled=true;
    try{await call("/notifications/read-all",{method:"POST"});await refresh()}
    catch(error){status(error.message||"Could not mark notifications as read.",true)}
    finally{button.disabled=false}
  });
  $("activityButton")?.addEventListener("click",()=>{
    window.setTimeout(()=>{if(panel&&!panel.hidden)refresh()},0);
  });
  document.addEventListener("storyspace:account-updated",event=>{
    if(event.detail?.signedIn)refresh();
    else{request++;section.hidden=true;list.replaceChildren();setBadge(0)}
  });
  if(signedIn())refresh();
})();
