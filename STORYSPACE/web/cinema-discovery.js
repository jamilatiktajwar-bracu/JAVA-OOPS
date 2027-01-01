// StorySpace Cinema discovery browse (roadmap #13 follow-up), lazy-loaded
// by cinema.html on first Search visit so the initial payload stays in
// budget. Category chips carry the server's measured counts from
// GET /api/discover/categories; tapping one pages through
// GET /api/discover/videos?category=... (READY + PUBLIC + in-rights only,
// enforced server-side). Demo titles never pad these results.
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaDiscovery = api;
})(typeof window !== "undefined" ? window : globalThis, function createModule() {
  "use strict";
  function create(ctx) {
    const { $, esc, apiFetch, apiRoot, card, bindCards, mergeItems } = ctx;
    const CinemaApi = window.StoryspaceCinemaApi;

    // Section markup + styles ship with the lazy module, not the
    // initial Cinema payload.
    const style = document.createElement("style");
    style.textContent = ".disc-chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.disc-chip{background:#1c1c22;color:#fff;border:1px solid #444;border-radius:999px;padding:10px 16px;min-height:44px;font-weight:700}.disc-chip[aria-pressed=\"true\"]{background:#fff;color:#000;border-color:#fff}.disc-chip small{opacity:.75;font-weight:600;margin-left:6px}.disc-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 12px}.disc-bar select{background:#000;color:#fff;border:1px solid #444;border-radius:6px;padding:12px;min-height:44px}.disc-more{background:#fff;color:#000;font-weight:800;border-radius:6px;padding:12px 20px;min-height:44px;margin-top:14px}.disc-more:disabled{opacity:.55}";
    document.head.appendChild(style);
    const section = $("#discSection");
    if (section) section.innerHTML = `
      <h1 style="margin-top:34px">Browse Creator Uploads</h1>
      <p class="lede" id="discNote">Pick a category to browse published creator videos.</p>
      <div class="disc-chips" id="discChips" role="group" aria-label="Creator video categories"></div>
      <div class="disc-bar" id="discBar" hidden>
        <label for="discSort">Sort</label>
        <select id="discSort" aria-label="Sort category videos">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
          <option value="duration">Longest first</option>
        </select>
      </div>
      <div class="grid" id="discGrid"></div>
      <p><button type="button" class="disc-more" id="discMore" hidden>Load more</button></p>`;

    let categories = [];
    let selected = "";
    let shown = [];
    let pageNo = 0;
    let totalPages = 0;
    let totalItems = 0;
    let seq = 0;

    function note(text) {
      const el = $("#discNote");
      if (el) el.textContent = text;
    }
    function renderChips() {
      const wrap = $("#discChips");
      if (!wrap) return;
      wrap.innerHTML = categories.map((c) =>
        `<button type="button" class="disc-chip" data-disc="${esc(c.category)}" aria-pressed="${c.category === selected}">${esc(c.label)}<small>${c.count}</small></button>`).join("");
      wrap.querySelectorAll("[data-disc]").forEach((b) =>
        b.onclick = () => selectCategory(b.dataset.disc));
    }
    function renderResults() {
      const grid = $("#discGrid");
      if (grid) grid.innerHTML = shown.map((c) => card(c)).join("");
      bindCards();
      const more = $("#discMore");
      if (more) {
        more.hidden = !(selected && pageNo + 1 < totalPages);
        more.disabled = false;
        more.textContent = "Load more";
      }
      const bar = $("#discBar");
      if (bar) bar.hidden = !selected;
    }
    async function fetchPage(page) {
      const sort = $("#discSort")?.value || "newest";
      const result = CinemaApi.mapDiscoveryPage(await apiFetch(
        "/discover/videos?category=" + encodeURIComponent(selected) +
        "&sort=" + encodeURIComponent(sort) +
        "&size=24&page=" + page));
      return result;
    }
    async function selectCategory(category) {
      selected = category;
      shown = []; pageNo = 0; totalPages = 0; totalItems = 0;
      renderChips(); renderResults();
      const label = categories.find((c) => c.category === category)?.label || category;
      note("Loading " + label + " videos…");
      const mine = ++seq;
      try {
        const result = await fetchPage(0);
        if (mine !== seq) return;
        shown = result.items;
        pageNo = result.page; totalPages = result.totalPages;
        totalItems = result.totalItems;
        if (shown.length) mergeItems(shown);
        renderResults();
        note(shown.length
          ? totalItems + " published video" + (totalItems === 1 ? "" : "s") +
            " in " + label + " · showing " + shown.length + "."
          : "No published videos in " + label + " yet.");
      } catch {
        if (mine !== seq) return;
        renderResults();
        note(label + " videos could not be loaded right now — check your connection.");
      }
    }
    async function loadMore() {
      if (!selected || pageNo + 1 >= totalPages) return;
      const btn = $("#discMore");
      if (btn) { btn.disabled = true; btn.textContent = "Loading…"; }
      const mine = ++seq;
      try {
        const result = await fetchPage(pageNo + 1);
        if (mine !== seq) return;
        const seen = new Set(shown.map((c) => c.id));
        const fresh = result.items.filter((c) => !seen.has(c.id));
        shown = [...shown, ...fresh];
        pageNo = result.page; totalPages = result.totalPages;
        totalItems = result.totalItems;
        if (fresh.length) mergeItems(fresh);
        renderResults();
        const label = categories.find((c) => c.category === selected)?.label || selected;
        note(totalItems + " published videos in " + label +
          " · showing " + shown.length + ".");
      } catch {
        if (mine !== seq) return;
        renderResults();
        note("More videos could not be loaded right now — try again.");
      }
    }
    async function loadCategories() {
      if (!$("#discChips")) return;
      if (!apiRoot()) {
        note("Connect the StorySpace API to browse creator uploads by category.");
        return;
      }
      const mine = ++seq;
      try {
        categories = CinemaApi.mapDiscoveryCategories(
          await apiFetch("/discover/categories")).filter((c) => c.count > 0);
        if (mine !== seq) return;
        renderChips();
        if (!categories.length)
          note("No creator uploads are published yet — categories will appear here as creators publish.");
        else if (!selected)
          note("Pick a category to browse published creator videos.");
      } catch {
        if (mine !== seq) return;
        note("Categories could not be loaded right now — check your connection.");
      }
    }

    const sortEl = $("#discSort");
    if (sortEl) sortEl.onchange = () => { if (selected) selectCategory(selected); };
    const moreEl = $("#discMore");
    if (moreEl) moreEl.onclick = loadMore;
    return Object.freeze({ loadCategories, selectCategory, loadMore });
  }
  return Object.freeze({ create });
});
