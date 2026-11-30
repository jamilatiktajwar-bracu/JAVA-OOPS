(() => {
  "use strict";
  const group = document.getElementById("playerSpeedPresets");
  const select = document.getElementById("playerSpeed");
  const video = document.getElementById("previewVideo");
  if (!group || !select || !video) return;
  const buttons = [...group.querySelectorAll("[data-speed]")];
  function sync() {
    const selected = Number(select.value || video.playbackRate || 1);
    buttons.forEach(button => {
      const active = Math.abs(Number(button.dataset.speed) - selected) < 0.001;
      button.setAttribute("aria-pressed", String(active));
    });
  }
  buttons.forEach(button => button.addEventListener("click", () => {
    const speed = Number(button.dataset.speed);
    if (!Number.isFinite(speed) || speed < 0.25 || speed > 2) return;
    select.value = String(speed);
    select.dispatchEvent(new Event("change", { bubbles: true }));
    try { video.playbackRate = speed; } catch {}
    sync();
  }));
  select.addEventListener("change", sync);
  video.addEventListener("ratechange", sync);
  video.addEventListener("loadedmetadata", sync);
  sync();
  window.StoryspacePlaybackSpeedPresets = Object.freeze({ refresh: sync });
})();
