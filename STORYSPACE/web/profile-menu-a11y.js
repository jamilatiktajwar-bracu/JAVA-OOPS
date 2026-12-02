(() => {
  "use strict";

  const menu = document.getElementById("profileMenu");
  const trigger = document.getElementById("profileButton");
  if (!menu || !trigger || menu.dataset.keyboardReady === "true") return;
  menu.dataset.keyboardReady = "true";
  menu.setAttribute("aria-orientation", "vertical");

  function isOpen() {
    return !menu.hidden && menu.classList.contains("open");
  }

  function items() {
    return [...menu.querySelectorAll("button:not([disabled])")]
      .filter(item => !item.hidden && item.getAttribute("aria-hidden") !== "true");
  }

  function setRovingItem(active) {
    items().forEach(item => {
      item.setAttribute("role", "menuitem");
      item.tabIndex = item === active ? 0 : -1;
    });
  }

  function focusItem(index) {
    const available = items();
    if (!available.length) return;
    const safeIndex = Math.max(0, Math.min(available.length - 1, index));
    const next = available[safeIndex];
    setRovingItem(next);
    next.focus({ preventScroll: true });
  }

  // Establish menuitem semantics and remove hidden actions from the tab order before first open.
  setRovingItem(null);

  trigger.addEventListener("click", () => {
    if (isOpen()) focusItem(0);
    else setRovingItem(null);
  });

  menu.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      if (!isOpen()) return;
      event.preventDefault();
      trigger.click();
      trigger.focus({ preventScroll: true });
      return;
    }

    const available = items();
    const current = available.indexOf(event.target.closest("button"));
    if (current < 0 || !available.length) return;

    if (event.key === "Tab") {
      // The trigger is the previous tab stop; close before native Shift+Tab returns to it.
      if (event.shiftKey) trigger.click();
      return;
    }

    let next = current;
    if (event.key === "ArrowDown") next = (current + 1) % available.length;
    else if (event.key === "ArrowUp") next = (current - 1 + available.length) % available.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = available.length - 1;
    else return;

    event.preventDefault();
    focusItem(next);
  });

  document.addEventListener("focusin", event => {
    if (!isOpen()) return;
    const target = event.target;
    if (menu.contains(target) || trigger.contains(target) ||
        target.closest?.('[data-mobile-action="profile"]')) return;
    // Reuse the application's single source of truth for expanded/hidden state.
    trigger.click();
  });

  document.addEventListener("click", () => {
    if (!isOpen()) setRovingItem(null);
  });

  document.addEventListener("keydown", () => {
    if (!isOpen()) setRovingItem(null);
  });
})();
