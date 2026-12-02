/* Social discovery, public-title sharing, and approved community reviews. */
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  let activeReviewTitle=null,reviewRequest=0,reviewTimer=0,libraryCache=[],tasteMatchRequest=0;
  let profileResults=[],communityMode="all",ownProfile=null,followingStories=[],followingShelfLoaded=false,followingShelfRequest=0;
  const bridge=()=>window.StoryspaceCommunityBridge;
  const call=(path,options)=>bridge().api(path,options||{});
  const profileId=profile=>String(profile?.id||"");
  function savedDirectoryKey(){return "storyspace.community.savedProfiles.v1."+String(bridge()?.account()?.id||"guest").replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,80)}
  function savedDirectoryIds(){try{return window.StoryspaceSocialDiscoveryTools.normalizeSaved(JSON.parse(localStorage.getItem(savedDirectoryKey())||"[]"))}catch{return[]}}
  function setSavedDirectoryIds(ids){try{localStorage.setItem(savedDirectoryKey(),JSON.stringify(window.StoryspaceSocialDiscoveryTools.normalizeSaved(ids)));return true}catch{return false}}
  function renderDirectory(){const utility=window.StoryspaceSocialDiscoveryTools;if(!utility)return;const rows=utility.selectProfiles(profileResults,{savedIds:savedDirectoryIds(),mode:communityMode,sort:$("ssCommunitySort")?.value||"popular",accountId:bridge()?.account()?.id});renderProfiles(rows,true);document.querySelectorAll("[data-community-mode]").forEach(button=>{const active=button.dataset.communityMode===communityMode;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active));});}

  function status(id,message,state=""){const el=$(id);if(!el)return;el.textContent=message;if(state)el.dataset.state=state;else delete el.dataset.state}
  function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined&&text!==null)el.textContent=String(text);if(className)el.className=className;return el}
  function signedIn(){return !!bridge()?.account?.()}
  const profileSummaryCache=window.StoryspacePerformance?.memoize(
    profile=>[profileId(profile),profile?.displayName,profile?.bio,profile?.followerCount,profile?.followingCount,Array.isArray(profile?.publicTitles)?profile.publicTitles.length:profile?.titleCount,profile?.memberDays,profile?.following].join("|"),
    profile=>window.StoryspaceSocialDiscoveryTools.profileSummary(profile),160
  );
  function summarizeProfile(profile){return profileSummaryCache?profileSummaryCache(profile):window.StoryspaceSocialDiscoveryTools.profileSummary(profile)}
  async function openCommunity(){
    const dialog=$("ssCommunityDialog");if(!dialog)return;
    if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
    await Promise.all([loadOwnProfile(),searchProfiles("")]);
  }
  $("ssCommunityOpen")?.addEventListener("click",()=>{ $("profileMenu")?.classList.remove("open");openCommunity() });
  $("ssCommunityClose")?.addEventListener("click",()=>$("ssCommunityDialog")?.close?.());
  $("ssCommunityDialog")?.addEventListener("click",event=>{if(event.target===$("ssCommunityDialog"))$("ssCommunityDialog").close?.()});

  async function loadOwnProfile(){
    const canEdit=signedIn();
    $("ssCommunitySaveProfile").disabled=!canEdit;$("ssCommunityPublicToggle").disabled=!canEdit;$("ssCommunityBio").disabled=!canEdit;
    $("ssCommunityLibrarySearch").disabled=!canEdit;$("ssCommunityLibraryFilter").disabled=!canEdit;
    if(!canEdit){
      ownProfile=null;$("ssCommunityPublicToggle").checked=false;$("ssCommunityBio").value="";libraryCache=[];
      status("ssCommunityOwnStatus","Sign in to enable a public profile and share titles.");
      renderLibrarySharing();return;
    }
    try{
      const [profile,library]=await Promise.all([call("/social/profile"),call("/library")]);
      ownProfile=profile;$("ssCommunityPublicToggle").checked=!!profile.publicProfile;$("ssCommunityBio").value=String(profile.bio||"");
      libraryCache=Array.isArray(library)?library:[];
      status("ssCommunityOwnStatus",profile.publicProfile?"Your profile is public. Choose which saved titles to show.":"Your profile is private.");
      renderLibrarySharing();
    }catch(error){status("ssCommunityOwnStatus",error.message||"Could not load your profile.","error")}
  }
  function renderLibrarySharing(){
    const host=$("ssCommunityLibrary");host.replaceChildren();const enabled=$("ssCommunityPublicToggle").checked;
    const query=$("ssCommunityLibrarySearch").value.trim().toLocaleLowerCase(),mode=$("ssCommunityLibraryFilter").value;
    const shared=libraryCache.filter(item=>!!item.publicVisible),visible=libraryCache.filter(item=>{const title=item?.title||{},match=!query||String(title.name||"").toLocaleLowerCase().includes(query)||String((title.genres||[]).join(" ")).toLocaleLowerCase().includes(query);return match&&(mode==="all"||(mode==="shared"&&!!item.publicVisible)||(mode==="private"&&!item.publicVisible));});
    $("ssCommunityShareCount").textContent=shared.length+" shared · "+libraryCache.length+" saved";
    const preview=$("ssCommunityProfilePreview");preview.replaceChildren();
    const hero=node("div",undefined,"ss-community-owner-preview-card");hero.append(node("span",String(ownProfile?.displayName||bridge()?.account?.()?.displayName||"S").slice(0,1).toUpperCase(),"ss-community-avatar"),node("strong",ownProfile?.displayName||bridge()?.account?.()?.displayName||"Your profile"));
    hero.append(node("small",enabled?(shared.length+" public title"+(shared.length===1?"":"s")):"Private · only you can see this profile"));
    if(ownProfile?.bio||$("ssCommunityBio").value.trim())hero.append(node("p", $("ssCommunityBio").value.trim()||ownProfile?.bio||""));
    const selected=node("div",undefined,"ss-community-owner-preview-titles");
    if(enabled&&shared.length)shared.slice(0,5).forEach(item=>selected.append(node("span",item.title?.name||"Story")));
    else selected.append(node("span",enabled?"Choose saved titles to build your public shelf.":"Your public shelf is hidden while this profile is private."));
    hero.append(selected);preview.append(hero);
    if(!libraryCache.length){host.append(node("p","No saved backend catalog titles yet."));return}
    if(!visible.length){host.append(node("p","No saved titles match this search and visibility filter."));return}
    visible.forEach(item=>{
      const title=item?.title||{},label=node("label",undefined,"ss-community-library-item");
      const toggle=document.createElement("input");toggle.type="checkbox";toggle.checked=!!item.publicVisible;toggle.disabled=!enabled||!signedIn();
      toggle.setAttribute("aria-label","Show "+String(title.name||"this title")+" on public profile");
      toggle.addEventListener("change",async()=>{
        toggle.disabled=true;
        try{
          const updated=await call("/library/"+encodeURIComponent(String(title.id))+"/visibility",{method:"PATCH",body:{publicVisible:toggle.checked}});
          item.publicVisible=!!updated.publicVisible;status("ssCommunityOwnStatus",toggle.checked?"Title added to your public profile.":"Title removed from your public profile.","success");
        }catch(error){toggle.checked=!!item.publicVisible;status("ssCommunityOwnStatus",error.message||"Could not update title visibility.","error")}
        finally{toggle.disabled=!$("ssCommunityPublicToggle").checked||!signedIn();renderLibrarySharing();}
      });
      label.append(toggle,node("span",title.name||"Untitled story"));host.append(label);
    });
  }
  $("ssCommunityPublicToggle")?.addEventListener("change",renderLibrarySharing);
  $("ssCommunityLibrarySearch")?.addEventListener("input",renderLibrarySharing);
  $("ssCommunityLibraryFilter")?.addEventListener("change",renderLibrarySharing);
  $("ssCommunitySaveProfile")?.addEventListener("click",async()=>{
    if(!signedIn()){status("ssCommunityOwnStatus","Sign in to manage your public profile.","error");return}
    const button=$("ssCommunitySaveProfile");button.disabled=true;
    try{
      const result=await call("/social/profile",{method:"PUT",body:{publicProfile:$("ssCommunityPublicToggle").checked,bio:$("ssCommunityBio").value}});
      ownProfile=result;status("ssCommunityOwnStatus",result.publicProfile?"Public profile enabled. Your checked titles are visible.":"Profile set to private.","success");
      renderLibrarySharing();
    }catch(error){status("ssCommunityOwnStatus",error.message||"Could not save profile.","error")}
    finally{button.disabled=false}
  });

  async function searchProfiles(query){
    status("ssCommunitySearchStatus","Searching public profiles…");
    try{const results=await call("/social/profiles?q="+encodeURIComponent(query||""));profileResults=Array.isArray(results)?results:[];communityMode="all";renderDirectory();status("ssCommunitySearchStatus",(results?.length||0)+" public profile"+(results?.length===1?"":"s")+" found.")}
    catch(error){status("ssCommunitySearchStatus",error.message||"Community directory is unavailable.","error");$("ssCommunityProfileList").replaceChildren()}
  }
  function safeImageUrl(value){try{const url=new URL(String(value||""),window.location.href);return url.protocol==="https:"||url.protocol==="http:"?url.href:""}catch{return""}}
  function renderProfiles(profiles,alreadyFiltered=false){
    if(!alreadyFiltered)profileResults=Array.isArray(profiles)?profiles:[];
    const host=$("ssCommunityProfileList");host.replaceChildren();
    if(!profiles.length){host.append(node("p",communityMode==="saved"?"No saved creators in these results yet. Save a public profile to keep it here.":communityMode==="following"?"No followed profiles in these results. Use Following feed to refresh your list.":"No public profiles found yet."));return}
    const profileFragment=document.createDocumentFragment();
    profiles.forEach(profile=>{
      const summary=summarizeProfile(profile),card=node("article",undefined,"ss-community-profile-card"),head=node("div",undefined,"ss-community-profile-card-head");
      card.append(node("span","PUBLIC CREATOR","ss-community-profile-kicker"));
      const avatar=node("span",summary.displayName.slice(0,1).toUpperCase(),"ss-community-avatar");avatar.setAttribute("aria-hidden","true");
      const names=node("div");names.append(node("strong",summary.displayName),node("small",summary.followerCount+" followers · "+summary.followingCount+" following"));
      head.append(avatar,names);
      const bio=node("p",summary.bio||"A Storyspace explorer.");
      const stats=node("div",undefined,"ss-community-profile-stats");
      stats.append(node("span",summary.titleCount+" shared stories"),node("span",summary.joinedAt?"Member since "+new Date(summary.joinedAt).toLocaleDateString(undefined,{month:"short",year:"numeric"}):"Storyspace member"));
      const actions=node("div",undefined,"ss-community-profile-actions");
      const view=node("button","View profile");view.type="button";view.setAttribute("aria-expanded","false");view.addEventListener("click",()=>viewProfile(profileId(profile),card,view));
      actions.append(view);
      if(profileId(profile)!==String(bridge()?.account()?.id||"")){
        const isSaved=savedDirectoryIds().includes(profileId(profile)),bookmark=node("button",isSaved?"Saved":"Save profile",isSaved?"is-saved":"");
        bookmark.type="button";bookmark.setAttribute("aria-pressed",String(isSaved));
        bookmark.addEventListener("click",()=>{const next=window.StoryspaceSocialDiscoveryTools.toggleSaved(savedDirectoryIds(),profileId(profile));if(!setSavedDirectoryIds(next)){status("ssCommunitySearchStatus","Could not save profile on this device.","error");return;}status("ssCommunitySearchStatus",next.includes(profileId(profile))?"Creator saved on this device.":"Creator removed from saved profiles.","success");renderDirectory();});
        actions.append(bookmark);
      }
      if(signedIn()&&profileId(profile)!==String(bridge().account()?.id||"")){
        const follow=node("button",profile.following?"Following":"Follow",profile.following?"":"primary");follow.type="button";follow.setAttribute("aria-pressed",String(!!profile.following));
        follow.addEventListener("click",async()=>{
          follow.disabled=true;
          try{const result=await call("/social/profiles/"+encodeURIComponent(profileId(profile))+"/follow",{method:profile.following?"DELETE":"POST"});profile.following=!!result.following;follow.textContent=profile.following?"Following":"Follow";follow.classList.toggle("primary",!profile.following);follow.setAttribute("aria-pressed",String(profile.following));}
          catch(error){status("ssCommunitySearchStatus",error.message||"Follow action failed.","error")}
          finally{follow.disabled=false}
        });
        actions.append(follow);
      }
      card.append(head,bio,stats,actions);profileFragment.append(card);
    });
    host.append(profileFragment);
  }
  async function viewProfile(id,card,button){
    const existing=card.querySelector(".ss-community-profile-expanded");if(existing){existing.remove();button?.setAttribute("aria-expanded","false");return}
    button?.setAttribute("aria-expanded","true");const panel=node("section",undefined,"ss-community-profile-expanded");panel.setAttribute("aria-label","Public profile details");panel.append(node("p","Loading public profile…"));
    card.append(panel);
    try{
      const profile=await call("/social/profiles/"+encodeURIComponent(id));panel.replaceChildren();
      const summary=summarizeProfile(profile);
      const banner=node("div",undefined,"ss-community-profile-banner");banner.append(node("strong",summary.displayName),node("span",summary.bio||"A Storyspace explorer."));
      const stats=node("div",undefined,"ss-community-profile-expanded-stats");
      [[summary.followerCount,"Followers"],[summary.followingCount,"Following"],[summary.titleCount,"Shared stories"],[summary.memberDays,"Days here"]].forEach(([value,label])=>{const item=node("div");item.append(node("strong",value),node("small",label));stats.append(item);});
      panel.append(banner,stats);
      const heading=node("h4","Public story shelf");panel.append(heading);
      const titles=Array.isArray(profile.publicTitles)?profile.publicTitles:[];
      const publicStoryLimit=24,visibleTitles=titles.slice(0,publicStoryLimit);
      const catalog=bridge()?.catalog?.()||[];
      const catalogById=new Map(catalog.map(item=>[String(item.apiId??item.id),item]));
      const publicGenres=[...new Set(titles.flatMap(title=>Array.isArray(title.genres)?title.genres:[]).map(value=>String(value||"").trim()).filter(Boolean))].slice(0,6);
      if(publicGenres.length){
        const genreHeading=node("h4","Genres on this public shelf"),genreTags=node("div",undefined,"ss-community-genre-tags");
        publicGenres.forEach(genre=>genreTags.append(node("span",genre)));
        panel.append(genreHeading,genreTags);
      }
      if(!titles.length)panel.append(node("p","This member has not shared any stories yet.","ss-community-no-titles"));
      else{
        const shelf=node("div",undefined,"ss-community-public-story-grid");
        const shelfFragment=document.createDocumentFragment();
        visibleTitles.forEach(title=>{
          const item=node("article",undefined,"ss-community-public-story");
          const art=node("div",undefined,"ss-community-public-story-art"),poster=safeImageUrl(title.posterUrl);
          if(poster){const image=node("img");image.src=poster;image.alt=String(title.name||"Story")+" poster";image.loading="lazy";image.decoding="async";art.append(image);}
          else art.append(node("span","STORYSPACE"));
          const details=node("div");details.append(node("strong",title.name||"Untitled story"));
          if(Array.isArray(title.genres)&&title.genres.length)details.append(node("small",title.genres.slice(0,3).join(" · ")));
          if(title.synopsis)details.append(node("p",String(title.synopsis).slice(0,150)+(String(title.synopsis).length>150?"…":"")));
          const local=catalogById.get(String(title.id));
          const open=node("button",local?"Open story":"Not in this catalog");open.type="button";open.disabled=!local;
          open.addEventListener("click",()=>{if(local)bridge()?.selected?.();window.StoryspaceQueueBridge?.openDetails?.(local);});
          details.append(open);item.append(art,details);shelfFragment.append(item);
        });
        shelf.append(shelfFragment);panel.append(shelf);
        if(titles.length>visibleTitles.length)panel.append(node("p","Showing the first "+visibleTitles.length+" of "+titles.length+" public stories for a faster preview.","ss-community-no-titles"));
      }
    }catch(error){panel.replaceChildren(node("p",error.message||"Could not load public profile.","ss-community-profile-error"));button?.setAttribute("aria-expanded","false");}
  }
  document.querySelectorAll("[data-community-mode]").forEach(button=>button.addEventListener("click",()=>{
    communityMode=button.dataset.communityMode;
    if(communityMode==="following"){
      if(!signedIn()){status("ssCommunitySearchStatus","Sign in to view followed profiles.","error");communityMode="all";return;}
      status("ssCommunitySearchStatus","Loading followed profiles…");
      call("/social/following").then(results=>{profileResults=Array.isArray(results)?results:[];renderDirectory();status("ssCommunitySearchStatus",profileResults.length+" followed profiles.");}).catch(error=>{status("ssCommunitySearchStatus",error.message||"Could not load following profiles.","error");});
    }else renderDirectory();
  }));
  $("ssCommunitySort")?.addEventListener("change",renderDirectory);
  $("ssCommunitySearchForm")?.addEventListener("submit",event=>{event.preventDefault();searchProfiles($("ssCommunitySearchInput").value.trim())});
  $("ssCommunityFollowing")?.addEventListener("click",async()=>{
    if(!signedIn()){status("ssCommunitySearchStatus","Sign in to view people you follow.","error");return}
    status("ssCommunitySearchStatus","Loading followed profiles…");
    try{const results=await call("/social/following");profileResults=Array.isArray(results)?results:[];communityMode="following";renderDirectory();status("ssCommunitySearchStatus",(results?.length||0)+" followed profiles.")}
    catch(error){status("ssCommunitySearchStatus",error.message||"Could not load following list.","error")}
  });
  function tasteGenres(){const values=[];(Array.isArray(libraryCache)?libraryCache:[]).forEach(item=>{const title=item?.title||{},genres=Array.isArray(title.genres)?title.genres:[title.genres||title.genre||""];genres.flatMap(value=>String(value||"").split(/[,|;/]/)).forEach(value=>{const clean=value.trim();if(clean)values.push(clean);});});if(!values.length)followingStories.forEach(entry=>(entry.title?.genres||[]).forEach(value=>values.push(String(value||"").trim())));return [...new Set(values)].slice(0,12);}
  async function loadTasteMatches(){const request=++tasteMatchRequest,panel=$("ssCommunityTasteMatchPanel"),host=$("ssCommunityTasteMatchList"),statusNode=$("ssCommunityTasteMatchStatus");panel.hidden=false;host.replaceChildren();if(!signedIn()){statusNode.textContent="Sign in to discover creators by shared story genres.";return;}const preferred=tasteGenres();if(!preferred.length){statusNode.textContent="Save a few stories or open Following stories to build genre signals first.";return;}statusNode.textContent="Finding creators with overlapping public shelves…";try{const directory=await call("/social/profiles?q="),candidates=(Array.isArray(directory)?directory:[]).filter(profile=>!profile.following&&profileId(profile)!==String(bridge()?.account()?.id||"")).slice(0,16),detailed=[];for(let start=0;start<candidates.length;start+=4){const batch=candidates.slice(start,start+4),results=await Promise.allSettled(batch.map(profile=>call("/social/profiles/"+encodeURIComponent(profileId(profile)))));results.forEach(result=>{if(result.status==="fulfilled")detailed.push(result.value);});if(request!==tasteMatchRequest)return;}if(request!==tasteMatchRequest)return;const ranked=window.StoryspaceSocialDiscoveryTools.rankProfilesByTaste(detailed,preferred,{accountId:bridge()?.account()?.id,savedIds:savedDirectoryIds(),limit:8});if(!ranked.length){statusNode.textContent="No creator matches found yet. Try sharing a few titles or follow more creators.";return;}ranked.forEach(item=>{const profile=item.profile,summary=summarizeProfile(profile),card=node("article",undefined,"ss-community-taste-match-card"),head=node("div",undefined,"ss-community-taste-match-head"),avatar=node("span",summary.displayName.slice(0,1).toUpperCase(),"ss-community-avatar"),name=node("strong",summary.displayName);head.append(avatar,name);card.append(head,node("p",summary.bio||"A creator with public stories in your genres."));
      const matchedTags=node("div",undefined,"ss-community-genre-tags");item.matchedGenres.forEach(genre=>matchedTags.append(node("span",genre)));
      card.append(matchedTags,node("small",summary.titleCount+" public titles"));
      const actions=node("div",undefined,"ss-community-profile-actions");
      const view=node("button","View public shelf");view.type="button";view.setAttribute("aria-expanded","false");view.addEventListener("click",()=>viewProfile(profileId(profile),card,view));actions.append(view);
      const follow=node("button",profile.following?"Following":"Follow");follow.type="button";follow.disabled=!!profile.following;follow.addEventListener("click",async()=>{follow.disabled=true;try{const result=await call("/social/profiles/"+encodeURIComponent(profileId(profile))+"/follow",{method:"POST"});profile.following=!!result.following;follow.textContent=profile.following?"Following":"Follow";follow.disabled=profile.following;statusNode.textContent=profile.following?"Creator followed. Refresh matches for more suggestions.":"Follow action updated.";}catch(error){follow.disabled=false;statusNode.textContent=error.message||"Could not follow creator.";}});actions.append(follow);card.append(actions);host.append(card);});statusNode.textContent=ranked.length+" creator"+(ranked.length===1?"":"s")+" matched your saved/public genre signals: "+preferred.join(", ")+". These are public-profile matches, not recommendations from private viewing history.";}catch(error){statusNode.textContent=error.message||"Could not load taste matches.";}}
  $("ssCommunityTasteMatches")?.addEventListener("click",loadTasteMatches);
  function renderFollowingShelf(){
    const host=$("ssCommunityFollowingShelfList"),statusNode=$("ssCommunityFollowingShelfStatus"),query=$("ssCommunityFollowingSearch").value,genre=$("ssCommunityFollowingGenre").value,sort=$("ssCommunityFollowingSort").value;
    const rows=window.StoryspaceSocialDiscoveryTools.selectFollowingStories(followingStories,{query,genre,sort});host.replaceChildren();
    if(!rows.length){host.append(node("p",followingShelfLoaded?"No shared stories match your filters yet.":"Your followed creators have not shared a public story shelf yet."));}
    rows.forEach(entry=>{
      const title=entry.title||{},card=node("article",undefined,"ss-community-following-story"),art=node("div",undefined,"ss-community-following-art"),poster=safeImageUrl(title.posterUrl);
      if(poster){const img=node("img");img.src=poster;img.alt=String(title.name||"Story")+" poster";img.loading="lazy";img.onerror=()=>img.remove();art.append(img);}else art.append(node("span","STORYSPACE"));
      const info=node("div",undefined,"ss-community-following-copy"),by=node("small","Shared by "+entry.profileName),name=node("strong",title.name||"Untitled story"),genres=node("small",(title.genres||[]).slice(0,3).join(" · ")),synopsis=node("p",String(title.synopsis||"").slice(0,160));
      info.append(by,name);if(genres.textContent)info.append(genres);if(synopsis.textContent)info.append(synopsis);
      const local=(bridge()?.catalog?.()||[]).find(item=>String(item.apiId??item.id)===String(title.id)),open=node("button",local?"Open story":"Not in this catalog");open.type="button";open.disabled=!local;open.addEventListener("click",()=>{if(local)window.StoryspaceQueueBridge?.openDetails?.(local);});
      info.append(open);card.append(art,info);host.append(card);
    });
    statusNode.textContent=rows.length+" shared stor"+(rows.length===1?"y":"ies")+" from your followed creators.";
  }
  async function loadFollowingShelf(){
    const root=$("ssCommunityFollowingShelf");root.hidden=false;root.scrollIntoView({behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"});
    if(!signedIn()){followingShelfLoaded=false;followingStories=[];renderFollowingShelf();$("ssCommunityFollowingShelfStatus").textContent="Sign in to see stories from creators you follow.";return;}
    const request=++followingShelfRequest;$("ssCommunityFollowingShelfStatus").textContent="Loading your followed creators’ public shelves…";
    try{
      const profiles=await call("/social/following"),selected=(Array.isArray(profiles)?profiles:[]).slice(0,24),collected=[];
      for(let start=0;start<selected.length;start+=6){
        const batch=selected.slice(start,start+6),results=await Promise.allSettled(batch.map(profile=>call("/social/profiles/"+encodeURIComponent(profileId(profile)))));
        if(request!==followingShelfRequest)return;
        results.forEach((result,index)=>{if(result.status!=="fulfilled")return;const profile=result.value||{},titles=Array.isArray(profile.publicTitles)?profile.publicTitles:[];titles.forEach(title=>collected.push({profileId:profileId(batch[index]),profileName:profile.displayName||batch[index].displayName||"Storyspace member",followOrder:start+index,title}));});
      }
      if(request!==followingShelfRequest)return;followingStories=collected;followingShelfLoaded=true;
      const genre=$("ssCommunityFollowingGenre");genre.replaceChildren(new window.Option("Every genre","all"));window.StoryspaceSocialDiscoveryTools.followingGenres(collected).forEach(value=>genre.add(new window.Option(value,value)));
      renderFollowingShelf();
    }catch(error){if(request!==followingShelfRequest)return;followingShelfLoaded=false;followingStories=[];renderFollowingShelf();$("ssCommunityFollowingShelfStatus").textContent=error.message||"Could not load the following story shelf.";}
  }
  $("ssCommunityFollowingShelfOpen")?.addEventListener("click",()=>{if($("ssCommunityFollowingShelf").hidden||!followingShelfLoaded)loadFollowingShelf();else $("ssCommunityFollowingShelf").hidden=true;});
  ["ssCommunityFollowingSearch","ssCommunityFollowingGenre","ssCommunityFollowingSort"].forEach(id=>$(id)?.addEventListener(id==="ssCommunityFollowingSearch"?"input":"change",renderFollowingShelf));
  document.addEventListener("storyspace:account-updated",()=>{tasteMatchRequest++;const tastePanel=$("ssCommunityTasteMatchPanel"),tasteList=$("ssCommunityTasteMatchList"),tasteStatus=$("ssCommunityTasteMatchStatus");if(tastePanel)tastePanel.hidden=true;if(tasteList)tasteList.replaceChildren();if(tasteStatus)tasteStatus.textContent="Account changed. Reopen taste matches for the current profile.";
    // Account changes invalidate in-flight requests and remove any stale private-context UI.
    followingShelfRequest++;followingShelfLoaded=false;followingStories=[];
    const shelf=$("ssCommunityFollowingShelf"),list=$("ssCommunityFollowingShelfList");
    if(shelf)shelf.hidden=true;
    if(list)list.replaceChildren();
    const statusNode=$("ssCommunityFollowingShelfStatus");
    if(statusNode)statusNode.textContent="Account changed. Reopen this shelf to load the current account’s shared stories.";
  });
  

  function reviewRating(review){return "★".repeat(Math.max(0,Math.min(5,Number(review.rating)||0)))+"☆".repeat(5-Math.max(0,Math.min(5,Number(review.rating)||0)))}
  function renderReviews(reviews){
    const host=$("ssCommunityReviewList");host.replaceChildren();
    $("ssCommunityReviewCount").textContent=reviews.length+" review"+(reviews.length===1?"":"s");
    if(!reviews.length){host.append(node("p","No approved community reviews yet. You can be the first to submit one."));return}
    reviews.forEach(review=>{
      const article=node("article",undefined,"ss-community-review");
      const head=node("div",undefined,"ss-community-review-head");
      const name=node("strong",review.authorName||"Storyspace member");
      const rating=node("small",reviewRating(review));
      head.append(name,rating);
      const body=node("p",review.body||"");
      const actions=node("div",undefined,"ss-community-review-actions");
      const helpful=node("button","Helpful · "+(Number(review.helpfulCount)||0));
      helpful.type="button";helpful.setAttribute("aria-pressed",String(!!review.helpfulByMe));
      if(!signedIn())helpful.disabled=true;
      helpful.addEventListener("click",async()=>{
        helpful.disabled=true;
        try{const updated=await call("/reviews/"+encodeURIComponent(review.id)+"/helpful",{method:"POST"});review.helpfulByMe=updated.helpfulByMe;review.helpfulCount=updated.helpfulCount;helpful.textContent="Helpful · "+review.helpfulCount;helpful.setAttribute("aria-pressed",String(review.helpfulByMe))}
        catch(error){status("ssCommunityReviewStatus",error.message||"Could not update helpful vote.","error")}
        finally{helpful.disabled=!signedIn()}
      });
      const report=node("button","Report");
      report.type="button";
      report.disabled=!signedIn();
      report.setAttribute("aria-label","Report review by "+String(review.authorName||"community member"));
      report.addEventListener("click",async()=>{
        const reason=window.prompt("Why should moderators review this post? (5–400 characters)");
        if(reason===null)return;
        const cleaned=reason.trim();
        if(cleaned.length<5||cleaned.length>400){status("ssCommunityReviewStatus","Please enter a reason between 5 and 400 characters.","error");return}
        report.disabled=true;report.textContent="Sending…";
        try{
          await call("/reviews/"+encodeURIComponent(review.id)+"/reports",{method:"POST",body:{reason:cleaned}});
          report.textContent="Reported";report.setAttribute("aria-pressed","true");
          status("ssCommunityReviewStatus","Thanks. Your report was sent privately to the moderation team.","success");
        }catch(error){
          report.textContent="Report";
          status("ssCommunityReviewStatus",error.message||"Could not submit report.","error");
        }finally{report.disabled=report.textContent==="Reported"||!signedIn()}
      });
      actions.append(helpful,report);article.append(head,body,actions);host.append(article);
    });
  }
  async function loadReviews(title){
    const request=++reviewRequest;activeReviewTitle=title||null;
    $("ssCommunityReviewForm").hidden=!signedIn();
    $("ssCommunityReviewBody").value="";
    $("ssCommunityReviewCharCount").textContent="0 / 1,200";
    if(!title?.apiId){
      $("ssCommunityReviewList").replaceChildren(node("p","Community reviews are available for backend catalog titles."));
      $("ssCommunityReviewCount").textContent="—";
      status("ssCommunityReviewStatus","This demo title is not connected to the community review service.");
      $("ssCommunityReviewForm").hidden=true;
      return;
    }
    status("ssCommunityReviewStatus","Loading approved reviews…");
    try{
      const reviews=await call("/reviews/title/"+encodeURIComponent(String(title.apiId)));
      if(request!==reviewRequest)return;
      renderReviews(Array.isArray(reviews)?reviews:[]);
      status("ssCommunityReviewStatus",reviews.length?"Approved community reviews.":"No approved reviews yet.");
      $("ssCommunityReviewForm").hidden=!signedIn();
      if(!signedIn())status("ssCommunityReviewStatus","Sign in to submit a review or mark a review helpful.");
    }catch(error){
      if(request!==reviewRequest)return;
      status("ssCommunityReviewStatus",error.message||"Could not load community reviews.","error");
      $("ssCommunityReviewList").replaceChildren();
      $("ssCommunityReviewForm").hidden=true;
    }
  }
  $("ssCommunityReviewBody")?.addEventListener("input",event=>{
    $("ssCommunityReviewCharCount").textContent=event.currentTarget.value.length+" / 1,200";
  });
  $("ssCommunityReviewForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const title=activeReviewTitle,button=$("ssCommunityReviewSubmit"),body=$("ssCommunityReviewBody").value.trim();
    if(!signedIn()){status("ssCommunityReviewStatus","Sign in to submit a public review.","error");return}
    if(!title?.apiId){status("ssCommunityReviewStatus","This title is not connected to the backend review service.","error");return}
    if(body.length<8){status("ssCommunityReviewStatus","Please write at least 8 characters.","error");return}
    button.disabled=true;button.textContent="Submitting…";
    try{
      const library=await call("/library");
      const saved=(Array.isArray(library)?library:[]).some(item=>String(item?.title?.id)===String(title.apiId));
      if(!saved)await call("/library/"+encodeURIComponent(String(title.apiId)),{method:"PUT"});
      await call("/reviews/title/"+encodeURIComponent(String(title.apiId)),{method:"POST",body:{rating:Number($("ssCommunityReviewRating").value),body}});
      $("ssCommunityReviewBody").value="";$("ssCommunityReviewCharCount").textContent="0 / 1,200";
      status("ssCommunityReviewStatus","Review submitted. It will appear publicly after administrator approval.","success");
    }catch(error){status("ssCommunityReviewStatus",error.message||"Could not submit review.","error")}
    finally{button.disabled=false;button.textContent="Submit for moderation"}
  });
  document.addEventListener("storyspace:details-opened",event=>{
    const selected=bridge()?.selected?.();
    window.clearTimeout(reviewTimer);reviewTimer=window.setTimeout(()=>loadReviews(selected),0);
  });
  document.addEventListener("storyspace:profile-updated",()=>{
    $("ssCommunityReviewForm").hidden=!signedIn();
  });
})();