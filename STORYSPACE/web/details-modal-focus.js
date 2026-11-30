(() => {
  "use strict";
  const modal = document.getElementById("modalBackdrop");
  const mainContent = document.getElementById("mainContent");
  if (!modal) return;

  const focusableSelector = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  let returnFocus = null;

  function canRestoreFocus(element) {
    if (!element || element.isConnected === false || element.disabled || typeof element.focus !== "function") return false;
    if (typeof element.matches !== "function" || !element.matches(focusableSelector)) return false;
    return !(typeof element.closest === "function" && element.closest("[hidden], [inert]"));
  }

  document.addEventListener("storyspace:details-before-open", () => {
    // Keep the first external trigger when another story opens inside the dialog.
    if (modal.hidden) returnFocus = document.activeElement;
  });

  document.addEventListener("storyspace:details-closed", () => {
    const preferred = returnFocus;
    returnFocus = null;
    const target = canRestoreFocus(preferred) ? preferred : mainContent;
    target?.focus({ preventScroll: true });
  });
})();
