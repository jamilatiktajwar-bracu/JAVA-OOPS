/* Creator Console community review moderation queue. */
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const bridge=()=>window.StoryspaceCommunityBridge;
  const call=(path,options)=>bridge().api(path,options||{});
  function el(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(className)e.className=className;return e}
  async function refresh(){
    if(!bridge()?.account()||bridge().account().role!=="ADMIN")return;
    $("ssAdminReviewStatus").textContent="Loading pending reviews…";
    try{
      const [reviews,reports,metrics,audit]=await Promise.all([call("/admin/reviews"),call("/admin/reports"),call("/admin/metrics"),call("/admin/moderation/events")]);
      render(Array.isArray(reviews)?reviews:[]);
      renderReports(Array.isArray(reports)?reports:[]);
      renderAudit(Array.isArray(audit)?audit:[]);
      $("ssAdminReviewStatus").textContent=(reviews?.length||0)+" pending review"+(reviews?.length===1?"":"s")+" awaiting moderation.";
      $("adminStats").replaceChildren();
      Object.entries(metrics||{}).forEach(([key,value])=>{
        const stat=el("div",undefined,"admin-stat");
        stat.append(el("small",key.toUpperCase()),el("b",value));
        $("adminStats").append(stat);
      });
    }catch(error){$("ssAdminReviewStatus").textContent=error.message||"Review queue unavailable."}
  }
  function render(reviews){
    const host=$("ssAdminReviewList");host.replaceChildren();
    if(!reviews.length){host.append(el("p","The moderation queue is clear."));return}
    reviews.forEach(review=>{
      const card=el("article",undefined,"ss-admin-review-item");
      card.append(el("strong",review.titleName+" · "+review.rating+"/5"));
      card.append(el("small","By "+review.authorName+" · "+(review.createdAt?new Date(review.createdAt).toLocaleString():"Recently submitted")));
      card.append(el("p",review.body));
      const actions=el("div",undefined,"ss-admin-review-actions");
      const approve=el("button","Approve","approve"),reject=el("button","Reject","reject");
      approve.type=reject.type="button";
      async function moderate(status,button){
        approve.disabled=reject.disabled=true;button.textContent=status==="APPROVED"?"Approving…":"Rejecting…";
        try{await call("/admin/reviews/"+encodeURIComponent(review.id),{method:"PATCH",body:{status}});card.remove();$("ssAdminReviewStatus").textContent="Review "+status.toLowerCase()+".";await refresh()}
        catch(error){$("ssAdminReviewStatus").textContent=error.message||"Moderation failed.";approve.disabled=reject.disabled=false;approve.textContent="Approve";reject.textContent="Reject"}
      }
      approve.addEventListener("click",()=>moderate("APPROVED",approve));
      reject.addEventListener("click",()=>moderate("REJECTED",reject));
      actions.append(approve,reject);card.append(actions);host.append(card);
    });
  }
  function renderReports(reports){
    const host=$("ssAdminReportList");
    if(!host)return;
    host.replaceChildren();
    $("ssAdminReportStatus").textContent=reports.length+" open report"+(reports.length===1?"":"s")+" awaiting review.";
    if(!reports.length){host.append(el("p","No open community reports."));return}
    reports.forEach(report=>{
      const card=el("article",undefined,"ss-admin-review-item ss-admin-report-item");
      card.append(el("strong",report.titleName+" · Review by "+report.reviewAuthor));
      card.append(el("small","Reported "+(report.createdAt?new Date(report.createdAt).toLocaleString():"recently")));
      card.append(el("p","Reason: "+report.reason));
      card.append(el("blockquote",report.reviewBody));
      const actions=el("div",undefined,"ss-admin-review-actions");
      const dismiss=el("button","Dismiss","dismiss"),remove=el("button","Remove from public feed","reject");
      dismiss.type=remove.type="button";
      async function resolve(status,button){
        dismiss.disabled=remove.disabled=true;
        button.textContent=status==="ACTIONED"?"Removing…":"Dismissing…";
        try{
          await call("/admin/reports/"+encodeURIComponent(report.id),{method:"PATCH",body:{status}});
          $("ssAdminReportStatus").textContent=status==="ACTIONED"?"Report actioned; review removed from public feed.":"Report dismissed.";
          await refresh();
        }catch(error){
          $("ssAdminReportStatus").textContent=error.message||"Could not resolve report.";
          dismiss.disabled=remove.disabled=false;dismiss.textContent="Dismiss";remove.textContent="Remove from public feed";
        }
      }
      dismiss.addEventListener("click",()=>resolve("DISMISSED",dismiss));
      remove.addEventListener("click",()=>resolve("ACTIONED",remove));
      actions.append(dismiss,remove);card.append(actions);host.append(card);
    });
  }
  function renderAudit(events){
    const host=$("ssAdminAuditList");
    if(!host)return;
    host.replaceChildren();
    $("ssAdminAuditStatus").textContent=events.length+" recent moderation event"+(events.length===1?"":"s")+".";
    if(!events.length){host.append(el("p","No moderation actions recorded yet."));return}
    events.forEach(event=>{
      const card=el("article",undefined,"ss-admin-review-item ss-admin-audit-item");
      const target=String(event.targetType||"ITEM").replaceAll("_"," ");
      card.append(el("strong",event.action+" · "+target));
      card.append(el("small",(event.moderatorName||"Moderator")+" · "+(event.createdAt?new Date(event.createdAt).toLocaleString():"Recently")));
      card.append(el("p",(event.previousStatus||"—")+" → "+event.newStatus+" · "+event.targetId));
      if(event.note)card.append(el("small","Note: "+event.note));
      host.append(card);
    });
  }
  $("ssAdminAuditRefresh")?.addEventListener("click",refresh);
  $("ssAdminReportRefresh")?.addEventListener("click",refresh);
  $("ssAdminReviewRefresh")?.addEventListener("click",refresh);
  window.StoryspaceCreatorDashboard={refresh};
})();