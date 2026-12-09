(() => {
  "use strict";
  const modal = document.getElementById("playerBackdrop");
  const closeButton = document.getElementById("playerClose");
  const mainContent = document.getElementById("mainContent");
  if (!modal || !closeButton) return;

  const selector = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let returnFocus = null;

  function canFocus(element) {
    if (!element || element.isConnected === false || element.disabled || typeof element.focus !== "function") return false;
    if (typeof element.matches !== "function" || !element.matches(selector)) return false;
    return !(typeof element.closest === "function" && element.closest("[hidden], [inert], [aria-hidden='true']")) && element.getAttribute?.("aria-disabled") !== "true";
  }

  document.addEventListener("storyspace:player-before-open", () => {
    if (modal.hidden) returnFocus = document.activeElement;
  });

  document.addEventListener("storyspace:player-opened", () => {
    if (!modal.hidden) closeButton.focus({ preventScroll: true });
  });

  document.addEventListener("storyspace:player-closed", () => {
    const preferred = returnFocus;
    returnFocus = null;
    const target = canFocus(preferred) ? preferred : mainContent;
    target?.focus({ preventScroll: true });
  });

  modal.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const items = [...modal.querySelectorAll(selector)].filter(element =>
      !element.disabled && !element.closest?.("[hidden], [inert], [aria-hidden='true']") && element.getAttribute?.("aria-disabled") !== "true"
    );
    if (!items.length) {
      event.preventDefault();
      closeButton.focus({ preventScroll: true });
      return;
    }
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  });
})();
