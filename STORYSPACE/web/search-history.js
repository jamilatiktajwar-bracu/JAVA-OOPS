(() => {
  "use strict";

  const MAX_ENTRIES = 8;
  const KEY_PREFIX = "storyspace.searchHistory.v1:";
  const input = document.getElementById("searchInput");
  const searchBox = document.getElementById("searchBox");
  if (!input || !searchBox) return;

  let historyOpen = false;
  let suppressFocusOpen = false;
  let recordTimer = 0;

  const activeKey = () => {
    let profile = "guest";
    try {
      profile = window.localStorage.getItem("storyspace.activeProfile") || "guest";
    } catch {}
    return KEY_PREFIX + encodeURIComponent(String(profile).slice(0, 80));
  };

  const normalize = value => String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase();

  function readEntries() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(activeKey()) || "[]");
      if (!Array.isArray(saved)) return [];
      const unique = new Map();
      saved.forEach(entry => {
        const raw = typeof entry === "string" ? entry : entry && typeof entry.query === "string" ? entry.query : "";
        const query = raw.trim().replace(/\s+/g, " ").slice(0, 96);
        const key = normalize(query);
        if (query.length >= 2 && !unique.has(key)) {
          const at = entry && typeof entry === "object" ? Number(entry.at) : 0;
          unique.set(key, { query, at: Number.isFinite(at) ? at : 0 });
        }
      });
      return [...unique.values()].slice(0, MAX_ENTRIES);
    } catch {
      return [];
    }
  }

  function saveEntries(entries) {
    try {
      window.localStorage.setItem(activeKey(), JSON.stringify(entries.slice(0, MAX_ENTRIES)));
      return true;
    } catch {
      return false;
    }
  }

  function record(query) {
    const label = String(query || "").trim().replace(/\s+/g, " ").slice(0, 96);
    const key = normalize(label);
    if (key.length < 2) return false;
    const entries = readEntries().filter(entry => normalize(entry.query) !== key);
    entries.unshift({ query: label, at: Date.now() });
    saveEntries(entries.slice(0, MAX_ENTRIES));
    render();
    return true;
  }

  function remove(query) {
    const key = normalize(query);
    const entries = readEntries().filter(entry => normalize(entry.query) !== key);
    saveEntries(entries);
    render();
    return entries.length;
  }

  function clear() {
    saveEntries([]);
    render();
  }

  const panel = document.createElement("section");
  panel.className = "search-history-panel";
  panel.id = "searchHistoryPanel";
  panel.hidden = true;
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "Recent searches");

  const heading = document.createElement("div");
  heading.className = "search-history-heading";
  const title = document.createElement("span");
  title.textContent = "RECENT SEARCHES";
  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "search-history-clear";
  clearButton.textContent = "Clear";
  clearButton.setAttribute("aria-label", "Clear recent searches");
  heading.append(title, clearButton);

  const list = document.createElement("div");
  list.className = "search-history-list";
  list.setAttribute("role", "list");
  const empty = document.createElement("p");
  empty.className = "search-history-empty";
  empty.setAttribute("role", "status");
  empty.textContent = "Your recent searches are saved only on this device.";
  panel.append(heading, list, empty);
  searchBox.append(panel);

  input.setAttribute("aria-controls", [panel.id, "searchSuggestions"].join(" "));
  input.setAttribute("aria-expanded", "false");

  function hide() {
    historyOpen = false;
    render();
  }

  function show() {
    historyOpen = true;
    render();
  }

  function render() {
    const entries = readEntries();
    const queryButtons = [];
    list.replaceChildren();
    entries.forEach(entry => {
      const row = document.createElement("div");
      row.className = "search-history-item";
      row.setAttribute("role", "listitem");

      const use = document.createElement("button");
      use.type = "button";
      use.className = "search-history-query";
      use.textContent = entry.query;
      use.setAttribute("aria-label", "Search again for " + entry.query);
      queryButtons.push(use);
      use.addEventListener("keydown", event => {
        const index = queryButtons.indexOf(use);
        if (event.key === "ArrowDown" && index < queryButtons.length - 1) {
          event.preventDefault();
          queryButtons[index + 1].focus();
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          if (index > 0) queryButtons[index - 1].focus();
          else input.focus();
        } else if (event.key === "Escape") {
          event.preventDefault();
          hide();
          input.focus();
        }
      });
      use.addEventListener("click", () => {
        input.value = entry.query;
        searchBox.classList.add("has-value");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        hide();
        if (document.activeElement !== input) {
          suppressFocusOpen = true;
          input.focus();
        }
      });

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "search-history-remove";
      removeButton.textContent = "×";
      removeButton.setAttribute("aria-label", "Remove recent search " + entry.query);
      removeButton.addEventListener("click", event => {
        event.stopPropagation();
        remove(entry.query);
        input.focus();
      });

      row.append(use, removeButton);
      list.append(row);
    });

    clearButton.hidden = entries.length === 0;
    empty.hidden = entries.length !== 0;
    panel.hidden = !historyOpen || entries.length === 0;
    input.setAttribute("aria-expanded", String(!panel.hidden || !!window.StoryspaceSearchSuggestions?.isOpen?.()));
  }

  clearButton.addEventListener("click", event => {
    event.preventDefault();
    clear();
    input.focus();
  });

  input.addEventListener("focus", () => {
    if (suppressFocusOpen) {
      suppressFocusOpen = false;
      return;
    }
    show();
  });
  input.addEventListener("input", () => {
    if (recordTimer) window.clearTimeout(recordTimer);
    recordTimer = 0;
    const query = input.value.trim();
    if (!query) {
      show();
      return;
    }
    hide();
    if (normalize(query).length >= 2) {
      recordTimer = window.setTimeout(() => {
        recordTimer = 0;
        record(query);
      }, 650);
    }
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      if (recordTimer) window.clearTimeout(recordTimer);
      recordTimer = 0;
      record(input.value);
    }
    if (event.key === "Escape") hide();
    if (event.key === "ArrowDown" && !panel.hidden) {
      const firstQuery = list.children[0] && list.children[0].children[0];
      if (firstQuery) {
        event.preventDefault();
        firstQuery.focus();
      }
    }
  });

  searchBox.addEventListener("focusout", () => {
    window.setTimeout(() => {
      if (!searchBox.contains(document.activeElement)) hide();
    }, 0);
  });

  document.addEventListener("click", event => {
    if (!searchBox.contains(event.target)) hide();
  });

  function handleProfileChange() {
    if (recordTimer) {
      window.clearTimeout(recordTimer);
      recordTimer = 0;
    }
    historyOpen = false;
    render();
  }

  document.addEventListener("storyspace:profile-updated", handleProfileChange);
  document.addEventListener("storyspace:profile-changed", handleProfileChange);
  window.addEventListener("storage", event => {
    if (event.key === "storyspace.activeProfile" || event.key === null) {
      handleProfileChange();
      return;
    }
    if (event.key && event.key.startsWith(KEY_PREFIX)) render();
  });

  window.StoryspaceSearchHistory = Object.freeze({
    list: () => readEntries().map(entry => ({ ...entry })),
    record,
    remove,
    clear,
    refresh: render,
    open: show,
    close: hide
  });

  render();
})();