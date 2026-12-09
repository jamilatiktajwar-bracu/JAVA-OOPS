(() => {
  "use strict";
  const nav = document.getElementById("mobileBottomNav");
  if (!nav) return;

  const viewButtons = [...nav.querySelectorAll("[data-mobile-view]")];
  const searchButton = nav.querySelector('[data-mobile-action="search"]');
  const profileButton = nav.querySelector('[data-mobile-action="profile"]');
  const profileMenu = document.getElementById("profileMenu");
  const profileTrigger = document.getElementById("profileButton");
  const searchInput = document.getElementById("searchInput");
  const searchBox = document.getElementById("searchBox");
  const searchToggle = document.querySelector(".search-toggle");
  const swipeTools = window.StoryspaceMobileSwipeTools;
  const mobileViewport = window.matchMedia?.("(max-width: 760px)");
  const swipeRoutes = viewButtons.map(button => button.dataset.mobileView).filter(Boolean);
  let swipeStart = null;
  let currentView = "home";


  function isTextEntry(target) {
    if (!target) return false;
    if (target.isContentEditable) return true;
    const tag = String(target.tagName || "").toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag !== "INPUT") return false;
    const type = String(target.type || "text").toLowerCase();
    return !["button", "submit", "reset", "checkbox", "radio", "range", "file", "color", "image"].includes(type);
  }

  function syncKeyboardVisibility() {
    const isMobile = mobileViewport ? mobileViewport.matches : false;
    document.body.classList.toggle("mobile-keyboard-focused", isMobile && isTextEntry(document.activeElement));
  }

  document.addEventListener("focusin", syncKeyboardVisibility);
  document.addEventListener("focusout", () => window.setTimeout(syncKeyboardVisibility, 0));
  mobileViewport?.addEventListener?.("change", syncKeyboardVisibility);

  function setActive(view) {
    if (view !== "search" && view !== "profile") currentView = view === "mood" ? "home" : view;
    const activeView = view === "mood" ? "home" : view;
    viewButtons.forEach(button => {
      if (button.dataset.mobileView === activeView) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (view === "search") searchButton?.setAttribute("aria-current", "page");
    else searchButton?.removeAttribute("aria-current");
    if (view === "profile") profileButton?.setAttribute("aria-current", "page");
    else profileButton?.removeAttribute("aria-current");
  }

  function searchIsOpen() {
    return !!searchBox?.classList.contains("open");
  }

  function syncSearchState() {
    const open = searchIsOpen();
    const hasQuery = !!searchInput?.value.trim();
    searchButton?.setAttribute("aria-expanded", String(open));
    searchButton?.setAttribute("aria-pressed", String(open));
    if (open || hasQuery) setActive("search");
    else setActive(currentView === "search" ? "home" : currentView);
  }

  function goToView(view) {
    currentView = view === "mood" ? "home" : view;
    document.body.classList.remove("mobile-search-focused");
    if (document.activeElement === searchInput) searchInput.blur();
    const mainLink = document.querySelector('.nav-link[data-view="' + view + '"]');
    if (mainLink) mainLink.click();
    else if (typeof window.showView === "function") window.showView(view);
    setActive(view);
    syncSearchState();
  }

  if (swipeTools && swipeRoutes.length > 1) {
    document.addEventListener("touchstart", event => {
      // The dock is mobile-only; touch-capable desktop devices must not trigger hidden mobile navigation.
      if (mobileViewport && !mobileViewport.matches) {
        swipeStart = null;
        return;
      }
      // Do not let background swipes change views while a temporary panel is active.
      if (searchIsOpen() || profileMenu?.classList.contains("open")) {
        swipeStart = null;
        return;
      }
      if (event.touches?.length !== 1 || event.changedTouches?.length !== 1) {
        swipeStart = null;
        return;
      }
      const touch = event.changedTouches[0];
      if (!touch || !swipeTools.shouldTrack(event.target)) {
        swipeStart = null;
        return;
      }
      swipeStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    document.addEventListener("touchmove", event => {
      if (searchIsOpen() || profileMenu?.classList.contains("open")) {
        swipeStart = null;
        return;
      }
      if (!swipeStart || event.touches?.length !== 1) {
        swipeStart = null;
        return;
      }
      const touch = event.touches[0];
      if (!touch) {
        swipeStart = null;
        return;
      }
      const dx = touch.clientX - swipeStart.x;
      const dy = touch.clientY - swipeStart.y;
      // A vertical scroll wins over tab navigation; never turn a page scroll into a tab switch.
      if (swipeTools.shouldCancelSwipe(dx, dy)) swipeStart = null;
    }, { passive: true });
    document.addEventListener("touchend", event => {
      if ((mobileViewport && !mobileViewport.matches) || searchIsOpen() || profileMenu?.classList.contains("open")) {
        swipeStart = null;
        return;
      }
      if (!swipeStart) return;
      if (event.changedTouches?.length !== 1 || (event.touches?.length || 0) !== 0) {
        swipeStart = null;
        return;
      }
      const touch = event.changedTouches[0];
      const start = swipeStart;
      swipeStart = null;
      if (!touch) return;
      const direction = swipeTools.direction(touch.clientX - start.x, touch.clientY - start.y);
      if (!direction) return;
      const current = viewButtons.find(button => button.getAttribute("aria-current") === "page")?.dataset.mobileView || "home";
      const next = swipeTools.nextView(swipeRoutes, current, direction);
      if (next) goToView(next);
    }, { passive: true });
    document.addEventListener("touchcancel", () => { swipeStart = null; }, { passive: true });
  }

  nav.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = [...nav.querySelectorAll("button:not([disabled])")];
    const current = buttons.indexOf(event.target.closest("button"));
    if (current < 0) return;
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next]?.focus();
  });

  nav.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !nav.contains(button)) return;
    if (button.dataset.mobileView) {
      goToView(button.dataset.mobileView);
      return;
    }
    if (button.dataset.mobileAction === "search") {
      // Reuse the primary search controller so both navigation surfaces behave identically.
      const wasOpen = searchIsOpen();
      searchToggle?.click();
      syncSearchState();
      if (searchIsOpen()) searchInput?.focus();
      else if (wasOpen) searchButton?.focus();
      return;
    }
    if (button.dataset.mobileAction === "profile") {
      profileTrigger?.click();
      const open = !!profileMenu?.classList.contains("open");
      button.setAttribute("aria-pressed", String(open));
      button.setAttribute("aria-expanded", String(open));
    }
  });

  searchToggle?.addEventListener("click", syncSearchState);
  searchInput?.addEventListener("focus", () => {
    document.body.classList.add("mobile-search-focused");
    syncSearchState();
  });
  searchInput?.addEventListener("input", syncSearchState);
  searchInput?.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    syncSearchState();
    // The desktop search toggle may be hidden on narrow screens; return focus to the visible dock control.
    window.setTimeout(() => {
      const mobileViewport = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 760px)").matches;
      if (mobileViewport && !searchIsOpen() && !searchInput?.value.trim()) searchButton?.focus();
    }, 0);
  });
  searchInput?.addEventListener("blur", () => {
    window.setTimeout(() => {
      if (document.activeElement !== searchInput) {
        document.body.classList.remove("mobile-search-focused");
        syncSearchState();
      }
    }, 0);
  });

  document.addEventListener("storyspace:view-changed", event => {
    const nextView = event.detail?.view || "home";
    // Search is a temporary overlay/destination; preserve the underlying tab for when it closes.
    if (nextView !== "search" && nextView !== "profile") currentView = nextView;
    setActive(nextView);
    syncSearchState();
    if (profileButton && !profileMenu?.classList.contains("open")) {
      profileButton.setAttribute("aria-pressed", "false");
      profileButton.setAttribute("aria-expanded", "false");
    }
  });
  function buttonState(open) {
    profileButton?.setAttribute("aria-pressed", String(open));
    profileButton?.setAttribute("aria-expanded", String(open));
  }

  // Observe the menu itself so programmatic closes (for example, opening the profile
  // manager or signing out) cannot leave the mobile dock showing a stale pressed state.
  function syncProfileMenuState() {
    const open = !!profileMenu?.classList.contains("open") && !profileMenu.hidden;
    buttonState(open);
    // Programmatic closes bypass the trigger and outside-click handlers. Restore the
    // underlying tab here as well as clearing the dock's pressed/expanded state.
    if (!open && profileButton?.getAttribute("aria-current") === "page") {
      setActive(currentView);
      syncSearchState();
    }
  }

  const profileMenuObserver = profileMenu && typeof MutationObserver === "function"
    ? new MutationObserver(syncProfileMenuState)
    : null;
  profileMenuObserver?.observe(profileMenu, { attributes: true, attributeFilter: ["class", "hidden"] });
  buttonState(!!profileMenu?.classList.contains("open") && !profileMenu.hidden);

  profileTrigger?.addEventListener("click", () => {
    syncProfileMenuState();
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".profile-wrap") && !event.target.closest('[data-mobile-action="profile"]')) {
      buttonState(false);
      // Closing the menu must also clear its active-page indication without losing the current tab.
      if (profileButton?.getAttribute("aria-current") === "page") {
        setActive(currentView);
        syncSearchState();
      }
    }
  });

  setActive("home");
  syncSearchState();
  window.StoryspaceMobileNavigation = Object.freeze({
    setActive,
    goToView,
    syncSearchState,
    syncKeyboardVisibility,
    get currentView() { return currentView; },
    swipeRoutes: swipeRoutes.slice()
  });
})();