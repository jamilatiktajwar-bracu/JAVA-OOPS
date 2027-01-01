/* Creator analytics dashboard (roadmap #16 follow-up): server-measured
   views/watch time from GET /api/analytics/dashboard — playback sessions
   and heartbeats only, owner/admin self-views excluded server-side.
   Nothing is estimated locally: malformed rows are dropped, missing
   numbers render as 0 exactly as the server reported them, and server
   strings render via textContent only. */
(() => {
  "use strict";

  const WINDOWS = [7, 28, 90];
  const clampDays = days => {
    const n = Math.floor(Number(days));
    return WINDOWS.includes(n) ? n : 28;
  };
  const nonNeg = value => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const formatCount = value => {
    const n = Math.floor(nonNeg(value));
    if (n < 1000) return String(n);
    const units = ["K", "M", "B"];
    let scaled = n / 1000, unit = 0;
    while (scaled >= 1000 && unit < units.length - 1) { scaled /= 1000; unit++; }
    return (scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1).replace(/\.0$/, "")) + units[unit];
  };
  /* Watch time is reported in seconds; show hours once it earns them. */
  const formatWatchTime = seconds => {
    const total = Math.floor(nonNeg(seconds));
    if (total < 60) return total + "s";
    if (total < 3600) return Math.floor(total / 60) + "m " + (total % 60) + "s";
    const hours = total / 3600;
    return (hours >= 100 ? hours.toFixed(0) : hours.toFixed(1).replace(/\.0$/, "")) + "h";
  };
  const formatAvgDuration = seconds => {
    const total = Math.round(nonNeg(seconds));
    if (!total) return "—";
    return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
  };
  /* Server completionRate is a 0..1 fraction; clamp before display. */
  const formatPercent = rate => {
    if (rate === null || rate === undefined || rate === "") return "—";
    const n = Number(rate);
    if (!Number.isFinite(n)) return "—";
    return Math.round(Math.min(1, Math.max(0, n)) * 100) + "%";
  };
  const cleanText = (value, cap) => String(value || "").trim().slice(0, cap);

  /* DashboardDto -> render model. Daily points keep server (date) order
     with malformed dates dropped; videos keep the server ranking,
     capped, with rows lacking an id or title dropped. */
  const mapDashboard = dto => {
    if (!dto || typeof dto !== "object") return null;
    const daily = (Array.isArray(dto.daily) ? dto.daily : [])
      .filter(point => /^\d{4}-\d{2}-\d{2}$/.test(String(point?.date || "")))
      .map(point => ({
        date: String(point.date),
        views: Math.floor(nonNeg(point.views)),
        watchSeconds: nonNeg(point.watchSeconds)
      }));
    const videos = (Array.isArray(dto.videos) ? dto.videos : [])
      .filter(video => video?.videoId && cleanText(video.title, 160))
      .slice(0, 20)
      .map(video => ({
        videoId: String(video.videoId),
        title: cleanText(video.title, 160),
        status: cleanText(video.status, 24),
        visibility: cleanText(video.visibility, 24),
        category: cleanText(video.category, 24),
        views: Math.floor(nonNeg(video.views)),
        uniqueViewers: Math.floor(nonNeg(video.uniqueViewers)),
        watchSeconds: nonNeg(video.watchSeconds),
        averageViewDurationSeconds: nonNeg(video.averageViewDurationSeconds),
        completionRate: video.completionRate,
        likeCount: Math.floor(nonNeg(video.likeCount)),
        dislikeCount: Math.floor(nonNeg(video.dislikeCount)),
        commentCount: Math.floor(nonNeg(video.commentCount))
      }));
    return {
      periodDays: clampDays(dto.periodDays),
      channelHandle: cleanText(dto.channelHandle, 40),
      channelDisplayName: cleanText(dto.channelDisplayName, 80),
      subscriberCount: Math.floor(nonNeg(dto.subscriberCount)),
      totalVideos: Math.floor(nonNeg(dto.totalVideos)),
      views: Math.floor(nonNeg(dto.views)),
      uniqueViewers: Math.floor(nonNeg(dto.uniqueViewers)),
      watchSeconds: nonNeg(dto.watchSeconds),
      averageViewDurationSeconds: nonNeg(dto.averageViewDurationSeconds),
      completedViews: Math.floor(nonNeg(dto.completedViews)),
      completionRate: dto.completionRate,
      likeCount: Math.floor(nonNeg(dto.likeCount)),
      dislikeCount: Math.floor(nonNeg(dto.dislikeCount)),
      commentCount: Math.floor(nonNeg(dto.commentCount)),
      daily, videos, trafficSources: mapTrafficSources(dto.trafficSources)
    };
  };
  /* Bar heights as % of the busiest day; an all-zero window stays flat
     (2% baseline so the axis is visible) instead of inventing shape. */
  const dailyBarPercents = daily => {
    const points = Array.isArray(daily) ? daily : [];
    const max = Math.max(0, ...points.map(point => nonNeg(point.views)));
    return points.map(point => max > 0
      ? Math.max(2, Math.round(nonNeg(point.views) / max * 100)) : 2);
  };
  /* VideoAnalyticsDto retention -> render model. Points keep server order;
     malformed percents drop, shares clamp to the 0..1 contract. A missing
     or empty curve stays empty — the UI says so instead of inventing one. */
  const mapRetention = dto => {
    if (!dto || typeof dto !== "object") return null;
    const points = (Array.isArray(dto.retention) ? dto.retention : [])
      .filter(point => Number.isFinite(Number(point?.percent))
        && Number(point.percent) >= 0 && Number(point.percent) <= 100)
      .map(point => ({
        percent: Math.round(Number(point.percent)),
        views: Math.floor(nonNeg(point.views)),
        share: Math.min(1, nonNeg(point.share))
      }));
    return { measuredViews: Math.floor(nonNeg(dto.retentionMeasuredViews)), points };
  };
  /* Retention bar heights are the share itself (start = 100%), with a 2%
     baseline so a drop to zero still shows the axis. */
  const retentionBarPercents = points => (Array.isArray(points) ? points : [])
    .map(point => Math.max(2, Math.round(Math.min(1, nonNeg(point.share)) * 100)));
  /* Traffic sources keep server order (busiest first); only the fixed
     server allowlist renders, shares clamp to 0..1, and UNKNOWN stays
     visible as its own honest row instead of being redistributed. */
  const SOURCE_LABELS = { HOME: "Home", SEARCH: "Search", BROWSE: "Browse",
    CHANNEL: "Channel page", RELATED: "Up next / related",
    PLAYLIST: "Playlists & My List", NOTIFICATION: "Notifications",
    UNKNOWN: "Unknown / direct" };
  const mapTrafficSources = rows => (Array.isArray(rows) ? rows : [])
    .filter(row => Object.hasOwn(SOURCE_LABELS, String(row?.source || "")))
    .map(row => ({
      source: String(row.source),
      label: SOURCE_LABELS[String(row.source)],
      views: Math.floor(nonNeg(row.views)),
      share: Math.min(1, nonNeg(row.share)),
      watchSeconds: nonNeg(row.watchSeconds)
    }));
  const errorMessage = (status, data) => {
    const server = data && typeof data === "object" ? (data.error || data.message) : null;
    if (server) return String(server);
    if (status === 401) return "Your session expired. Sign in again to see your analytics.";
    return "Analytics request failed (" + status + ").";
  };

  const api = { WINDOWS, clampDays, formatCount, formatWatchTime,
    formatAvgDuration, formatPercent, mapDashboard, dailyBarPercents,
    mapRetention, retentionBarPercents, mapTrafficSources, errorMessage };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  if (typeof document === "undefined") return;

  const $ = id => document.getElementById(id);
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = String(text);
    if (className) node.className = className;
    return node;
  };
  const token = () => { try { return localStorage.getItem("storyspace.token") || ""; } catch { return ""; } };
  let currentDays = 28;
  let loadSeq = 0;

  function setStatus(text) { const node = $("creatorAnalyticsDashStatus"); if (node) node.textContent = text; }

  async function load(days) {
    currentDays = clampDays(days);
    const seq = ++loadSeq;
    document.querySelectorAll("[data-analytics-days]").forEach(button => {
      button.setAttribute("aria-pressed",
        String(Number(button.dataset.analyticsDays) === currentDays));
    });
    const body = $("creatorAnalyticsDashBody");
    if (!body) return;
    body.replaceChildren();
    if (!token()) {
      body.append(el("p", "Sign in to see measured views and watch time for your videos.",
        "creator-analytics-dash-muted"));
      setStatus("Analytics are private to your account.");
      return;
    }
    setStatus("Loading the last " + currentDays + " days…");
    const root = window.StoryspaceBackendBridge?.root?.() || null;
    if (!root) {
      body.append(el("p", window.StoryspaceBackendBridge?.message?.() ||
        "The StorySpace API is not configured for this website.", "creator-analytics-dash-muted"));
      setStatus("Analytics need the StorySpace API.");
      return;
    }
    let response;
    try {
      response = await fetch(root + "/analytics/dashboard?days=" + currentDays, {
        headers: { Authorization: "Bearer " + token() }
      });
    } catch {
      if (seq !== loadSeq) return;
      body.append(el("p", "Unable to reach the StorySpace API. Check your connection and try again.",
        "creator-analytics-dash-muted"));
      setStatus("Analytics could not load.");
      return;
    }
    const raw = await response.text().catch(() => "");
    let data = null;
    if (raw) { try { data = JSON.parse(raw); } catch { data = raw; } }
    if (seq !== loadSeq) return; // a newer window choice already won
    if (!response.ok) {
      body.append(el("p", errorMessage(response.status, data), "creator-analytics-dash-muted"));
      setStatus("Analytics could not load.");
      return;
    }
    const model = mapDashboard(data);
    if (!model) {
      body.append(el("p", "The server returned an unreadable analytics payload.",
        "creator-analytics-dash-muted"));
      setStatus("Analytics could not load.");
      return;
    }
    render(model);
  }

  function render(model) {
    const body = $("creatorAnalyticsDashBody");
    body.replaceChildren();
    if (model.channelDisplayName || model.channelHandle) {
      body.append(el("p",
        [model.channelDisplayName,
          model.channelHandle ? "@" + model.channelHandle : null,
          formatCount(model.subscriberCount) + " subscribers",
          formatCount(model.totalVideos) + (model.totalVideos === 1 ? " video" : " videos")
        ].filter(Boolean).join(" · "),
        "creator-analytics-dash-channel"));
    }
    const kpis = [
      ["Views", formatCount(model.views)],
      ["Unique viewers", formatCount(model.uniqueViewers)],
      ["Watch time", formatWatchTime(model.watchSeconds)],
      ["Avg. view duration", formatAvgDuration(model.averageViewDurationSeconds)],
      ["Completion rate", formatPercent(model.completionRate)],
      ["Likes (all time)", formatCount(model.likeCount)],
      ["Dislikes (all time)", formatCount(model.dislikeCount)],
      ["Comments (all time)", formatCount(model.commentCount)]
    ];
    const grid = el("div", undefined, "creator-analytics-dash-kpis");
    kpis.forEach(([label, value]) => {
      const card = el("article", undefined, "creator-analytics-dash-kpi");
      card.append(el("small", label), el("strong", value));
      grid.append(card);
    });
    body.append(grid);

    if (model.daily.length) {
      const chartTitle = el("h3", "Views per day");
      const chart = el("div", undefined, "creator-analytics-dash-chart");
      chart.setAttribute("role", "img");
      chart.setAttribute("aria-label", "Daily views for the last " + model.periodDays +
        " days, totalling " + formatCount(model.views) + " views.");
      const percents = dailyBarPercents(model.daily);
      model.daily.forEach((point, index) => {
        const bar = el("span", undefined, "creator-analytics-dash-bar");
        bar.style.height = percents[index] + "%";
        bar.title = point.date + " · " + formatCount(point.views) + " views · " +
          formatWatchTime(point.watchSeconds) + " watched";
        chart.append(bar);
      });
      body.append(chartTitle, chart);
    }

    body.append(el("h3", "Where views come from"));
    if (!model.trafficSources.length) {
      body.append(el("p", "No measured views in this window yet, so there is no traffic breakdown to show.",
        "creator-analytics-dash-muted"));
    } else {
      model.trafficSources.forEach(row => {
        const wrap = el("div", undefined, "creator-analytics-dash-source");
        const head = el("div", undefined, "creator-analytics-dash-source-head");
        head.append(el("strong", row.label),
          el("small", formatCount(row.views) + " views · " +
            formatPercent(row.share) + " · " +
            formatWatchTime(row.watchSeconds) + " watched"));
        const track = el("div", undefined, "creator-analytics-dash-source-track");
        const fill = el("span", undefined, "creator-analytics-dash-source-fill");
        fill.style.width = Math.max(2, Math.round(row.share * 100)) + "%";
        track.append(fill);
        wrap.append(head, track);
        body.append(wrap);
      });
    }

    body.append(el("h3", "Your videos"));
    if (!model.videos.length) {
      body.append(el("p", "No videos yet. Upload a video and its measured views will appear here.",
        "creator-analytics-dash-muted"));
    } else {
      model.videos.forEach(video => {
        const wrap = el("div", undefined, "creator-analytics-dash-video");
        const row = el("div", undefined, "creator-analytics-dash-row");
        const main = el("div");
        main.append(el("strong", video.title));
        main.append(el("small",
          [video.status, video.visibility, video.category].filter(Boolean).join(" · ")));
        const retentionButton = el("button", "Audience retention",
          "creator-analytics-dash-retention-btn");
        retentionButton.type = "button";
        retentionButton.setAttribute("aria-expanded", "false");
        main.append(retentionButton);
        const stats = el("small",
          formatCount(video.views) + " views · " +
          formatCount(video.uniqueViewers) + " viewers · " +
          formatWatchTime(video.watchSeconds) + " watched · " +
          formatPercent(video.completionRate) + " completed · " +
          formatCount(video.likeCount) + " likes · " +
          formatCount(video.commentCount) + " comments",
          "creator-analytics-dash-stats");
        row.append(main, stats);
        const panel = el("div", undefined, "creator-analytics-dash-retention");
        panel.hidden = true;
        retentionButton.addEventListener("click", () =>
          toggleRetention(video, retentionButton, panel));
        wrap.append(row, panel);
        body.append(wrap);
      });
      if (!model.views) {
        body.append(el("p", "No measured views in this window yet — your own plays are never counted.",
          "creator-analytics-dash-muted"));
      }
    }
    setStatus("Measured from playback sessions and heartbeats · last " +
      model.periodDays + " days. Your own views are excluded.");
  }

  /* Per-video audience retention, fetched on demand for the current
     window. The curve is the server's measured share of views reaching
     each 10% point; no views (or an unknown duration) renders an honest
     note, never a guessed shape. */
  async function toggleRetention(video, button, panel) {
    if (!panel.hidden) {
      panel.hidden = true;
      button.setAttribute("aria-expanded", "false");
      return;
    }
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    panel.replaceChildren(el("p", "Loading retention…",
      "creator-analytics-dash-muted"));
    const seq = (Number(panel.dataset.seq) || 0) + 1;
    panel.dataset.seq = String(seq);
    const root = window.StoryspaceBackendBridge?.root?.() || null;
    if (!root || !token()) {
      panel.replaceChildren(el("p",
        "Retention needs a signed-in session and the StorySpace API.",
        "creator-analytics-dash-muted"));
      return;
    }
    let response;
    try {
      response = await fetch(root + "/analytics/videos/" +
        encodeURIComponent(video.videoId) + "?days=" + currentDays, {
        headers: { Authorization: "Bearer " + token() }
      });
    } catch {
      if (Number(panel.dataset.seq) !== seq) return;
      panel.replaceChildren(el("p", "Unable to reach the StorySpace API.",
        "creator-analytics-dash-muted"));
      return;
    }
    const raw = await response.text().catch(() => "");
    let data = null;
    if (raw) { try { data = JSON.parse(raw); } catch { data = raw; } }
    if (Number(panel.dataset.seq) !== seq || panel.hidden) return;
    if (!response.ok) {
      panel.replaceChildren(el("p", errorMessage(response.status, data),
        "creator-analytics-dash-muted"));
      return;
    }
    const retention = mapRetention(data);
    if (!retention || !retention.points.length || !retention.measuredViews) {
      panel.replaceChildren(el("p",
        "No measured views in this window yet, so there is no retention " +
        "curve to show. Your own plays are never counted.",
        "creator-analytics-dash-muted"));
      return;
    }
    const chart = el("div", undefined,
      "creator-analytics-dash-chart creator-analytics-dash-retention-chart");
    chart.setAttribute("role", "img");
    const end = retention.points[retention.points.length - 1];
    chart.setAttribute("aria-label", "Audience retention for " + video.title +
      ": " + formatPercent(end.share) + " of " +
      formatCount(retention.measuredViews) +
      " measured views reached the end.");
    const heights = retentionBarPercents(retention.points);
    retention.points.forEach((point, index) => {
      const bar = el("span", undefined, "creator-analytics-dash-bar");
      bar.style.height = heights[index] + "%";
      bar.title = point.percent + "% through · " + formatPercent(point.share) +
        " of views (" + formatCount(point.views) + ") reached here";
      chart.append(bar);
    });
    const axis = el("div", undefined, "creator-analytics-dash-retention-axis");
    axis.append(el("span", "Start"), el("span", "Halfway"), el("span", "End"));
    panel.replaceChildren(chart, axis, el("p",
      "Share of " + formatCount(retention.measuredViews) +
      " measured views that reached each point of the video (last " +
      currentDays + " days).",
      "creator-analytics-dash-muted"));
  }

  function open() {
    const backdrop = $("creatorAnalyticsDashBackdrop");
    if (!backdrop) return;
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    load(currentDays);
    $("creatorAnalyticsDashClose")?.focus();
  }
  function close() {
    const backdrop = $("creatorAnalyticsDashBackdrop");
    if (!backdrop) return;
    backdrop.hidden = true;
    document.body.style.overflow = "";
    loadSeq++; // ignore any in-flight response after closing
  }

  $("creatorAnalyticsDashAction")?.addEventListener("click", () => {
    document.getElementById("profileMenu")?.setAttribute("hidden", "");
    open();
  });
  $("creatorAnalyticsDashClose")?.addEventListener("click", close);
  $("creatorAnalyticsDashBackdrop")?.addEventListener("click", event => {
    if (event.target === $("creatorAnalyticsDashBackdrop")) close();
  });
  document.querySelectorAll("[data-analytics-days]").forEach(button => {
    button.addEventListener("click", () => load(button.dataset.analyticsDays));
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("creatorAnalyticsDashBackdrop")?.hidden) close();
  });
  window.StoryspaceCreatorAnalyticsDashboard = { open, close, load, ...api };
})();
