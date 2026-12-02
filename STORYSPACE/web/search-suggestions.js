(() => {
  "use strict";
  const input = document.getElementById("searchInput");
  const searchBox = document.getElementById("searchBox");
  if (!input || !searchBox) return;
  const listbox = document.createElement("div");
  listbox.className = "search-suggestions";
  listbox.id = "searchSuggestions";
  listbox.setAttribute("role", "listbox");
  listbox.setAttribute("aria-label", "Matching stories");
  listbox.hidden = true;
  searchBox.append(listbox);
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", "searchHistoryPanel searchSuggestions");
  input.setAttribute("aria-haspopup", "listbox");
  let matches = [], activeIndex = -1, suppressNextInput = false;
  const normalize = value => String(value || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9+]+/g, " ").trim();
  function catalog() {
    try { const value = window.StoryspaceQueueBridge?.catalog?.(); return Array.isArray(value) ? value : []; }
    catch { return []; }
  }
  function findMatches(query) {
    const normalized = normalize(query);
    if (normalized.length < 2) return [];
    return catalog().map(item => {
      const title = String(item.title || item.name || "Untitled story");
      const titleKey = normalize(title);
      const fields = normalize([title, item.genre, item.genres, item.moods, item.language, item.description, item.synopsis].flat().join(" "));
      if (!fields.includes(normalized)) return null;
      let score = titleKey === normalized ? 100 : titleKey.startsWith(normalized) ? 80 : titleKey.includes(normalized) ? 60 : 20;
      if (item.demo) score -= 15;
      return { item, title, score, meta: [item.year || item.releaseYear, item.genre || item.genres, item.type || item.format].filter(Boolean).join(" · ") };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 6);
  }
  function historyIsOpen() {
    const history = document.getElementById("searchHistoryPanel");
    return !!history && !history.hidden;
  }
  function updateExpanded() { input.setAttribute("aria-expanded", String(!listbox.hidden || historyIsOpen())); }
  function hide() {
    listbox.hidden = true; matches = []; activeIndex = -1; listbox.replaceChildren();
    input.removeAttribute("aria-activedescendant"); updateExpanded();
  }
  function setActive(index) {
    if (!matches.length) return;
    activeIndex = Math.max(0, Math.min(matches.length - 1, index));
    [...listbox.children].forEach((option, position) => {
      const active = position === activeIndex;
      option.setAttribute("aria-selected", String(active));
      if (active) { input.setAttribute("aria-activedescendant", option.id); option.scrollIntoView?.({ block: "nearest" }); }
    });
  }
  function choose(index) {
    const match = matches[index];
    if (!match) return;
    suppressNextInput = true;
    input.value = match.title;
    hide();
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function render() {
    const query = input.value.trim();
    if (query.length < 2) { hide(); return; }
    matches = findMatches(query); activeIndex = -1; listbox.replaceChildren();
    matches.forEach((match, index) => {
      const option = document.createElement("button");
      option.type = "button"; option.className = "search-suggestion-option";
      option.id = "searchSuggestionOption" + index; option.dataset.index = String(index);
      option.setAttribute("role", "option"); option.setAttribute("aria-selected", "false"); option.tabIndex = -1;
      const title = document.createElement("span"); title.className = "search-suggestion-title"; title.textContent = match.title;
      const meta = document.createElement("small"); meta.className = "search-suggestion-meta"; meta.textContent = match.meta || "Storyspace story";
      option.append(title, meta);
      option.addEventListener("mousedown", event => event.preventDefault());
      option.addEventListener("click", () => choose(index));
      listbox.append(option);
    });
    listbox.hidden = matches.length === 0; updateExpanded();
    if (listbox.hidden) input.removeAttribute("aria-activedescendant");
  }
  input.addEventListener("input", () => {
    if (suppressNextInput) { suppressNextInput = false; hide(); return; }
    render();
  });
  input.addEventListener("focus", render);
  input.addEventListener("blur", event => {
    if (!searchBox.contains(event.relatedTarget)) hide();
  });
  input.addEventListener("keydown", event => {
    if (listbox.hidden) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActive(activeIndex < 0 ? 0 : (activeIndex + 1) % matches.length); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive(activeIndex < 0 ? matches.length - 1 : (activeIndex - 1 + matches.length) % matches.length); }
    else if (event.key === "Home") { event.preventDefault(); setActive(0); }
    else if (event.key === "End") { event.preventDefault(); setActive(matches.length - 1); }
    else if (event.key === "Enter" && activeIndex >= 0) { event.preventDefault(); choose(activeIndex); }
    else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); hide(); }
  });
  document.addEventListener("click", event => { if (!searchBox.contains(event.target)) hide(); });
  document.addEventListener("storyspace:catalog-updated", () => { if (!listbox.hidden) render(); });
  window.StoryspaceSearchSuggestions = Object.freeze({ refresh: render, close: hide, isOpen: () => !listbox.hidden });
})();
