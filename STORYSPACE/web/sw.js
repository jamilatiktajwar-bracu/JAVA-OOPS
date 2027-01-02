const CACHE_PREFIX = "storyspace-";
const SHELL_CACHE = "storyspace-shell-v362";
const RUNTIME_CACHE = "storyspace-runtime-v3";
const OFFLINE_MEDIA_CACHE = "storyspace-offline-media-v1";
const SHELL = [
  "./", "./index.html", "./styles.css", "./taste-recommendations.css", "./browse-active-filter-chips.css", "./skip-navigation.css", "./app.js", "./taste-recommendations.js", "./enhancements.css", "./enhancements.js", "./cinematic.css", "./cinematic.js",
  "./player-gestures.css", "./player-gestures.js", "./player-shortcuts.css", "./player-shortcuts.js", "./player-settings.css", "./player-settings.js", "./player-offline.js", "./tv-navigation.js", "./player-next.js", "./player-mini.js", "./player-queue.js", "./player-timeline-tools.js", "./player-ux.js", "./player-controls.js", "./player-resilience.js", "./player-media-info.js", "./player-playback-diagnostics.js", "./player-resilience.css", "./player-controls.css", "./interaction-polish.css",  "./watch-later.js",  "./resume-hub.js", "./command-palette.css", "./command-palette.js", "./search-history.css", "./search-history.js", "./title-details-tabs.css", "./title-details-tabs.js", "./details-modal-focus.js", "./dialog-focus-manager.js", "./player-modal-focus.js", "./mobile-swipe-tools.js", "./mobile-polish-tools.js", "./mobile-polish.js", "./mobile-bottom-nav.js", "./discovery-performance.js", "./discovery-presets-tools.js", "./discovery-presets.js", "./discovery-presets.css", "./discovery-refinements.js", "./player-speed-presets.js", "./mobile-bottom-nav.css", "./discovery-refinements.css", "./discovery-mobile-tuning.css", "./player-speed-presets.css", "./browse-layout.js", "./browse-layout.css", "./browse-cinematic-refinement.css", "./browse-visual-refinement.css", "./search-suggestions.js", "./search-suggestions.css", "./recommendation-explainer.js", "./recommendation-explainer.css", "./universe-status-filter.js", "./universe-status-filter.css", "./universe-pulse.js", "./universe-pulse.css", "./universe-mobile-polish.css", "./universe-timeline.js", "./universe-timeline.css", "./collection-insights.js", "./collection-insights.css", "./quick-discovery.css", "./quick-discovery.js", "./discovery-studio-plus.css", "./discovery-studio-plus.js", "./universe-bulk-plus.js", "./session-planner.css", "./session-planner.js", "./media-uploads.js", "./collections.css", "./collections.js", "./collection-covers.js", "./collection-cover-editor.js", "./collection-cover-editor.css", "./discovery-personalization.js", "./discovery-personalization.css", "./viewing-insights.js", "./viewing-insights.css", "./mobile-experience.css", "./collection-pins.js", "./collection-pins.css", "./native-bridge.js", "./api-runtime.js", "./stream-player.js", "./stream-player.css",
  "./performance-stability.css", "./cinematic-system-upgrade.css", "./modal-surface-refinement.css", "./display-upgrades.css", "./display-preferences-core.js", "./display-preferences-controller.js", "./display-preferences-refinement.css", "./professional-craft-pass.css", "./movy-catalogue-home-finish.css", "./streaming-finish.css", "./personalized-home-shelf.css", "./watch-goals.css", "./watch-goals.js", "./story-companion.css", "./story-companion.js", "./story-journal.css", "./story-journal.js", "./journal-hub.css", "./journal-hub.js", "./creator-studio.css", "./creator-analytics.css", "./creator-analytics.js", "./creator-analytics-tools.js", "./mobile-cinematic-polish.css", "./creator-workbench-tools.js", "./creator-studio.js", "./offline-status.css", "./offline-status.js", "./universe-smart-views.css", "./universe-smart-views.js", "./library-intelligence.css", "./library-intelligence.js", "./social-discovery-tools.js", "./creator-console-tools.js", "./story-sharing.css", "./story-sharing.js", "./story-compare.css", "./story-compare.js", "./story-ratings.css", "./story-ratings.js", "./community.css", "./community.js", "./creator-dashboard.js", "./admin-observability.js", "./creator-upload.js", "./creator-upload.css", "./creator-analytics-dashboard.js", "./creator-analytics-dashboard.css", "./notifications.css", "./notifications.js", "./experience-refresh.css", "./interaction-recovery.css", "./professional-cleanup.css", "./app-quality-reset.css", "./experience-architecture.css", "./screen-craft.css", "./product-consistency.css", "./premium-surface-refinement.css", "./movy-inspired-experience.css", "./movy-premium-refinement.css", "./navigation-comfort.css", "./navigation-comfort.js",   "./details-reading-progress.css", "./details-reading-progress.js", "./details-cinematic-finish.css", "./catalogue-card-home-polish.css", "./movy-catalogue-architecture.css", "./movy-poster-rails.css", "./movy-full-experience.css", "./movy-player-touch-refinement.css", "./streaming-mobile-comfort.css", "./admin-catalogue-cms.css", "./membership-checkout.css", "./six-screen-ux-refinement.css", "./homepage-streaming-composition.css", "./movy-homepage-parity.css", "./movy-homepage-clean.css", "./movy-complete-experience.css", "./movy-complete-experience.js", "./streaming-home-experience.js", "./movy-home-composition.js", "./poster-resilience.css", "./player-ux-refinement.css", "./player-session-status.css", "./player-session-status.js", "./player-mobile-comfort.css", "./discovery-interaction-polish.css", "./profile-surface-polish.css", "./profile-mobile-refinement.css", "./profile-menu-a11y.js", "./mobile-search-ux.css", "./footer-pages.css", "./footer-pages.js", "./footer-pages-smoke.js", "./queue-insights-tools.js", "./cinema.html", "./cinema-api.js", "./cinema-playlists.js", "./cinema-discovery.js", "./cinema-engagement.js", "./cinema-notifications.js", "./cinema-player.js", "./cinema-subscriptions.js", "./account-action.js", "./verify-email.html", "./reset-password.html", "./cinema-spotlight.css", "./cinema-spotlight.js", "./manifest.webmanifest", "./assets/storyspace-icon.svg"
];
const MAX_RUNTIME_ENTRIES = 80;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(async cache => {
        // Cache assets individually: one missing optional file must not abort the entire PWA install.
        const results = await Promise.allSettled(SHELL.map(asset => cache.add(asset)));
        const failed = results.flatMap((result, index) => result.status === "rejected" ? [SHELL[index]] : []);
        if (failed.length) console.warn("[Storyspace SW] Optional shell assets unavailable:", failed);
        // The offline entry point is the minimum install requirement.
        if (!await cache.match("./index.html")) throw new Error("Offline shell entry point could not be cached.");
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, RUNTIME_CACHE, OFFLINE_MEDIA_CACHE].includes(key))
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function trimRuntimeCache(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_RUNTIME_ENTRIES) {
    await Promise.all(keys.slice(0, keys.length - MAX_RUNTIME_ENTRIES).map(key => cache.delete(key)));
  }
}

async function updateRuntimeCache(request, response) {
  if (!response || !response.ok || response.type !== "basic") return;
  if (response.headers.get("Cache-Control")?.toLowerCase().includes("no-store")) return;
  const cache = await caches.open(RUNTIME_CACHE);
  await cache.put(request, response.clone());
  await trimRuntimeCache(cache);
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache authenticated API responses or other dynamic application data.
  if (url.pathname.includes("/api/")) return;

  if (request.mode === "navigate") {
    const shellPromise=caches.open(SHELL_CACHE).catch(()=>null);
    const network=fetch(request).then(async response=>{
      // Only the app entry refreshes the offline shell. Other pages
      // (cinema, account-action links carrying a token) must never
      // overwrite it, and token URLs are never written to a cache.
      const isEntry=url.pathname.endsWith("/")||url.pathname.endsWith("/index.html");
      if(response.ok&&isEntry){const cache=await shellPromise;if(cache)try{await cache.put("./index.html",response.clone())}catch{/* Cache quota must not block navigation. */}}
      return response;
    }).catch(()=>null);
    let timeoutId=0;
    const navigation=Promise.race([network,new Promise(resolve=>{timeoutId=setTimeout(()=>resolve(null),4500)})]).finally(()=>clearTimeout(timeoutId)).then(async response=>{
      if(response?.ok)return response;
      const cache=await shellPromise;
      if(cache)try{
        // Offline: serve the requested page itself when precached
        // (query ignored, so account-action links still open), else
        // the app entry.
        const page=await cache.match(request,{ignoreSearch:true});if(page)return page;
        const fallback=await cache.match("./index.html");if(fallback)return fallback;
      }catch{/* Cache access failure should not block the network response. */}
      return response||Response.error();
    });
    event.waitUntil(network.then(()=>undefined).catch(()=>{}));
    event.respondWith(navigation);
    return;
  }

  if (["script", "style", "image", "font"].includes(request.destination)) {
    const runtimePromise = caches.open(RUNTIME_CACHE).catch(() => null);
    const shellPromise = caches.open(SHELL_CACHE).catch(() => null);
    const cachedAsset = async () => {
      try {
        const [runtime, shell] = await Promise.all([runtimePromise, shellPromise]);
        return (runtime && await runtime.match(request)) || (shell && await shell.match(request)) || null;
      } catch {
        // Cache read failures should not reject the fetch event.
        return null;
      }
    };
    const refresh = fetch(request).then(async response => {
      if (response.ok) {
        try { await updateRuntimeCache(request, response); } catch { /* Cache quota must not block a network response. */ }
      }
      return response;
    }).catch(() => null);
    let timeoutId=0;
    const networkFirst = Promise.race([
      refresh,
      new Promise(resolve => { timeoutId=setTimeout(()=>resolve(null),4500); })
    ]).finally(()=>clearTimeout(timeoutId)).then(async response => {
      if(response?.ok)return response;
      return (await cachedAsset()) || response || Response.error();
    });
    // Fresh assets win online, but slow/offline connections get cached fallback within 4.5 seconds.
    event.waitUntil(refresh.then(() => undefined).catch(() => {}));
    event.respondWith(networkFirst);
  }
});
