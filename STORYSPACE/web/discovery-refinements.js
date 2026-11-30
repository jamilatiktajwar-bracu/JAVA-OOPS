(() => {
  "use strict";
  const root = document.getElementById("activeBrowseFilters");
  if (!root) return;
  const controls = [
    ["browseGenre", "Genre"], ["browseType", "Format"], ["browseRating", "Age"],
    ["browseLanguage", "Language"], ["browseYear", "Year"], ["browseSort", "Sort"]
  ];
  const searchInput = document.getElementById("searchInput");
  const resetButton = document.getElementById("resetBrowseFilters");
  const emptyReset = document.getElementById("emptySearchReset");
  function makeChip(label, value, remove) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "active-filter-chip";
    button.textContent = label + ": " + value + "  ×";
    button.setAttribute("aria-label", "Remove " + label + " filter " + value);
    button.addEventListener("click", remove);
    return button;
  }
  function render() {
    const chips = [];
    controls.forEach(([id, label]) => {
      const control = document.getElementById(id);
      if (!control || !control.value || control.value === "all" || (id === "browseSort" && control.value === "recommended")) return;
      const value = control.selectedOptions?.[0]?.textContent || control.value;
      chips.push(makeChip(label, value, () => {
        control.value = id === "browseSort" ? "recommended" : "all";
        control.dispatchEvent(new Event("change", { bubbles: true }));
      }));
    });
    const query = String(searchInput?.value || "").trim();
    const parts = query ? query.split(" ").filter(Boolean) : [];
    parts.forEach(token => {
      const match = token.match(/^(genre|mood|language|type|year):(.+)$/i);
      if (!match) return;
      const value = match[2].replace(/^["']|["']$/g, "");
      const label = match[1].charAt(0).toUpperCase() + match[1].slice(1);
      chips.push(makeChip(label, value, () => {
        searchInput.value = parts.filter(part => part !== token).join(" ");
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      }));
    });
    root.replaceChildren(...chips);
    root.hidden = chips.length === 0;
    if (emptyReset) emptyReset.hidden = chips.length === 0;
  }
  controls.forEach(([id]) => document.getElementById(id)?.addEventListener("change", render));
  searchInput?.addEventListener("input", render);
  resetButton?.addEventListener("click", () => window.setTimeout(render, 0));
  emptyReset?.addEventListener("click", () => {
    controls.forEach(([id]) => {
      const control = document.getElementById(id);
      if (control) control.value = id === "browseSort" ? "recommended" : "all";
    });
    if (searchInput) {
      const remaining = String(searchInput.value || "").trim().split(" ").filter(token => !/^(genre|mood|language|type|year):/i.test(token));
      searchInput.value = remaining.join(" ");
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    resetButton?.click();
  });
  document.addEventListener("storyspace:view-changed", render);
  render();
  window.StoryspaceDiscoveryRefinements = Object.freeze({ refresh: render });
})();
