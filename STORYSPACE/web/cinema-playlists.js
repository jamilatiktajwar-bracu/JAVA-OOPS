// StorySpace Cinema playlists (roadmap #15 follow-up), lazy-loaded by
// cinema.html on first use so the initial payload stays in budget.
// Own playlists from the engagement API: watch-later stays My List;
// every other playlist can be created, opened, pruned and deleted.
// Counts/visibility are the server's; nothing is invented.
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaPlaylists = api;
})(typeof window !== "undefined" ? window : globalThis, function createModule() {
  "use strict";
  function create(ctx) {
    const { $, esc, apiFetch, authToken, apiRoot, openAuth, openSheet,
      closeSheet, card, bindCards, setSyncNote, mergeItems } = ctx;
    const CinemaApi = window.StoryspaceCinemaApi;

    // Section markup + styles ship with the lazy module, not the
    // initial Cinema payload.
    const style = document.createElement("style");
    style.textContent = ".pl-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px 2px;border-top:1px solid var(--line);min-height:44px}.pl-row .pl-meta{flex:1;min-width:0}.pl-row b{display:block;overflow-wrap:anywhere}.pl-row span{color:var(--muted);font-size:13px}.pl-check{flex:0 0 28px;width:28px;height:28px;border:2px solid #666;border-radius:6px;display:grid;place-items:center;font-weight:900}.pl-check.on{background:#fff;color:#000;border-color:#fff}.pl-form{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.pl-form input{flex:1;min-width:180px;background:#000;border:1px solid #444;color:#fff;border-radius:6px;padding:12px 14px;font-size:16px}.pl-form select{background:#000;color:#fff;border:1px solid #444;border-radius:6px;padding:12px}.pl-form button{background:#fff;color:#000;font-weight:800;border-radius:6px;padding:12px 20px;min-height:44px}.pl-form button:disabled{opacity:.55}";
    document.head.appendChild(style);
    const section = $("#plSection");
    if (section) section.innerHTML = `
      <h1 style="margin-top:34px">Your Playlists</h1>
      <p class="lede" id="plLede">Synced with your account.</p>
      <div class="pl-form" id="plCreate">
        <input id="plName" maxlength="100" placeholder="New playlist name" aria-label="New playlist name">
        <select id="plVis" aria-label="Playlist visibility"><option value="PRIVATE">Private</option><option value="PUBLIC">Public</option></select>
        <button type="button" id="plCreateBtn">Create</button>
      </div>
      <div id="plList"></div>
      <div class="empty" id="plEmpty" hidden>No playlists yet. Create one, or tap Save on a creator upload.</div>`;

    let plSeq=0;
    async function loadPlaylists(){
      const seq=++plSeq,list=$("#plList"),lede=$("#plLede"),form=$("#plCreate"),empty=$("#plEmpty");
      if(!list)return;
      if(!authToken()||!apiRoot()){
        lede.textContent="Sign in to build playlists of creator uploads.";
        form.hidden=true;list.innerHTML="";empty.hidden=true;return;
      }
      form.hidden=false;
      try{
        const rows=CinemaApi.mapPlaylists(await apiFetch("/playlists/mine")).filter(r=>!r.watchLater);
        if(seq!==plSeq)return;
        lede.textContent="Synced with your account. Private playlists are visible only to you.";
        empty.hidden=rows.length>0;
        list.innerHTML=rows.map(r=>`<button type="button" class="pl-row" data-pl="${esc(r.id)}">
          <span class="pl-meta"><b>${esc(r.name)}</b><span>${r.itemCount} video${r.itemCount===1?"":"s"} · ${r.visibility==="PUBLIC"?"Public":"Private"}${r.description?" · "+esc(r.description):""}</span></span><span aria-hidden="true">›</span></button>`).join("");
        list.querySelectorAll("[data-pl]").forEach(b=>b.onclick=()=>openPlaylist(b.dataset.pl));
      }catch{
        if(seq!==plSeq)return;
        lede.textContent="Playlists could not be loaded right now — check your connection.";
        list.innerHTML="";empty.hidden=true;
      }
    }
    async function createPlaylist(name,visibility){
      const created=await apiFetch("/playlists",{method:"POST",
        body:JSON.stringify({name,description:"",visibility})});
      return CinemaApi.mapPlaylist(created);
    }
    async function openPlaylist(id,note){
      const box=$("#sheetBox");
      $("#sheet").setAttribute("aria-label","Playlist");
      $("#sheet").classList.add("on");document.body.style.overflow="hidden";
      box.innerHTML=`<div class="sheet-body" style="padding-top:26px">
        <button class="close" id="sheetClose" aria-label="Close playlist">✕</button>
        <div class="cnote">Loading playlist…</div></div>`;
      $("#sheetClose").onclick=closeSheet;$("#sheetClose")?.focus();
      let detail;
      try{detail=await apiFetch("/playlists/"+encodeURIComponent(id))}
      catch{box.querySelector(".cnote").textContent="This playlist could not be loaded right now.";return}
      const row=CinemaApi.mapPlaylist(detail?.playlist);
      if(!row){box.querySelector(".cnote").textContent="This playlist could not be found.";return}
      const items=CinemaApi.mapPlaylistItems(detail);
      if(items.length)mergeItems(items);
      box.innerHTML=`<button class="close" id="sheetClose" aria-label="Close playlist">✕</button>
       <div class="sheet-body" style="padding-top:26px">
         <h2 style="font-size:26px;font-weight:900;overflow-wrap:anywhere">${esc(row.name)}</h2>
         <div class="rowline">${items.length} video${items.length===1?"":"s"} · ${row.visibility==="PUBLIC"?"Public — anyone with the link can watch":"Private — only you"}</div>
         ${row.description?`<p>${esc(row.description)}</p>`:""}
         ${note?`<div class="cnote" role="status">${esc(note)}</div>`:""}
         ${items.length?`<div class="grid" style="margin-top:14px">${items.map(x=>`<div class="hw">${card(x)}<div class="hm"><span>${esc(x.q)}</span><button type="button" class="hr" data-plrm="${esc(x.serverId)}" aria-label="Remove ${esc(x.t)} from ${esc(row.name)}">Remove</button></div></div>`).join("")}</div>`
           :'<div class="cnote">No videos yet. Open a creator upload and tap Save to add it here.</div>'}
         <p style="margin-top:22px"><button type="button" class="hr" id="plDelete">Delete playlist</button></p>
       </div>`;
      $("#sheetClose").onclick=closeSheet;
      bindCards();
      box.querySelectorAll("[data-plrm]").forEach(b=>b.onclick=async()=>{
        b.disabled=true;
        try{
          await apiFetch("/playlists/"+encodeURIComponent(id)+"/items/"+encodeURIComponent(b.dataset.plrm),{method:"DELETE"});
          loadPlaylists();openPlaylist(id,"Removed from playlist.");
        }catch{b.disabled=false;openPlaylist(id,"Could not remove that video — try again.")}
      });
      $("#plDelete").onclick=async e=>{
        if(e.currentTarget.dataset.armed!=="1"){
          e.currentTarget.dataset.armed="1";e.currentTarget.textContent="Tap again to delete";
          return;
        }
        e.currentTarget.disabled=true;
        try{
          await apiFetch("/playlists/"+encodeURIComponent(id),{method:"DELETE"});
          closeSheet();loadPlaylists();setSyncNote("Playlist deleted.");
        }catch{e.currentTarget.disabled=false;e.currentTarget.textContent="Delete failed — try again"}
      };
    }
    async function openPlaylistPicker(c){
      const box=$("#sheetBox");
      $("#sheet").setAttribute("aria-label","Save to playlist");
      box.innerHTML=`<div class="sheet-body" style="padding-top:26px">
        <button class="close" id="sheetClose" aria-label="Close save picker">✕</button>
        <button type="button" class="chan-link" id="pickerBack">← Back to title</button>
        <h2 style="font-size:24px;font-weight:900;margin:14px 0 4px">Save to playlist</h2>
        <div class="cnote">Loading your playlists…</div></div>`;
      $("#sheetClose").onclick=closeSheet;
      $("#pickerBack").onclick=()=>openSheet(c.id);
      let rows;
      try{
        rows=CinemaApi.mapPlaylists(await apiFetch("/playlists/mine")).filter(r=>!r.watchLater);
        const details=await Promise.all(rows.map(r=>
          apiFetch("/playlists/"+encodeURIComponent(r.id)).catch(()=>null)));
        rows=rows.map((r,i)=>({...r,contains:CinemaApi.playlistContains(details[i],c.serverId)}));
      }catch{
        const note=box.querySelector(".cnote");
        if(note)note.textContent="Your playlists could not be loaded right now — check your connection.";
        return;
      }
      const render=note=>{
        box.innerHTML=`<div class="sheet-body" style="padding-top:26px">
          <button class="close" id="sheetClose" aria-label="Close save picker">✕</button>
          <button type="button" class="chan-link" id="pickerBack">← Back to title</button>
          <h2 style="font-size:24px;font-weight:900;margin:14px 0 4px">Save to playlist</h2>
          <div class="rowline">${esc(c.t)}</div>
          ${note?`<div class="cnote" role="status">${esc(note)}</div>`:""}
          ${rows.length?rows.map(r=>`<button type="button" class="pl-row" data-pick="${esc(r.id)}" aria-pressed="${r.contains}">
            <span class="pl-check ${r.contains?"on":""}" aria-hidden="true">${r.contains?"✓":""}</span>
            <span class="pl-meta"><b>${esc(r.name)}</b><span>${r.itemCount} video${r.itemCount===1?"":"s"} · ${r.visibility==="PUBLIC"?"Public":"Private"}</span></span></button>`).join("")
            :'<div class="cnote">No playlists yet — create your first one below.</div>'}
          <div class="pl-form">
            <input id="pickName" maxlength="100" placeholder="New playlist name" aria-label="New playlist name">
            <select id="pickVis" aria-label="Playlist visibility"><option value="PRIVATE">Private</option><option value="PUBLIC">Public</option></select>
            <button type="button" id="pickCreate">Create &amp; save</button>
          </div></div>`;
        $("#sheetClose").onclick=closeSheet;
        $("#pickerBack").onclick=()=>openSheet(c.id);
        box.querySelectorAll("[data-pick]").forEach(b=>b.onclick=async()=>{
          const row=rows.find(r=>r.id===b.dataset.pick);if(!row)return;
          b.disabled=true;
          try{
            if(row.contains)
              await apiFetch("/playlists/"+encodeURIComponent(row.id)+"/items/"+encodeURIComponent(c.serverId),{method:"DELETE"});
            else
              await apiFetch("/playlists/"+encodeURIComponent(row.id)+"/items",{method:"POST",body:JSON.stringify({videoId:c.serverId})});
            row.contains=!row.contains;
            row.itemCount=Math.max(0,row.itemCount+(row.contains?1:-1));
            render(row.contains?"Saved to "+row.name+".":"Removed from "+row.name+".");
          }catch{render("Could not update "+row.name+" — try again.")}
        });
        $("#pickCreate").onclick=async()=>{
          const name=$("#pickName").value.trim();
          if(!name){render("Give the playlist a name first.");return}
          const btn=$("#pickCreate");btn.disabled=true;
          try{
            const created=await createPlaylist(name,$("#pickVis").value);
            if(!created)throw new Error("create-failed");
            await apiFetch("/playlists/"+encodeURIComponent(created.id)+"/items",
              {method:"POST",body:JSON.stringify({videoId:c.serverId})});
            rows=[{...created,itemCount:1,contains:true},...rows];
            render("Saved to "+created.name+".");
          }catch{render("Could not create that playlist — try again.")}
        };
      };
      render("");
    }

    const createBtn = $("#plCreateBtn");
    if (createBtn) createBtn.onclick = async () => {
      const name = $("#plName").value.trim();
      if (!name) { $("#plLede").textContent = "Give the playlist a name first."; return; }
      if (!authToken()) { openAuth("login"); return; }
      createBtn.disabled = true;
      try {
        const created = await createPlaylist(name, $("#plVis").value);
        $("#plName").value = ""; await loadPlaylists();
        if (created) $("#plLede").textContent =
          "Created " + created.name + ". Tap it to open, or Save a creator upload into it.";
      } catch { $("#plLede").textContent = "Could not create that playlist — try again."; }
      createBtn.disabled = false;
    };
    return Object.freeze({ loadPlaylists, openPlaylist, openPlaylistPicker });
  }
  return Object.freeze({ create });
});
