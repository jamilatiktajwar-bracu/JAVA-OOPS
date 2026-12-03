"use strict";const fs=require("node:fs"),path=require("node:path");const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");const h=read("index.html"),a=read("app.js"),collections=read("collections.js"),collectionsCss=read("collections.css"),c=read("styles.css"),cp=read("command-palette.css"),e=read("enhancements.js"),ec=read("enhancements.css"),m=read("media-uploads.js"),cine=read("cinematic.js"),cc=read("cinematic.css"),pg=read("player-gestures.js"),pgc=read("player-gestures.css"),ps=read("player-shortcuts.js"),psc=read("player-shortcuts.css"),sw=read("sw.js"),settings=read("player-settings.js"),settingsCss=read("player-settings.css"),tv=read("tv-navigation.js"),next=read("player-next.js"),mediaInfo=read("player-media-info.js"),resilienceCss=read("player-resilience.css"),sm=read("player-mini.js"),css=c;const demoEntries=a.match(/\{id:\s*1\d{2}[\s\S]*?demo:true\}/g)||[];if(demoEntries.length<13||demoEntries.some(entry=>!entry.includes("streamUrl:")))throw Error("Playable demo catalog should retain at least 13 streamed demo entries");for(const token of ["Big Buck Bunny · Full Demo","Elephants Dream · Full Demo","Sintel · Demo Movie","streamUrl:\"https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4\"","streamUrl:\"https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4\"","streamUrl:\"https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4\""])if(!a.includes(token))throw Error("Missing playable sample movie: "+token);for(const token of ['$(".movie-card",row)','visibleSpatialRows','registerSpatialRows(content)','updateSpatialContainer(row)'])if(!cine.includes(token))throw Error("Spatial shelf must update visible cards and containers");const ids=["profilePrivacyTitle","profileActivitySummary","clearWatchHistory","clearMyUniverse","profileAccessTitle","setProfileLock","removeProfileLock","profileAccessGate","profileAccessGateTitle","profileAccessGateName","profileAccessGatePin","profileAccessGateError","profileAccessGateUnlock","profileAccessGateSwitch","exportProfiles","importProfiles","profileBackupFile","kidsModeToggle","kidsAgeBand","setParentPin","removeParentPin","dailyScreenLimit","screenTimeTitle","screenTimeSummary","screenTimeProgress","screenTimeProgressFill","screenTimeHint","screenTimeWeekSummary","screenTimeWeek","breakReminderMinutes","quietHoursStart","quietHoursEnd","quietHoursStart","quietHoursEnd","familyUsageList","kidsWelcome","kidsSection","kidsPicksRow","kidsPicksCount","playerCaptionTrack","playerCaptionStyle","playerAudioTrack","playerSettingsNotice","playerRecovery","playerRetry","profilesBackdrop","profileSelect","addProfile","deleteProfile","browseType","browseRating","browseYear","resetBrowseFilters","universeSort","universeGenre","skipBack","skipForward","playerSpeed","playerPip","playerFullscreen","playerSeek","playerStage","playerGestureFeedback","playerGesturesToggle","playerGestureHint","playerCurrentTime","playerDuration","playerShortcutHelp","playerShortcutGuide","mediaCleanup","mediaCleanupStatus"];for(const id of ids)if(!h.includes('id="'+id+'"'))throw Error("Missing interface id: "+id);for(const token of ["KIDS_AGE_RATINGS","KIDS_FRIENDLY_GENRES","kidsSafe","visibleCatalog","renderKidsHub","deriveParentPin","deriveParentPin","PBKDF2","PARENT_PIN_ITERATIONS","verifyParentPin","handleKidsModeToggle","handleKidsAgeBandChange","SCREEN_TIME_LIMITS","normalizeScreenTime","recentScreenTimeDays","weeklyScreenTimeRows","renderScreenTimeDashboard","handleDailyScreenLimitChange","BREAK_REMINDER_INTERVALS","handleBreakReminderChange","handleQuietHoursChange","isWithinQuietHours","quietHoursResumeLabel","notifyQuietHoursLock","startScreenTimeTicker","stopScreenTimeTicker","accrueScreenTime","Time for a quick break","Quiet hours are active","weeklyScreenTimeRows","recentScreenTimeDays","profile-switching","kidsCategory","parentPin:","activeLocalProfile.parentPin","Kids content age guide","initializeLocalProfiles","switchLocalProfile","persistLocalProfiles","renderProfilePrivacy","clearProfileWatchHistory","clearProfileMyUniverse","profileLock","verifyProfileAccess","changeProfileAccessPin","removeProfileAccessPin","showProfileAccessGate","unlockProfileAccessGate","useUnlockedProfileInstead","exportProfileBackup","importProfileBackup","storyspace-profile-backup","Restore","profile(s) restored","localProfiles.length+data.profiles.length>8","Existing profiles will not be replaced","storyspace-profiles-backup.json","defaultProgress","browseRating","browseYear","playerSpeed","updatePlayerTimeline","aria-valuetext","setPlayerRecovery","Buffering","Retrying playback","playerVideo.error?.code","playerRetry","normalizeResumePoints","maxAge=180*24*60*60*1000","normalizeHistory","new Map()","previous.count=Math.max(previous.count,entry.count)","sort((a,b)=>b.at-a.at)","addEventListener(\"seeked\"","addEventListener(\"pause\"","addEventListener(\"ended\"","persistPlayerProgress(true)"])if(!a.includes(token))throw Error("Missing feature implementation: "+token);for(const sel of [".profiles-panel",".universe-controls",".player-tools",".screen-time-panel",".screen-time-track",".family-usage-item",".screen-time-week",".screen-time-day",".kids-routine-settings",".quiet-hours-row",".profile-backup-actions",".profile-privacy-panel",".profile-privacy-actions",".profile-access-panel",".profile-access-actions",".profile-access-gate",".profile-access-gate-card",".kids-welcome",".kids-category",".kids-age-setting",".kids-pin-actions","storyspaceProfileSwap"])if(!c.includes(sel))throw Error("Missing stylesheet: "+sel);const taste=read("taste-recommendations.js");for(const token of ["StoryspaceRecommendationBridge?.explain?.(item)","StoryspaceRecommendationBridge?.rank?.(item)","bridge.canOpen?.(item)","storyspace:interest-updated","tasteRecommendationsRow"])if(!taste.includes(token))throw Error("Missing catalogue recommendation shelf: "+token);for(const token of ["explainRecommendation","scoreRecommendation","personalized.preferences","personalized.history","window.StoryspaceRecommendationBridge=Object.freeze"])if(!a.includes(token))throw Error("Missing explainable recommendation engine: "+token);if(!e.includes("Discovery Studio homepage panel intentionally removed"))throw Error("Legacy Discovery Studio UI should remain removed");for(const token of ["/api/auth/verify/uploader","/api/auth/verify/admin","selectedFile&&selectedFile.name===item.filename&&selectedFile.size===item.size","refreshCommunityCatalog();resumeAll()","method:\"DELETE\"","Cancel upload","UPLOAD_CANCELLED","Cancelling upload","clientUploadId:item.id","reconcileCompletedQueueItem","recoverStuckQueueStates","Re-read after acquiring the lock","withQueueItemLock(snapshot.id,async()=>","queryPermission({mode:\"read\"})","navigator.locks?.request","navigator.locks.request(queueLockName(itemId),{mode:\"exclusive\",ifAvailable:true}","navigator.locks.query()","withQueueItemLock","assertActiveQueueLease","hasActiveQueueLease","UPLOAD_LEASE_LOST","active in another tab","/admin/maintenance/cleanup","cleanupMediaStorage","activeCancellationPromise","return {completed:true}","Upload completed before cancellation","new BroadcastChannel(\"storyspace-media-upload-queue\")","announceQueueChange","queue-changed","lock-acquired","lock-released"])if(!m.includes(token))throw Error("Missing media reliability feature: "+token);for(const token of ["resumePositionSeconds","durationSeconds","lastPlayedAt","currentTime,duration:video.duration","progressPercent:100,currentTime:video.duration"])if(!a.includes(token))throw Error("Missing cloud resume feature: "+token);for(const token of ["cinematic-toolbar","Toggle spatial 3D shelf view","Toggle cinematic motion effects","nextFeatured","previousFeatured","pointerdown","pointerup","cinematic-dragging","IntersectionObserver","MutationObserver","prefers-reduced-motion","StoryspaceCinematic"])if(!cine.includes(token))throw Error("Missing cinematic interaction: "+token);for(const token of [".cinematic-spatial .movie-row>.movie-card",".cinematic-spatial .movie-grid>.movie-card",".cinematic-stars",".cinematic-hero-dots",".cinematic-reveal","@media(prefers-reduced-motion:reduce)"])if(!cc.includes(token))throw Error("Missing cinematic style: "+token);if(!h.includes("Little explorers"))throw Error("Missing Kids welcome interface");if(!h.includes("cinematic.css")||!h.includes("cinematic.js"))throw Error("Cinematic assets are not wired into the app");for(const token of ["pointerdown","pointerup","storyspace.playerGestures","playerGestureFeedback","playerGesturesToggle","Math.abs(dx) >= 48","Math.abs(dx) > Math.abs(dy) * 1.25","Math.abs(dy) >= 42","video.style.filter","brightness(","video.volume","formatTime"])if(!pg.includes(token))throw Error("Missing player gesture implementation: "+token);for(const token of [".player-stage",".player-gesture-feedback",".player-gesture-row","prefers-reduced-motion"])if(!pgc.includes(token))throw Error("Missing player gesture style: "+token);if(!h.includes("player-gestures.css")||!h.includes("player-gestures.js"))throw Error("Player gesture assets are not wired into the app");for(const token of ["playerShortcutHelp","playerShortcutGuide","Keyboard shortcuts"])if(!h.includes(token))throw Error("Missing keyboard shortcut UI: "+token);for(const token of ["activeOverlay","aria-hidden","isContentEditable","playerBackdrop:not([hidden])","prefers-reduced-motion"])if(!a.includes(token))throw Error("Missing TV navigation behavior: "+token);for(const token of ["keydown","video.paused","arrowleft","arrowright","arrowup","arrowdown","event.shiftKey","playerShortcutGuide","escape","isEditable"])if(!ps.includes(token))throw Error("Missing keyboard shortcut implementation: "+token);for(const sel of [".player-shortcut-guide","kbd","prefers-reduced-motion"])if(!psc.includes(sel))throw Error("Missing keyboard shortcut styles: "+sel);if(!h.includes("player-shortcuts.css")||!h.includes("player-shortcuts.js"))throw Error("Keyboard shortcut assets not wired");for(const token of ["storyspace.playerSpeed","playbackRate","playerCaptionTrack","playerCaptionStyle","playerAudioTrack","loadedmetadata","addtrack","removetrack","textTracks","audioTracks"])if(!settings.includes(token))throw Error("Missing player preference behavior: "+token);for(const token of [".player-settings-row",".player-caption-large",".player-caption-high-contrast"])if(!settingsCss.includes(token))throw Error("Missing player preference styling: "+token);if(!h.includes("player-settings.css")||!h.includes("player-settings.js"))throw Error("Player settings assets not wired");
if(!settings.includes('replace(/_/g,"-").toLowerCase()')||!settings.includes("function languageMatches(trackLanguage,preferredLanguage)")||!settings.includes("languageMatches(trackKey(entry.track),language)"))throw Error("Caption language preferences must match regional language variants safely");if(!h.includes("tv-navigation.js")||!sw.includes("./tv-navigation.js")||!tv.includes("StoryspaceTVNavigation")||!tv.includes("ArrowDown")||!tv.includes("focusin"))throw Error("TV navigation missing/unwired");if(!h.includes("playerCaptionSize")||!settings.includes("storyspace.captionSize")||!settings.includes("extra-large")||!ps.includes('case "c":'))throw Error("Caption size controls or toggle shortcut missing");if(!h.includes('id="playerTheater"')||!ps.includes('setTheater')||!ps.includes('case "t":')||!pgc.includes('player-theater-mode'))throw Error("Theater mode feature missing");for(const token of ["storyspace.playerSpeed","playbackRate","playerCaptionTrack","playerCaptionStyle","playerAudioTrack","loadedmetadata","textTracks","audioTracks"])if(!settings.includes(token))throw Error("Missing player preference behavior: "+token);for(const token of [".player-settings-row",".player-caption-large",".player-caption-high-contrast"])if(!settingsCss.includes(token))throw Error("Missing player preference styling: "+token);if(!h.includes("player-settings.css")||!h.includes("player-settings.js"))throw Error("Player settings assets not wired");if(!h.includes("player-next.js")||!sw.includes("./player-next.js")||!next.includes("StoryspacePlayerNext")||!next.includes("playerAutoNext")||!next.includes("addEventListener(\"ended\""))throw Error("Up-next recommendations missing/unwired");if(!h.includes("playerUpNext")||!a.includes("StoryspacePlayerNext?.setContext")||!a.includes("StoryspacePlayerNext?.reset"))throw Error("Up-next panel integration missing");if(!h.includes("player-mini.js")||!sw.includes("./player-mini.js")||!sm.includes("StoryspaceMiniPlayer"))throw Error("Mini-player module missing or unwired");for(const token of ["player-mini-mode","player-mini-toggle","restore","minimize","MutationObserver"])if(!css.includes(token)&&!read("player-mini.js").includes(token))throw Error("Mini-player behavior/style missing: "+token);for(const asset of ["./player-settings.css","./player-settings.js","./cinematic.css","./cinematic.js","./player-gestures.css","./player-gestures.js","./player-shortcuts.css","./player-shortcuts.js","./media-uploads.js"])if(!sw.includes(asset))throw Error("Missing offline shell asset: "+asset);if(!/storyspace-shell-v\d+/.test(sw))throw Error("Offline shell cache was not versioned for new assets");console.log("Storyspace UI, discovery, media authentication, upload-resume and cloud playback-sync, cinematic 3D and gesture smoke checks passed");
// Library & performance batch v1 guards
if(!a.includes("image.loading=\"lazy\"")||!a.includes("image.decoding=\"async\""))throw Error("poster lazy-loading missing");
if(!a.includes("universe.sort((a,b)=>String(a.title||a.name).localeCompare"))throw Error("My Universe title sort missing");
if(!a.includes("universeCount"))throw Error("My Universe count indicator missing");
if(!c.includes("movie-poster-image")||!c.includes("prefers-reduced-motion:reduce"))throw Error("performance/transition styles missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("shell cache version not bumped for cinematic fix");

// Player UX batch v1 guards
const pux=read("player-ux.js");
if(!h.includes("player-ux.js"))throw Error("player UX script not wired");
if(!sw.includes("player-ux.js")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("player UX offline shell not updated");
if(!pux.includes("player-seek-preview")||!pux.includes("dy>90")||!pux.includes("fullscreenchange"))throw Error("seek preview/swipe-dismiss/fullscreen UX missing");
if(!c.includes("player-fullscreen-active")||!c.includes("prefers-reduced-motion:reduce"))throw Error("fullscreen transition styles missing");

// Player resilience batch v1 guards
const playerResilience=read("player-resilience.js");
if(!h.includes("player-resilience.js")||!h.includes("player-resilience.css"))throw Error("player resilience assets not wired");
if(!sw.includes("player-resilience.js")||!sw.includes("player-resilience.css")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("player resilience offline shell not updated");
for(const token of ["waiting","stalled","loadedmetadata","navigator.onLine","StoryspacePlayerResilience","stallRecoveryTimer","lastAutoRecoveryAt","recover({resume:true,autoplay:true})","8500","Math.min(45000"])if(!playerResilience.includes(token))throw Error("player recovery behavior missing: "+token);
if(!resilienceCss.includes("prefers-reduced-motion:reduce"))throw Error("player buffering reduced-motion style missing");

// Demo streaming library guards
const demoApp=read("app.js");
for(const marker of ["Big Buck Bunny · Full Demo","Elephants Dream · Full Demo","Sintel · Demo Movie","For Bigger Escapes · 4K Demo","For Bigger Joyrides · Demo","For Bigger Meltdowns · Demo","streamUrl","demo:true"])if(!demoApp.includes(marker))throw Error("Demo video library missing: "+marker);
if(!demoApp.includes('video.src=m.demo?'))throw Error("Demo video player source mapping missing");

// Demo Cinema row: sample titles must be rendered separately and never confused with licensed catalog items.
if(!a.includes('renderRow("demoCinemaRow",movies.filter(m=>m.demo))'))throw Error("Demo Cinema row render wiring missing");if(!a.includes("function ranked(items=movies.filter(m=>!m.demo))"))throw Error("Curated ranking must exclude demo streams by default");if(!a.includes("const ordered=ranked(movies.filter(m=>!m.demo));"))throw Error("Home curated rows must use the non-demo catalog");if(!a.includes("function chooseHero(){const available=visibleCatalog(movies.filter(m=>!m.demo))"))throw Error("Featured hero must exclude demo streams");if(!a.includes("pool=movies.filter(m=>!m.demo&&kidsSafe(m)&&m.id!==current?.id)"))throw Error("Surprise hero must respect demo and Kids Mode filters");if(!a.includes('if(view==="movies")filtered=movies.filter(m=>m.type==="movie"&&!m.demo);'))throw Error("Films browse must keep sample streams in Demo Cinema");if(!a.includes('if(view==="top")filtered=ranked(movies.filter(m=>!m.demo));'))throw Error("Top picks browse must exclude demo streams");
if(!h.includes('id="demoCinemaSection"')||!h.includes('id="demoCinemaRow"'))throw Error("Demo Cinema section markup missing");
if(!h.includes("13 sample streams")||!h.includes("Not a commercial film catalog"))throw Error("Demo Cinema sample-content disclaimer/count missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Demo Cinema shell cache version not bumped");

// Visible demo tag on sample video cards.
if(!a.includes('demoBadge.textContent="DEMO"')||!c.includes(".card-demo-badge"))throw Error("Demo card badge styling/markup missing");

// Demo Cinema browse navigation and player source notice.
if(!a.includes('"demoCinemaSection"'))throw Error("Demo Cinema section not included in home view visibility");
if(!a.includes('if(view==="demoCinema")filtered=movies.filter(m=>m.demo);'))throw Error("Demo Cinema browse view missing");
if(!a.includes('demoCinema:"Demo Cinema · Sample streams"'))throw Error("Demo Cinema browse heading missing");
if(!a.includes('Sample video stream · Demo footage, not a licensed film.'))throw Error("Demo stream notice is inaccurate or missing");

// Demo-stream error messaging and cache-version regression checks
if(!a.includes('video.dataset.demoStream=m.demo?"1":"0"'))throw Error("Demo stream marker not set on player");
if(!playerResilience.includes('video.dataset.demoStream==="1"?"Sample stream unavailable · ":""'))throw Error("Demo stream error guidance missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Demo recovery cache version not bumped");

// Player media metadata readout
if(!h.includes('id="playerMediaInfo"'))throw Error("Player media info element missing");
if(!h.includes("player-media-info.js"))throw Error("Player media metadata module not included");
if(!c.includes(".player-media-info"))throw Error("Player media metadata styling missing");
if(!sw.includes("player-media-info.js")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Player media metadata shell cache missing");
if(!mediaInfo.includes("loadedmetadata")||!mediaInfo.includes("video.videoWidth")||!mediaInfo.includes("video.videoHeight"))throw Error("Player metadata details missing");

// Player media metadata readout
if(!h.includes("playerMediaInfo"))throw Error("Player media info element missing");
if(!h.includes("player-media-info.js"))throw Error("Player media metadata module not included");
if(!c.includes(".player-media-info"))throw Error("Player media metadata styling missing");
if(!sw.includes("player-media-info.js")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Player media metadata shell cache missing");
if(!mediaInfo.includes("loadedmetadata")||!mediaInfo.includes("video.videoWidth")||!mediaInfo.includes("video.videoHeight"))throw Error("Player metadata details missing");

// Player playback diagnostics
const diagnostics=read("player-playback-diagnostics.js");
if(!h.includes("playerPlaybackHealth")||!h.includes("player-playback-diagnostics.js"))throw Error("Playback health status UI/module missing");
if(!sw.includes("player-playback-diagnostics.js")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Playback diagnostics cache entry missing");
for(const token of ["waiting","stalled","playing","navigator.onLine","buffered","StoryspacePlaybackDiagnostics","Math.floor(buffer)","Buffer ahead","label.toLowerCase().includes(\"stall\")?\"stalled\"","seeking","seeked","timeupdate"])if(!diagnostics.includes(token))throw Error("Playback diagnostics behavior missing: "+token);
if(!c.includes(".player-playback-health"))throw Error("Playback diagnostics style missing");

// Playback diagnostics accessibility + state mapping guards
if(!h.includes('id="playerPlaybackHealth" role="status" aria-live="off"'))throw Error("Playback diagnostics must not spam live announcements");
if(!diagnostics.includes('label.toLowerCase().includes("seek")?"seeking"')||!diagnostics.includes('label.toLowerCase().includes("ready")?"ready"'))throw Error("Seeking/ready diagnostics state mapping missing");
if(!c.includes('data-state="seeking"')||!c.includes('data-state="ready"'))throw Error("Seeking/ready diagnostics style missing");

// Live-stream metadata indicator regression guard
if(!mediaInfo.includes('video.duration===Infinity')||!mediaInfo.includes('parts.push("LIVE")'))throw Error("Live-stream metadata label missing");

// Preserve responsive polish already merged to main.
if(!h.includes("interaction-polish.css")||!sw.includes("./interaction-polish.css"))throw Error("Responsive polish asset missing from consolidated shell");
if(!read("player-queue.js").includes("StoryspaceQueue")||!sw.includes("./player-queue.js"))throw Error("Smart Queue module missing from consolidated shell");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Consolidated shell cache not bumped");

// Discovery shortcuts and year search from merged PR #118
if(!h.includes("data-discovery=\"genre:Sci-Fi\"")||!h.includes("data-discovery=\"year:2026\""))throw Error("Quick discovery markup missing");
if(!a.includes("event.target.closest(\"[data-discovery]\")")||!a.includes("filters.year")||!a.includes("matchesYear"))throw Error("Discovery year filter wiring missing");
if(!c.includes(".discovery-shortcuts")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Discovery styles/cache missing");

// Similar-story rail added to consolidated branch
if(!h.includes("similarStoriesRow")||!h.includes("similarStoriesTitle"))throw Error("Similar-story markup missing");
if(!a.includes("renderRow(\"similarStoriesRow\",similar)")||!a.includes("targetGenres"))throw Error("Similar-story ranking missing");
if(!c.includes(".details-recommendations")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Similar-story styles/cache missing");

// Integrated details modal save/resume/highlights and surprise picker
if(!h.includes("modalSignals")||!h.includes("modalSave")||!h.includes("modalResumeProgress")||!h.includes("heroSurprise"))throw Error("Details modal controls missing");
if(!a.includes("syncSignals")||!a.includes("syncSave")||!a.includes("Continue where you left off")||!a.includes("function surpriseHero"))throw Error("Details save/resume/surprise behavior missing");
if(!c.includes(".modal-signals")||!c.includes(".details-save-button")||!c.includes(".modal-resume-track")||!c.includes(".hero-surprise")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Details modal styles/cache missing");

// Main-based Queue and Up Next polish guards
if(!h.includes('id="playerUpNextPoster"')||!h.includes('id="playerUpNextProgress"'))throw Error("Up Next poster/countdown bar missing");
if(!next.includes("queuedItem()")||!next.includes("From Smart Queue")||!next.includes("StoryspaceQueue?.playNext"))throw Error("Queue-aware next-item playback missing");
if(!next.includes('event.key==="Escape"&&!panel.hidden'))throw Error("Up Next Escape dismiss missing");
if(!next.includes('backdrop.addEventListener("transitionend",event=>{if(event.target===backdrop&&backdrop.hidden)clear()})'))throw Error("Up Next auto-play timer must cancel when player closes");
if(!c.includes(".player-up-next-poster")||!c.includes(".player-up-next-progress-track")||!c.includes(".queue-footer button:disabled"))throw Error("Player/queue polish styles missing");
if(!h.includes('id="queueShuffle"')||!read("player-queue.js").includes("Queue shuffled")||!read("player-queue.js").includes("aria-label"))throw Error("Shuffle/accessibility queue controls missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Shell cache v36 not bumped");

// Full Smart Queue controls: auto-advance, repeat, playlist import/export, direct actions and demo bulk-add.
const queue=read("player-queue.js");
for(const id of ["queueExport","queueImport","queueImportFile","queueRepeat","queueShuffle","demoQueueAll"])if(!h.includes('id="'+id+'"'))throw Error("Missing queue control: "+id);
for(const token of ["storyspace-playlist","version:1","queue.length>=100","queuePlay","autoPlayQueue","repeatAll","queueExport","queueImportFile","queue-play-item","queue-play-next","aria-label","Queue limit reached","demoQueueAll"])if(!queue.includes(token))throw Error("Smart Queue behavior missing: "+token);
if(!next.includes("StoryspaceQueue?.autoPlay?.()"))throw Error("Up Next must not conflict with active queue autoplay");
if(!css.includes(".queue-import-export")||!css.includes(".queue-play-next")||!css.includes(".demo-queue-all"))throw Error("Queue extended styles missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Queue feature cache v36 missing");

// Expanded 13-item sample catalog is included in the existing Demo Cinema row.
for(const title of ["For Bigger Fun · Demo","For Bigger Blazes · Demo","Tears of Steel · Open Film","Subaru Outback · Sample","Volkswagen GTI Review · Sample","Bullrun Road Rally · Sample","What Car for $1,000? · Sample"])if(!demoApp.includes(title))throw Error("Expanded sample catalog missing: "+title);
if(!a.includes('renderRow("demoCinemaRow",movies.filter(m=>m.demo))'))throw Error("Expanded Demo Cinema row render missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Expanded demo shell cache v37 missing");

// Local profile identity and theme persistence guards
for(const id of ["renameProfile","profileAvatarChoice","profileThemeChoice"])if(!h.includes('id="'+id+'"'))throw Error("Missing profile personalization control: "+id);
for(const token of ["PROFILE_AVATARS","PROFILE_THEMES","profileCleanName(raw)","Profile renamed","activeLocalProfile.theme","activeLocalProfile.avatar","dataset.profileTheme"])if(!a.includes(token))throw Error("Profile identity/theme behavior missing: "+token);
for(const theme of ["data-profile-theme=\"ocean\"","data-profile-theme=\"ember\"","data-profile-theme=\"forest\""])if(!c.includes(theme))throw Error("Missing theme palette: "+theme);
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Profile theme shell v38 missing");

// Discovery taste balance and Not-for-me controls
for(const token of ["taste-panel","taste-mode","tasteInsight","storyspace:interest-updated","storyspace:profile-updated","comfort","balanced","explore"])if(!e.includes(token))throw Error("Taste balance feature missing: "+token);
for(const token of ["storyspace.discoveryDismissed","dismissed.add(String(movie.apiId||movie.id))","restore.hidden=dismissed.size===0","dismissed.clear()"])if(!e.includes(token))throw Error("Not-for-me persistence/restore missing: "+token);
for(const token of [".taste-panel",".taste-mode[aria-pressed=\"true\"]",".discovery-restore",".discovery-dismiss"])if(!ec.includes(token))throw Error("Discovery personalization styles missing: "+token);
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Discovery personalization shell v39 missing");

// Watch Later and Resume Hub controls, modules and offline assets
for(const id of ["watchLaterOpen","watchLaterCount","storyspaceWatchLater","watchLaterClose","watchLaterList","resumeHub","resumeHubClose","resumeHubList"])if(!h.includes('id="'+id+'"'))throw Error("Missing personal list/hub interface: "+id);
for(const asset of ["watch-later.js","resume-hub.js"])if(!h.includes(asset)||!sw.includes("./"+asset))throw Error("Missing Watch Later/Resume Hub script: "+asset);
for(const asset of ["watch-later","resume-hub"])if(!c.includes("."+asset+"-"))throw Error("Missing Watch Later/Resume Hub stylesheet rules: "+asset);
for(const token of ["storyspace.watchLater.v1.","profileKey()","MAX","watchLaterCount","storyspace:profile-updated","toggle(id)","watchLaterOpen"])if(!read("watch-later.js").includes(token))throw Error("Watch Later persistence/control missing: "+token);
for(const token of ["storyspace.resumePoints","resumeHubList","resumeHubClose","Clear progress","refreshContinueRow","storyspaceResumeHub"])if(!read("resume-hub.js").includes(token))throw Error("Resume Hub behavior missing: "+token);
if(!e.includes("watch-later")||!e.includes("storyspaceWatchLater.toggle"))throw Error("Discovery Studio Watch Later actions missing");
if(!c.includes(".watch-later-panel")||!c.includes(".resume-hub-card"))throw Error("Watch Later/Resume Hub responsive styles missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Personal lists shell v40 missing");

// Command palette and saved My Universe layout
for(const id of ["commandPaletteOpen","universeLayoutToggle"])if(!h.includes('id="'+id+'"'))throw Error("Missing quick navigation/layout control: "+id);
for(const token of ["syncUniverseLayout","storyspace.universeLayout","universe-grid","universeLayoutToggle"])if(!a.includes(token))throw Error("My Universe layout preference missing: "+token);
for(const asset of ["command-palette.css","command-palette.js"])if(!h.includes(asset)||!sw.includes("./"+asset))throw Error("Command palette asset missing: "+asset);
for(const token of ["StoryspaceCommands","ArrowDown","ArrowUp","No matching action","Alt+K","Watch Later","StoryspaceQueue","aria-haspopup","aria-expanded","aria-controls","command-palette-close","e.key!==\"Tab\"","focusables"])if(!read("command-palette.js").includes(token))throw Error("Command palette action/navigation/accessibility missing: "+token);if(!read("command-palette.css").includes(".command-palette-close:focus-visible"))throw Error("Command palette close focus styles missing");
if(!read("resume-hub.js").includes("resumeHub"))throw Error("Continue Watching hub asset missing");
for(const sel of [".command-palette",".command-palette-item",".command-palette-input","prefers-reduced-motion"])if(!read("command-palette.css").includes(sel))throw Error("Command palette styles missing: "+sel);
if(!c.includes(".movie-row.universe-grid"))throw Error("My Universe grid styles missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Quick navigation shell v41 missing");

// Profile-aware welcome context
for(const token of ["refreshProfileWelcome","Good morning, ","Good afternoon, ","Good evening, ","stories","My Universe","resume","kidsMode"])if(!a.includes(token))throw Error("Profile-aware welcome behavior missing: "+token);
if(!c.includes(".welcome-line span")||!c.includes(".welcome-line small"))throw Error("Welcome context styles missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Welcome context cache v42 missing");

// Quick Discovery collections, dynamic genre shortcuts and platform asset guard
if(!h.includes('quick-discovery.js')||!h.includes('quick-discovery.css'))throw Error('Quick Discovery assets missing from page');
if(!read('quick-discovery.js').includes('storyspace:catalog-updated')||!read('quick-discovery.js').includes('Demo Cinema'))throw Error('Quick collections/genre refresh missing');
if(!c.includes('.quick-discovery')||!c.includes('.quick-discovery-chip'))throw Error('Quick Discovery styles missing');
if(!sw.includes('./quick-discovery.js')||!sw.includes('./quick-discovery.css')||!/storyspace-shell-v\d+/.test(sw))throw Error('Quick Discovery offline shell missing');
if(!read('../platforms/check-platform-config.js').includes('quick-discovery.js'))throw Error('Platform asset configuration check missing Quick Discovery');

// Watch Later event wiring guard
if(!read("watch-later.js").includes("storyspace:watchlater-updated"))throw Error("Watch Later change event missing");

if(!a.includes("refreshProfileWelcome();"))throw Error("Profile welcome invocation missing");

// Discovery restore button should not trigger duplicate rerenders
const discoveryRestoreHandler = read("enhancements.js").split('restore.addEventListener("click",()=>{dismissed.clear();persistDismissed();render(false)});').length - 1;
if(discoveryRestoreHandler!==1)throw Error("Discovery restore handler must be registered exactly once");

// Discovery UI state synchronization guards
if((read("enhancements.js").match(/restore\.hidden=dismissed\.size===0;/g)||[]).length!==1)throw Error("Discovery restore visibility should update once");
if(!read("enhancements.js").includes("syncTastePanel();"))throw Error("Taste profile controls are not synchronized after render");

// Discovery recommendation cards keep nested actions semantically valid
if(read("enhancements.js").includes('article.setAttribute("role", "button")')||read("enhancements.js").includes("article.tabIndex = 0;"))throw Error("Discovery cards must not expose nested interactive button semantics");
if(!read("enhancements.js").includes('details.setAttribute("aria-label", "Explore " + title)'))throw Error("Discovery details action must remain keyboard accessible");


// Player reconnect/resume recovery regression guard
for(const token of ["resume:true","if(position>0)","else if(Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Math.min(position,Math.max(0,video.duration-.25))","recoveryTimer=setTimeout","Recovery timed out","removeEventListener","retry.disabled=true","Still offline · Check your internet connection"])if(!read("player-resilience.js").includes(token))throw Error("Player reconnect recovery regression missing: "+token);
for(const token of ["const ranges=video.seekable","ranges.length-1","Math.max(start,Math.min(end-.1,position))","Number.isFinite(start)&&Number.isFinite(end)&&end>start"])if(!read("player-resilience.js").includes(token))throw Error("Live/DVR playback recovery must restore position within the current seekable window");
if(!h.includes("player-resilience.js")||!sw.includes("./player-resilience.js")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Player recovery module/cache wiring missing");

// Live gesture preview regression checks
for(const token of ['function previewGesture(event)','Seek preview · ','Brightness preview · ','Volume preview · ','pointermove'])if(!read('player-gestures.js').includes(token))throw Error('Gesture preview missing: '+token);
if(!/storyspace-shell-v\d+/.test(sw))throw Error('Gesture preview shell cache not bumped');

// Persistent player volume/mute controls
for(const id of ["playerVolume","playerMuteToggle"])if(!h.includes('id="'+id+'"'))throw Error("Missing volume preference control: "+id);
for(const token of ["storyspace.playerVolume","storyspace.playerMuted","function syncVolume()","aria-valuetext","volumechange"])if(!read("player-settings.js").includes(token))throw Error("Player volume persistence/sync missing: "+token);
if(!read("player-settings.css").includes(".player-volume-control")||!read("player-settings.css").includes(".player-mute-toggle"))throw Error("Player volume control styling missing");

// Custom intro and credits skip markers are scoped to the media URL and user-set.
for(const id of ["markIntroEnd","skipIntro","markCreditsStart","skipCredits"])if(!h.includes('id="'+id+'"'))throw Error("Player segment skip control missing: "+id);
for(const token of ["storyspace.playerSegments.v1.","introEnd","creditsStart","timeupdate","loadedmetadata"])if(!read("player-ux.js").includes(token))throw Error("Custom skip marker behavior missing: "+token);
if(!h.includes(">Skip intro</button>")||!h.includes(">Skip credits</button>"))throw Error("Custom skip labels missing from player UI");
if(!read("player-shortcuts.css").includes(".player-segment-button")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Player skip control styles/cache missing");

// Theater-mode keyboard/button control must have a defined handler and synchronized state.
if(!read("player-shortcuts.js").includes("function setTheater(open)")||!read("player-shortcuts.js").includes("playerTheater"))throw Error("Theater mode control handler missing");
if(!h.includes("playerTheater")||!h.includes("<kbd>T</kbd> theater mode"))throw Error("Theater mode button/shortcut help missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Theater mode shell cache not bumped");

// Caption quick-toggle shortcut (Alt+C) must preserve the regular C size-cycle shortcut.
if(!settings.includes("toggleCaptionsShortcut")||!settings.includes("event.altKey")||!settings.includes("storyspace.captionLastEnabled"))throw Error("Caption on/off shortcut missing");
if(!h.includes("Alt+C</kbd> captions on/off"))throw Error("Caption shortcut help text missing");
for(const token of ["storyspace.captionLanguage","storyspace.audioLanguage","function preferredTrack(entries,language,fallback)","trackKey(entry.track)","if(fallback===\"-1\")return fallback"])if(!settings.includes(token))throw Error("Preferred track language persistence missing: "+token);

// Mobile theater mode viewport and safe-area regression guards.
const theaterCss=read("player-gestures.css");
for(const token of ["100dvh","72dvh","55dvh","env(safe-area-inset-top)","env(safe-area-inset-bottom)","overscroll-behavior:contain"])if(!theaterCss.includes(token))throw Error("Mobile theater viewport/safe-area polish missing: "+token);
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Mobile theater polish shell cache missing");
if(!theaterCss.includes("orientation:landscape")||!theaterCss.includes("100dvh - 150px"))throw Error("Short landscape theater layout missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Short landscape theater shell cache missing");


// Profile-aware My Collections studio
for(const id of ["collectionExport","collectionImportToggle","collectionImportFile","collectionBackupStatus","collectionsSection","collectionCreateToggle","collectionCreateForm","collectionName","collectionTheme","collectionsGrid","collectionsEmpty","collectionDetail","collectionDetailTitle","collectionDetailCount","collectionBack","collectionDelete","collectionItemsRow","modalCollectionsToggle","modalCollectionsPanel","modalCollectionsChoices"])if(!h.includes('id="'+id+'"'))throw Error("Missing collections UI: "+id);
for(const token of ["uniqueItems","skipped += uniqueItems.length - items.length","skipped += combined.length - existing.items.length","limits or invalid data","storyspace-collections","exportBackup","importBackup","file.size > 1024 * 1024","Matching names will merge stories","newCollectionId","collectionBackupStatus","storyspace.collections.v1.","MAX_COLLECTIONS = 20","MAX_ITEMS = 100","cleanName","readCollections","saveCollections","renderCollectionGrid","renderCollectionDetail","storyspace:profile-updated","modalCollectionsToggle","storyspace:collections-updated","aria-pressed"])if(!collections.includes(token))throw Error("Custom collections behavior missing: "+token);
for(const token of [".collection-toolbar",".collection-backup-status",".collections-grid",".collection-tile",".collection-mosaic",".collection-create-form",".collection-detail",".collection-card-remove",".modal-collections-panel",".collection-choice","prefers-reduced-motion"])if(!collectionsCss.includes(token))throw Error("Custom collections styling missing: "+token);
if(!h.includes("collections.css")||!h.includes("collections.js"))throw Error("Collections assets are not wired into the app");
if(!sw.includes("./collections.css")||!sw.includes("./collections.js")||!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Collections assets missing from offline shell");
if(!a.includes('if(collections)collections.hidden=view!=="home"')||!a.includes('if($("collectionsSection"))$("collectionsSection").hidden=true'))throw Error("Collections hub must hide in browse/search modes");

 // Collection management: safe rename and persisted presentation sorting.
 for(const id of ["collectionRename","collectionSort"])if(!h.includes('id="'+id+'"'))throw Error("Collection management control missing: "+id);
 for(const token of ["collection.sort","collectionRename","collectionSort","sortMode === \"title\"","sortMode === \"recent\"","sortMode === \"rating\"","sortMode === \"year\"","A collection with that name already exists","sort:item.sort"])if(!collections.includes(token))throw Error("Collection rename/sort persistence missing: "+token);
 for(const token of [".collection-sort-label","collection-sort-label select:focus-visible"])if(!collectionsCss.includes(token))throw Error("Collection sort styling missing: "+token);
 if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Collection management cache version missing");

// Custom Collection ordering: accessible move buttons and drag/drop, while preserving filtered slots.
for(const token of ["reorderVisibleItems","collection-order-controls","Move ","dragstart","dragend","dragover","tile.dataset.collectionItemId",'collection.sort = "custom"'])if(!collections.includes(token))throw Error("Collection reorder implementation missing: "+token);
for(const token of [".collection-order-controls",".collection-order-button",".collection-is-dragging"])if(!collectionsCss.includes(token))throw Error("Collection reorder styles missing: "+token);

// Collection cover personalization smoke guards
for(const token of ["coverIcons","validIcon(item.icon)","icon: validIcon(item.icon)","validIcon(collection.icon)","collectionIcon"])if(!collections.includes(token))throw Error("Collection cover personalization missing: "+token);
if(!h.includes('id="collectionIcon"')||!h.includes('id="collectionDetailIcon"'))throw Error("Collection icon controls missing");
for(const token of [".collection-cover-icon","#collectionDetailIcon"])if(!collectionsCss.includes(token))throw Error("Collection icon styles missing: "+token);
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Collection cover cache version missing");

// Per-profile storage schema retains sort and cover personalization across reloads.
if(!collections.includes("icon: validIcon(item.icon)")||!collections.includes('sort: ["custom","title","recent","rating","year"].includes(item.sort) ? item.sort : "custom"'))throw Error("Collection cover/sort profile persistence missing");

// Collection description metadata and optional form controls.
for(const token of ["cleanDescription(item.description)","description: cleanDescription(item.description)","collection.description","collectionDescription"])if(!collections.includes(token))throw Error("Collection descriptions missing: "+token);
if(!h.includes('id="collectionDescription"')||!h.includes('id="collectionDetailDescription"'))throw Error("Collection description controls missing");
if(!collectionsCss.includes(".collection-tile-description"))throw Error("Collection description styles missing");
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Collection descriptions cache version missing");

// Collection hub manual shelf ordering: drag/drop + accessible move controls.
for(const token of ["reorderCollections","collection-shelf-card","collection-shelf-controls","collection-shelf-move","dragstart","dragover","dragend"])if(!collections.includes(token))throw Error("Collection hub reorder feature missing: "+token);
for(const token of [".collection-shelf-card",".collection-shelf-controls",".collection-shelf-move",".collection-shelf-dragging"])if(!collectionsCss.includes(token))throw Error("Collection hub reorder styles missing: "+token);
if(!sw.includes(((sw.match(/storyspace-shell-v\d+/)||[])[0]||"")))throw Error("Collection hub cache version missing");

// My Universe search/empty-state behavior regression checks.
for(const id of ["universeSearch","universeSearchClear","universeEmptyState"])if(!h.includes('id="'+id+'"'))throw Error("My Universe search/empty-state interface missing: "+id);
for(const token of ["universeSearch","universeSearchClear","universeEmptyState","toLocaleLowerCase()","No saved titles match","savedMovies.length","m.description,m.cast,m.genre,m.genres,m.year,m.releaseYear"])if(!a.includes(token))throw Error("My Universe search/empty-state behavior missing: "+token);
for(const token of [".universe-search-label input",".universe-search-clear",".universe-empty-state","focus-visible"])if(!c.includes(token))throw Error("My Universe search/empty-state styling missing: "+token);

// My Universe bulk-selection regression guards.
for(const id of ["universeSelectToggle","universeBulkActions","universeSelectAll","universeClearSelection","universeRemoveSelected","universeSelectedCount"])if(!h.includes('id="'+id+'"'))throw Error("Bulk selection control missing: "+id);
for(const token of ["universeSelection","universeSelectMode","universeSelectAll","universeClearSelection","universeRemoveSelected","universe-selected","Select all visible","Removed ","syncUniverseBulkControls"])if(!a.includes(token))throw Error("Bulk selection behavior missing: "+token);
for(const token of [".universe-bulk-actions",".universe-selection-action",".movie-card.universe-selected",".universe-select-toggle"])if(!c.includes(token))throw Error("Bulk selection styling missing: "+token);

// Collection bulk tools regression guards.
for(const id of ["collectionBulkToggle","collectionBulkToolbar","collectionSelectAll","collectionClearSelection","collectionRemoveSelected","collectionBulkCount","universeCollectionAssign","universeAssignCollection","universeAssignSelected"])if(!h.includes('id="'+id+'"'))throw Error("Collection bulk UI missing: "+id);
for(const token of ["collectionBulkSelection","collectionBulkMode","collectionSelectAll","collectionRemoveSelected","bulkAdd","collection-bulk-selected","syncCollectionBulkToolbar"])if(!collections.includes(token))throw Error("Collection bulk behavior missing: "+token);
for(const token of ["universeCollectionAssign","universeAssignCollection","universeAssignSelected","bulkAdd","syncUniverseCollectionAssignment"])if(!a.includes(token))throw Error("Universe-to-collection bulk assignment missing: "+token);
for(const token of [".collection-bulk-toolbar",".collection-bulk-selected",".universe-collection-assign"])if(!collectionsCss.includes(token))throw Error("Collection bulk styles missing: "+token);

// Collection search, move and duplicate smoke checks.
for(const id of ["collectionSearch","collectionDuplicate","collectionMoveTarget","collectionMoveSelected"])if(!h.includes('id="'+id+'"'))throw Error("Collection search/move/duplicate UI missing: "+id);
for(const token of ["collectionSearchQuery","collectionMoveSelected","collectionMoveTarget","collectionDuplicate","newCollectionId","Moved ","Duplicated collection"])if(!collections.includes(token))throw Error("Collection search/move/duplicate behavior missing: "+token);
for(const token of [".collection-search-label",".collection-bulk-toolbar select"])if(!collectionsCss.includes(token))throw Error("Collection search/move styles missing: "+token);

// Smart genre suggestions derive from current catalog data and create prefilled shelves.
if(!h.includes('id="smartCollectionChips"'))throw Error("Smart collection suggestions UI missing");for(const token of ["renderSmartSuggestions","smartCollectionChips","genres","Created "])if(!collections.includes(token))throw Error("Smart collection suggestion logic missing: "+token);for(const token of [".smart-collection-chip",".smart-collection-chips"])if(!collectionsCss.includes(token))throw Error("Smart collection suggestion styling missing: "+token);

// Continue Watching resume polish: recent-first ordering and remaining-time labels.
for(const token of ["refreshContinueRow();","resume-time-label","updatedAt","min left","const items=movies.filter(m=>Number(m.progress)>0).sort"])if(!a.includes(token))throw Error("Continue Watching resume polish missing: "+token);
if(!css.includes(".resume-time-label"))throw Error("Continue Watching resume-time style missing");


// Guarded VOD and live/DVR seeking regression checks
for(const token of ["function getPlayerSeekWindow()","playerVideo.seekable","Number.isFinite(raw)","Math.max(range.start,Math.min(range.end,target))","Seeking unavailable","live window"])if(!a.includes(token))throw Error("Missing guarded seek behavior: "+token);
const seekUx=read("player-ux.js");
for(const token of ["function seekWindow()","video.seekable","range.live?\"live window\"","pointercancel"])if(!seekUx.includes(token))throw Error("Missing seek preview range behavior: "+token);


const playbackDiagnostics=read("player-media-info.js");
for(const token of ["function bufferedAhead()","video.buffered","networkState","readyState","getVideoPlaybackQuality","droppedVideoFrames","ratechange","bufferedAhead"])if(!playbackDiagnostics.includes(token))throw Error("Missing playback diagnostics: "+token);

// Copyable diagnostics should be user-triggered and provide clipboard fallback.
for(const token of ['diagnosticReport()','navigator.clipboard.writeText(report)','execCommand("copy")','player-diagnostics-copy','Dropped frames:','User agent:'])if(!mediaInfo.includes(token))throw Error('Playback diagnostics export missing: '+token);
if(!resilienceCss.includes('.player-diagnostics-copy')||!resilienceCss.includes('focus-visible'))throw Error('Playback diagnostics copy button styling missing');

// Exported diagnostics should not reveal full URLs or query/fragment secrets.
for(const token of ["function safeSource()","Source origin:","Privacy: URL query, fragment and path omitted","video.ended?","video.paused?"])if(!mediaInfo.includes(token))throw Error("Privacy-safe playback diagnostics missing: "+token);

// Buffer health classifier guards: offline/loading/paused/waiting/low/building/healthy.
for(const token of ["function bufferHealth()","Offline","Loading media","Paused","Waiting for data","Buffer low","Buffer building","Buffer healthy","bufferHealth()","window.StoryspaceMediaInfo=Object.freeze({refresh:update,formatTime,bufferedAhead,bufferHealth})"])if(!mediaInfo.includes(token))throw Error("Player buffer health classification missing: "+token);

// Keyboard seeking must use a finite VOD window or the latest live DVR range and clamp targets.
const shortcuts=read("player-shortcuts.js");
for(const token of ["const seekWindow=()=>","video.seekable","return {start,end,live:true}","const target=clamp(video.currentTime+delta,range.start,range.end)","case \"j\":event.preventDefault();{const target=seek(-10);if(target!==false)announceSeek(\"Seek to \"+formatSeekTime(target))};break","case \"l\":event.preventDefault();{const target=seek(10);if(target!==false)announceSeek(\"Seek to \"+formatSeekTime(target))};break","seekWindow,goLive,setGuide"])if(!shortcuts.includes(token))throw Error("Player keyboard seek guard missing: "+token);

// Restart shortcut must honor VOD/live seek-window start and guard assignment.
if(!shortcuts.includes('case "r":{const range=seekWindow();if(range){try{video.currentTime=range.start;'))throw Error("Restart shortcut must use seek-window start");
// Seek shortcuts give screen-reader/visual feedback after successful seeking.
for(const token of ["const feedback=document.getElementById(\"playerGestureFeedback\")","announceSeek(\"Seek to \"+formatSeekTime(target))","aria-live","Restarted at DVR window start"])if(!shortcuts.includes(token))throw Error("Accessible keyboard seek feedback missing: "+token);
// Seek feedback should announce the clamped target (not a stale currentTime).
if(!shortcuts.includes("video.currentTime=target;return target")||!shortcuts.includes("formatSeekTime(target)"))throw Error("Seek feedback must announce the seek target");

// Percentage seeking maps digits to a clamped fraction of the current VOD/DVR window.
if(!shortcuts.includes("const seekPercent=percent=>")||!shortcuts.includes("range.start+(range.end-range.start)*clamp(percent,0,100)/100")||!shortcuts.includes('case "0":case "1":case "2":case "3":case "4":case "5":case "6":case "7":case "8":case "9":'))throw Error("Percentage seeking must clamp numeric shortcuts to the seek window");
if(!h.includes("<kbd>0</kbd>–<kbd>9</kbd> seek to 0–90%"))throw Error("Percentage seek shortcuts missing from keyboard guide");

// Home/End jump within valid VOD/DVR boundaries with accessible status.
if(!shortcuts.includes('case "home":{const range=seekWindow();if(range){try{video.currentTime=range.start;announceSeek(range.live?"DVR window start":"Beginning"'))throw Error("Home must jump to the beginning or DVR window start");
if(!shortcuts.includes('case "end":{const range=seekWindow();if(range){try{video.currentTime=range.end;announceSeek(range.live?"Jumped to live":"End"'))throw Error("End must jump to the VOD end or DVR live edge");
if(!h.includes("<kbd>Home</kbd> beginning · <kbd>End</kbd> end/live edge"))throw Error("Home/End shortcuts missing from guide");

// Keyboard volume and mute changes must persist just like slider/toggle changes.
if(!settings.includes('const persistVolume=()=>{save("storyspace.playerVolume",String(video.volume));save("storyspace.playerMuted",String(video.muted));syncVolume()}')||!settings.includes('video.addEventListener("volumechange",persistVolume)'))throw Error("Keyboard volume/mute preferences must persist");

// Keyboard volume adjustments support 5% and Shift+10% increments with spoken feedback.
if(!shortcuts.includes('video.volume=clamp(video.volume+step,0,1);video.muted=false;announceSeek("Volume "+Math.round(video.volume*100)+"%")')||!shortcuts.includes('video.volume=clamp(video.volume-step,0,1);announceSeek("Volume "+Math.round(video.volume*100)+"%")'))throw Error("Volume shortcuts must provide 5/10% steps and feedback");
if(!h.includes("<kbd>Shift</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd> volume 10%"))throw Error("Shift+arrow volume increment guide missing");


// Custom speed options must remain selectable and bounded, including intermediate rates.
if(!settings.includes('speed.addEventListener("change",()=>{const raw=Number(speed.value),next=Number.isFinite(raw)?Math.min(2,Math.max(0.25,raw)):1,v=String(next);speed.value=v;video.playbackRate=next;save("storyspace.playerSpeed",v)})'))throw Error("Custom playback speed options must remain selectable and bounded");

// Custom keyboard rates must be restored on reload, not reset to the preset list.
if(!settings.includes('initialRate=Number.isFinite(savedRate)?Math.min(2,Math.max(0.25,savedRate)):1')||!settings.includes('if(!rates.includes(initialRateValue))speed.add(new Option(initialRateValue+"×",initialRateValue))'))throw Error("Saved intermediate playback rates must be restored");

// Keyboard playback-rate changes must persist and stay reflected in the speed selector.
if(!settings.includes('video.addEventListener("ratechange",syncPlaybackRate)')||!settings.includes('save("storyspace.playerSpeed",value)')||!settings.includes('speed.value=value'))throw Error("Keyboard playback speed must sync the selector and saved preference");

// Playback speed shortcuts are bounded and announce the active rate.
if(!shortcuts.includes('case "<":{video.playbackRate=Math.max(0.25'))throw Error("Slow playback shortcut missing");
if(!shortcuts.includes('case ">":{video.playbackRate=Math.min(2'))throw Error("Fast playback shortcut missing");
if(!h.includes("0.25×–2×"))throw Error("Playback speed shortcut guide missing");


// Touch seek gestures use the latest seekable range, including live DVR windows.
if(!pg.includes("function getSeekRange()")||!pg.includes("video.seekable.length"))throw Error("Touch gestures must discover DVR seekable ranges");
if(!pg.includes("clamp(before + delta, range.start, range.end)"))throw Error("Touch seek must clamp to the active DVR/VOD range");
if(!/if\s*\(pointer\s*&&\s*event\.pointerId\s*===\s*pointer\.id\)\s*\{\s*pointer\s*=\s*null;\s*lastTap\s*=\s*\{\s*at:\s*0,\s*zone:\s*""\s*\};\s*clearGestureFeedback\(\);?\s*\}/.test(pg))throw Error("Cancelled touch gestures must clear double-tap state and feedback");
if(!pgc.includes(".player-stage:not(.player-gestures-disabled)>video{touch-action:none;}"))throw Error("Enabled touch gestures must prevent browser pan cancellation");


// Caption menus must exclude metadata, chapter and description text tracks while retaining native track indexes.
if(!settings.includes('function captionTrackEntries(tracks)')||!settings.includes('["captions","subtitles",""].includes(String(track.kind||"").toLowerCase())'))throw Error("Caption selector must omit non-caption text tracks");
if(!settings.includes("preferredTrack(captionEntries,captionLanguage,savedCaption)"))throw Error("Caption language preference must resolve against visible caption tracks");

if(!settings.includes('const audioEntries=Array.from(ats||[]).map((track,index)=>({track,index}))')||!settings.includes("preferredTrack(audioEntries,audioLanguage,savedAudio)"))throw Error("Saved regional audio language preferences must resolve through indexed audio tracks");
if(!settings.includes("nativeDefaultAudioIndex=enabledIndex>=0?enabledIndex:0")||!settings.includes("ats?.length&&video.readyState>=1"))throw Error("Native default audio must be captured only after media metadata is available");
if(!settings.includes("nativeDefaultAudioIndex=enabledIndex>=0?enabledIndex:0")||!settings.includes('audio.value==="-1"?i===nativeDefaultAudioIndex:i===Number(audio.value)'))throw Error("Default audio selection must respect the browser-provided native track rather than blindly choosing the first track");
if(!settings.includes('video.addEventListener("emptied",()=>{nativeDefaultAudioIndex=-1;refreshTracks()})'))throw Error("Native audio default must be recalculated when the media source changes");
const recovery=read("player-resilience.js");if(!recovery.includes('const onError=()=>{if(id!==recoveryId)return;stopRecovery();show("Source unavailable · Check the video URL or try another stream",true)}')||!recovery.includes("recoveryCleanup=()=>{video.removeEventListener(\"loadedmetadata\",restore);video.removeEventListener(\"error\",onError)}"))throw Error("Recovery source errors must route through centralized listener/timer cleanup");
if(!recovery.includes('video.addEventListener("loadedmetadata",restore,{once:true});video.addEventListener("error",onError,{once:true});try{video.load()}catch{stopRecovery();show("Could not restart this source · Check the video URL",true)}'))throw Error("Thrown video.load errors must route through centralized recovery cleanup");
if(!recovery.includes('stopRecovery();if(autoplay&&!backdrop.hidden)video.play().catch(()=>show("Video is ready · Press Play to continue"));else hide()}'))throw Error("Recovery must not autoplay after player is closed");
if(!recovery.includes("recoveryCleanup=()=>{video.removeEventListener(\"loadedmetadata\",restore);video.removeEventListener(\"error\",onError)}")||!recovery.includes('if(recovering){recoveryId++;stopRecovery()}'))throw Error("Recovery listeners must be cleaned and invalidated when the media source changes");


// Caption/audio selector status is specific and announces user selections through the polite status region.
for(const token of ["captionSummary","audioSummary","Captions off","Captions: ","Audio: Default","Audio: "])if(!settings.includes(token))throw Error("Accessible caption/audio selection feedback missing: "+token);


// Native text/audio track changes must keep player selectors and persisted preferences synchronized.
if(!settings.includes("function syncExternalCaptionChange()")||!settings.includes('video.textTracks.addEventListener?.("change",syncExternalCaptionChange)'))throw Error("Native caption track changes must sync the selector and saved language");
if(!settings.includes("function syncExternalAudioChange()")||!settings.includes('video.audioTracks?.addEventListener?.("change",syncExternalAudioChange)'))throw Error("Native audio track changes must sync the selector and saved language");


// Shortcut help must distinguish directional seek/volume modifiers and document caption-size cycling.
const shortcutGuide=h.slice(h.indexOf('id="playerShortcutGuide"'),h.indexOf('</div>',h.indexOf('id="playerShortcutGuide"')));
for(const token of ['Shift</kbd> + <kbd>←</kbd>/<kbd>→</kbd> seek 10 sec','Shift</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd> volume 10%','<kbd>C</kbd> cycle caption size','<kbd>Alt+C</kbd> captions on/off'])if(!shortcutGuide.includes(token))throw Error("Shortcut guide is missing or ambiguous: "+token);


// Static assets should prefer fresh network responses and use cached assets only as fallback.
if(!sw.includes("const networkFirst = Promise.race(["))throw Error("Static assets must race network refresh against a bounded timeout");
if(!sw.includes("return (await cachedAsset()) || response || Response.error();"))throw Error("Failed HTTP responses must fall back to cached asset or network error");
if(!sw.includes("const refresh = fetch(request).then(async response => {")||!sw.includes("event.waitUntil(refresh.then(() => undefined).catch(() => {}))"))throw Error("Timed-out assets should continue refreshing cache in the background");
if(sw.includes("if (cached) return cached;"))throw Error("Static assets must not return stale cache before network refresh");

// Failed navigation HTTP responses should recover with the cached app shell.
if(!sw.includes('if(response?.ok)return response;')||!sw.includes('return response||Response.error();'))throw Error("Navigation should use the network response or cached shell fallback");
if(!sw.includes('cache.match("./index.html")'))throw Error("Offline navigation must attempt cached app shell fallback");


// Continue Watching hub acts as an accessible modal with focus restoration/trapping.
if(!h.includes('id="resumeHub" hidden role="dialog" aria-modal="true" aria-labelledby="resumeHubTitle"'))throw Error("Resume Hub must expose dialog semantics");
if(!h.includes('id="resumeHubTitle" tabindex="-1"'))throw Error("Resume Hub needs a focusable labelled heading");
for(const token of ["let returnFocus=null;","close.focus({preventScroll:true})","returnFocus.focus({preventScroll:true})","event.key===\"Escape\"","event.key!==\"Tab\"","first.focus()","last.focus()","closeHub();if(typeof playMovie==="])if(!read("resume-hub.js").includes(token))throw Error("Resume Hub keyboard/focus behavior missing: "+token);
// Quick-action palette preserves the opener focus, safely navigates empty result sets and exposes selected options.
const palette=read("command-palette.js");
for(const token of ["let panel,input,list,trigger,openState=false,returnFocus=null,activeIndex=-1;","if(!rows.length)return;","returnFocus.focus({preventScroll:true})","button.setAttribute(\"aria-selected\",\"false\")","button.onfocus=()=>{activeIndex=index;button.setAttribute(\"aria-selected\",\"true\")","empty.setAttribute(\"role\",\"status\")"])if(!palette.includes(token))throw Error("Command palette focus/navigation regression: "+token);
if(!palette.includes("if(!rows.length)return;")||!palette.includes("(current+delta+rows.length)%rows.length"))throw Error("Palette arrow navigation must guard empty lists before modulo");
// Watch Later changes roll back failed persistence and synchronize other same-origin tabs.
const watchLater=read("watch-later.js");
for(const token of ["return false;","Watch Later could not be saved","if(!save()){items.shift();return false}","if(!save())items=previous","window.addEventListener(\"storage\",event=>{if(event.key===key())"])if(!watchLater.includes(token))throw Error("Watch Later persistence regression: "+token);
// Command palette and Watch Later refinements must invalidate the app shell.
// Collection import/create must roll back in-memory mutations if storage fails.
const collectionSource=read("collections.js");
for(const token of ["const snapshot=collections.map(item=>({...item,items:[...item.items],coverOrder:[...(item.coverOrder||[])]}));","collections=snapshot;","Your shelves were restored","if(!saveCollections()){collections=collections.filter(item=>item.id!==id);render();return {ok:false,reason:\"Could not save this collection on your device\"}"])if(!collectionSource.includes(token))throw Error("Collection transaction regression missing: "+token);
// Collection transaction changes ship in the refreshed app shell.
// A stalled network fetch should not block cached assets indefinitely.
if(!sw.includes("setTimeout(()=>resolve(null),4500)"))throw Error("Static asset network requests must have a bounded fallback delay");
if(!sw.includes("Promise.race([")||!sw.includes("finally(()=>clearTimeout(timeoutId))"))throw Error("Asset timeout race must clean its timer");
if(!sw.includes("const refresh = fetch(request).then(async response => {"))throw Error("Background asset refresh should still populate cache after timeout");


// API requests must enforce a deadline even when AbortController is unavailable.
const apiSource=read("app.js");
if(!apiSource.includes('Promise.race([request,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error("Request timed out. Check your connection and try again.")),15000)})])'))throw Error("API requests need a timeout fallback when AbortController is unavailable");
if(!apiSource.includes('controller.abort();reject(new Error("Request timed out. Check your connection and try again."))'))throw Error("AbortController API timeout should reject promptly with a clear message");


// Player resilience cancels deferred work and pending recovery on pagehide.
const playerLifecycleResilience=read("player-resilience.js");
if(!playerLifecycleResilience.includes('window.addEventListener("pagehide",()=>{clearTimeout(waitingTimer);clearTimeout(stallRecoveryTimer);stalledAt=0;if(recovering){recoveryId++;stopRecovery()}hide()})'))throw Error("Player must clear pending timers and recovery listeners on pagehide");
if(!playerLifecycleResilience.includes('document.addEventListener("visibilitychange",()=>{if(document.hidden){clearTimeout(stallRecoveryTimer);if(video.paused)hide()}else if(active()&&stalledAt&&video.readyState<3){scheduleStallRecovery()}})'))throw Error("Hidden page must cancel and visible page must re-arm stall recovery work");


// Navigation network fetches have a bounded wait and retain background shell refresh.
const navigationSW=read("sw.js");
if(!navigationSW.includes('setTimeout(()=>resolve(null),4500)'))throw Error("Navigation must have bounded network wait");
if(!navigationSW.includes('const navigation=Promise.race([network,new Promise(resolve=>{timeoutId=setTimeout(()=>resolve(null),4500)})])'))throw Error("Navigation should race network against timeout");
if(!navigationSW.includes('event.waitUntil(network.then(()=>undefined).catch(()=>{}))'))throw Error("Timed-out navigation should still refresh the shell cache in background");
if(!/const SHELL_CACHE = "storyspace-shell-v\d+"/.test(navigationSW))throw Error("Service worker shell cache must use a versioned cache key");

 
// Navigation cache failures must never convert a valid network response into an error.
if(!navigationSW.includes('const shellPromise=caches.open(SHELL_CACHE).catch(()=>null)'))throw Error("Navigation cache open failures must be tolerated");
if(!navigationSW.includes('if(cache)try{await cache.put("./index.html",response.clone())}catch{/* Cache quota must not block navigation. */}'))throw Error("Shell cache writes must be guarded when Cache Storage is unavailable");
if(!navigationSW.includes('if(cache)try{const fallback=await cache.match("./index.html");if(fallback)return fallback}catch{/* Cache access failure should not block the network response. */}'))throw Error("Shell cache reads must not block navigation fallback");
if(!navigationSW.includes('return response||Response.error();'))throw Error("Network response must remain fallback when cache lookup fails");

 
// Runtime/shell cache lookup failures are non-fatal to network-first asset delivery.
if(!navigationSW.includes('const runtimePromise = caches.open(RUNTIME_CACHE).catch(() => null)'))throw Error("Runtime cache open failures must be tolerated");
if(!navigationSW.includes('const shellPromise = caches.open(SHELL_CACHE).catch(() => null)'))throw Error("Shell cache open failures must be tolerated during asset requests");
if(!navigationSW.includes('return (runtime && await runtime.match(request)) || (shell && await shell.match(request)) || null;'))throw Error("Asset cache reads must guard unavailable cache handles");
if(!navigationSW.includes('Cache read failures should not reject the fetch event.'))throw Error("Asset cache read failure must be contained");

 
// Up-next countdown pauses in hidden tabs and releases timers on pagehide.
if(!next.includes("function startTimer(reset=true)"))throw Error("Up-next timer must preserve remaining time when resumed");
if(!next.includes('document.addEventListener("visibilitychange",()=>{if(document.hidden){stopTimer();'))throw Error("Up-next countdown must pause when tab is hidden");
if(!next.includes('else if(!panel.hidden&&auto.checked&&remaining>0)startTimer(false)'))throw Error("Up-next countdown must resume with preserved remaining time");
if(!next.includes('window.addEventListener("pagehide",clear)'))throw Error("Up-next timers must be cleaned up on pagehide");
if(!next.includes("timer=setTimeout(tick,1000)"))throw Error("Up-next countdown must use cancellable timeout");

 
// Media server API calls (except explicitly signalled chunk uploads) have bounded deadlines.
const uploads=read("media-uploads.js");
if(!uploads.includes('"Media server request timed out after "+Math.round(deadlineMs/1000)+" seconds.'))throw Error("Media server API requests need configurable timeout messaging");
if(!uploads.includes("const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>{controller?.abort();reject(new Error("))throw Error("Media API requests should race against a deadline");
if(!uploads.includes("Promise.race([fetchPromise,deadline])"))throw Error("Media API timeout must work even without AbortController");
if(!uploads.includes("...fetchOptions,credentials:\"omit\",headers:requestHeaders"))throw Error("Media requests must preserve caller options and omit credentials");
if(!uploads.includes("!options.signal&&typeof AbortController!==\"undefined\"?new AbortController():null"))throw Error("Upload chunk cancellation signals must be preserved");


// Media uploader timeouts distinguish ordinary API requests from explicitly long chunk uploads.
if(!uploads.includes('const {timeoutMs:deadlineMs=25000,...fetchOptions}=options'))throw Error("Media request deadlines must be configurable per request");
if(!uploads.includes('body:blob,timeoutMs:120000'))throw Error("Chunk uploads must retain their 120-second deadline");
if(!uploads.includes('Math.round(deadlineMs/1000)'))throw Error("Deadline errors should report their configured duration");
if(!uploads.includes('const catalog=await request(root,"/api/catalog",token,{headers:{"x-storyspace-admin-token":token},cache:"no-store"})'))throw Error("Admin catalog refresh must use bounded request helper");
if(!uploads.includes('request(root,"/api/catalog",cfg.uploadToken||"",{cache:"no-store"})'))throw Error("Community catalog refresh must use bounded request helper");
if(!uploads.includes('const healthData=await request(root,"/health","",{cache:"no-store",timeoutMs:8000})'))throw Error("Media connection validation must be bounded");


// Community library retains the last public catalog for offline display without blocking server refresh.
const communityUploads=read("media-uploads.js");
for(const token of ["storyspace.communityCatalog.v1:","cached.root===root&&Array.isArray(cached.items)","saveCommunityCatalogCache(root,items)","items=readCommunityCatalogCache(root)||[]","Offline · showing saved catalog","communityCatalogStatus"])if(!communityUploads.includes(token))throw Error("Offline community catalog cache behavior missing: "+token);


// Continue Watching hub refreshes saved progress from other tabs and preserves keyboard focus during updates.
const resumeHub=read("resume-hub.js");
for(const token of ["event.key===\"storyspace.resumePoints\"||event.key===null","window.addEventListener(\"focus\",()=>{if(hub.hidden)render()})","document.addEventListener(\"visibilitychange\",()=>{if(!document.hidden&&hub.hidden)render()})","resume.dataset.resumeAction=\"resume\"","remove.dataset.resumeAction=\"clear\"","focus({preventScroll:true})"])if(!resumeHub.includes(token))throw Error("Continue Watching live-sync behavior missing: "+token);


// Expired upload sessions are cleaned periodically without deleting sessions currently locked by active requests.
const mediaServerSource=read("../home-media/server.mjs");
if(!mediaServerSource.includes("if(sessionLocks.has(id))continue;"))throw Error("Expired-session cleanup must skip locked uploads");
if(!mediaServerSource.includes("sessionLocks.has(match[1])"))throw Error("Orphan cleanup must skip media files with an active upload lock");
if(!/const uploadSessionCleanup=setInterval\(\(\)=>\{[\s\S]*?removeExpiredUploadSessions\(\)[\s\S]*?cleanupOrphanedMediaFiles\(\)\.catch/.test(mediaServerSource))throw Error("Upload and orphan cleanup must run periodically");
if(!mediaServerSource.includes("uploadSessionCleanup.unref?.()"))throw Error("Session cleanup timer must not hold the server process open");
if(!mediaServerSource.includes("Upload already completed and cannot be cancelled"))throw Error("Server must distinguish completed uploads from missing sessions on DELETE");
if(!mediaServerSource.includes("Orphan cleanup skipped because the media catalog could not be read"))throw Error("Orphan cleanup must fail closed if catalog state is unreadable");
if(!mediaServerSource.includes("referenced.has(entry.name)||sessionLocks.has(match[1])"))throw Error("Orphan cleanup must preserve catalog and active-session media");
const directAdminUploadSource=mediaServerSource.slice(mediaServerSource.indexOf('if(url.pathname==="/admin/upload"&&req.method==="POST")'),mediaServerSource.indexOf('  const match=url.pathname.match(/^\\/media\\/',mediaServerSource.indexOf('if(url.pathname==="/admin/upload"&&req.method==="POST")')));
if(!directAdminUploadSource.includes("return withSessionLock(id,async()=>{"))throw Error("Long-running owner uploads must hold a session lock during orphan cleanup");
if(!mediaServerSource.includes('url.pathname==="/admin/maintenance/cleanup"'))throw Error("Owner-only storage cleanup endpoint is missing");
if(!mediaServerSource.includes("orphanedBytes:orphaned.reclaimedBytes")||!m.includes("orphanedBytes")||!m.includes("reclaimed"))throw Error("Owner cleanup must report reclaimed storage to the media hub");
const mediaAdminMarkup=read("index.html");
if(!mediaAdminMarkup.includes('id="mediaCleanup"')||!mediaAdminMarkup.includes('id="mediaCleanupStatus"'))throw Error("Media hub must expose owner storage cleanup controls");
if(!mediaAdminMarkup.includes("On browsers with tab-lock support, queue and active-upload status sync across tabs"))throw Error("Media hub must explain cross-tab upload coordination");


// Player stall recovery uses bounded exponential backoff and resumes scheduling when a hidden tab becomes visible.
const recoveryCooldown=read("player-resilience.js");
for(const token of ["autoRecoveryAttempts=0","function scheduleStallRecovery()","autoRecoveryAttempts>=3","8500*Math.pow(2,autoRecoveryAttempts)","autoRecoveryAttempts=0;lastAutoRecoveryAt=0","else if(active()&&stalledAt&&video.readyState<3){scheduleStallRecovery()}"])if(!recoveryCooldown.includes(token))throw Error("Player recovery cooldown/visibility behavior missing: "+token);


// Upload-session cleanup tolerates a missing staging directory, reports removals, and isolates per-session filesystem failures.
const cleanupServer=read("../home-media/server.mjs");
for(const token of ["if(error.code===\"ENOENT\")return removed;","if(sessionLocks.has(id))continue;","return removed;","Could not remove expired upload session","Initial upload session cleanup failed"])if(!cleanupServer.includes(token))throw Error("Upload cleanup resilience missing: "+token);


// Upload initialization rolls back partial staging files when session metadata cannot be persisted.
const initSource=read("../home-media/server.mjs");
if(!initSource.includes("Session creation is atomic from the client's perspective"))throw Error("Upload initialization must document transactional cleanup");
if(!initSource.includes('fs.rmSync(files.data+".tmp",{force:true});'))throw Error("Upload initialization must remove a failed metadata temp file");
if(!/fs\.rmSync\(files\.part,\{force:true\}\);\s*throw error;/.test(initSource))throw Error("Upload initialization must remove its orphaned partial file");
const chunkRollbackSource=read("../home-media/server.mjs");
for(const token of ["fs.truncateSync(files.part,current)","Chunk rollback failed; upload session was discarded","offset:current"])if(!chunkRollbackSource.includes(token))throw Error("Failed upload chunks must roll back to the last committed offset: "+token);


// Search results use watch-history affinity and expose language alongside genre, type and year filters.
const searchRanking=read("app.js");
if(!searchRanking.includes("genreAffinity+=Math.min(1.8,overlap*.55)*recency*completion"))throw Error("Search ranking must include recency- and completion-weighted watch-history genre affinity");
if(!searchRanking.includes('languageControl=$("browseLanguage")'))throw Error("Browse filters must include language selection");
if(!searchRanking.includes('languageControl.value.toLowerCase()'))throw Error("Browse language filter must be applied to results");


// Player track pickers expose language and accessibility/channel metadata when available.
const playerSettings=read("player-settings.js");
if(!playerSettings.includes("function trackLabel(track,index,kind)"))throw Error("Player track labels should include descriptive metadata");
if(!playerSettings.includes("trackLabel(track,entry.index,\"caption\")"))throw Error("Caption picker must use descriptive track labels");
if(!playerSettings.includes("trackLabel(ats[i],i,\"audio\")"))throw Error("Audio picker must use descriptive track labels");


// Profile and watchlist changes sync across tabs without switching the active profile.
const profileSyncSource=read("app.js");
if(!profileSyncSource.includes('window.addEventListener("storage",event=>'))throw Error("Cross-tab profile sync must listen for storage updates");
if(!profileSyncSource.includes('event.key!==PROFILE_STORE||!event.newValue'))throw Error("Cross-tab sync must only consume profile-store changes");
if(!profileSyncSource.includes('(Number(local.updatedAt)||0)>(Number(remote.updatedAt)||0)?local:remote'))throw Error("Cross-tab profile sync must preserve the newer per-profile snapshot");
if(!profileSyncSource.includes('showToast("Profile and watchlist synced from another tab")'))throw Error("Cross-tab profile sync should announce applied changes");
if(!profileSyncSource.includes("const LIBRARY_OPS_PREFIX=\"storyspace.libraryOps.v1:\""))throw Error("Cross-device library conflict queue must be versioned");
if(!profileSyncSource.includes("async function reconcileLibraryOps(serverItems)"))throw Error("Cross-device library changes must be reconciled against server snapshots");
if(!profileSyncSource.includes("remoteAt>=(Number(op?.updatedAt)||0)"))throw Error("Newer server library changes must win over stale local operations");
if(!profileSyncSource.includes("queueLibraryOp(m.apiId,present)"))throw Error("Offline watchlist mutations must be queued before network requests");
if(!profileSyncSource.includes("Saved locally · will sync when you reconnect:"))throw Error("Failed watchlist writes must remain locally visible and retryable");
if(!profileSyncSource.includes("function clearLibraryOp(titleId,expected)"))throw Error("A completed stale request must not clear a newer watchlist intent");
if(!profileSyncSource.includes("const queuedOp=queueLibraryOp(m.apiId,present)"))throw Error("Each watchlist request must retain its own operation version");
if(!profileSyncSource.includes("clearLibraryOp(m.apiId,queuedOp)"))throw Error("Watchlist completion must clear only its matching queued operation");
if(!profileSyncSource.includes("ops[id]?.updatedAt===op.updatedAt&&ops[id]?.present===op.present&&ops[id]?.sequence===op.sequence"))throw Error("Background reconciliation must preserve newer in-flight watchlist changes");
if(!profileSyncSource.includes("const libraryWriteQueues=new Map()"))throw Error("Watchlist writes must be serialized per title to avoid out-of-order server state");
if(!profileSyncSource.includes("function sendLibraryOp(titleId,op)"))throw Error("Watchlist writes must share a per-title operation queue");
if(!profileSyncSource.includes("sequence:++libraryOpSequence"))throw Error("Rapid repeated watchlist actions need distinct operation identities even within one millisecond");
if(!profileSyncSource.includes("current.sequence!==expected?.sequence"))throw Error("Watchlist cleanup must match the exact operation sequence");
if(!profileSyncSource.includes("sendLibraryOp(m.apiId,queuedOp)"))throw Error("Interactive watchlist writes must use the serialized operation queue");
if(!profileSyncSource.includes("await sendLibraryOp(id,op)"))throw Error("Background watchlist reconciliation must use the serialized operation queue");



// Explicit offline media saves are bounded, removable, and restore playback after a network loss.
const offlinePlayer=read("player-offline.js");
if(!offlinePlayer.includes('const CACHE="storyspace-offline-media-v1",MAX_BYTES=250*1024*1024'))throw Error("Offline media cache must use a dedicated cache and bounded size");
if(!offlinePlayer.includes("cache.put(url,cachedResponse.clone())"))throw Error("Offline media save must persist the complete response");
if(!offlinePlayer.includes("async function evictForQuota(cache,requiredBytes,keepUrl)"))throw Error("Offline cache must evict least-recent copies before exhausting device quota");
if(!offlinePlayer.includes("if(requiredBytes>budget)"))throw Error("Oversized offline videos must be rejected before evicting saved copies");
if(!offlinePlayer.includes("const requiredReclaim=Math.max(reclaimForBudget,reclaimForQuota)"))throw Error("Offline quota eviction must preflight reclaimable capacity");
if(!offlinePlayer.includes("async function touchCached(url)"))throw Error("Offline cache recency must refresh when a saved video is played");
if(!offlinePlayer.includes('x-storyspace-cached-at'))throw Error("Offline cache entries must retain recency metadata for eviction");
if(!offlinePlayer.includes('error?.name!=="QuotaExceededError"'))throw Error("Quota errors must trigger a single safe eviction retry");
if(!offlinePlayer.includes('Math.min(500*1024*1024,quota*.35)'))throw Error("Offline cache must enforce a bounded per-origin storage budget");

if(!offlinePlayer.includes("async function removeOfflineEntry(url)")||!offlinePlayer.includes("return cache.delete(url)"))throw Error("Offline copies must be removable from device storage");
if(!offlinePlayer.includes('window.addEventListener("offline",()=>switchToCached()'))throw Error("Player must recover from a network loss using a saved copy");
if(!offlinePlayer.includes('window.addEventListener("online",restoreNetwork)'))throw Error("Player must restore the network stream after connectivity returns");
if(!offlinePlayer.includes("if(switching)return;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=\"\"}"))throw Error("Offline blob URLs must be released when the player closes or changes source");
if(!offlinePlayer.includes("getElementById(\"playerClose\")?.addEventListener(\"click\""))throw Error("Closing the player must release an offline blob URL");
if(!h.includes('id="playerOfflineToggle"')||!h.includes('src="player-offline.js"'))throw Error("Player offline controls must be available in the player UI");
if(!sw.includes('"./player-offline.js"'))throw Error("Offline playback module must be included in the service worker shell");


// Responsive browse and player settings retain usable controls at mobile widths.
const responsiveStyles=read("styles.css"),responsivePlayer=read("player-settings.css");
if(!responsiveStyles.includes("@media(max-width:640px)"))throw Error("Browse filters need a compact mobile layout");
if(!responsiveStyles.includes("grid-template-columns:repeat(2,minmax(0,1fr))"))throw Error("Browse controls must use a two-column mobile grid");
if(!responsivePlayer.includes("@media(max-width:620px)"))throw Error("Player settings need a mobile layout");
if(!responsivePlayer.includes(".player-volume-control,.player-settings-note,.player-offline-status,.player-offline-library-status,.player-offline-library{grid-column:1/-1}"))throw Error("Offline status and library summary must span the mobile player controls");

// Personalized search ranking is deterministic and responds to history, recency and completion.
const vm=require("node:vm"),rankingStart=a.indexOf("function currentDaypart(){"),rankingEnd=a.indexOf("function recordInterest(",rankingStart);
if(rankingStart<0||rankingEnd<=rankingStart)throw Error("Search ranking functions must remain independently testable");
const rankingContext={personalized:{preferences:{genres:[],moods:[],languages:[],balance:"explore"},history:[{id:1,count:4,at:Date.now()}]},personalFeedback:{},personalFeedbackKey:title=>title?.apiId!==undefined&&title?.apiId!==null?"api:"+String(title.apiId):"local:"+String(title?.id??""),movies:[{id:1,genre:"Sci-Fi",progress:60}],titleTokens:s=>String(s||"").split(/[,|]/).map(x=>x.trim().toLowerCase()).filter(Boolean)};
vm.runInNewContext(a.slice(rankingStart,rankingEnd)+";globalThis.__ranked=ranked;globalThis.__scoreTitle=scoreTitle;",rankingContext);
const rankTitles=[{id:2,genre:"Sci-Fi",score:7},{id:3,genre:"Drama",score:7}];
if(rankingContext.__ranked(rankTitles)[0].id!==2)throw Error("Recent Sci-Fi watch history should improve related search ranking");
const incomplete={id:4,genre:"Drama",score:8,progress:0},completed={id:4,genre:"Drama",score:8,progress:96};
if(!(rankingContext.__scoreTitle(incomplete)>rankingContext.__scoreTitle(completed)))throw Error("Nearly completed titles should receive a relevance penalty");
const firstOrder=rankingContext.__ranked(rankTitles).map(item=>item.id).join(",");
const secondOrder=rankingContext.__ranked(rankTitles).map(item=>item.id).join(",");
if(firstOrder!==secondOrder)throw Error("Personalized search ranking must be deterministic for a fixed session state");
rankingContext.personalized.preferences.genres=["Drama"];
if(!(rankingContext.__scoreTitle(rankTitles[1])>rankingContext.__scoreTitle(rankTitles[0])))throw Error("Explicit genre preferences should affect personalized relevance");

// TV directional navigation wraps at shelf boundaries and preserves reduced-motion support.
const tvNavigation=read("tv-navigation.js");
if(!tvNavigation.includes("const wrap=list.filter(e=>e!==cur)"))throw Error("TV remote navigation must wrap when no directional neighbor exists");
if(!tvNavigation.includes("editable(e.target)"))throw Error("TV remote navigation must not steal arrow keys from text inputs");
if(!tvNavigation.includes('matchMedia("(prefers-reduced-motion: reduce)")'))throw Error("TV focus scrolling must honor reduced-motion preferences");
if(!tvNavigation.includes('e.matches(":disabled")'))throw Error("TV navigation must skip controls disabled directly or by a fieldset");
if(!tvNavigation.includes('e.getAttribute("aria-disabled")==="true"'))throw Error("TV navigation must skip ARIA-disabled controls");
if(!tvNavigation.includes('e.closest("[hidden],[inert],[aria-hidden=\'true\']")'))throw Error("TV navigation must skip descendants of hidden, inert and aria-hidden regions");
if(!tvNavigation.includes("!e.isConnected"))throw Error("TV navigation must ignore detached stale focus candidates");


// Responsive navigation remains scrollable without shrinking touch controls below 40px.
const interactionPolish=read("interaction-polish.css");
if(!interactionPolish.includes(".main-nav{overflow-x:auto"))throw Error("Mobile navigation must scroll horizontally rather than clip links");
if(!interactionPolish.includes("scroll-snap-type:x proximity"))throw Error("Mobile navigation should gently snap to link targets");
if(!interactionPolish.includes("min-width:40px")||!interactionPolish.includes("min-height:40px"))throw Error("Top action controls need accessible touch targets");
if(!interactionPolish.includes("@media(prefers-reduced-motion:reduce){.main-nav"))throw Error("Navigation snapping must respect reduced motion");

// System high-contrast preferences strengthen visible keyboard focus and nav affordances.
if(!interactionPolish.includes("@media(prefers-contrast:more)"))throw Error("High-contrast mode must strengthen focus visibility");
if(!interactionPolish.includes("outline-width:3px"))throw Error("High-contrast keyboard focus needs a stronger outline");
if(!interactionPolish.includes(".nav-link:focus-visible,.nav-link[aria-current=\"page\"]"))throw Error("High-contrast navigation needs a distinct focus and current-page state");

// Create-and-save from story details keeps the user in context and saves atomically from the UI flow.
for(const token of ["collection-quick-create-toggle","collection-quick-create","createCollection(nameInput.value","created.items.unshift(identify(movie))","aria-expanded","collection-quick-create-status"])if(!read("collections.js").includes(token))throw Error("Story modal quick-create collection flow missing: "+token);
if(!read("collections.css").includes(".collection-quick-create"))throw Error("Story modal quick-create styles missing");
// GitHub Pages uploads must complete in a prerequisite job before deployment queries run artifacts.
const pagesWorkflow=fs.readFileSync(path.join(__dirname,"../../.github/workflows/storyspace-pages.yml"),"utf8");
const pagesBuild=pagesWorkflow.match(/\n  build:\n([\s\S]*?)\n  deploy:\n/);
const pagesDeploy=pagesWorkflow.match(/\n  deploy:\n([\s\S]*)$/);
if(!pagesBuild||!pagesDeploy)throw Error("GitHub Pages workflow must separate artifact packaging and deployment jobs");
if(!pagesBuild[1].includes("actions/upload-pages-artifact@"))throw Error("GitHub Pages build job must upload the deployable artifact");
if(!/\n    needs: build\n/.test(pagesDeploy[0])||!pagesDeploy[1].includes("actions/deploy-pages@"))throw Error("GitHub Pages deploy job must wait for the artifact-producing build job");

// Offline downloads can be managed as a local library without touching server originals.
if(!h.includes('id="playerOfflineClearAll"')||!h.includes('id="playerOfflineLibraryStatus"'))throw Error("Offline player must expose local library status and clear-all controls");
if(!offlinePlayer.includes("async function refreshOfflineLibrary()")||!offlinePlayer.includes('libraryClear?.addEventListener("click"'))throw Error("Offline library must report saved copies and expose clear-all behavior");
if(!offlinePlayer.includes('await cache.delete(request)')||!offlinePlayer.includes("original media on the server will not be deleted"))throw Error("Clearing offline copies must only remove local cached media");
if(!settingsCss.includes(".player-offline-library-status")||!settingsCss.includes(".player-offline-clear"))throw Error("Offline library controls need responsive player settings styles");
// The active shell cache is verified once below using its parsed numeric version.

if(!h.includes('id="playerOfflineLibrary"')||!h.includes('role="list" aria-label="Offline videos saved on this device"'))throw Error("Offline videos must be listed in an accessible local library");
if(!offlinePlayer.includes("async function withOfflineCacheLock(task)")||!offlinePlayer.includes('navigator.locks.request(OFFLINE_CACHE_LOCK,{mode:"exclusive"},task)'))throw Error("Offline cache mutations must coordinate safely across tabs");
if(!offlinePlayer.includes("async function readOfflineEntries()")||!offlinePlayer.includes('row.setAttribute("role","listitem")'))throw Error("Offline library must enumerate saved copies without exposing URL details");
if(!offlinePlayer.includes("async function removeOfflineEntry(url)")||!offlinePlayer.includes('remove.setAttribute("aria-label","Remove offline video "+(index+1))'))throw Error("Each offline video must have an accessible individual remove action");
if(!offlinePlayer.includes('await cache.delete(request)')||!offlinePlayer.includes("original media on the server will not be deleted"))throw Error("Clear-all must remove only local cached copies");
if(!offlinePlayer.includes('x-storyspace-cached-bytes'))throw Error("Offline cache must retain reliable local byte-size metadata");
if(!settingsCss.includes(".player-offline-entry")||!settingsCss.includes(".player-offline-library{grid-column:1/-1}"))throw Error("Offline video list needs a responsive, scrollable layout");
const shellCacheVersion=Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]);
if(!Number.isSafeInteger(shellCacheVersion)||shellCacheVersion<1)throw Error("Offline shell cache must carry a positive version number");

const offlineRuntimeSmoke=read("player-offline-smoke.js");
for(const token of ["OfflineCacheMock","individual remove should delete only the selected cached video","cancelling clear-all must preserve offline videos","secret-two|secret-three"])if(!offlineRuntimeSmoke.includes(token))throw Error("Offline player runtime regression coverage missing: "+token);

const tvRuntimeSmoke=read("tv-navigation-smoke.js");
for(const token of ["D-pad arrows should move to the nearest spatial neighbor","navigation should wrap at the directional edge","text inputs must retain arrow-key editing","hidden, inert and disconnected controls must be skipped","reduced-motion focus scrolling must be immediate"])if(!tvRuntimeSmoke.includes(token))throw Error("TV navigation runtime coverage missing: "+token);

for(const token of ["#subscriptionBackdrop:not([hidden])","#adminBackdrop:not([hidden])","#authBackdrop:not([hidden])","#preferencesBackdrop:not([hidden])","el.getAttribute(\"aria-disabled\")!==\"true\"","const wrap=list.filter(el=>el!==current)"])if(!a.includes(token))throw Error("Native Android TV navigation improvement missing: "+token);
if(!sw.includes('const OFFLINE_MEDIA_CACHE = "storyspace-offline-media-v1"')||!sw.includes("![SHELL_CACHE, RUNTIME_CACHE, OFFLINE_MEDIA_CACHE].includes(key)"))throw Error("Service-worker activation must preserve offline media downloads");
if(!read("sw-smoke.js").includes("offline media must survive a service-worker update"))throw Error("Offline media cache activation regression test missing");
const activeShellVersion=Number(sw.match(/const SHELL_CACHE = "storyspace-shell-v(\d+)"/)?.[1]||0);if(activeShellVersion<150)throw Error("Moderation audit history must update the PWA shell");

for(const token of ["ssCommunityDialog","ssCommunityPublicToggle","ssCommunityProfileList","ssCommunityReviews","ssAdminReviewList","ssAdminReportList","ssAdminReportRefresh","ssAdminAuditList","ssAdminAuditRefresh","serverNotificationBadge","serverNotificationSection","serverNotificationList","notificationsMarkAll"])if(!h.includes('id="'+token+'"'))throw Error("Missing community feature UI: "+token);for(const token of ["StoryspaceCommunityBridge","/social/profiles","/reviews/title/","/helpful","/reports","publicVisible"])if(!read("community.js").includes(token))throw Error("Missing community feature wiring: "+token);for(const token of ["story-compare.css","story-ratings.css","community.css","community.js","creator-dashboard.js","notifications.css","notifications.js"])if(!h.includes(token))throw Error("Missing linked frontend upgrade asset: "+token);
for(const token of ["/notifications","/read-all","storyspace:account-updated","serverNotificationBadge"])if(!read("notifications.js").includes(token))throw Error("Missing notification inbox wiring: "+token);
for(const token of ["mark-all-read should hide the zero-count badge","sign-out should hide the private inbox","/notifications/read-all"])if(!read("notifications-smoke.js").includes(token))throw Error("Notification UI regression coverage missing: "+token);
for(const token of ["/admin/reports","renderReports","DISMISSED","ACTIONED"])if(!read("creator-dashboard.js").includes(token))throw Error("Missing creator report moderation wiring: "+token);
for(const token of ["/admin/moderation/events","renderAudit"])if(!read("creator-dashboard.js").includes(token))throw Error("Missing moderation audit UI: "+token);
if(!read("index.html").includes("Moderation history"))throw Error("Missing moderation audit heading");
for(const token of ["/profile/export","accountData","deviceData"])if(!read("app.js").includes(token))throw Error("Missing private account data export wiring: "+token);
if(!read("index.html").includes("signed-in cloud data"))throw Error("Missing privacy export explanation");
for(const id of ["deleteAccountAction","accountDeleteDialog","accountDeletePassword","accountDeleteConfirmation","accountDeleteStatus"])if(!read("index.html").includes('id="'+id+'"'))throw Error("Missing account deletion control: "+id);
for(const token of ['api("/profile",{method:"DELETE",body:{password}})',"libraryOpsKey()","accountDeleteConfirmation"])if(!read("app.js").includes(token))throw Error("Missing guarded account deletion behavior: "+token);
if(!read("index.html").includes("Delete cloud account"))throw Error("Missing account deletion action label");
for(const token of [".account-delete-dialog","::backdrop",".danger-menu-action"])if(!read("styles.css").includes(token))throw Error("Missing account deletion styling: "+token);
for(const token of ["![1,2].includes(data.version)","data.version===2?data.deviceData:data","deviceData.personalFeedback","await api(\"/profile/export\")"])if(!read("app.js").includes(token))throw Error("Missing versioned private export/import support: "+token);


// Recent-search history: private to each local profile and bounded on-device.
const searchHistory = read("search-history.js");
const searchHistoryCss = read("search-history.css");
if (!h.includes("search-history.css") || !h.includes("search-history.js")) throw Error("Recent-search assets are not wired into the frontend");
if (!sw.includes("./search-history.css") || !sw.includes("./search-history.js")) throw Error("Recent-search assets are missing from the offline app shell");
for (const token of ["storyspace.searchHistory.v1:", "storyspace.activeProfile", "MAX_ENTRIES = 8", "function readEntries()", "function record(query)", "function remove(query)", "function clear()", "searchHistoryPanel", "aria-controls", "aria-expanded", "setTimeout"]) if (!searchHistory.includes(token)) throw Error("Recent-search behavior missing: " + token);
for (const token of [".search-history-panel", ".search-history-query", ".search-history-remove", "focus-visible", "prefers-reduced-motion"]) if (!searchHistoryCss.includes(token)) throw Error("Recent-search responsive/accessibility styles missing: " + token);
if (activeShellVersion < 153) throw Error("Recent-search feature must bump the PWA shell cache to v153");
const searchHistoryRuntime = read("search-history-smoke.js");
for (const token of ["duplicate searches", "eight entries", "individual entries", "profile-kids", "clear should remove"]) if (!searchHistoryRuntime.includes(token)) throw Error("Recent-search runtime regression coverage missing: " + token);


// Tabbed details experience preserves existing actions and accessible keyboard navigation.
const detailsTabs = read("title-details-tabs.js");
const detailsTabsCss = read("title-details-tabs.css");
const detailsTabsRuntime = read("title-details-tabs-smoke.js");
for (const id of ["detailsOverviewTab", "detailsReviewsTab", "detailsSimilarTab", "detailsOverviewPanel", "detailsReviewsPanel", "detailsSimilarPanel", "ssRatingPanel", "ssCommunityReviews", "similarStoriesRow", "modalShare", "modalCompare", "modalQueueAdd", "modalCollectionsToggle"]) if (!h.includes('id="' + id + '"')) throw Error("Missing details tab interface/action: " + id);
if (!h.includes("title-details-tabs.css") || !h.includes("title-details-tabs.js") || !sw.includes("./title-details-tabs.css") || !sw.includes("./title-details-tabs.js")) throw Error("Tabbed details assets are not wired into the PWA shell");
if (!h.includes('aria-labelledby="modalArtTitle"') || !h.includes('id="modalArtTitle"')) throw Error("Story details dialog must expose the current story title to assistive technology");
for (const token of ["aria-selected", "ArrowRight", "ArrowLeft", "Home", "End", "StoryspaceDetailsTabs", "reset", "moveFocus"]) if (!detailsTabs.includes(token)) throw Error("Details tab accessibility or keyboard behavior missing: " + token);
for (const token of [".details-tabs", ".details-tab.active", ".details-review-grid", "max-height", "prefers-reduced-motion"]) if (!detailsTabsCss.includes(token)) throw Error("Details tab responsive styling missing: " + token);
if (activeShellVersion < 154) throw Error("Tabbed details UI must bump the PWA shell cache to v154");
for (const token of ["ArrowRight", "ArrowLeft", "Home", "End", "arrow navigation should wrap", "reset should restore"]) if (!detailsTabsRuntime.includes(token)) throw Error("Details tab runtime regression coverage missing: " + token);


// Movie-card quick actions must be usable on touch and accessible by keyboard.
const cardSource = a.slice(a.indexOf("function card(m){"), a.indexOf("const KIDS_AGE_RATINGS"));
const actionHelperAt = cardSource.indexOf("const actionButton=");
const selectBranchAt = cardSource.indexOf("if(universeSelectMode&&state.list.has(m.id))");
if (actionHelperAt < 0 || selectBranchAt < 0 || actionHelperAt > selectBranchAt) throw Error("Movie-card action helper must be initialized before selection mode uses it");
for (const token of ['setAttribute("role","group")', 'setAttribute("aria-label"', 'e.key==="Enter"||e.key===" "', 'data-action="select"']) if (!cardSource.includes(token)) throw Error("Movie-card keyboard/group semantics missing: " + token);
for (const token of [".movie-card:focus-visible", ".mini-action:focus-visible", "@media(hover:none),(pointer:coarse)", "pointer-events:auto", "prefers-reduced-motion"]) if (!c.includes(token)) throw Error("Movie-card touch/focus styling missing: " + token);
if (activeShellVersion < 155) throw Error("Movie-card touch improvements must invalidate the PWA shell");


// Story-details focus restoration must preserve the opener and recover safely when it disappears.
const detailsModalFocus = read("details-modal-focus.js");
const detailsModalFocusRuntime = read("details-modal-focus-smoke.js");
if (!h.includes('<script src="details-modal-focus.js"></script>') || !sw.includes('"./details-modal-focus.js"')) throw Error("Story-details focus controller is not wired into the page and offline shell");
if (!h.includes('aria-describedby="modalDescription"')) throw Error("Story-details dialog must describe its content to assistive technology");
for (const token of ["storyspace:details-before-open", "storyspace:details-closed", "focusableSelector", "preventScroll", "isConnected"]) if (!detailsModalFocus.includes(token)) throw Error("Story-details focus restoration behavior missing: " + token);
for (const token of ["removedTrigger", "hiddenTrigger", "original movie-card trigger"]) if (!detailsModalFocusRuntime.includes(token)) throw Error("Story-details focus restoration regression coverage missing: " + token);
for (const token of ["storyspace:details-before-open", "storyspace:details-closed"]) if (!a.includes(token)) throw Error("Story-details focus events are not emitted: " + token);
for (const token of ["!overlay.contains(document.activeElement)", "(event.shiftKey?last:first).focus()", "document.activeElement===last"]) if (!a.includes(token)) throw Error("Dialog focus trap must recover focus from outside in both Tab directions: " + token);
for (const token of [".details-modal .modal-close:focus-visible", "min-width:44px", "min-height:44px"]) if (!detailsTabsCss.includes(token)) throw Error("Story-details close control focus/touch styling missing: " + token);
if (activeShellVersion < 156) throw Error("Story-details focus improvements must invalidate the PWA shell");


// Mobile bottom navigation, active filter chips and playback speed presets.
const mobileNav = read("mobile-bottom-nav.js");
const mobileNavCss = read("mobile-bottom-nav.css");
const discoveryRefinements = read("discovery-refinements.js");
const discoveryRefinementsCss = read("discovery-refinements.css");
const speedPresets = read("player-speed-presets.js");
const speedPresetsCss = read("player-speed-presets.css");
for (const id of ["mobileBottomNav", "activeBrowseFilters", "playerSpeedPresets"]) if (!h.includes('id="' + id + '"')) throw Error("Missing frontend refinement UI: " + id);
for (const asset of ["mobile-bottom-nav.js", "discovery-refinements.js", "player-speed-presets.js"]) if (!h.includes('<script src="' + asset + '"></script>') || !sw.includes('"./' + asset + '"')) throw Error("Frontend refinement script is not in the page and offline shell: " + asset);
for (const asset of ["mobile-bottom-nav.css", "discovery-refinements.css", "player-speed-presets.css"]) if (!h.includes('href="' + asset + '"') || !sw.includes('"./' + asset + '"')) throw Error("Frontend refinement stylesheet is not in the page and offline shell: " + asset);
for (const token of ["data-mobile-view", "data-mobile-action", "storyspace:view-changed", "mobile-search-focused", "mobile-keyboard-focused", "aria-current"]) if (!mobileNav.includes(token)) throw Error("Mobile navigation behavior missing: " + token);
for (const token of [".mobile-bottom-nav", "mobile-keyboard-focused", "safe-area-inset-bottom", "html.tv-mode", "focus-visible", "prefers-reduced-motion"]) if (!mobileNavCss.includes(token)) throw Error("Mobile navigation responsive/accessibility styling missing: " + token);
for (const token of ["activeBrowseFilters", "browseGenre", "browseType", "browseRating", "browseLanguage", "browseYear", "browseSort", "Remove ", "genre|mood|language|type|year", "emptySearchReset"]) if (!discoveryRefinements.includes(token)) throw Error("Search refinement behavior missing: " + token);
for (const token of [".active-filter-chip", ".empty-search-actions", "focus-visible", "prefers-reduced-motion"]) if (!discoveryRefinementsCss.includes(token)) throw Error("Search refinement styling missing: " + token);
for (const token of ["playerSpeedPresets", "playbackRate", "ratechange", "aria-pressed", "allowed", "storageKey"]) if (!speedPresets.includes(token)) throw Error("Playback speed preset behavior missing: " + token);
for (const token of [".player-speed-presets", '[aria-pressed="true"]', "min-height:42px", "prefers-reduced-motion"]) if (!speedPresetsCss.includes(token)) throw Error("Playback speed preset styling missing: " + token);
if (activeShellVersion < 157) throw Error("Mobile navigation, discovery and playback improvements must invalidate the PWA shell");

for (const token of ["function tokenize(query)", "function parseFilter(token)", "tokenize(searchInput.value)", "!parseFilter(token)"]) if (!discoveryRefinements.includes(token)) throw Error("Clear filters action must preserve quoted query tokens while removing query-style filters");


// Search-grid density preference and resilient poster rendering.
const browseLayout = read("browse-layout.js");
const browseLayoutRuntime = read("browse-layout-smoke.js");
const browseLayoutCss = read("browse-layout.css");
if (!h.includes('id="browseLayoutToggle"') || !h.includes('id="searchGrid"')) throw Error("Browse layout toggle or grid is missing");
if (!h.includes('<script src="browse-layout.js"></script>') || !sw.includes('"./browse-layout.js"') || !h.includes('href="browse-layout.css"') || !sw.includes('"./browse-layout.css"')) throw Error("Browse layout assets are not in the page and offline shell");
for (const token of ["movie-grid-compact", "localStorage", "aria-pressed", "storyspace.browseLayout.v1"]) if (!browseLayout.includes(token)) throw Error("Browse layout persistence/accessibility missing: " + token);
for (const token of ["compact", "comfortable", "storage", "aria-pressed"]) if (!browseLayoutRuntime.includes(token)) throw Error("Browse layout runtime regression coverage missing: " + token);
for (const token of [".poster-loading", ".poster-fallback", ".poster-unavailable", "@keyframes poster-shimmer", ".movie-grid.movie-grid-compact", "prefers-reduced-motion"]) if (!c.includes(token)) throw Error("Poster or compact-grid styling missing: " + token);
for (const token of ["poster-loading", "poster-fallback", "poster-unavailable", 'setAttribute("aria-pressed",String(state.list.has(m.id)))']) if (!a.includes(token)) throw Error("Movie-card image fallback or save-action state missing: " + token);
if (activeShellVersion < 158) throw Error("Poster and browse layout improvements must invalidate the PWA shell");


// Search suggestions and explainable profile-aware recommendations.
const searchSuggestions = read("search-suggestions.js");
const recommendationExplainer = read("recommendation-explainer.js");
const profileSpeedPresets = read("player-speed-presets.js");
const speedPresetsSmoke = read("player-speed-presets-smoke.js");
if (!h.includes('id="recommendationWhy"') || !h.includes('id="recommendationWhyReasons"')) throw Error("Recommendation explanation panel is missing");
for (const token of ["preferredGenres", "preferredMoods", "savedGenres", "currentDaypart", "StoryspaceRecommendationBridge", "A balanced pick"]) if (!a.includes(token)) throw Error("Recommendation explanation signal missing: " + token);
if (!h.includes('<script src="search-suggestions.js"></script>') || !sw.includes('"./search-suggestions.js"') || !h.includes('<script src="recommendation-explainer.js"></script>') || !sw.includes('"./recommendation-explainer.js"')) throw Error("Search/recommendation modules are not wired into the app shell");
if (!h.includes('href="search-suggestions.css"') || !sw.includes('"./search-suggestions.css"') || !h.includes('href="recommendation-explainer.css"') || !sw.includes('"./recommendation-explainer.css"')) throw Error("Search/recommendation styles are not included in the offline shell");
for (const token of ["aria-autocomplete", "aria-activedescendant", "ArrowDown", "ArrowUp", "Escape", "role", "searchSuggestionOption"]) if (!searchSuggestions.includes(token)) throw Error("Search suggestions keyboard/ARIA behavior missing: " + token);
for (const token of ["storyspace:details-opened", "storyspace:interest-updated", "recommendation-reason"]) if (!recommendationExplainer.includes(token)) throw Error("Recommendation explanation render/accessibility missing: " + token);
for (const token of ["storyspace.playbackSpeed.v1:", "loadedmetadata", "ratechange", "storyspace:profile-changed", "aria-pressed"]) if (!profileSpeedPresets.includes(token)) throw Error("Profile-aware playback-speed persistence missing: " + token);
for (const token of ["persist per profile", "loadedmetadata", "native selector changes"]) if (!speedPresetsSmoke.includes(token)) throw Error("Playback speed persistence runtime test missing: " + token);
for (const token of [".search-suggestions", "[aria-selected=\"true\"]", "focus-visible"]) if (!read("search-suggestions.css").includes(token)) throw Error("Search suggestion styling missing: " + token);
for (const token of [".recommendation-why", ".recommendation-reason", "prefers-reduced-motion"]) if (!read("recommendation-explainer.css").includes(token)) throw Error("Recommendation explanation styling missing: " + token);
if (!h.includes('id="playerSpeedSavedNote"') || !read("player-speed-presets.css").includes(".player-speed-saved-note")) throw Error("Saved speed preference hint is missing");
if (activeShellVersion < 159) throw Error("Search suggestions, recommendation explanations and profile-aware playback speed must invalidate the PWA shell");


// My Universe watch-status filters and collection detail insights.
const universeStatusFilter = read("universe-status-filter.js");
const universeStatusRuntime = read("universe-status-filter-smoke.js");
const collectionInsights = read("collection-insights.js");
const collectionInsightsRuntime = read("collection-insights-smoke.js");
const collectionInsightsCss = read("collection-insights.css");
const universeStatusCss = read("universe-status-filter.css");
for (const token of ['id="universeStatusFilter"', 'id="collectionInsights"']) if (!h.includes(token)) throw Error("Universe status or collection insights UI missing: " + token);
for (const asset of ["universe-status-filter.js", "collection-insights.js"]) if (!h.includes('<script src="' + asset + '"></script>') || !sw.includes('"./' + asset + '"')) throw Error("New frontend controller is not wired into the online/offline shell: " + asset);
for (const asset of ["universe-status-filter.css", "collection-insights.css"]) if (!h.includes('href="' + asset + '"') || !sw.includes('"./' + asset + '"')) throw Error("New frontend styles are not wired into the online/offline shell: " + asset);
for (const token of ["universeStatusFilter", "continue", "unstarted", "finished", "StoryspaceUniverseBridge"]) if (!a.includes(token) && !universeStatusFilter.includes(token)) throw Error("My Universe watch-status filtering missing: " + token);
if (!collectionInsights.includes("storyspace:collection-detail-rendered") || !collections.includes("storyspace:collection-detail-rendered")) throw Error("Collection insight render event is missing");
for (const token of ["savedCount", "genreCount", "inProgress", "finished", "runtimeMinutes"]) if (!collectionInsights.includes(token)) throw Error("Collection insight calculation missing: " + token);
for (const token of ["collection-detail-rendered", "collection:null"]) if (!collections.includes(token)) throw Error("Collection insight cleanup event missing: " + token);
for (const token of ["progress classification", "boundaries", "refresh"]) if (!universeStatusRuntime.includes(token)) throw Error("Universe status runtime coverage missing: " + token);
for (const token of ["genre mix", "runtime estimate", "reset"]) if (!collectionInsightsRuntime.includes(token)) throw Error("Collection insights runtime coverage missing: " + token);
for (const token of [".collection-insights", ".collection-insight", "max-width:440px"]) if (!collectionInsightsCss.includes(token)) throw Error("Collection insight responsive styling missing: " + token);
if (!universeStatusCss.includes(".universe-status-filter")) throw Error("Universe status filter styling missing");
if (activeShellVersion < 160) throw Error("Universe status and collection insights upgrades must invalidate the PWA shell");


// My Universe pulse quick filters, live counts and average watch progress.
const universePulseSource = read("universe-pulse.js");
const universePulseRuntime = read("universe-pulse-smoke.js");
const universePulseStyles = read("universe-pulse.css");
if (!h.includes('id="universePulse"') || !h.includes('id="universePulseProgressTrack"')) throw Error("My Universe pulse summary UI is missing");
if (!h.includes('<script src="universe-pulse.js"></script>') || !sw.includes('"./universe-pulse.js"')) throw Error("My Universe pulse controller is not in the online/offline shell");
if (!h.includes('href="universe-pulse.css"') || !sw.includes('"./universe-pulse.css"')) throw Error("My Universe pulse stylesheet is not in the online/offline shell");
if (!a.includes('storyspace:universe-rendered') || !a.includes('saved:savedMovies,visible:universeItems,status')) throw Error("My Universe pulse render event is missing");
for (const token of ['data-universe-status="all"', 'data-universe-status="continue"', 'data-universe-status="unstarted"', 'data-universe-status="finished"', 'aria-pressed="true"']) if (!h.includes(token)) throw Error("Quick watch-status filter UI is missing: " + token);
for (const token of ["averageProgress", "watched", "aria-valuetext", "storyspace:universe-rendered", "select.dispatchEvent"]) if (!universePulseSource.includes(token)) throw Error("Universe pulse behavior missing: " + token);
for (const token of ["status counts", "average progress", "quick filter", "dropdown sync", "empty state"]) if (!universePulseRuntime.includes(token)) throw Error("Universe pulse runtime coverage missing: " + token);
for (const token of [".universe-pulse", ".universe-pulse-filter", ".universe-pulse-track", "max-width:460px", "prefers-reduced-motion"]) if (!universePulseStyles.includes(token)) throw Error("Universe pulse responsive/accessibility styles missing: " + token);
if (activeShellVersion < 161) throw Error("Universe pulse UI must invalidate the PWA shell cache");

 
// Time-budget discovery planner and explicit demo-stream handling.
const sessionPlannerSource=read("session-planner.js");
const sessionPlannerStyles=read("session-planner.css");
const kidsModeHandler=a.slice(a.indexOf("async function handleKidsModeToggle"),a.indexOf("async function handleKidsAgeBandChange"));
if(!kidsModeHandler.includes("storyspace:kids-mode-changed"))throw Error("Kids Mode toggle must refresh session planner visibility immediately");
const sessionPlannerRuntime=read("session-planner-smoke.js");
if(!h.includes("session-planner.js")||!h.includes("session-planner.css"))throw Error("Session planner assets are not wired into the page");
for(const asset of ["session-planner.js","session-planner.css"])if(!sw.includes("./"+asset))throw Error("Session planner asset is missing from offline shell: "+asset);
for(const token of ["runtimeMinutes","function rank","storyspace:session-planner-updated","storyspace:profile-updated","storyspace:kids-mode-changed","canOpen","includeDemo","aria-pressed","role","No films with a known runtime"])if(!sessionPlannerSource.includes(token))throw Error("Session planner behavior missing: "+token);
for(const token of ["2h 08m","2 Seasons","Demo clip","time-budget fit","opt-in sample streams"])if(!sessionPlannerRuntime.includes(token))throw Error("Session planner regression coverage missing: "+token);
for(const token of [".session-planner",".session-planner-budget",".session-planner-card","focus-visible","prefers-reduced-motion","@media(max-width:560px)"])if(!sessionPlannerStyles.includes(token))throw Error("Session planner responsive/accessibility styling missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<163)throw Error("Session planner must invalidate the PWA shell cache");


// My Universe saved-date timeline, defensive date parsing and oldest-first ordering.
const universeTimelineSource=read("universe-timeline.js");
const universeTimelineStyles=read("universe-timeline.css");
const universeTimelineRuntime=read("universe-timeline-smoke.js");
if(!h.includes('id="universeTimeline"')||!h.includes('data-saved-window="week"')||!h.includes('data-saved-window="undated"'))throw Error("Saved Timeline controls are missing");
for(const asset of ["universe-timeline.js","universe-timeline.css"])if(!h.includes(asset)||!sw.includes("./"+asset))throw Error("Saved Timeline asset is missing from the online/offline shell: "+asset);
if(!a.includes("StoryspaceUniverseTimeline?.matches(m)")||!a.includes('sort==="oldest"')||!a.includes('order==="oldest"'))throw Error("Saved Timeline filtering or oldest-first sorting is not wired into My Universe");
for(const token of ["normalizeTimestamp","FUTURE_TOLERANCE","storyspace.universeSavedWindow.v1","storyspace:universe-rendered","aria-pressed","undated"])if(!universeTimelineSource.includes(token))throw Error("Saved Timeline controller behavior missing: "+token);
for(const token of ["7-day boundary","30-day boundary","seconds timestamps","future timestamp","undated records","invalid window"])if(!universeTimelineRuntime.includes(token))throw Error("Saved Timeline regression coverage missing: "+token);
for(const token of [".universe-timeline",".universe-timeline-filter","focus-visible","prefers-reduced-motion","max-width:640px"])if(!universeTimelineStyles.includes(token))throw Error("Saved Timeline responsive/accessibility styling missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<164)throw Error("Saved Timeline must invalidate the PWA shell cache");


// Collection pinning, pinned-first presentation and profile-local backup persistence.
const collectionPinsSource=read("collection-pins.js");
const collectionPinsStyles=read("collection-pins.css");
const collectionPinsRuntime=read("collection-pins-smoke.js");
if(!h.includes('id="collectionPinnedFilter"')||!h.includes('id="collectionPinnedSummary"')||!h.includes('id="collectionPinnedEmpty"'))throw Error("Pinned collection controls and empty state are missing");
for(const asset of ["collection-pins.js","collection-pins.css"])if(!h.includes(asset)||!sw.includes("./"+asset))throw Error("Collection pin assets are missing from the online/offline shell: "+asset);
if(!h.includes('<script src="collection-pins.js"></script>')||h.indexOf('collection-pins.js')>h.indexOf('collections.js'))throw Error("Collection pin helper must load before the collection controller");
for(const token of ["pinned: item.pinned === true","pinned: item.pinned === true","existing.pinned = existing.pinned === true || item.pinned === true","item.pinned===true","pinTools.reorder","pinTools.toggle","pinnedOnly"])if(!collections.includes(token))throw Error("Collection pin persistence or controls missing: "+token);
for(const token of ["pinned","summarize","Stable","toggle","reorder","cross-group"])if(!collectionPinsSource.includes(token))throw Error("Collection pin helper behavior missing: "+token);
for(const token of ["legacy backups","stable pinned-first order","toggle pin","cross-group reorder","pinned-only view","pin counts"])if(!collectionPinsRuntime.includes(token))throw Error("Collection pin regression coverage missing: "+token);
for(const token of [".collection-shelf-pin","[aria-pressed=\"true\"]",".collection-pinned-empty","focus-visible","prefers-reduced-motion"])if(!collectionPinsStyles.includes(token))throw Error("Collection pin responsive/accessibility styles missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<165)throw Error("Collection pins must invalidate the PWA shell cache");


// Collection cover personalization: per-shelf persistence, editor and backup compatibility.
const collectionCoversSource=read("collection-covers.js");
const collectionCoversRuntime=read("collection-covers-smoke.js");
const collectionCoverStyles=read("collections.css");
if(!h.includes('id="collectionCoverStyle"')||!h.includes('id="collectionCoverStyleEdit"'))throw Error("Collection cover creation and edit controls are missing");
if(!h.includes('<script src="collection-covers.js"></script>')||h.indexOf("collection-covers.js")>h.indexOf("collections.js")||!sw.includes('"./collection-covers.js"'))throw Error("Collection cover helper must load before collections and be cached offline");
for(const token of ["coverStyle: coverTools.normalize(item.coverStyle)","coverTools.imageLimit(coverStyle)","collectionCoverStyleEdit","$(\"collectionCoverStyle\").value","coverStyle:coverTools.normalize(coverStyle)"])if(!collections.includes(token))throw Error("Collection cover style persistence/render/edit missing: "+token);
for(const token of ["mosaic","spotlight","triptych","minimal","imageLimit","normalize"])if(!collectionCoversSource.includes(token))throw Error("Collection cover helper missing layout behavior: "+token);
for(const token of ["legacy cover style fallback","legacy artwork mode fallback","spotlight poster limit","triptych poster limit","minimal icon-only layout","invalid layout fallback"])if(!collectionCoversRuntime.includes(token))throw Error("Collection cover regression test missing: "+token);
for(const token of [".collection-mosaic--spotlight",".collection-mosaic--triptych",".collection-mosaic--minimal",".collection-cover-customizer","focus-visible","prefers-reduced-motion"])if(!collectionCoverStyles.includes(token))throw Error("Collection cover styling/accessibility missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<167)throw Error("Collection cover layouts must invalidate PWA shell cache");

 
// Dynamic collection artwork, drag/drop editor and profile-aware discovery balance.
const dynamicCoverSource=read("collection-covers.js");
const dynamicCoverRuntime=read("collection-covers-smoke.js");
const coverEditorSource=read("collection-cover-editor.js");
const coverEditorStyles=read("collection-cover-editor.css");
const discoveryPersonalSource=read("discovery-personalization.js");
const discoveryPersonalRuntime=read("discovery-personalization-smoke.js");
const discoveryPersonalStyles=read("discovery-personalization.css");
const mobileExperienceStyles=read("mobile-experience.css");
if(!h.includes('id="collectionCoverEditor"')||!h.includes('id="collectionCoverMode"'))throw Error("Collection artwork editor or mode UI is missing");
for(const asset of ["collection-cover-editor.js","discovery-personalization.js"])if(!h.includes(asset)||!sw.includes("./"+asset))throw Error("New controller is missing from the app/offline shell: "+asset);
for(const token of ["selectArtwork","normalizeMode","normalizeOrder","coverMode","coverOrder","top-rated","continue"])if(!dynamicCoverSource.includes(token))throw Error("Dynamic cover selection behavior missing: "+token);
for(const token of ["setCoverMode","setCoverOrder","coverTools.selectArtwork","coverOrder:coverTools.normalizeOrder"])if(!collections.includes(token))throw Error("Collection cover editor persistence missing: "+token);
for(const token of ["dragstart","drop","dataset.moveCover","setCoverOrder","setCoverMode","Reset smart mix"])if(!coverEditorSource.includes(token))throw Error("Cover editor drag/drop or accessible controls missing: "+token);
for(const token of ["comfort","balanced","explore","savePrefs","renderHome","storyspace:profile-updated"])if(!discoveryPersonalSource.includes(token))throw Error("Discovery balance integration missing: "+token);
if(!h.includes('id="discoveryTastePanel"')||!h.includes('data-discovery-balance="explore"'))throw Error("Discovery personalization panel is missing");
for(const token of ["normalizeBalance","savedCount","activityCount","genre weighting","empty state"])if(!discoveryPersonalRuntime.includes(token))throw Error("Discovery personalization runtime coverage missing: "+token);
for(const token of [".cover-editor-list","scroll-snap-type","min-height:42px","prefers-reduced-motion"])if(!coverEditorStyles.includes(token)&&!mobileExperienceStyles.includes(token))throw Error("Mobile cover-editor styling missing: "+token);
for(const token of [".discovery-taste-panel",".discovery-balance-option","max-width:420px","focus-visible"])if(!discoveryPersonalStyles.includes(token))throw Error("Discovery personalization responsive/accessibility styling missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<168)throw Error("Collection/discovery improvements must invalidate PWA shell cache");


// Profile-aware Viewing Insights: local metrics, honest recency, and responsive UI.
const viewingInsightsSource=read("viewing-insights.js");
const viewingInsightsStyles=read("viewing-insights.css");
const viewingInsightsRuntime=read("viewing-insights-smoke.js");
if(!h.includes('id="viewingInsights"')||!h.includes('id="viewingInsightsMetrics"')||!h.includes('id="viewingInsightsActivity"'))throw Error("Viewing Insights markup is missing");
for(const asset of ["viewing-insights.js","viewing-insights.css"])if(!h.includes(asset)||!sw.includes("./"+asset))throw Error("Viewing Insights assets are missing from the online/offline shell: "+asset);
for(const token of ["function summarize","interactions","topGenres","activity","resumePoints","storyspace:profile-data-updated","storyspace:profile-updated","storyspace:universe-rendered","This is not watch-time tracking"])if(!viewingInsightsSource.includes(token))throw Error("Viewing Insights behavior missing: "+token);
for(const token of ["seven-day event count","thirty-day event count","genre momentum compares current and previous windows","completed previews remain countable after resume progress is cleared","seconds timestamps normalize","negative timestamps are discarded"])if(!viewingInsightsRuntime.includes(token))throw Error("Viewing Insights regression coverage missing: "+token);
for(const token of [".viewing-insights-metrics","viewing-insight-metric",".viewing-insights-lower",".viewing-insights-activity","max-width:640px","prefers-reduced-motion"])if(!viewingInsightsStyles.includes(token))throw Error("Viewing Insights responsive/accessibility styling missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<169)throw Error("Viewing Insights must invalidate the PWA shell cache");


// Durable per-profile activity ledger, 7/30-day discovery trends and private analytics exports.
const activityInsightsSource=read("viewing-insights.js");
const activityInsightsStyles=read("viewing-insights.css");
const activityInsightsRuntime=read("viewing-insights-smoke.js");
for(const id of ["viewingInsightsRange","viewingInsightsExportCsv","viewingInsightsExportJson","viewingInsightsChart","viewingInsightsSelectedDay","viewingInsightsTrends","viewingInsightsTopTitles"])if(!h.includes('id="'+id+'"'))throw Error("Viewing Insights advanced control is missing: "+id);
for(const token of ['normalizeActivityLog','activityLog:normalizeActivityLog','p.activityLog=normalizeActivityLog','personalized.activityLog=normalizeActivityLog','recordActivityEvent(m,kind)','recordActivityEvent(title,"complete")','activityLog:normalizeActivityLog(personalized.activityLog)','deviceData.activityLog'])if(!a.includes(token))throw Error("Per-profile activity ledger integration missing: "+token);
for(const token of ["periodDays","genreMomentum","previousEvents","activeDays","exportAnalytics","text/csv","pointerup","ArrowLeft","ArrowRight"])if(!activityInsightsSource.includes(token))throw Error("Advanced Viewing Insights behavior missing: "+token);
for(const token of ["7/30-day trends","genre momentum","legacy compatibility","future events","duplicate event records"])if(!activityInsightsRuntime.includes(token))throw Error("Activity trend regression coverage missing: "+token);
for(const token of ['.viewing-insights-range','viewing-insights-chart-viewport','.viewing-insight-trend','.viewing-insights-top-titles','.viewing-insight-day[aria-pressed="true"]','max-width:640px','prefers-reduced-motion','touch-action:pan-y'])if(!activityInsightsStyles.includes(token))throw Error("Advanced dashboard/mobile styling missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<170)throw Error("Advanced Viewing Insights must invalidate the PWA shell cache");


// Discovery Studio Plus and extended My Universe bulk actions.
const discoveryPlusSource=read("discovery-studio-plus.js");
const discoveryPlusStyles=read("discovery-studio-plus.css");
const discoveryPlusRuntime=read("discovery-studio-plus-smoke.js");
const universeBulkSource=read("universe-bulk-plus.js");
if(!h.includes("discovery-studio-plus.js")||!h.includes("universe-bulk-plus.js")||!h.includes("discovery-studio-plus.css"))throw Error("Discovery/bulk modules are not wired into the page");
for(const id of ["universeSelectUnfinished","universeSelectUnstarted","universeAddWatchLater","universeExportSelected"])if(!h.includes('id="'+id+'"'))throw Error("Missing My Universe bulk action: "+id);
for(const token of ["getVisible","getSelected","setMode","setSelection","universeVisibleItems"])if(!a.includes(token))throw Error("My Universe selection bridge missing: "+token);
for(const token of ["analyzeTaste","pickRecommendation","because","fresh","continue","wildcard","dismissedIds","kidsSafe"])if(!discoveryPlusSource.includes(token))throw Error("Personal Discovery Studio behavior missing: "+token);
for(const token of ["storyspace.discoveryStudio.dismissed.v1.","Because you like","New territory","Watch Later","Not for me"])if(!discoveryPlusSource.includes(token))throw Error("Discovery Studio controls missing: "+token);
for(const token of ["serializeSelection","storyspace-universe-selection","storyspaceWatchLater","universeSelectUnfinished","universeSelectUnstarted"])if(!universeBulkSource.includes(token))throw Error("Universe bulk workflow missing: "+token);
for(const token of ["taste weighting","fresh lanes","continue ranking","demo exclusion","visibility filters","safe bulk export"])if(!discoveryPlusRuntime.includes(token))throw Error("Discovery/bulk regression coverage missing: "+token);
for(const token of [".discovery-studio-plus",".discovery-plus-feature",".discovery-plus-modes","universe-bulk-plus-status","position:sticky","max-width:760px","prefers-reduced-motion"])if(!discoveryPlusStyles.includes(token))throw Error("Discovery/mobile bulk styling missing: "+token);
if(!sw.includes("./discovery-studio-plus.js")||!sw.includes("./universe-bulk-plus.js")||!sw.includes("./discovery-studio-plus.css")||Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<171)throw Error("Discovery Studio Plus assets are missing from the v171 offline shell");


// The active modern home renderer must keep the bulk toolbar and collection assignment in sync.
if(!a.includes('syncUniverseBulkControls(universeItems);syncUniverseCollectionAssignment()'))throw Error("Modern My Universe render must refresh selection and collection bulk controls");


// Weekly Watch Goals: profile-aware weekly targets, day streaks and achievements.
const watchGoalsSource=read("watch-goals.js"),watchGoalsStyles=read("watch-goals.css"),watchGoalsRuntime=read("watch-goals-smoke.js");
if(!h.includes('id="viewingInsights"')||!h.includes('src="watch-goals.js"')||!h.includes('href="watch-goals.css"'))throw Error("Watch Goals markup/assets are not wired");
for(const token of ["weeklyStories","weeklyDays","streak","milestoneState","storyspace.watchGoals.v1.","storyspace:profile-changed","not watch-time tracking"])if(!watchGoalsSource.includes(token))throw Error("Watch Goals behavior missing: "+token);
for(const token of ["weekly distinct titles","consecutive-day streak","a missing calendar day breaks the streak","profile key isolation","seconds timestamps normalize"])if(!watchGoalsRuntime.includes(token))throw Error("Watch Goals regression coverage missing: "+token);
for(const token of [".watch-goals-cards",".watch-goal-ring",".watch-milestone-grid","max-width:640px","prefers-reduced-motion"])if(!watchGoalsStyles.includes(token))throw Error("Watch Goals responsive styling missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<172||!sw.includes("./watch-goals.js")||!sw.includes("./watch-goals.css"))throw Error("Watch Goals assets must be in PWA shell v172");
for(const id of ["ssTextSize","ssAccentTheme"])if(!h.includes('id="'+id+'"'))throw Error("Display setting missing: "+id);
const displaySource=read("display-upgrades.js"),displayStyles=read("display-upgrades.css");
for(const token of ["textScale","accentTheme","ssTextSize","ssAccentTheme"])if(!displaySource.includes(token))throw Error("Expanded display preference missing: "+token);
if(!displayStyles.includes("data-ss-theme")||!displayStyles.includes("--ss-text-scale"))throw Error("Text scale/accent theme styles are missing");


// Profile-local smart tags and Watch Party invitation/calendar planner.
const companionSource=read("story-companion.js"),companionStyles=read("story-companion.css"),companionTests=read("story-companion-smoke.js");
if(!h.includes('id="storyTagEditor"')||!h.includes('id="universeSmartTags"')||!h.includes('id="watchPartyHub"')||!h.includes('id="watchPartyPanel"')||!h.includes('src="story-companion.js"')||!h.includes('href="story-companion.css"'))throw Error("Story Companion markup/assets are missing");
for(const token of ["storyspace.smartTags.v1.","storyspace.watchParty.v1.","toggleTag","matchesActiveTag","makePlan","calendarText","not synchronized"])if(!companionSource.includes(token))throw Error("Story Companion behavior missing: "+token);
for(const token of ["tag CRUD/filter/backups","profile-safe IDs","future party plans","invite links","calendar export"])if(!companionTests.includes(token))throw Error("Story Companion test coverage missing: "+token);
for(const token of [".universe-tag-filter",".story-tag-editor",".watch-party-hub-panel",".watch-party-card",".watch-party-panel","max-width:760px","prefers-reduced-motion"])if(!companionStyles.includes(token))throw Error("Story Companion responsive styling missing: "+token);
if(!a.includes("window.StoryspaceStoryCompanion?.matchesActiveTag(m)")||!a.includes("window.StoryspaceStoryCompanion?.activeTag?.()"))throw Error("My Universe smart tag filtering is not connected");
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<173||!sw.includes("./story-companion.js")||!sw.includes("./story-companion.css"))throw Error("Story Companion assets must be included in PWA shell v173");


// Library Intelligence dashboard and profile-aware saved-library bridge.
const librarySource=read("library-intelligence.js"),libraryStyles=read("library-intelligence.css"),libraryTests=read("library-intelligence-smoke.js");
if(!h.includes('id="libraryIntelligence"')||!h.includes('src="library-intelligence.js"')||!h.includes('href="library-intelligence.css"')||!a.includes("getSaved:()=>movies.filter"))throw Error("Library Intelligence UI/bridge wiring is missing");
for(const token of ["summarizeLibrary","rankedPicks","averagePersonalRating","genreMix","buildLibraryCsv","libraryIntelligenceExport"])if(!librarySource.includes(token))throw Error("Library Intelligence behavior missing: "+token);
for(const token of ["status buckets","genre diversity","personal rating signals","curated lanes","safe CSV export"])if(!libraryTests.includes(token))throw Error("Library Intelligence regression coverage missing: "+token);
for(const token of [".library-intelligence-metrics",".library-intelligence-lower",".library-intelligence-picks","max-width:620px","prefers-reduced-motion"])if(!libraryStyles.includes(token))throw Error("Library Intelligence responsive styles missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<174||!sw.includes("./library-intelligence.js")||!sw.includes("./library-intelligence.css"))throw Error("Library Intelligence assets must be in PWA shell v174");


// Social directory bookmarks and Creator Console moderation filters/export.
const socialToolsSource=read("social-discovery-tools.js"),socialTests=read("social-discovery-smoke.js"),communitySource=read("community.js");
if(!h.includes('id="ssCommunitySort"')||!h.includes('data-community-mode="saved"')||!communitySource.includes("savedDirectoryKey")||!communitySource.includes("renderDirectory"))throw Error("Community saved creator directory is not wired");
for(const token of ["normalizeSaved","toggleSaved","selectProfiles"])if(!socialToolsSource.includes(token))throw Error("Social directory helper missing: "+token);
for(const token of ["saved profile IDs are normalized","following filter","alphabetical directory sort"])if(!socialTests.includes(token))throw Error("Social directory tests missing: "+token);
const creatorSource=read("creator-dashboard.js"),creatorToolsSource=read("creator-console-tools.js"),creatorTests=read("creator-console-smoke.js");
if(!h.includes('id="ssAdminReviewSearch"')||!h.includes('id="ssAdminReportSearch"')||!h.includes('id="ssAdminAuditExport"'))throw Error("Creator moderation controls missing");
for(const token of ["filterQueue","auditCsv","downloadAudit","ssAdminReviewOrder","ssAdminReportOrder"])if(!creatorSource.includes(token)&&!creatorToolsSource.includes(token))throw Error("Creator moderation upgrade missing: "+token);
for(const token of ["queue search filters","oldest moderation order","rating order","audit CSV"])if(!creatorTests.includes(token))throw Error("Creator moderation tests missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<175||!sw.includes("./social-discovery-tools.js")||!sw.includes("./creator-console-tools.js"))throw Error("Social/creator utilities missing from PWA shell v175");


// Personal Journal Hub and Creator Studio Quality Gate.
const journalHubSource=read("journal-hub.js"),journalHubStyles=read("journal-hub.css"),journalSource=read("story-journal.js"),creatorStudioSource=read("creator-studio.js");
if(!h.includes('id="storyJournalHub"')||!h.includes('id="storyJournalHubSearch"')||!h.includes('id="storyJournalHubMood"')||!h.includes('src="journal-hub.js"')||!h.includes('href="journal-hub.css"'))throw Error("Journal Hub is not wired into the homepage");
for(const token of ["filterJournalEntries","summarizeJournal","storyspace:journal-updated","Open story","storyJournalHubMore"])if(!journalHubSource.includes(token)&&!journalSource.includes(token))throw Error("Journal Hub workflow missing: "+token);
for(const token of [".journal-hub-stats",".journal-hub-tools",".journal-hub-entry","max-width:680px","prefers-reduced-motion"])if(!journalHubStyles.includes(token))throw Error("Journal Hub responsive styles missing: "+token);
if(!h.includes('id="creatorStudioValidate"')||!h.includes('id="creatorStudioPreviewContent"')||!h.includes('id="creatorStudioValidation"'))throw Error("Creator Studio quality gate markup is missing");
for(const token of ["validateFields","safeHttpUrl","options.ready","creatorStudioValidate","storyspace:profile-updated"])if(!creatorStudioSource.includes(token))throw Error("Creator Studio validation/profile workflow missing: "+token);
if(Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<179||!sw.includes("./journal-hub.js")||!sw.includes("./journal-hub.css"))throw Error("Journal Hub must invalidate the PWA shell at v179 or later");


// Journal curation, creator readiness scoring and transparent sync status.
const enrichedJournal=read("story-journal.js"),enrichedHub=read("journal-hub.js"),enrichedCreator=read("creator-studio.js"),enrichedOffline=read("offline-status.js");
for(const token of ["normalizeTags","function updateEntry","function setPinned","updatedAt","tags:normalizeTags"])if(!enrichedJournal.includes(token))throw Error("Journal editing/tag/pin model missing: "+token);
for(const token of ['id="storyJournalHubTag"','value="pinned"'])if(!h.includes(token))throw Error("Journal tag/pinned filters are missing: "+token);
for(const token of ["storyJournalHubTag","setPinned","updateEntry"])if(!enrichedHub.includes(token))throw Error("Journal Hub editing/categorization UI missing: "+token);
for(const token of ["assessDraft","completion","Unique draft slug","creatorStudioPipeline"])if(!enrichedCreator.includes(token)&&!h.includes(token))throw Error("Creator publishing checklist or slug guard missing: "+token);
for(const token of ["lastSuccess","lastSuccessAt","Latest attempt failed"])if(!enrichedOffline.includes(token))throw Error("Offline sync transparency missing: "+token);
if(!h.includes('id="ssNetworkSyncMeta"')||!a.includes("lastSuccessfulSyncAt.")||Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<179)throw Error("Sync status and PWA shell v179 must be wired together");



// Public profile cards, local identity palettes and mobile page-swipe affordances.
const mobileSwipeSource=read("mobile-swipe-tools.js"),mobileSwipeTests=read("mobile-swipe-tools-smoke.js"),profileDiscovery=read("social-discovery-tools.js");
if(!h.includes("mobile-swipe-tools.js")||!sw.includes("./mobile-swipe-tools.js")||Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<180)throw Error("Mobile swipe helper must load online/offline in shell v180 or later");
for(const token of ["shouldTrack","function direction","function nextView"])if(!mobileSwipeSource.includes(token))throw Error("Mobile swipe gesture rules missing: "+token);
for(const token of ["route bounds","interactive-target exclusions"])if(!mobileSwipeTests.includes(token))throw Error("Mobile swipe regression coverage missing: "+token);
for(const token of ["profileSummary","sort===","joined"])if(!profileDiscovery.includes(token))throw Error("Public profile metadata and recent sort missing: "+token);
for(const id of ["ssCommunityProfilePreview","ssCommunityLibrarySearch","ssCommunityLibraryFilter","ssCommunityShareCount"])if(!h.includes('id="'+id+'"'))throw Error("Community profile management UI missing: "+id);
for(const theme of ["rose","arctic","midnight","citrus"])if(!a.includes('"'+theme+'"')||!h.includes('value="'+theme+'"')||!read("styles.css").includes('data-profile-theme="'+theme+'"'))throw Error("Local profile theme palette missing: "+theme);



// Creator workbench, following story shelf and mobile back-to-top polish.
const workbenchSource=read("creator-workbench-tools.js"),followingTools=read("social-discovery-tools.js"),polishSource=read("mobile-polish.js"),polishTools=read("mobile-polish-tools.js"),polishTests=read("mobile-polish-tools-smoke.js");
if(!h.includes("creator-workbench-tools.js")||!sw.includes("./creator-workbench-tools.js")||!h.includes('id="creatorStudioBulkDelete"'))throw Error("Creator workbench must be wired and cached");
for(const token of ["filterDrafts","toggleVisibleSelection","deleteSelected","selectDrafts"])if(!workbenchSource.includes(token))throw Error("Creator bulk workbench helper missing: "+token);
for(const id of ["creatorStudioSearch","creatorStudioStatusFilter","creatorStudioOrder","creatorStudioSelectVisible","creatorStudioExportSelected"])if(!h.includes('id="'+id+'"'))throw Error("Creator draft management control missing: "+id);
for(const token of ["selectFollowingStories","followingGenres"])if(!followingTools.includes(token))throw Error("Following story shelf helper missing: "+token);
for(const id of ["ssCommunityFollowingShelf","ssCommunityFollowingSearch","ssCommunityFollowingGenre","ssCommunityFollowingSort"])if(!h.includes('id="'+id+'"'))throw Error("Following story shelf UI missing: "+id);
for(const token of ["shouldShowBackToTop","motionBehavior"])if(!polishTools.includes(token)||!polishTests.includes(token))throw Error("Mobile scroll polish helper/test missing: "+token);
if(!polishSource.includes("ssMobileBackToTop")||!h.includes('id="ssMobileBackToTop"')||!sw.includes("./mobile-polish.js")||Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<181)throw Error("Mobile Back to Top must be wired in PWA shell v181");



// Local Creator Analytics dashboard and mobile shelf ergonomics.
const creatorAnalyticsTools=read("creator-analytics-tools.js"),creatorAnalytics=read("creator-analytics.js"),creatorAnalyticsCss=read("creator-analytics.css"),creatorAnalyticsTests=read("creator-analytics-smoke.js"),mobilePolishCss=read("mobile-cinematic-polish.css");
for(const id of ["creatorAnalyticsMetrics","creatorAnalyticsGenres","creatorAnalyticsActivity","creatorAnalyticsStatus"])if(!h.includes('id="'+id+'"'))throw Error("Creator Analytics dashboard mount is missing: "+id);
for(const token of ["summarizeDrafts","readyPercent","averageCompleteness","genreMix","recentUpdates","activity"])if(!creatorAnalyticsTools.includes(token))throw Error("Creator Analytics metric model missing: "+token);
for(const token of ["Local draft analytics","No publication history is inferred","storyspace:creator-drafts-updated"])if(!creatorAnalytics.includes(token)&&!creatorAnalyticsTools.includes(token))throw Error("Creator Analytics disclosure/reactivity missing: "+token);
for(const token of ["readyPercent","genreMix","seven-day activity","stale"])if(!creatorAnalyticsTests.includes(token))throw Error("Creator Analytics tests missing: "+token);
if(!h.includes('src="creator-analytics-tools.js"')||!h.includes('src="creator-analytics.js"')||!h.includes('href="creator-analytics.css"'))throw Error("Creator Analytics assets are not wired");
if(!mobilePolishCss.includes("scroll-snap-type")||!mobilePolishCss.includes("prefers-reduced-motion")||!mobilePolishCss.includes("overscroll-behavior-x"))throw Error("Mobile shelf ergonomics are incomplete");
if(!h.includes('href="mobile-cinematic-polish.css"')||!sw.includes("./mobile-cinematic-polish.css")||Number((sw.match(/storyspace-shell-v(\d+)/)||[])[1]||0)<183)throw Error("Mobile polish assets must ship in PWA shell v183");


// Creator Studio recommendation actions and focused draft triage filters.
const advancedWorkbench=read("creator-workbench-tools.js"),advancedAnalyticsTools=read("creator-analytics-tools.js"),advancedAnalytics=read("creator-analytics.js"),advancedAnalyticsTests=read("creator-analytics-smoke.js");
if(!h.includes('id="creatorStudioFocusFilter"')||!h.includes('id="creatorAnalyticsActions"'))throw Error("Creator action center or focused draft filters are missing");
for(const token of ['focus==="artwork"','focus==="stale"','focus==="incomplete"'])if(!advancedWorkbench.includes(token))throw Error("Creator triage filter missing: "+token);
for(const token of ["function recommendations","Complete metadata","Add poster artwork","Refresh older drafts","template"])if(!advancedAnalyticsTools.includes(token))throw Error("Creator recommendation engine missing: "+token);
for(const token of ["creatorStudioFocusFilter","Review drafts","Start a draft"])if(!advancedAnalytics.includes(token))throw Error("Creator recommendation actions are not connected to the workbench");
if(!advancedAnalyticsTests.includes("Creator Analytics recommendations tests passed")||!read("creator-studio-smoke.js").includes("Creator Studio focus filters passed"))throw Error("Creator recommendation regression tests are missing");

// Taste-match creator discovery uses only explicit public profile titles and local saved genres.
const tasteTools=read("social-discovery-tools.js"),tasteCommunity=read("community.js");
if(!h.includes("id=\"ssCommunityTasteMatches\"")||!h.includes("id=\"ssCommunityTasteMatchPanel\""))throw Error("Taste-match creator discovery markup missing");
for(const token of ["rankProfilesByTaste","matchedGenres","profile.following!==true"])if(!tasteTools.includes(token))throw Error("Taste-match ranking rules missing: "+token);
for(const token of ["function tasteGenres","loadTasteMatches","rankProfilesByTaste"])if(!tasteCommunity.includes(token))throw Error("Taste-match community wiring missing: "+token);if(!h.includes("No private watch history is shared"))throw Error("Taste-match privacy disclosure missing from markup");
if(!sw.includes("./community.js")||Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<185)throw Error("Community taste-match feature must invalidate PWA shell v185");

/* Coordinated cinematic discovery, local explainability, community cards, mobile routes and detail interactions. */
const perfLayer=read("discovery-performance.js"),perfTests=read("discovery-performance-smoke.js");
const mobileNavPlus=read("mobile-bottom-nav.js"),mobileNavPlusCss=read("mobile-bottom-nav.css");
const communityPlus=read("community.js"),communityPlusCss=read("community.css");
const explainPlus=read("recommendation-explainer.js"),explainPlusCss=read("recommendation-explainer.css");
for(const token of ["cinematic-spotlight","FEATURED JOURNEY","visibleSpatialRows","IntersectionObserver","frameScheduler","rootMargin:\"180px 0px\""])if(!cine.includes(token))throw Error("Cinematic discovery enhancement missing: "+token);
for(const token of ["sourceFor","local profile's preferences and activity","not an external AI score","storyspace:details-tab-changed"])if(!explainPlus.includes(token))throw Error("Local recommendation explainability missing: "+token);
for(const token of ["profileSummaryCache","profileFragment","ss-community-profile-kicker","ss-community-genre-tags","View public shelf"])if(!communityPlus.includes(token))throw Error("Community public profile card enhancement missing: "+token);
for(const token of [".ss-community-profile-kicker",".ss-community-genre-tags",".ss-community-profile-actions"])if(!communityPlusCss.includes(token))throw Error("Community profile card styling missing: "+token);
for(const token of ["currentView","setActive(\"search\")","mobile-search-focused","get currentView"])if(!mobileNavPlus.includes(token))throw Error("Mobile navigation state enhancement missing: "+token);
for(const token of ["aria-current=\"page\"","safe-area-inset-left","mobile-nav-item:active"])if(!mobileNavPlusCss.includes(token))throw Error("Mobile navigation ergonomics missing: "+token);
for(const token of ["storyspace:details-tab-changed","PageDown","PageUp","aria-label"])if(!detailsTabs.includes(token))throw Error("Story detail interaction enhancement missing: "+token);
if(!perfLayer.includes("function memoize")||!perfLayer.includes("function frameScheduler")||!perfTests.includes("LRU eviction"))throw Error("Bounded performance toolkit or its regression tests are missing");
if(!h.includes('<script src="discovery-performance.js"></script>')||!sw.includes('"./discovery-performance.js"')||Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<186)throw Error("Performance helpers must be wired into PWA shell v186");

/* Scheduler initialization and bounded public story rendering must remain regression protected. */
if(!cine.includes("let spatialScheduler=null;")||!cine.includes("function scheduleSpatialUpdate()")||!cine.includes("spatialScheduler=window.StoryspacePerformance")||cine.includes("const scheduleSpatialUpdate="))throw Error("Cinematic scheduler must be safe during initial toggle setup");
for(const token of ["publicStoryLimit=24","visibleTitles=titles.slice","catalogById=new Map","catalogById.get(String(title.id))","shelfFragment=document.createDocumentFragment()"])if(!communitySource.includes(token))throw Error("Public profile shelf bounded rendering/indexing missing: "+token);

/* Saved discovery presets: profile-scoped reusable searches and safe offline wiring. */
const offlineStatus=read("offline-status.js"),offlineStatusTests=read("offline-status-smoke.js");
for(const token of ["storyspace:network","networkSummary","nativeOnline","effectiveType","Data Saver","isOnline"])if(!offlineStatus.includes(token))throw Error("Native-aware network status upgrade missing: "+token);
if(!offlineStatusTests.includes("native network labels")||!h.includes('id="ssNetworkConnectionMeta"')||Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<189)throw Error("Network status markup, tests or PWA cache v189 missing");
const presetTools=read("discovery-presets-tools.js"),presetManager=read("discovery-presets.js"),presetCss=read("discovery-presets.css"),presetTests=read("discovery-presets-tools-smoke.js");
for(const id of ["discoveryPresets","discoveryPresetForm","discoveryPresetName","discoveryPresetCount","discoveryPresetList","discoveryPresetStatus","discoveryPresetExport","discoveryPresetImport","discoveryPresetFile"])if(!h.includes('id="'+id+'"'))throw Error("Saved discovery preset interface missing: "+id);
for(const token of ["StoryspaceDiscoveryPresetTools","normalizeList","createPreset","upsertPreset","removePreset","storageKey","MAX_PRESETS","createBackup","parseBackup","mergePresets"])if(!presetTools.includes(token))throw Error("Saved discovery preset tools missing: "+token);
for(const token of ["StoryspaceRatingBridge","searchInput.dispatchEvent","StoryspaceBrowseLayout","storyspace:account-updated","storyspace:view-changed","downloadBackup","importBackup"])if(!presetManager.includes(token))throw Error("Saved discovery preset behavior missing: "+token);
for(const token of [".discovery-preset-card",".discovery-preset-actions",".discovery-presets-empty",".discovery-preset-tools"])if(!presetCss.includes(token))throw Error("Saved discovery preset styling missing: "+token);
if(!presetTests.includes("profile isolation")||!presetTests.includes("stable preset ID")||!presetTests.includes("backup round-trip"))throw Error("Saved discovery preset regression checks missing");
for(const asset of ["discovery-presets-tools.js","discovery-presets.js","discovery-presets.css"])if(!h.includes(asset)||!sw.includes('"./'+asset+'"'))throw Error("Saved discovery preset asset missing from page or PWA cache: "+asset);
if(Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<188)throw Error("Discovery preset backups must invalidate PWA shell v188");

/* Screenshot-driven mobile shell: footer, fixed navigation, Back-to-Top and queue dock must not collide. */
const mobileShellCss=read("mobile-bottom-nav.css"),queueShellJs=read("player-queue.js"),coreMobileTools=read("mobile-polish-tools.js"),coreMobileTests=read("mobile-polish-tools-smoke.js");
for(const token of ["footerVisible","IntersectionObserver","inputFocused","button.tabIndex=show?0:-1"])if(!polishSource.includes(token))throw Error("Mobile Back-to-Top collision handling missing: "+token);
for(const token of ["footerVisible=false","inputFocused=false","shouldShowBackToTop"])if(!coreMobileTools.includes(token))throw Error("Mobile Back-to-Top state model missing: "+token);
if(!coreMobileTests.includes("hide while footer is visible")||!coreMobileTests.includes("hide while an input is focused"))throw Error("Mobile Back-to-Top collision regression tests missing");
for(const token of [".app-shell>footer{padding:38px 4%","grid-template-columns:repeat(2,minmax(0,1fr))","calc(84px + env(safe-area-inset-bottom))","landscape"])if(!mobileShellCss.includes(token))throw Error("Mobile footer/navigation safe-area layout missing: "+token);
for(const token of ['aria-controls="storyspaceQueue"','role="region" aria-labelledby="queuePanelTitle"','aria-controls="profileMenu"'])if(!h.includes(token))throw Error("Mobile/queue accessibility markup missing: "+token);
for(const token of ["Open Smart Queue, ",'event.key==="Escape"'])if(!queueShellJs.includes(token))throw Error("Smart Queue dock accessibility or Escape behavior missing: "+token);
if(!h.includes('<nav class="footer-links" aria-label="Footer navigation">'))throw Error("Footer navigation landmark is missing");
if(Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<190)throw Error("Screenshot-driven mobile layout must invalidate PWA shell v190");

/* Smart Queue session planner and unified experience refresh must ship as one tested surface. */
const queueInsightTools=read("queue-insights-tools.js"),queueInsightTests=read("queue-insights-smoke.js"),experienceRefresh=read("experience-refresh.css");
for(const token of ["parseMinutes","formatMinutes","summarize","fitIds","unknownCount"])if(!queueInsightTools.includes(token))throw Error("Smart Queue session insight helper missing: "+token);
for(const token of ["2h 08m","2 Seasons","fitIds","queue order"])if(!queueInsightTests.includes(token))throw Error("Smart Queue runtime/time-fit regression coverage missing: "+token);
for(const id of ["queueSessionTitle","queueRuntimeSummary","queueFormatSummary","queueBudget","queueBudgetSummary","queuePlayFit"])if(!h.includes('id="'+id+'"'))throw Error("Smart Queue session planner UI missing: "+id);
for(const token of ["startTimeFitSession","plannedQueue","sessionBudget","updateInsights"])if(!read("player-queue.js").includes(token))throw Error("Smart Queue time-fit playback integration missing: "+token);
for(const token of ["--ss-accent:#8af4e5","--ss-violet-soft","hero-vignette","movie-card","queue-session-planner","prefers-reduced-motion"])if(!experienceRefresh.includes(token))throw Error("Unified cinematic design system missing: "+token);
if(!h.includes('href="experience-refresh.css"')||!h.includes('<script src="queue-insights-tools.js"></script>'))throw Error("Experience refresh or queue insight helper is not wired");
for(const asset of ["experience-refresh.css","queue-insights-tools.js"])if(!sw.includes('"./'+asset+'"'))throw Error("PWA shell is missing a new experience asset: "+asset);
if(Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<191)throw Error("Experience refresh requires PWA shell v191");

/* First-run onboarding must never trap the user behind a full-screen modal. */
const recoveryCss=read("interaction-recovery.css"),recoveryTests=read("interaction-recovery-smoke.js");
if(!h.includes('id="firstRunGuide"')||!h.includes('id="firstRunDismiss"'))throw Error("Non-blocking first-run guide markup missing");
if(!h.includes('id="preferencesBackdrop" hidden'))throw Error("Preferences backdrop must be hidden on first load");
if(a.includes('setTimeout(()=>openPreferences(),600)')||!a.includes('storage.set("storyspace.onboarded","1")'))throw Error("First-run preferences must not auto-block the app and must persist dismissal");
if(!recoveryTests.includes("non-blocking first-run onboarding")||!recoveryTests.includes("manual cinematic opt-in"))throw Error("Interaction recovery regression tests missing");
for(const token of ["mobilePerformanceMode","cinematicUserChoice","setSpatial(!spatialEnabled,true)","setEffects(!effectsEnabled,true)"])if(!read("cinematic.js").includes(token))throw Error("Touch performance defaults or manual cinematic controls missing: "+token);
for(const token of ["touch-action:manipulation","@media(pointer:coarse)","first-run-guide[hidden]"])if(!recoveryCss.includes(token))throw Error("Interaction recovery CSS missing: "+token);
if(!h.includes('href="interaction-recovery.css"')||!sw.includes('"./interaction-recovery.css"')||Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<208)throw Error("Interaction recovery CSS must ship in current PWA shell v208");
if((h.match(/<script src="queue-insights-tools.js"><\/script>/g)||[]).length!==1)throw Error("Queue insights helper must be loaded once");
if(!(h.indexOf('id="firstRunGuide"')<h.indexOf('id="welcomeLine"')))throw Error("First-run guide should appear above discovery shelves");
if(!a.includes("function setProfileMenuOpen(open)")||!a.includes("menu.hidden=!isOpen;")||!a.includes('setProfileMenuOpen(!$("profileMenu").classList.contains("open"))'))throw Error("Profile menu state recovery missing: shared open/close controller, hidden state or toggle behavior");
if(!h.includes('aria-haspopup="menu" aria-expanded="false"'))throw Error("Profile trigger semantics missing");
