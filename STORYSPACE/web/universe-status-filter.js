(() => {
  "use strict";
  const select = document.getElementById("universeStatusFilter");
  const filters = new Set(["all", "continue", "unstarted", "finished"]);
  function classify(movie) {
    const progress = Math.max(0, Math.min(100, Number(movie?.progress) || 0));
    if (progress >= 95) return "finished";
    if (progress > 0) return "continue";
    return "unstarted";
  }
  function matches(movie, filter) {
    return filter === "all" || (filters.has(filter) && classify(movie) === filter);
  }
  function refresh() {
    const value = filters.has(select?.value) ? select.value : "all";
    if (select && select.value !== value) select.value = value;
    window.StoryspaceUniverseBridge?.refresh?.();
  }
  select?.addEventListener("change", refresh);
  document.addEventListener("storyspace:catalog-updated", refresh);
  window.StoryspaceUniverseStatusFilter = Object.freeze({ classify, matches, refresh });
})();
