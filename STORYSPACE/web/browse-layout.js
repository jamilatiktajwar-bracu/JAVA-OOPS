(() => {
  "use strict";
  const grid = document.getElementById("searchGrid");
  const button = document.getElementById("browseLayoutToggle");
  const status = document.getElementById("browseLayoutStatus");
  if (!grid || !button) return;
  const STORAGE_KEY = "storyspace.browseLayout.v1";
  function readMode() {
    try { return window.localStorage.getItem(STORAGE_KEY) === "compact" ? "compact" : "comfortable"; }
    catch { return "comfortable"; }
  }
  function writeMode(mode) {
    try { window.localStorage.setItem(STORAGE_KEY, mode); } catch {}
  }
  function applyMode(mode, persist = false) {
    const safeMode = mode === "compact" ? "compact" : "comfortable";
    const compact = safeMode === "compact";
    grid.classList.toggle("movie-grid-compact", compact);
    button.setAttribute("aria-pressed", String(compact));
    button.textContent = compact ? "Comfortable cards" : "Compact cards";
    button.setAttribute("aria-label", compact ? "Switch to comfortable grid" : "Switch to compact grid");
    if (status) status.textContent = persist ? (compact ? "Compact cards view enabled." : "Comfortable cards view enabled.") : "";
    if (persist) writeMode(safeMode);
    return safeMode;
  }
  button.addEventListener("click", () => applyMode(grid.classList.contains("movie-grid-compact") ? "comfortable" : "compact", true));
  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY || event.key === null) applyMode(event.newValue === "compact" ? "compact" : "comfortable");
  });
  applyMode(readMode());
  window.StoryspaceBrowseLayout = Object.freeze({
    current: () => grid.classList.contains("movie-grid-compact") ? "compact" : "comfortable",
    set: mode => applyMode(mode, true),
    refresh: () => applyMode(readMode())
  });
})();
