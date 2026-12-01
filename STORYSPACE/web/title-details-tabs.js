(() => {
  "use strict";
  const tabs = [...document.querySelectorAll("[data-details-tab]")];
  const panels = [...document.querySelectorAll("[data-details-panel]")];
  if (!tabs.length || !panels.length) return;

  function activate(tab, moveFocus = false) {
    if (!tab || !panels.some(panel => panel.dataset.detailsPanel === tab.dataset.detailsTab)) return false;
    const selected = tab.dataset.detailsTab;
    tabs.forEach(button => {
      const active = button === tab;
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      button.classList.toggle("active", active);
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.detailsPanel !== selected; });
    const activePanel=panels.find(panel=>panel.dataset.detailsPanel===selected);
    if(activePanel)activePanel.setAttribute("aria-label",String(tab.textContent||tab.getAttribute?.("aria-label")||selected).trim()+" panel");
    if (moveFocus) tab.focus();
    if(typeof CustomEvent==="function"&&typeof document.dispatchEvent==="function")document.dispatchEvent(new CustomEvent("storyspace:details-tab-changed",{detail:{tab:selected}}));
    return true;
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", event => {
      let next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else if (event.key === "PageDown") next = Math.min(tabs.length - 1,index + 1);
      else if (event.key === "PageUp") next = Math.max(0,index - 1);
      else return;
      event.preventDefault();
      activate(tabs[next], true);
    });
  });

  const overview = tabs.find(tab => tab.dataset.detailsTab === "overview") || tabs[0];
  window.StoryspaceDetailsTabs = Object.freeze({
    reset: () => activate(overview),
    select: key => activate(tabs.find(tab => tab.dataset.detailsTab === key)),
    current: () => tabs.find(tab => tab.getAttribute("aria-selected") === "true")?.dataset.detailsTab || null
  });
  activate(overview);
})();