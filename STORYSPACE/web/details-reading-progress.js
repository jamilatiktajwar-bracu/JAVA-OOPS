(() => {
  "use strict";
  const modal = document.querySelector(".details-modal");
  if (!modal || modal.dataset.readingProgressReady === "true") return;
  modal.dataset.readingProgressReady = "true";
  const bar = document.createElement("div");
  bar.className = "ss-details-reading-progress";
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", "Story details reading progress");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", "0");
  const fill = document.createElement("span");
  bar.append(fill);
  modal.prepend(bar);
  let frame = 0;
  const update = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const max = Math.max(0, modal.scrollHeight - modal.clientHeight);
      const value = max ? Math.round(Math.min(1, Math.max(0, modal.scrollTop / max)) * 100) : 0;
      fill.style.transform = `scaleX(${value / 100})`;
      bar.setAttribute("aria-valuenow", String(value));
      bar.classList.toggle("is-complete", value >= 99);
    });
  };
  modal.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  const observer = new MutationObserver(update);
  observer.observe(modal, { attributes: true, attributeFilter: ["open", "class"], childList: true, subtree: true });
  document.addEventListener("storyspace:details-tab-changed", update);
  update();
})();