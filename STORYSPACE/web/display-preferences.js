(() => {
  "use strict";
  const KEY = "storyspace.displayPreferences.v1";
  const defaults = { scale: "normal", contrast: false, spacing: "normal" };
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        scale: value.scale === "large" ? "large" : "normal",
        contrast: value.contrast === true,
        spacing: value.spacing === "compact" ? "compact" : "normal"
      };
    } catch { return { ...defaults }; }
  };
  let prefs = read();
  const root = document.documentElement;
  const apply = () => {
    root.classList.toggle("ss-large-text", prefs.scale === "large");
    root.classList.toggle("ss-high-contrast", prefs.contrast);
    root.classList.toggle("ss-compact-spacing", prefs.spacing === "compact");
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {}
  };
  const init = () => {
    const actions = document.querySelector(".top-actions");
    if (!actions || document.getElementById("ssDisplayPreferences")) return;
    const wrap = document.createElement("div");
    wrap.className = "ss-display-preferences";
    wrap.innerHTML = `
      <button class="icon-button ss-display-trigger" id="ssDisplayPreferences" type="button" aria-label="Display preferences" aria-haspopup="dialog" aria-expanded="false" title="Display preferences">Aa</button>
      <section class="ss-display-panel" id="ssDisplayPanel" role="dialog" aria-label="Display preferences" hidden>
        <header><div><strong>Display preferences</strong><small>Saved on this device</small></div><button type="button" class="ss-display-close" aria-label="Close display preferences">×</button></header>
        <div class="ss-display-option"><span>Text size</span><div role="group" aria-label="Text size"><button type="button" data-display-scale="normal">Default</button><button type="button" data-display-scale="large">Large</button></div></div>
        <div class="ss-display-option"><span>Layout spacing</span><div role="group" aria-label="Layout spacing"><button type="button" data-display-spacing="normal">Comfort</button><button type="button" data-display-spacing="compact">Compact</button></div></div>
        <label class="ss-display-contrast"><input type="checkbox" id="ssDisplayContrast"> <span><strong>Higher contrast</strong><small>Strengthen text and control boundaries</small></span></label>
        <p class="ss-display-note" role="status" aria-live="polite">Changes apply immediately.</p>
      </section>`;
    actions.append(wrap);
    const trigger = wrap.querySelector("#ssDisplayPreferences");
    const panel = wrap.querySelector("#ssDisplayPanel");
    const close = () => { panel.hidden = true; trigger.setAttribute("aria-expanded", "false"); };
    const open = () => { panel.hidden = false; trigger.setAttribute("aria-expanded", "true"); sync(); };
    const sync = () => {
      wrap.querySelectorAll("[data-display-scale]").forEach(button => {
        const active = button.dataset.displayScale === prefs.scale;
        button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active));
      });
      wrap.querySelectorAll("[data-display-spacing]").forEach(button => {
        const active = button.dataset.displaySpacing === prefs.spacing;
        button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active));
      });
      wrap.querySelector("#ssDisplayContrast").checked = prefs.contrast;
    };
    trigger.addEventListener("click", () => panel.hidden ? open() : close());
    wrap.querySelector(".ss-display-close").addEventListener("click", close);
    wrap.querySelectorAll("[data-display-scale]").forEach(button => button.addEventListener("click", () => { prefs.scale = button.dataset.displayScale; apply(); sync(); }));
    wrap.querySelectorAll("[data-display-spacing]").forEach(button => button.addEventListener("click", () => { prefs.spacing = button.dataset.displaySpacing; apply(); sync(); }));
    wrap.querySelector("#ssDisplayContrast").addEventListener("change", event => { prefs.contrast = event.target.checked; apply(); });
    document.addEventListener("pointerdown", event => { if (!wrap.contains(event.target)) close(); });
    document.addEventListener("keydown", event => { if (event.key === "Escape" && !panel.hidden) { close(); trigger.focus(); } });
    apply(); sync();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();