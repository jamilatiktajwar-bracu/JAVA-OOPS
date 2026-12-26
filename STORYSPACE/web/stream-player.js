(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceStreamPlayer = api;
})(typeof window !== "undefined" ? window : globalThis, function createStreamPlayer() {
  "use strict";

  // --- pure core (unit-tested by stream-player-smoke.js) -------------------

  const HLS_MIME_TYPES = ["application/vnd.apple.mpegurl", "application/x-mpegURL"];

  function supportsNativeHls(canPlayType) {
    if (typeof canPlayType !== "function") return false;
    return HLS_MIME_TYPES.some((type) => {
      const answer = canPlayType(type);
      return answer === "probably" || answer === "maybe";
    });
  }

  /** Parses an HLS master playlist into variant renditions. */
  function parseMasterPlaylist(text) {
    const variants = [];
    const lines = String(text || "").split(/\r?\n/);
    let pending = null;
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith("#EXT-X-STREAM-INF:")) {
        const attrs = line.slice("#EXT-X-STREAM-INF:".length);
        const bandwidth = /BANDWIDTH=(\d+)/.exec(attrs);
        const resolution = /RESOLUTION=(\d+)x(\d+)/.exec(attrs);
        pending = {
          bandwidth: bandwidth ? Number(bandwidth[1]) : 0,
          width: resolution ? Number(resolution[1]) : 0,
          height: resolution ? Number(resolution[2]) : 0,
        };
      } else if (line && !line.startsWith("#") && pending) {
        variants.push({ ...pending, uri: line });
        pending = null;
      }
    }
    return variants.sort((a, b) => a.bandwidth - b.bandwidth);
  }

  /** Quality selector options: Auto (adaptive master) + ladder from session. */
  function qualityOptions(session) {
    const renditions = Array.isArray(session?.renditions) ? session.renditions : [];
    const options = [{ value: "auto", label: "Auto (adaptive)" }];
    for (const rendition of [...renditions].sort((a, b) => a.bitrateKbps - b.bitrateKbps)) {
      const label = rendition.height
        ? `${rendition.qualityLabel} · ${rendition.width}×${rendition.height}`
        : String(rendition.qualityLabel);
      options.push({ value: String(rendition.qualityLabel), label });
    }
    return options;
  }

  /**
   * Playlist URL for a quality choice. Auto uses the session master playlist
   * (native adaptive switching); a fixed quality loads that rendition's
   * playlist with the same signed stream token.
   */
  function playlistUrlFor(apiRoot, session, quality) {
    if (!session) return null;
    if (!quality || quality === "auto") return session.masterPlaylistUrl || null;
    if (!apiRoot || !session.videoId || !session.streamToken) return null;
    return `${apiRoot}/playback/${encodeURIComponent(session.videoId)}` +
      `/${encodeURIComponent(quality)}/index.m3u8` +
      `?token=${encodeURIComponent(session.streamToken)}`;
  }

  /** Honest, specific message for each playback denial the API can return. */
  function denialMessage(status, serverMessage) {
    const detail = String(serverMessage || "").trim();
    switch (status) {
      case 401:
        return "Sign in to watch this video.";
      case 403:
        return detail || "This video needs a PLUS subscription or is outside its rights window.";
      case 404:
        return "This video could not be found.";
      case 409:
        return detail || "This video is still processing and is not ready to play yet.";
      case 503:
        return "Streaming is not configured on this server yet. Playback will unlock once the stream service is enabled.";
      default:
        return detail || "Playback could not start. Please try again.";
    }
  }

  function formatClock(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
    return `${h > 0 ? h + ":" : ""}${mm}:${String(s).padStart(2, "0")}`;
  }

  function resumeLabel(item) {
    const percent = Math.round(Math.min(100, Math.max(0, Number(item?.percentWatched) || 0)));
    const left = item?.durationSeconds
      ? Math.max(0, item.durationSeconds - (item.positionSeconds || 0))
      : null;
    return left !== null
      ? `${percent}% watched · ${formatClock(left)} left`
      : `${percent}% watched`;
  }

  /** Heartbeat cadence: every 10s of playback, and on pause/end/close. */
  function heartbeatDue(lastSentAtMs, nowMs, intervalMs = 10000) {
    return nowMs - (lastSentAtMs || 0) >= intervalMs;
  }

  const core = Object.freeze({
    supportsNativeHls, parseMasterPlaylist, qualityOptions, playlistUrlFor,
    denialMessage, formatClock, resumeLabel, heartbeatDue,
  });

  // --- browser wiring -------------------------------------------------------
  if (typeof document === "undefined") return core;

  const $ = (id) => document.getElementById(id);
  let session = null;
  let lastHeartbeatAt = 0;
  let heartbeatTimer = null;

  function apiRoot() {
    const configured = String(window.STORYSPACE_API_ROOT ||
      document.querySelector('meta[name="storyspace-api-root"]')?.content || "").trim();
    const resolved = window.StoryspaceApiRuntime?.resolve({
      configured, hostname: location.hostname, protocol: location.protocol,
      origin: location.origin, native: window.StoryspaceNative?.native === true,
    });
    return resolved?.root || null;
  }

  function authToken() {
    try { return localStorage.getItem("storyspace.token") || ""; } catch { return ""; }
  }

  async function apiFetch(path, options = {}) {
    const root = apiRoot();
    if (!root) throw Object.assign(new Error("api-unconfigured"), { status: 503 });
    const response = await fetch(root + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(authToken() ? { Authorization: "Bearer " + authToken() } : {}),
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      let message = "";
      try { message = (await response.json())?.message || ""; } catch { /* keep empty */ }
      throw Object.assign(new Error(message || response.statusText), { status: response.status });
    }
    return response.status === 204 ? null : response.json();
  }

  function setStatus(text) {
    const el = $("streamPlayerStatus");
    if (el) el.textContent = text;
  }

  function sendProgress(final = false) {
    const video = $("streamVideo");
    if (!session || !video || !Number.isFinite(video.currentTime)) return;
    lastHeartbeatAt = Date.now();
    const body = JSON.stringify({ positionSeconds: video.currentTime });
    const root = apiRoot();
    if (!root) return;
    const url = `${root}/playback/${encodeURIComponent(session.videoId)}/progress`;
    if (final && navigator.sendBeacon) {
      // sendBeacon cannot set Authorization; fall through to keepalive fetch.
    }
    fetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(authToken() ? { Authorization: "Bearer " + authToken() } : {}),
      },
      body,
      keepalive: final,
    }).catch(() => { /* progress is best-effort; next heartbeat retries */ });
  }

  function stopHeartbeat() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }

  function startHeartbeat() {
    stopHeartbeat();
    heartbeatTimer = setInterval(() => {
      const video = $("streamVideo");
      if (video && !video.paused && heartbeatDue(lastHeartbeatAt, Date.now())) {
        sendProgress();
      }
    }, 2000);
  }

  function applyQuality(quality) {
    const video = $("streamVideo");
    if (!video || !session) return;
    const url = playlistUrlFor(apiRoot(), session, quality);
    if (!url) return;
    const resumeAt = video.currentTime || session.resumePositionSeconds || 0;
    const wasPlaying = !video.paused && !video.ended;
    video.src = url;
    video.addEventListener("loadedmetadata", function onMeta() {
      video.removeEventListener("loadedmetadata", onMeta);
      if (resumeAt > 0 && Number.isFinite(video.duration) && resumeAt < video.duration) {
        video.currentTime = resumeAt;
      }
      if (wasPlaying) video.play().catch(() => {});
    });
  }

  async function play(videoId) {
    const panel = $("streamPlayerPanel");
    const video = $("streamVideo");
    if (!panel || !video) return;
    panel.hidden = false;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    setStatus("Requesting playback session…");
    try {
      session = await apiFetch(`/playback/${encodeURIComponent(videoId)}/session`, { method: "POST" });
    } catch (error) {
      session = null;
      setStatus(denialMessage(error.status, error.message));
      return;
    }
    $("streamPlayerTitle").textContent = session.title || "Now playing";
    const tier = $("streamPlayerTier");
    if (tier) tier.textContent = session.accessTier ? `${session.accessTier} stream` : "";

    const quality = $("streamQuality");
    if (quality) {
      quality.replaceChildren(...qualityOptions(session).map((option) => {
        const el = document.createElement("option");
        el.value = option.value;
        el.textContent = option.label;
        return el;
      }));
      quality.disabled = quality.options.length < 2;
    }

    if (!supportsNativeHls((type) => video.canPlayType(type))) {
      // No CDN scripts and no vendored MSE player yet: say so honestly
      // instead of pretending adaptive playback works everywhere.
      video.removeAttribute("src");
      setStatus("This browser cannot play HLS streams natively yet. " +
        "Try Safari, Edge, or the Android app — an in-browser adaptive player is on the roadmap.");
      return;
    }
    setStatus(session.resumePositionSeconds > 0
      ? `Resuming at ${formatClock(session.resumePositionSeconds)}.`
      : "Playing.");
    applyQuality("auto");
    video.play().catch(() => setStatus("Press play to start watching."));
    startHeartbeat();
  }

  function close() {
    const video = $("streamVideo");
    sendProgress(true);
    stopHeartbeat();
    if (video) { video.pause(); video.removeAttribute("src"); video.load(); }
    session = null;
    const panel = $("streamPlayerPanel");
    if (panel) panel.hidden = true;
    loadContinueWatching();
  }

  async function loadContinueWatching() {
    const section = $("streamContinueSection");
    const row = $("streamContinueRow");
    if (!section || !row) return;
    if (!authToken() || !apiRoot()) { section.hidden = true; return; }
    try {
      const items = await apiFetch("/playback/continue-watching");
      if (!Array.isArray(items) || items.length === 0) { section.hidden = true; return; }
      row.replaceChildren(...items.map((item) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "stream-continue-card";
        const title = document.createElement("strong");
        title.textContent = item.title || "Untitled video";
        const meta = document.createElement("small");
        meta.textContent = resumeLabel(item);
        const bar = document.createElement("span");
        bar.className = "stream-continue-bar";
        const fill = document.createElement("span");
        fill.style.width = `${Math.min(100, Math.max(0, item.percentWatched || 0))}%`;
        bar.append(fill);
        card.append(title, meta, bar);
        card.addEventListener("click", () => play(item.videoId));
        return card;
      }));
      section.hidden = false;
    } catch {
      section.hidden = true; // shelf is best-effort; never block the home page
    }
  }

  function init() {
    const video = $("streamVideo");
    if (!video) return;
    $("streamQuality")?.addEventListener("change", (event) => applyQuality(event.target.value));
    $("streamPlayerClose")?.addEventListener("click", close);
    video.addEventListener("pause", () => sendProgress());
    video.addEventListener("ended", () => { sendProgress(true); setStatus("Finished. Nice watch."); });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") sendProgress(true);
    });
    loadContinueWatching();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return Object.freeze({ ...core, play, close, loadContinueWatching });
});
