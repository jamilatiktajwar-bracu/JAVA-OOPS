(() => {
  "use strict";

  // Player and title Details have dedicated focus controllers. This controller
  // covers the remaining modal surfaces and preserves focus across stacked dialogs.
  const ids = ["adminBackdrop", "subscriptionBackdrop", "authBackdrop", "profilesBackdrop", "preferencesBackdrop"];
  const roots = ids.map(id => document.getElementById(id)).filter(Boolean);
  const mainContent = document.getElementById("mainContent");
  if (!roots.length) return;

  const selector = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const opened = new Map();
  let previousTop = null;

  function isOpen(root) {
    return !!root && !root.hidden && !(root.closest && root.closest("[hidden], [inert], [aria-hidden='true']"));
  }

  function canFocus(element) {
    if (!element || element.isConnected === false || element.disabled || typeof element.focus !== "function") return false;
    if (typeof element.matches !== "function" || !element.matches(selector)) return false;
    return !(typeof element.closest === "function" && element.closest("[hidden], [inert], [aria-hidden='true']")) && element.getAttribute?.("aria-disabled") !== "true";
  }

  function focus(element) {
    if (!element || typeof element.focus !== "function") return false;
    try { element.focus({ preventScroll: true }); }
    catch { try { element.focus(); } catch { return false; } }
    return true;
  }

  function focusInitial(root) {
    const dialog = root.querySelector('[role="dialog"]');
    const target = root.querySelector("[autofocus]") ||
      root.querySelector(".modal-close") ||
      root.querySelector(selector) ||
      dialog;
    if (!target) return;
    if (target === dialog && typeof target.setAttribute === "function") target.setAttribute("tabindex", "-1");
    focus(target);
  }

  function sync() {
    const newlyOpened = new Set();
    const justClosed = new Map();

    roots.forEach(root => {
      const open = isOpen(root);
      const entry = opened.get(root);
      if (open && !entry) {
        opened.set(root, { returnFocus: document.activeElement });
        newlyOpened.add(root);
      } else if (!open && entry) {
        justClosed.set(root, entry);
        opened.delete(root);
      }
    });

    const nextTop = roots.find(isOpen) || null;
    if (nextTop !== previousTop) {
      if (nextTop) {
        const closedTop = previousTop && justClosed.get(previousTop);
        const returnTarget = closedTop?.returnFocus;
        if (closedTop && canFocus(returnTarget) && nextTop.contains?.(returnTarget)) focus(returnTarget);
        else focusInitial(nextTop);
      } else if (previousTop) {
        const closedTop = justClosed.get(previousTop);
        const returnTarget = closedTop?.returnFocus;
        if (canFocus(returnTarget)) focus(returnTarget);
        else if (mainContent) focus(mainContent);
      }
    }
    previousTop = nextTop;
  }

  const observer = new MutationObserver(sync);
  observer.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "inert", "aria-hidden"]
  });
  sync();

  // Expose a read-only diagnostic count for smoke tests and support tooling.
  window.StoryspaceDialogFocus = Object.freeze({
    managedDialogs: roots.length,
    get openDialogId() { return roots.find(isOpen)?.id || null; }
  });
})();
