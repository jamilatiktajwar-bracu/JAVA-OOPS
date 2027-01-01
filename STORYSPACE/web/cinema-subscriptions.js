// StorySpace Cinema "Channels you follow" (My Subscriptions),
// lazy-loaded by cinema.html on first My List open so the initial
// payload stays in budget. Rows come from the authenticated
// GET /api/channels/mine/subscriptions; counts/latest uploads are the
// server's measured values, demo titles never appear, and unsubscribe
// is optimistic with rollback on failure.
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaSubscriptions = api;
})(typeof window !== "undefined" ? window : globalThis, function createModule() {
  "use strict";

  // Mapping lives in the lazy module (not cinema-api.js) so the initial
  // Cinema payload stays inside its perf budget.
  function mapSubscribedChannels(list) {
    const seen = new Set();
    const out = [];
    for (const dto of Array.isArray(list) ? list : []) {
      const handle = String(dto?.handle || "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(handle) || seen.has(handle)) continue;
      seen.add(handle);
      const subs = Math.floor(Number(dto.subscriberCount));
      const vids = Math.floor(Number(dto.publicVideoCount));
      const latest = dto.latestVideo &&
        String(dto.latestVideo.title || "").trim()
        ? { id: String(dto.latestVideo.id || ""),
            title: String(dto.latestVideo.title).trim().slice(0, 200),
            createdAt: String(dto.latestVideo.createdAt || "") }
        : null;
      out.push({
        handle,
        displayName: String(dto.displayName || "").trim().slice(0, 80) ||
          "@" + handle,
        bio: String(dto.bio || "").trim().slice(0, 1000),
        subscriberCount: Number.isFinite(subs) && subs > 0 ? subs : 0,
        publicVideoCount: Number.isFinite(vids) && vids > 0 ? vids : 0,
        latestVideo: latest,
        // Only this channel's own public avatar path is trusted.
        avatarUrl: dto.avatarUrl === "/api/channels/" + handle + "/avatar"
          ? dto.avatarUrl : null,
        subscribedAt: String(dto.subscribedAt || ""),
      });
      if (out.length >= 200) break;
    }
    return out;
  }

  /** "1 video" / "2 videos" — measured count, never rounded up. */
  function videoCountLabel(count) {
    const n = Math.floor(Number(count));
    const safe = Number.isFinite(n) && n > 0 ? n : 0;
    return safe + (safe === 1 ? " video" : " videos");
  }

  function create(ctx) {
    const { $, esc, apiFetch, authToken, apiRoot, openAuth, openChannel,
      setSyncNote } = ctx;
    const CinemaApi = window.StoryspaceCinemaApi;

    // Section markup + styles ship with the lazy module, not the
    // initial Cinema payload.
    const style = document.createElement("style");
    style.textContent = ".sub-row{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:14px 2px;border-top:1px solid var(--line)}.sub-ava{position:relative;flex:0 0 52px;width:52px;height:52px;border-radius:50%;background:linear-gradient(160deg,#7a1010,#2a1245);display:grid;place-items:center;font-weight:900;font-size:22px;overflow:hidden}.sub-ava img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.sub-meta{flex:1;min-width:0}.sub-meta b{display:block;overflow-wrap:anywhere}.sub-meta span{display:block;color:var(--muted);font-size:13px;margin-top:2px;overflow-wrap:anywhere}.sub-open{flex:1;display:flex;align-items:center;gap:14px;min-width:0;min-height:44px;text-align:left}.sub-unsub{flex:0 0 auto;min-height:44px;padding:8px 16px;border:1px solid #444;border-radius:999px;font-weight:700;font-size:13.5px;color:#e5e5e5;background:#1c1c1e}.sub-unsub:disabled{opacity:.55}.sub-signin{min-height:44px;padding:10px 22px;border-radius:999px;background:#fff;color:#000;font-weight:800}";
    document.head.appendChild(style);
    const section = $("#subSection");
    if (section) section.innerHTML = `
      <h1 style="margin-top:34px">Channels You Follow</h1>
      <p class="lede" id="subLede">Channels you subscribe to, freshest upload first.</p>
      <div id="subList"></div>
      <div class="empty" id="subEmpty" hidden>You don't follow any channels yet — open a creator upload and tap View channel.</div>`;

    let rows = [];
    let subSeq = 0;

    function avatarHtml(row) {
      const initial = esc(row.displayName.slice(0, 1).toUpperCase() || "@");
      if (!row.avatarUrl) return initial;
      const src = (apiRoot() || "").replace(/\/api\/?$/, "") + row.avatarUrl;
      return `<img alt="" loading="lazy" src="${esc(src)}" onerror="this.remove()">${initial}`;
    }

    function render(note) {
      const list = $("#subList"), lede = $("#subLede"), empty = $("#subEmpty");
      if (!list) return;
      lede.textContent = note ||
        "Channels you subscribe to, freshest upload first.";
      empty.hidden = rows.length > 0;
      list.innerHTML = rows.map(r => `<div class="sub-row">
        <button type="button" class="sub-open" data-sub-open="${esc(r.handle)}"
          aria-label="Open channel ${esc(r.displayName)}">
          <span class="sub-ava" aria-hidden="true">${avatarHtml(r)}</span>
          <span class="sub-meta"><b>${esc(r.displayName)}</b>
          <span>@${esc(r.handle)} · ${CinemaApi.subscriberLabel(r.subscriberCount)} · ${videoCountLabel(r.publicVideoCount)}</span>
          ${r.latestVideo ? `<span>Latest: ${esc(r.latestVideo.title)}</span>`
            : "<span>No public videos yet</span>"}</span>
        </button>
        <button type="button" class="sub-unsub" data-sub-unsub="${esc(r.handle)}"
          aria-label="Unsubscribe from ${esc(r.displayName)}">Unsubscribe</button>
      </div>`).join("");
      list.querySelectorAll("[data-sub-open]").forEach(b =>
        b.onclick = () => openChannel(b.dataset.subOpen));
      list.querySelectorAll("[data-sub-unsub]").forEach(b =>
        b.onclick = () => unsubscribe(b.dataset.subUnsub));
    }

    function renderGuest() {
      rows = [];
      const list = $("#subList"), lede = $("#subLede"), empty = $("#subEmpty");
      if (!list) return;
      lede.textContent = "Sign in to see the channels you follow.";
      empty.hidden = true;
      list.innerHTML = `<p><button type="button" class="sub-signin" id="subSignIn">Sign In</button></p>`;
      const btn = $("#subSignIn");
      if (btn) btn.onclick = () => openAuth("login");
    }

    async function loadSubscriptions() {
      const seq = ++subSeq;
      if (!authToken() || !apiRoot()) { renderGuest(); return; }
      try {
        const mapped = mapSubscribedChannels(
          await apiFetch("/channels/mine/subscriptions"));
        if (seq !== subSeq) return;
        if (!authToken()) { renderGuest(); return; }
        rows = mapped;
        render("");
      } catch (e) {
        if (seq !== subSeq) return;
        if (e && e.status === 401) { renderGuest(); return; }
        // Honest offline/error state: keep no invented rows.
        rows = [];
        const list = $("#subList"), lede = $("#subLede"), empty = $("#subEmpty");
        if (!list) return;
        lede.textContent =
          "Channels you follow could not be loaded right now — check your connection and reopen My List.";
        list.innerHTML = "";
        empty.hidden = true;
      }
    }

    async function unsubscribe(handle) {
      const before = rows;
      rows = rows.filter(r => r.handle !== handle);
      render("");
      try {
        await apiFetch("/channels/" + encodeURIComponent(handle) + "/subscribe",
          { method: "DELETE" });
        setSyncNote("Unsubscribed from @" + handle + ".");
      } catch {
        rows = before;
        render("Could not unsubscribe from @" + handle + " — check your connection and try again.");
      }
    }

    function clearSubscriptions() {
      subSeq++;
      renderGuest();
    }

    return Object.freeze({ loadSubscriptions, clearSubscriptions });
  }
  return Object.freeze({ create, mapSubscribedChannels, videoCountLabel });
});
