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
  function setActive(view) {
    const activeView = view === "mood" ? "home" : view;
    viewButtons.forEach(button => {
      const active = button.dataset.mobileView === activeView;
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (view === "search") searchButton?.setAttribute("aria-current", "page");
    else searchButton?.removeAttribute("aria-current");
  }
  function goToView(view) {
    const mainLink = document.querySelector('.nav-link[data-view="' + view + '"]');
    if (mainLink) mainLink.click();
    else if (typeof window.showView === "function") window.showView(view);
    setActive(view);
  }
  nav.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !nav.contains(button)) return;
    if (button.dataset.mobileView) { goToView(button.dataset.mobileView); return; }
    if (button.dataset.mobileAction === "search") {
      document.querySelector(".search-toggle")?.click();
      searchInput?.focus();
      return;
    }
    if (button.dataset.mobileAction === "profile") {
      profileTrigger?.click();
      const open = !!profileMenu?.classList.contains("open");
      button.setAttribute("aria-pressed", String(open));
      button.setAttribute("aria-expanded", String(open));
    }
  });
  document.addEventListener("storyspace:view-changed", event => {
    setActive(event.detail?.view || "home");
    if (profileButton && !profileMenu?.classList.contains("open")) {
      profileButton.setAttribute("aria-pressed", "false");
      profileButton.setAttribute("aria-expanded", "false");
    }
  });
  profileTrigger?.addEventListener("click", () => {
    const open = !!profileMenu?.classList.contains("open");
    profileButton?.setAttribute("aria-pressed", String(open));
    profileButton?.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".profile-wrap") && !event.target.closest('[data-mobile-action="profile"]')) {
      profileButton?.setAttribute("aria-pressed", "false");
      profileButton?.setAttribute("aria-expanded", "false");
    }
  });
  searchInput?.addEventListener("focus", () => document.body.classList.add("mobile-search-focused"));
  searchInput?.addEventListener("blur", () => {
    window.setTimeout(() => {
      if (document.activeElement !== searchInput) document.body.classList.remove("mobile-search-focused");
    }, 0);
  });
  setActive("home");
  window.StoryspaceMobileNavigation = Object.freeze({ setActive, goToView });
})();
