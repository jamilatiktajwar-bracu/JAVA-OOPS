/* Personal 1–5 star ratings and local-only review notes. */
(() => {
  "use strict";
  const byId=id=>document.getElementById(id);
  let draftRating=null,saving=false,currentProfile=null;

  function bridge(){return window.StoryspaceRatingBridge||null}
  function currentTitle(){return bridge()?.selected?.()||null}
  function currentFeedback(){const title=currentTitle();return title?bridge()?.get?.(title)||{rating:null,note:""}:{rating:null,note:""}}
  function setStatus(message,state=""){
    const status=byId("ssRatingStatus");if(!status)return;
    status.textContent=message;
    if(state)status.dataset.state=state;else delete status.dataset.state;
  }
  function paintStars(){
    const group=byId("ssRatingStars"),value=byId("ssRatingValue");
    if(!group)return;
    const buttons=[...group.querySelectorAll("[data-rating-value]")];
    buttons.forEach(button=>{
      const score=Number(button.dataset.ratingValue),selected=draftRating!==null&&score<=draftRating;
      button.setAttribute("aria-checked",String(draftRating===score));
      button.classList.toggle("is-preview",selected);
    });
    if(value)value.textContent=draftRating===null?"Not rated":draftRating+" / 5";
  }
  function refresh(){
    const title=currentTitle(),feedback=currentFeedback();
    if(!title)return;
    draftRating=Number.isInteger(feedback.rating)?feedback.rating:null;
    const note=byId("ssPrivateReview");
    if(note)note.value=String(feedback.note||"");
    const count=byId("ssReviewCount");
    if(count)count.textContent=(note?.value.length||0)+" / 800";
    setStatus(feedback.pending?"Rating saved locally · waiting for My Universe/account sync.":"Choose a star rating or add a private note.");
    paintStars();
    currentProfile=bridge()?.profile?.()||null;
  }
  function chooseRating(value,focus=false){
    const n=Number(value);if(!Number.isInteger(n)||n<1||n>5)return;
    draftRating=n;paintStars();setStatus("Selected "+n+" out of 5 stars · save to keep your rating.");
    if(focus)byId("ssRatingStars")?.querySelector('[data-rating-value="'+n+'"]')?.focus();
  }
  const stars=byId("ssRatingStars");
  stars?.addEventListener("click",event=>{
    const button=event.target.closest("[data-rating-value]");if(button)chooseRating(button.dataset.ratingValue);
  });
  stars?.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
    const buttons=[...stars.querySelectorAll("[data-rating-value]")],current=buttons.indexOf(document.activeElement);
    if(current<0)return;
    event.preventDefault();
    const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:(current+(event.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
    chooseRating(buttons[next].dataset.ratingValue,true);
  });
  byId("ssPrivateReview")?.addEventListener("input",event=>{
    const count=byId("ssReviewCount");if(count)count.textContent=event.currentTarget.value.length+" / 800";
  });
  byId("ssFeedbackSave")?.addEventListener("click",async()=>{
    const title=currentTitle(),api=bridge(),button=byId("ssFeedbackSave"),note=byId("ssPrivateReview")?.value||"";
    if(!title||!api?.save){setStatus("Open a story before saving feedback.","error");return}
    if(saving)return;
    saving=true;button.disabled=true;button.textContent="Saving…";
    try{
      const changes={note};
      if(draftRating!==null)changes.rating=draftRating;
      const result=await api.save(title,changes);
      if(result.synced)setStatus("Rating synced to your account · your note stays private on this profile.","success");
      else if(result.needsLibrary)setStatus("Saved on this device. Add this title to My Universe to sync its rating.","warning");
      else if(result.pending)setStatus("Saved locally. Your rating will retry when the account and title are available.","warning");
      else setStatus("Saved to this profile on this device · your note is private.","success");
      const latest=api.get(title);draftRating=Number.isInteger(latest.rating)?latest.rating:null;paintStars();
    }catch(error){setStatus(error?.message||"Could not save this feedback.","error")}
    finally{saving=false;button.disabled=false;button.textContent="Save rating & note"}
  });
  document.addEventListener("storyspace:details-opened",()=>{refresh()});
  document.addEventListener("storyspace:profile-updated",()=>{refresh()});
  document.addEventListener("storyspace:personal-feedback-updated",()=>{
    if(currentProfile!==(bridge()?.profile?.()||null)){refresh();return}
    if(currentTitle())refresh();
  });
  document.addEventListener("storyspace:catalog-updated",refresh);
  refresh();
})();