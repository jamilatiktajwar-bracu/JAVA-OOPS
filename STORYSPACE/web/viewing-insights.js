(function attach(factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    window.StoryspaceViewingInsights = api;
    api.mount(window);
  }
})(function createViewingInsights() {
  "use strict";

  const DAY_MS = 24 * 60 * 60 * 1000;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
  const keyOf = value => String(value ?? "").trim();

  function timestamp(value) {
    let result = Number(value);
    if (!Number.isFinite(result) || result <= 0) return 0;
    if (result < 1e12) result *= 1000;
    return result;
  }

  function dayStamp(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function titleGenres(title) {
    const raw = Array.isArray(title?.genres) ? title.genres : [title?.genre || title?.genres || ""];
    return [...new Set(raw.flatMap(value => String(value || "").split(/[,|]/))
      .map(value => value.trim()).filter(Boolean))];
  }

  function progressFor(movie, resumePoints) {
    let progress = Number(movie?.progress);
    if (!Number.isFinite(progress) || progress <= 0) {
      const ids = [movie?.apiId, movie?.id].filter(value => value !== undefined && value !== null).map(String);
      const point = ids.map(id => resumePoints?.[id]).find(Boolean);
      const current = Number(point?.currentTime), duration = Number(point?.duration);
      if (duration > 0 && current > 0) progress = current / duration * 100;
    }
    return clamp(progress, 0, 100);
  }

  function summarize(options = {}) {
    const now = timestamp(options.now) || Date.now();
    const catalog = Array.isArray(options.catalog) ? options.catalog : [];
    const history = Array.isArray(options.history) ? options.history : [];
    const resumePoints = options.resumePoints && typeof options.resumePoints === "object" ? options.resumePoints : {};
    const byId = new Map();

    catalog.forEach(movie => {
      if (!movie || typeof movie !== "object") return;
      [movie.id, movie.apiId].forEach(id => {
        if (id !== undefined && id !== null && keyOf(id)) byId.set(keyOf(id), movie);
      });
    });

    const normalized = new Map();
    history.slice(0, 500).forEach(raw => {
      if (!raw || (typeof raw.id !== "string" && typeof raw.id !== "number")) return;
      const id = keyOf(raw.id);
      if (!id) return;
      const next = {
        id,
        count: clamp(raw.count || 1, 1, 1000),
        kind: String(raw.kind || "view").slice(0, 24),
        at: timestamp(raw.at)
      };
      const previous = normalized.get(id);
      if (!previous) normalized.set(id, next);
      else if (next.at >= previous.at) {
        next.count = Math.max(next.count, previous.count);
        normalized.set(id, next);
      } else previous.count = Math.max(previous.count, next.count);
    });

    const entries = [...normalized.values()];
    const interactions = entries.reduce((sum, entry) => sum + entry.count, 0);
    const savedIds = [...new Set((Array.isArray(options.savedIds) ? options.savedIds : [])
      .filter(id => typeof id === "string" || typeof id === "number").map(keyOf).filter(Boolean))];
    const savedMovies = savedIds.map(id => byId.get(id)).filter(Boolean);
    let inProgress = 0, completed = 0;
    savedMovies.forEach(movie => {
      const progress = progressFor(movie, resumePoints);
      if (progress >= 95) completed += 1;
      else if (progress > 0) inProgress += 1;
    });

    const genreTotals = new Map();
    entries.forEach(entry => {
      const movie = byId.get(entry.id);
      if (!movie) return;
      titleGenres(movie).forEach(name => {
        const key = name.toLocaleLowerCase();
        const record = genreTotals.get(key) || { name, count: 0 };
        record.count += entry.count;
        genreTotals.set(key, record);
      });
    });
    const topGenres = [...genreTotals.values()]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 4);

    const today = new Date(now);
    const days = Array.from({ length: 7 }, (_, index) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - index)));
    const dayCounts = new Map(days.map(date => [dayStamp(date), 0]));
    entries.forEach(entry => {
      if (!entry.at || entry.at > now + 5 * 60 * 1000) return;
      const stamp = dayStamp(new Date(entry.at));
      if (dayCounts.has(stamp)) dayCounts.set(stamp, dayCounts.get(stamp) + 1);
    });
    const activity = days.map(date => ({
      day: dayStamp(date),
      label: date.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
      count: dayCounts.get(dayStamp(date)) || 0
    }));

    const recent = entries
      .filter(entry => byId.has(entry.id))
      .sort((a, b) => b.at - a.at)
      .slice(0, 4)
      .map(entry => {
        const movie = byId.get(entry.id);
        const age = entry.at ? Math.max(0, now - entry.at) : Infinity;
        const when = age < 60 * 1000 ? "Just now"
          : age < 60 * 60 * 1000 ? Math.floor(age / 60000) + "m ago"
          : age < DAY_MS ? Math.floor(age / (60 * 60 * 1000)) + "h ago"
          : age < 7 * DAY_MS ? Math.floor(age / DAY_MS) + "d ago"
          : entry.at ? new Date(entry.at).toLocaleDateString() : "Recently";
        const action = entry.kind === "save" ? "Saved"
          : entry.kind === "play" ? "Started a preview" : "Explored";
        return { id: entry.id, title: String(movie.title || movie.name || "Untitled story"), when, action, movie };
      });

    return {
      explored: entries.length,
      interactions,
      saved: savedIds.length,
      inProgress,
      completed,
      topGenres,
      activity,
      recent
    };
  }

  function mount(target) {
    const doc = target?.document;
    const root = doc?.getElementById("viewingInsights");
    if (!root || root.dataset.mounted === "true") return;
    root.dataset.mounted = "true";
    const metrics = doc.getElementById("viewingInsightsMetrics");
    const bars = doc.getElementById("viewingInsightsActivity");
    const genres = doc.getElementById("viewingInsightsGenres");
    const recent = doc.getElementById("viewingInsightsRecent");
    const subtitle = doc.getElementById("viewingInsightsSubtitle");
    const weekNote = doc.getElementById("viewingInsightsWeekNote");
    const refresh = doc.getElementById("viewingInsightsRefresh");

    const make = (tag, className, text) => {
      const node = doc.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };

    function render() {
      const history = typeof personalized !== "undefined" ? personalized.history : [];
      const catalog = typeof movies !== "undefined" && Array.isArray(movies) ? movies : [];
      const savedIds = typeof state !== "undefined" && state.list ? [...state.list] : [];
      const points = typeof resumePoints !== "undefined" ? resumePoints : {};
      const profileName = typeof activeLocalProfile !== "undefined" ? activeLocalProfile?.name : "";
      const model = summarize({ history, catalog, savedIds, resumePoints: points, now: Date.now() });

      if (subtitle) subtitle.textContent = profileName
        ? "A private snapshot for " + profileName + " · stored on this device"
        : "A private snapshot of this profile · stored on this device";

      if (metrics) {
        metrics.replaceChildren();
        [
          ["Stories explored", model.explored, "Distinct titles in your activity"],
          ["Recorded actions", model.interactions, "Explore, save and preview actions"],
          ["In My Universe", model.saved, "Stories saved to this profile"],
          ["In progress", model.inProgress, model.completed + " completed"]
        ].forEach(([label, value, note]) => {
          const card = make("article", "viewing-insight-metric");
          card.append(make("span", "viewing-insight-label", label));
          card.append(make("strong", "viewing-insight-value", String(value)));
          card.append(make("small", "viewing-insight-note", note));
          metrics.append(card);
        });
      }

      if (bars) {
        bars.replaceChildren();
        const maximum = Math.max(1, ...model.activity.map(item => item.count));
        model.activity.forEach(item => {
          const day = make("div", "viewing-insight-day");
          const track = make("div", "viewing-insight-track");
          const fill = make("span", "viewing-insight-fill");
          fill.style.height = item.count ? Math.max(10, item.count / maximum * 100) + "%" : "0%";
          track.append(fill);
          track.setAttribute("aria-hidden", "true");
          day.append(track, make("small", "", item.label));
          bars.append(day);
        });
        bars.setAttribute("role", "img");
        bars.setAttribute("aria-label", model.activity.map(item => item.day + ": " + item.count + " titles last explored").join("; "));
      }
      if (weekNote) weekNote.textContent = "Each title is counted on its most recent recorded activity day. This is not watch-time tracking.";

      if (genres) {
        genres.replaceChildren();
        if (!model.topGenres.length) genres.append(make("p", "viewing-insight-empty", "Explore a few stories to reveal your genre signals."));
        model.topGenres.forEach(item => {
          const chip = make("span", "viewing-insight-chip", item.name);
          chip.title = item.count + " recorded actions";
          genres.append(chip);
        });
      }

      if (recent) {
        recent.replaceChildren();
        if (!model.recent.length) {
          recent.append(make("p", "viewing-insight-empty", "Your recent story activity will appear here."));
        } else {
          model.recent.forEach(item => {
            const button = make("button", "viewing-insight-recent-item");
            button.type = "button";
            button.append(make("strong", "viewing-insight-recent-title", item.title));
            button.append(make("span", "viewing-insight-recent-meta", item.action + " · " + item.when));
            button.addEventListener("click", () => {
              if (typeof openDetails === "function") openDetails(item.movie);
            });
            recent.append(button);
          });
        }
      }
    }

    refresh?.addEventListener("click", render);
    doc.addEventListener("storyspace:profile-data-updated", render);
    doc.addEventListener("storyspace:profile-updated", render);
    doc.addEventListener("storyspace:universe-rendered", render);
    doc.addEventListener("storyspace:view-changed", event => {
      root.hidden = event.detail?.view !== "home";
      if (!root.hidden) render();
    });
    target.addEventListener?.("storage", event => {
      if (event.key === "storyspace.localProfiles" || event.key === null) render();
    });
    render();
  }

  return { summarize, timestamp, dayStamp, mount };
});