// StorySpace Cinema player controls, lazy-loaded by cinema.html on first
// playback so the initial payload stays in budget: a playback-speed
// selector (persisted on this device), creator caption tracks (CC
// selector, language remembered on this device) plus YouTube-style
// keyboard shortcuts while the player is open. Shortcuts never fire while typing
// in a form field or with Ctrl/Cmd/Alt held, so browser shortcuts and
// the comment/search boxes keep working exactly as before.
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaPlayer = api;
})(typeof window !== "undefined" ? window : globalThis, function createModule() {
  "use strict";

  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  // Only a listed speed is ever applied; anything else (stale storage,
  // hand-edited values) falls back to normal speed.
  function validSpeed(value) {
    const n = Number(value);
    return SPEEDS.includes(n) ? n : 1;
  }
  function stepSpeed(current, dir) {
    const i = SPEEDS.indexOf(validSpeed(current));
    const next = Math.min(SPEEDS.length - 1, Math.max(0, i + (dir < 0 ? -1 : 1)));
    return SPEEDS[next];
  }
  function speedLabel(speed) {
    return validSpeed(speed) === 1 ? "Normal" : validSpeed(speed) + "×";
  }
  // Seek target clamped to the media; unknown/live duration only floors at 0.
  function seekTarget(current, delta, duration) {
    const from = Number.isFinite(current) ? current : 0;
    const target = from + (Number.isFinite(delta) ? delta : 0);
    const max = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
    return Math.min(max, Math.max(0, target));
  }
  function volumeTarget(current, delta) {
    const from = Number.isFinite(current) ? current : 1;
    return Math.min(1, Math.max(0, Math.round((from + delta) * 100) / 100));
  }
  // Pure key map, unit-tested by cinema-smoke.js. Returns an action name
  // or null; digit keys seek to that tenth of the video (YouTube style).
  function keyAction(key) {
    if (typeof key !== "string" || !key) return null;
    if (/^[0-9]$/.test(key)) return "seek-percent:" + key;
    switch (key) {
      case " ": case "k": case "K": return "toggle-play";
      case "j": case "J": case "ArrowLeft": return "seek-back";
      case "l": case "L": case "ArrowRight": return "seek-forward";
      case "ArrowUp": return "volume-up";
      case "ArrowDown": return "volume-down";
      case "m": case "M": return "toggle-mute";
      case "c": case "C": return "toggle-captions";
      case "f": case "F": return "toggle-fullscreen";
      case "<": case ",": return "speed-down";
      case ">": case ".": return "speed-up";
      default: return null;
    }
  }

  // Caption list from the server, sanitized: only well-formed language
  // tags with a label survive, duplicates dropped, order preserved.
  function mapCaptions(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set(), out = [];
    for (const item of list) {
      const language = String(item && item.language || "").trim().toLowerCase();
      if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(language) || seen.has(language)) continue;
      seen.add(language);
      const label = String(item.label || "").trim().slice(0, 80)
        || language.toUpperCase();
      out.push({ language, label });
    }
    return out;
  }
  // Which track shows first: the remembered language when this video
  // has it, otherwise off (never an unchosen language).
  function captionChoice(captions, savedLanguage) {
    const saved = String(savedLanguage || "").trim().toLowerCase();
    return captions.some(c => c.language === saved) ? saved : "off";
  }

  function create(ctx) {
    const { $ } = ctx;
    const video = $("#video"), player = $("#player");
    if (!video || !player) return {};

    const style = document.createElement("style");
    style.textContent =
      ".p-toast{position:absolute;left:50%;top:18%;transform:translateX(-50%);" +
      "background:rgba(10,10,12,.82);color:#fff;font-weight:800;font-size:15px;" +
      "padding:10px 18px;border-radius:999px;pointer-events:none;opacity:0;" +
      "transition:opacity .18s;z-index:6;white-space:nowrap}" +
      ".p-toast.on{opacity:1}" +
      "@media(max-width:640px){#pSrc{display:none}" +
      ".player.has-next #pSpeed{display:none}" +
      "#pSpeed{max-width:92px;padding:7px 6px}" +
      "#pCaptions{max-width:110px;padding:7px 6px}}" +
      "video::cue{background:rgba(0,0,0,.78);color:#fff;font-weight:600}";
    document.head.appendChild(style);

    const toast = document.createElement("div");
    toast.className = "p-toast";
    toast.setAttribute("aria-live", "polite");
    player.appendChild(toast);
    let toastTimer = 0;
    function showToast(text) {
      toast.textContent = text;
      toast.classList.add("on");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("on"), 1100);
    }

    const select = document.createElement("select");
    select.className = "pquality";
    select.id = "pSpeed";
    select.setAttribute("aria-label", "Playback speed");
    select.title = "Playback speed ( , and . )";
    for (const speed of SPEEDS) {
      const opt = document.createElement("option");
      opt.value = String(speed);
      opt.textContent = speedLabel(speed);
      select.appendChild(opt);
    }
    const bar = player.querySelector(".pbar");
    const nextBtn = $("#pNext");
    if (bar) bar.insertBefore(select, nextBtn || null);

    function applySpeed(speed, announce) {
      const value = validSpeed(speed);
      video.playbackRate = value;
      select.value = String(value);
      try { localStorage.setItem("ss_speed", String(value)); } catch { /* private mode */ }
      if (announce) showToast("Speed " + speedLabel(value));
      return value;
    }
    let saved = 1;
    try { saved = validSpeed(localStorage.getItem("ss_speed")); } catch { /* private mode */ }
    applySpeed(saved, false);
    // A fresh source can reset the rate; re-apply the chosen speed.
    video.addEventListener("loadedmetadata", () => applySpeed(select.value, false));
    select.onchange = () => applySpeed(select.value, true);

    // --- Creator captions -------------------------------------------------
    // Track bytes are fetched with the account token (a <track> element
    // cannot send Authorization, and private titles' captions are
    // owner-only) and handed to the player as blob URLs.
    const ccSelect = document.createElement("select");
    ccSelect.className = "pquality";
    ccSelect.id = "pCaptions";
    ccSelect.setAttribute("aria-label", "Captions");
    ccSelect.title = "Captions (c)";
    ccSelect.hidden = true;
    if (bar) bar.insertBefore(ccSelect, nextBtn || null);
    let captionTracks = [];   // {language, label, element, blobUrl}
    let captionSeq = 0;
    function applyCaptions(choice, announce) {
      const value = captionTracks.some(t => t.language === choice) ? choice : "off";
      for (const track of captionTracks) {
        if (track.element.track) {
          track.element.track.mode = track.language === value ? "showing" : "hidden";
        }
      }
      ccSelect.value = value;
      try { localStorage.setItem("ss_caption_lang", value); } catch { /* private mode */ }
      if (announce) {
        const picked = captionTracks.find(t => t.language === value);
        showToast(picked ? "Captions " + picked.label : "Captions off");
      }
      return value;
    }
    function clearCaptions() {
      captionSeq++;
      for (const track of captionTracks) {
        track.element.remove();
        URL.revokeObjectURL(track.blobUrl);
      }
      captionTracks = [];
      ccSelect.replaceChildren();
      ccSelect.hidden = true;
    }
    async function loadCaptions(serverId) {
      clearCaptions();
      const seq = captionSeq;
      if (!serverId || typeof ctx.apiFetch !== "function") return;
      let list;
      try {
        list = mapCaptions(await ctx.apiFetch(
          "/videos/" + encodeURIComponent(serverId) + "/captions"));
      } catch { return; }  // no captions / offline: selector stays hidden
      if (seq !== captionSeq || !list.length) return;
      const root = typeof ctx.apiRoot === "function" ? ctx.apiRoot() : null;
      if (!root) return;
      const loaded = [];
      for (const caption of list) {
        try {
          const response = await fetch(root + "/videos/"
            + encodeURIComponent(serverId) + "/captions/"
            + encodeURIComponent(caption.language), {
            headers: ctx.authToken && ctx.authToken()
              ? { Authorization: "Bearer " + ctx.authToken() } : {}
          });
          if (!response.ok) continue;
          const blobUrl = URL.createObjectURL(await response.blob());
          if (seq !== captionSeq) { URL.revokeObjectURL(blobUrl); return; }
          const element = document.createElement("track");
          element.kind = "subtitles";
          element.srclang = caption.language;
          element.label = caption.label;
          element.src = blobUrl;
          video.appendChild(element);
          loaded.push({ ...caption, element, blobUrl });
        } catch { /* one broken track never blocks playback */ }
      }
      if (seq !== captionSeq || !loaded.length) {
        for (const track of loaded) { track.element.remove(); URL.revokeObjectURL(track.blobUrl); }
        return;
      }
      captionTracks = loaded;
      const off = document.createElement("option");
      off.value = "off"; off.textContent = "CC Off";
      ccSelect.appendChild(off);
      for (const track of captionTracks) {
        const opt = document.createElement("option");
        opt.value = track.language;
        opt.textContent = "CC " + track.label;
        ccSelect.appendChild(opt);
      }
      ccSelect.hidden = false;
      let savedLang = "off";
      try { savedLang = localStorage.getItem("ss_caption_lang") || "off"; } catch { /* private mode */ }
      applyCaptions(captionChoice(captionTracks, savedLang), false);
    }
    ccSelect.onchange = () => applyCaptions(ccSelect.value, true);

    function fmt(seconds) {
      const s = Math.max(0, Math.round(seconds || 0));
      const m = Math.floor(s / 60), r = s % 60;
      return m + ":" + String(r).padStart(2, "0");
    }
    function seekBy(delta) {
      video.currentTime = seekTarget(video.currentTime, delta, video.duration);
      showToast((delta < 0 ? "−" : "+") + Math.abs(delta) + "s · " + fmt(video.currentTime));
    }

    addEventListener("keydown", e => {
      if (!player.classList.contains("on")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      const action = keyAction(e.key);
      if (!action) return;
      e.preventDefault();
      if (action === "toggle-play") {
        if (video.paused) { video.play().catch(() => {}); showToast("Play"); }
        else { video.pause(); showToast("Pause"); }
      } else if (action === "seek-back") seekBy(e.shiftKey ? -30 : -10);
      else if (action === "seek-forward") seekBy(e.shiftKey ? 30 : 10);
      else if (action.startsWith("seek-percent:")) {
        const pct = Number(action.slice(-1)) / 10;
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = video.duration * pct;
          showToast(fmt(video.currentTime) + " / " + fmt(video.duration));
        }
      } else if (action === "volume-up" || action === "volume-down") {
        video.muted = false;
        video.volume = volumeTarget(video.volume, action === "volume-up" ? 0.1 : -0.1);
        showToast("Volume " + Math.round(video.volume * 100) + "%");
      } else if (action === "toggle-mute") {
        video.muted = !video.muted;
        showToast(video.muted ? "Muted" : "Volume " + Math.round(video.volume * 100) + "%");
      } else if (action === "toggle-fullscreen") {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (player.requestFullscreen) player.requestFullscreen().catch(() => {});
      } else if (action === "toggle-captions") {
        if (!captionTracks.length) showToast("No captions for this video");
        else if (ccSelect.value === "off") {
          let savedLang = "";
          try { savedLang = localStorage.getItem("ss_caption_lang") || ""; } catch { /* private mode */ }
          const choice = captionChoice(captionTracks, savedLang);
          applyCaptions(choice === "off" ? captionTracks[0].language : choice, true);
        } else applyCaptions("off", true);
      } else if (action === "speed-up") applySpeed(stepSpeed(select.value, 1), true);
      else if (action === "speed-down") applySpeed(stepSpeed(select.value, -1), true);
    });

    return { applySpeed, loadCaptions, clearCaptions };
  }

  return { SPEEDS, validSpeed, stepSpeed, speedLabel, seekTarget,
    volumeTarget, keyAction, mapCaptions, captionChoice, create };
});
