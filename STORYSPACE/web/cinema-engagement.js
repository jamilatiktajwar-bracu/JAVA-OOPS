// StorySpace Cinema engagement (likes/dislikes, comments and one-level
// reply threads on creator uploads), lazy-loaded by cinema.html when a
// creator-upload detail sheet opens so the initial payload stays in
// budget. Counts are the server's measured numbers, never invented;
// hidden comments/replies never render (mapComment drops them).
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaEngagement = api;
})(typeof window !== "undefined" ? window : globalThis, function createModule() {
  "use strict";
  function create(ctx) {
    const { $, $$, esc, apiFetch, apiRoot, authToken, account, openAuth } = ctx;
    const CinemaApi = window.StoryspaceCinemaApi;

    // Likes/dislikes + comments for creator uploads, from the public
    // engagement summary/comment list; reacting and commenting need sign-in.
    // Counts are the server's measured numbers — never invented locally.
    let sheetEngageToken=0;
    async function loadEngagement(c){
      const token=++sheetEngageToken;
      const host=()=>$("#engage");
      const base="/videos/"+encodeURIComponent(c.serverId);
      if(!apiRoot()){
        if(host())host().innerHTML='<h2>Comments</h2><div class="cnote">Connect the StorySpace API to see likes and comments for creator uploads.</div>';
        return;
      }
      let summary,page;
      try{
        [summary,page]=await Promise.all([
          apiFetch(base+"/engagement"),
          apiFetch(base+"/comments?page=0&size=20"),
        ]);
      }catch{
        if(token===sheetEngageToken&&host())host().innerHTML='<h2>Comments</h2><div class="cnote">Likes and comments could not be loaded right now — check your connection and reopen this title.</div>';
        return;
      }
      if(token!==sheetEngageToken||!host())return;
      let state=CinemaApi.mapEngagementSummary(summary)||{likeCount:0,dislikeCount:0,commentCount:0,myReaction:null};
      let comments=(page.items||[]).map(d=>CinemaApi.mapComment(d,account()?.id)).filter(Boolean);
      let pageNo=page.page||0;const totalPages=page.totalPages||1;
      // Reply threads: loaded replies per top-level comment, which threads
      // are open, and which comment the inline reply form targets.
      const repliesByParent=new Map(),openThreads=new Set(),replyPages=new Map();
      let replyingTo=null;
      const render=note=>{
        if(token!==sheetEngageToken||!host())return;
        const signed=Boolean(authToken());
        const commentHtml=(cm,isReply)=>{
          const parentId=isReply?cm.parentId:cm.id;
          const replies=isReply?null:repliesByParent.get(cm.id);
          const open=!isReply&&openThreads.has(cm.id);
          return `
           <div class="comment"><div class="cava" aria-hidden="true">${esc(cm.authorName.slice(0,1).toUpperCase())}</div>
            <div class="cbody">${cm.pinned?'<div class="cmeta">📌 Pinned by creator</div>':""}<div class="cmeta"><b>${esc(cm.authorName)}</b> · ${esc(CinemaApi.commentTimeLabel(cm.createdAt))}</div>
            <p>${esc(cm.body)}</p>
            <div class="cact">
              ${signed?`<button type="button" data-reply-to="${parentId}">Reply</button>`:""}
              ${!isReply&&cm.replyCount>0?`<button type="button" data-toggle-replies="${cm.id}" aria-expanded="${open}">${open?"Hide replies":`View ${cm.replyCount} ${cm.replyCount===1?"reply":"replies"}`}</button>`:""}
              ${signed&&!isReply&&state.canModerate?`<button type="button" data-pin-comment="${cm.id}" aria-pressed="${cm.pinned}">${cm.pinned?"Unpin":"Pin"}</button>`:""}
              ${signed?(cm.mine
                ?`<button type="button" data-del-comment="${cm.id}" data-parent="${isReply?parentId:""}">Delete</button>`
                :`<button type="button" data-report-comment="${cm.id}">Report</button>`):""}
            </div>
            ${!isReply&&replyingTo===cm.id?`<div class="cform reply-form"><textarea id="replyText" rows="2" maxlength="1000" aria-label="Add a reply" placeholder="Add a reply…"></textarea>
              <button type="button" class="cancel-reply" data-cancel-reply>Cancel</button>
              <button type="button" data-post-reply="${cm.id}">Reply</button></div>`:""}
            ${open?`<div class="replies">${replies===undefined?'<div class="cnote">Loading replies…</div>'
              :replies.length?replies.map(r=>commentHtml(r,true)).join("")
              :'<div class="cnote">No replies yet.</div>'}
              ${(replyPages.get(cm.id)?.page??0)+1<(replyPages.get(cm.id)?.totalPages??1)
                ?`<button type="button" class="cmore" data-more-replies="${cm.id}">Load more replies</button>`:""}</div>`:""}
            </div></div>`;
        };
        host().innerHTML=`
         <h2>Comments · ${state.commentCount}</h2>
         <div class="react-row">
           <button type="button" id="likeBtn" aria-pressed="${state.myReaction==="LIKE"}" aria-label="Like this video">👍 ${state.likeCount}</button>
           <button type="button" id="dislikeBtn" aria-pressed="${state.myReaction==="DISLIKE"}" aria-label="Dislike this video">👎 ${state.dislikeCount}</button>
         </div>
         ${signed?`<div class="cform"><textarea id="commentText" rows="2" maxlength="1000" aria-label="Add a comment" placeholder="Add a comment…"></textarea>
           <button type="button" id="commentPost">Post</button></div>`
           :'<div class="cnote">Sign in to like and comment. <button type="button" class="cmore" id="engageSignIn">Sign In</button></div>'}
         ${note?`<div class="cnote" role="status">${esc(note)}</div>`:""}
         <div id="commentList">${comments.length?comments.map(cm=>commentHtml(cm,false)).join(""):'<div class="cnote">No comments yet — be the first.</div>'}</div>
         ${pageNo+1<totalPages?'<button type="button" class="cmore" id="commentsMore">Load more comments</button>':""}`;
        const react=async tapped=>{
          if(!authToken()){openAuth("login");return}
          const action=CinemaApi.reactionAction(state.myReaction,tapped);
          if(!action)return;
          $("#likeBtn").disabled=$("#dislikeBtn").disabled=true;
          try{
            const updated=await apiFetch(base+"/reaction",{method:action.method,
              ...(action.reaction?{body:JSON.stringify({reaction:action.reaction})}:{})});
            state=CinemaApi.mapEngagementSummary(updated)||state;render();
          }catch(e){render(e.status===401?"Your session expired — sign in again to react.":"Could not save your reaction — try again.")}
        };
        $("#likeBtn").onclick=()=>react("LIKE");
        $("#dislikeBtn").onclick=()=>react("DISLIKE");
        const signIn=$("#engageSignIn");if(signIn)signIn.onclick=()=>openAuth("login");
        const post=$("#commentPost");
        if(post)post.onclick=async()=>{
          const body=CinemaApi.validateCommentBody($("#commentText").value);
          if(!body){render("Write a comment first (up to 1000 characters).");return}
          post.disabled=true;
          try{
            const created=CinemaApi.mapComment(await apiFetch(base+"/comments",
              {method:"POST",body:JSON.stringify({body})}),account()?.id);
            if(created)comments=[...comments.filter(cm=>cm.pinned),created,...comments.filter(cm=>!cm.pinned)];
            state={...state,commentCount:state.commentCount+1};render("Comment posted.");
          }catch(e){render(e.status===401?"Your session expired — sign in again to comment.":"Could not post your comment — try again.")}
        };
        $$("[data-del-comment]").forEach(btn=>btn.onclick=async()=>{
          btn.disabled=true;
          const parentId=btn.dataset.parent||"";
          try{
            await apiFetch(base+"/comments/"+encodeURIComponent(btn.dataset.delComment),{method:"DELETE"});
            if(parentId){
              repliesByParent.set(parentId,(repliesByParent.get(parentId)||[])
                .filter(r=>r.id!==btn.dataset.delComment));
              const parent=comments.find(cm=>cm.id===parentId);
              if(parent)parent.replyCount=Math.max(0,parent.replyCount-1);
              state={...state,commentCount:Math.max(0,state.commentCount-1)};
              render("Reply deleted.");
            }else{
              const gone=comments.find(cm=>cm.id===btn.dataset.delComment);
              comments=comments.filter(cm=>cm.id!==btn.dataset.delComment);
              repliesByParent.delete(btn.dataset.delComment);
              openThreads.delete(btn.dataset.delComment);
              if(replyingTo===btn.dataset.delComment)replyingTo=null;
              state={...state,commentCount:Math.max(0,
                state.commentCount-1-(gone?gone.replyCount:0))};
              render("Comment deleted.");
            }
          }catch{render("Could not delete that comment — try again.")}
        });
        // Reply threads: toggle loads replies (oldest first), Reply opens the
        // inline form under the top-level comment (replies stay one level).
        $$("[data-toggle-replies]").forEach(btn=>btn.onclick=async()=>{
          const id=btn.dataset.toggleReplies;
          if(openThreads.has(id)){openThreads.delete(id);render();return}
          openThreads.add(id);render();
          if(repliesByParent.has(id))return;
          try{
            const data=await apiFetch(base+"/comments/"+encodeURIComponent(id)+"/replies?page=0&size=50");
            repliesByParent.set(id,(data.items||[])
              .map(d=>CinemaApi.mapComment(d,account()?.id)).filter(Boolean));
            replyPages.set(id,{page:data.page||0,totalPages:data.totalPages||1});
            render();
          }catch{openThreads.delete(id);render("Could not load replies — try again.")}
        });
        $$("[data-more-replies]").forEach(btn=>btn.onclick=async()=>{
          const id=btn.dataset.moreReplies;btn.disabled=true;
          try{
            const nextPage=(replyPages.get(id)?.page||0)+1;
            const data=await apiFetch(base+"/comments/"+encodeURIComponent(id)
              +"/replies?page="+nextPage+"&size=50");
            const seen=new Set((repliesByParent.get(id)||[]).map(r=>r.id));
            repliesByParent.set(id,[...(repliesByParent.get(id)||[]),
              ...(data.items||[]).map(d=>CinemaApi.mapComment(d,account()?.id))
                .filter(r=>r&&!seen.has(r.id))]);
            replyPages.set(id,{page:data.page??nextPage,totalPages:data.totalPages||1});
            render();
          }catch{render("Could not load more replies — try again.")}
        });
        $$("[data-reply-to]").forEach(btn=>btn.onclick=()=>{
          if(!authToken()){openAuth("login");return}
          replyingTo=btn.dataset.replyTo;render();
          $("#replyText")?.focus();
        });
        $$("[data-cancel-reply]").forEach(btn=>btn.onclick=()=>{replyingTo=null;render()});
        $$("[data-post-reply]").forEach(btn=>btn.onclick=async()=>{
          const parentId=btn.dataset.postReply;
          const body=CinemaApi.validateCommentBody($("#replyText")?.value);
          if(!body){render("Write a reply first (up to 1000 characters).");return}
          btn.disabled=true;
          try{
            const created=CinemaApi.mapComment(await apiFetch(base+"/comments",
              {method:"POST",body:JSON.stringify({body,parentId})}),account()?.id);
            const parent=comments.find(cm=>cm.id===parentId);
            const wasEmpty=parent&&parent.replyCount===0;
            if(parent)parent.replyCount+=1;
            if(created&&repliesByParent.has(parentId))
              repliesByParent.set(parentId,[...repliesByParent.get(parentId),created]);
            else if(created&&wasEmpty)repliesByParent.set(parentId,[created]);
            openThreads.add(parentId);replyingTo=null;
            state={...state,commentCount:state.commentCount+1};render("Reply posted.");
            if(!repliesByParent.has(parentId)){
              // Thread was never loaded: fetch it so the new reply shows in context.
              try{
                const data=await apiFetch(base+"/comments/"+encodeURIComponent(parentId)+"/replies?page=0&size=50");
                repliesByParent.set(parentId,(data.items||[])
                  .map(d=>CinemaApi.mapComment(d,account()?.id)).filter(Boolean));
                replyPages.set(parentId,{page:data.page||0,totalPages:data.totalPages||1});
                render();
              }catch{/* reply is posted; thread loads on next toggle */}
            }
          }catch(e){render(e.status===401?"Your session expired — sign in again to reply.":"Could not post your reply — try again.")}
        });
        $$("[data-pin-comment]").forEach(btn=>btn.onclick=async()=>{
          const id=btn.dataset.pinComment;
          const target=comments.find(cm=>cm.id===id);
          if(!target)return;
          btn.disabled=true;
          try{
            const updated=CinemaApi.mapComment(await apiFetch(
              base+"/comments/"+encodeURIComponent(id)+"/pin",
              {method:"PUT",body:JSON.stringify({pinned:!target.pinned})}),
              account()?.id);
            if(updated){
              // One pinned comment per video; pinned sorts first.
              comments.forEach(cm=>{cm.pinned=cm.id===id?updated.pinned:false});
              comments=[...comments.filter(cm=>cm.pinned),
                ...comments.filter(cm=>!cm.pinned)];
            }
            render(updated&&updated.pinned?"Comment pinned.":"Comment unpinned.");
          }catch(e){render(e.status===401?"Your session expired — sign in again."
            :"Could not pin that comment — try again.")}
        });
        $$("[data-report-comment]").forEach(btn=>btn.onclick=async()=>{
          btn.disabled=true;
          try{
            await apiFetch(base+"/comments/"+encodeURIComponent(btn.dataset.reportComment)+"/report",
              {method:"POST",body:JSON.stringify({reason:"Reported from Cinema"})});
            btn.textContent="Reported ✓";
          }catch{btn.disabled=false;render("Could not report that comment — try again.")}
        });
        const more=$("#commentsMore");
        if(more)more.onclick=async()=>{
          more.disabled=true;
          try{
            const next=await apiFetch(base+"/comments?page="+(pageNo+1)+"&size=20");
            pageNo=next.page??pageNo+1;
            const seen=new Set(comments.map(cm=>cm.id));
            comments=[...comments,...(next.items||[]).map(d=>CinemaApi.mapComment(d,account()?.id))
              .filter(cm=>cm&&!seen.has(cm.id))];
            render();
          }catch{render("Could not load more comments — try again.")}
        };
      };
      render();
    }

    return { loadEngagement };
  }
  return { create };
});
