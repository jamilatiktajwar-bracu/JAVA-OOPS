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
      const [reviews,metrics]=await Promise.all([call("/admin/reviews"),call("/admin/metrics")]);
      render(Array.isArray(reviews)?reviews:[]);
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
  $("ssAdminReviewRefresh")?.addEventListener("click",refresh);
  window.StoryspaceCreatorDashboard={refresh};
})();