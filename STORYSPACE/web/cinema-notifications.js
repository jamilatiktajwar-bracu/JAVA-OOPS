// StorySpace Cinema notifications inbox, lazy-loaded by cinema.html on
// first use (bell tap or signed-in sync) so the initial payload stays in
// budget. Reads the account inbox API (new uploads, comments, replies,
// likes, pins, moderation); unread counts are the server's, never local.
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaNotifications = api;
})(typeof window !== "undefined" ? window : globalThis, function createModule() {
  "use strict";

  // Pure mapping, unit-tested by cinema-smoke.js: keep only well-formed
  // inbox rows, newest first as the server sent them.
  function mapInbox(dto) {
    const items = Array.isArray(dto && dto.items) ? dto.items : [];
    const rows = items.filter(n => n && n.id && String(n.title || "").trim())
      .map(n => ({
        id: String(n.id),
        type: String(n.type || ""),
        title: String(n.title).trim(),
        message: String(n.message || "").trim(),
        resourceType: String(n.resourceType || ""),
        resourceId: n.resourceId ? String(n.resourceId) : "",
        read: n.read === true,
        createdAt: String(n.createdAt || ""),
      }));
    const unread = Number(dto && dto.unreadCount);
    return { rows, unread: Number.isFinite(unread) && unread > 0 ? unread : 0 };
  }

  function relativeTime(iso, now) {
    const then = Date.parse(iso || "");
    if (!Number.isFinite(then)) return "";
    const seconds = Math.max(0, Math.floor(((now || Date.now()) - then) / 1000));
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + "m ago";
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + "h ago";
    const days = Math.floor(hours / 24);
    if (days < 30) return days + "d ago";
    return new Date(then).toLocaleDateString();
  }

  function create(ctx) {
    const { $, esc, apiFetch, authToken, openSheet, mergeItems, setBadge } = ctx;
    const CinemaApi = window.StoryspaceCinemaApi;

    const style = document.createElement("style");
    style.textContent =
      ".nt-wrap{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.7);display:none}" +
      ".nt-wrap.on{display:block}" +
      ".nt-box{position:absolute;inset:auto 0 0;max-height:86svh;overflow:auto;background:#141416;border-radius:18px 18px 0 0;padding:22px 5vw 34px}" +
      "@media(min-width:760px){.nt-box{inset:76px 4vw auto auto;width:440px;border-radius:18px;max-height:78vh}}" +
      ".nt-head{display:flex;align-items:center;gap:12px}.nt-head h2{flex:1;margin:0}.nt-head .close{position:static;flex:0 0 44px}" +
      ".nt-row{display:flex;gap:12px;width:100%;text-align:left;padding:14px 2px;border-top:1px solid var(--line);min-height:44px;align-items:flex-start}" +
      ".nt-dot{flex:0 0 10px;width:10px;height:10px;border-radius:50%;background:var(--red);margin-top:6px}" +
      ".nt-dot.read{background:#3a3a3a}.nt-meta{flex:1;min-width:0}.nt-meta b{display:block;overflow-wrap:anywhere}" +
      ".nt-meta span{color:var(--muted);font-size:13px;display:block;overflow-wrap:anywhere}" +
      ".nt-note{color:var(--muted);padding:14px 0}";
    document.head.appendChild(style);

    const wrap = document.createElement("div");
    wrap.className = "nt-wrap";
    wrap.id = "ntWrap";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Notifications");
    wrap.innerHTML = `<div class="nt-box">
      <div class="nt-head"><h2>Notifications</h2>
        <button type="button" class="hr" id="ntReadAll">Mark all read</button>
        <button type="button" class="close" id="ntClose" aria-label="Close notifications">✕</button></div>
      <div id="ntList"><p class="nt-note">Loading…</p></div></div>`;
    document.body.appendChild(wrap);

    let rows = [];
    function close() {
      wrap.classList.remove("on");
      if (!$("#sheet").classList.contains("on")) document.body.style.overflow = "";
    }
    $("#ntClose").onclick = close;
    wrap.onclick = e => { if (e.target === wrap) close(); };

    function render(note) {
      const list = $("#ntList");
      if (note) { list.innerHTML = `<p class="nt-note">${esc(note)}</p>`; return; }
      if (!rows.length) {
        list.innerHTML = `<p class="nt-note">Nothing yet. New uploads from channels you subscribe to, comments, replies and likes on your videos will show up here.</p>`;
        return;
      }
      list.innerHTML = rows.map(n => `<button type="button" class="nt-row" data-nt="${esc(n.id)}">
        <span class="nt-dot${n.read ? " read" : ""}" aria-hidden="true"></span>
        <span class="nt-meta"><b>${esc(n.title)}</b>
        ${n.message ? `<span>${esc(n.message)}</span>` : ""}
        <span>${n.read ? "" : "Unread · "}${esc(relativeTime(n.createdAt))}</span></span>
        ${n.resourceType === "VIDEO" && n.resourceId ? `<span aria-hidden="true">›</span>` : ""}
      </button>`).join("");
      list.querySelectorAll("[data-nt]").forEach(b =>
        b.onclick = () => openRow(b.dataset.nt));
    }

    async function refreshBadge() {
      if (!authToken()) { setBadge(0); return; }
      try {
        const inbox = mapInbox(await apiFetch("/notifications"));
        rows = inbox.rows;
        setBadge(inbox.unread);
      } catch { /* badge keeps its last honest value */ }
    }

    async function open() {
      wrap.classList.add("on");
      document.body.style.overflow = "hidden";
      render("Loading…");
      try {
        const inbox = mapInbox(await apiFetch("/notifications"));
        rows = inbox.rows;
        setBadge(inbox.unread);
        render();
      } catch {
        render("Notifications could not be loaded right now — check your connection.");
      }
      $("#ntClose").focus();
    }

    async function openRow(id) {
      const row = rows.find(n => n.id === id);
      if (!row) return;
      if (!row.read) {
        row.read = true;
        render();
        try {
          await apiFetch("/notifications/" + encodeURIComponent(id) + "/read",
            { method: "POST" });
          setBadge(rows.filter(n => !n.read).length);
        } catch { /* stays read locally; server count wins next refresh */ }
      }
      if (row.resourceType !== "VIDEO" || !row.resourceId) return;
      try {
        const card = CinemaApi.mapPublicVideo(
          await apiFetch("/discover/videos/" + encodeURIComponent(row.resourceId)));
        if (!card) throw new Error("unavailable");
        mergeItems([card]);
        close();
        window.__ssPlaySource="notification";
        openSheet(card.id);
      } catch {
        render();
        const list = $("#ntList");
        list.insertAdjacentHTML("afterbegin",
          `<p class="nt-note">That video is no longer public.</p>`);
      }
    }

    $("#ntReadAll").onclick = async () => {
      try {
        await apiFetch("/notifications/read-all", { method: "POST" });
        rows.forEach(n => { n.read = true; });
        setBadge(0);
        render();
      } catch {
        render("Could not mark all read right now — check your connection.");
      }
    };

    return { open, refreshBadge, close };
  }

  return { create, mapInbox, relativeTime };
});
