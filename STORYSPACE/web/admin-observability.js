/* Admin observability dashboard (roadmap #19): playback QoE summary +
   per-route request metrics, read-only against the admin-only endpoints.
   All server strings are rendered via textContent, never innerHTML. */
(() => {
  "use strict";

  const num = v => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : null);
  const formatMs = v => {
    const n = num(v);
    if (n === null) return "—";
    return n >= 1000 ? (n / 1000).toFixed(2) + " s" : Math.round(n) + " ms";
  };
  const formatPercent = v => {
    const n = num(v);
    return n === null ? "—" : n.toFixed(1) + "%";
  };
  const formatCount = v => {
    const n = num(v);
    return n === null ? "—" : Math.round(n).toLocaleString();
  };
  const formatUptime = seconds => {
    const n = num(seconds);
    if (n === null || n < 0) return "—";
    const d = Math.floor(n / 86400), h = Math.floor((n % 86400) / 3600), m = Math.floor((n % 3600) / 60);
    if (d > 0) return d + "d " + h + "h";
    if (h > 0) return h + "h " + m + "m";
    return m + "m " + Math.floor(n % 60) + "s";
  };
  /* Honest health read from measured QoE only: no startups = no verdict. */
  const healthVerdict = qoe => {
    if (!qoe || !num(qoe.startups)) return { label: "No playback data yet", level: "unknown" };
    const errorRate = num(qoe.errorRatePercent) ?? 0;
    const p95 = num(qoe.p95StartupMs);
    if (errorRate >= 5 || (p95 !== null && p95 > 8000)) return { label: "Needs attention", level: "bad" };
    if (errorRate >= 1 || (p95 !== null && p95 > 4000)) return { label: "Watch closely", level: "warn" };
    return { label: "Healthy", level: "good" };
  };
  const topRoutes = (routes, limit = 8) =>
    (Array.isArray(routes) ? routes.filter(r => r && typeof r.route === "string") : [])
      .slice()
      .sort((a, b) => (num(b.requests) ?? 0) - (num(a.requests) ?? 0))
      .slice(0, Math.max(0, limit));
  const serverErrorRate = snapshot => {
    const total = num(snapshot?.totalRequests);
    const errors = num(snapshot?.statusClasses?.["5xx"]);
    if (!total || errors === null) return null;
    return (errors * 100) / total;
  };

  const api = { formatMs, formatPercent, formatCount, formatUptime, healthVerdict, topRoutes, serverErrorRate };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  if (typeof document === "undefined") return;

  const $ = id => document.getElementById(id);
  const bridge = () => window.StoryspaceCommunityBridge;
  const el = (tag, text, className) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = String(text);
    if (className) e.className = className;
    return e;
  };
  const stat = (value, label) => {
    const span = el("span");
    span.append(el("b", value), el("small", label));
    return span;
  };

  function renderQoe(qoe) {
    const host = $("adminQoeSummary"), errors = $("adminQoeErrors");
    host.replaceChildren(); errors.replaceChildren();
    const verdict = healthVerdict(qoe);
    const badge = el("span", verdict.label, "admin-obs-verdict is-" + verdict.level);
    host.append(
      stat(formatCount(qoe.startups), "Playback starts"),
      stat(formatMs(qoe.avgStartupMs), "Avg startup"),
      stat(formatMs(qoe.p95StartupMs), "p95 startup"),
      stat(formatCount(qoe.rebufferEvents), "Rebuffers"),
      stat(formatMs(qoe.avgRebufferMs), "Avg rebuffer"),
      stat(formatPercent(qoe.errorRatePercent), "Error rate · " + formatCount(qoe.errors) + " errors"),
      stat(formatCount(qoe.qualitySwitches), "Quality switches"),
      stat(formatCount(qoe.totalEvents), "QoE events · " + qoe.days + "d")
    );
    $("adminObsVerdict").replaceChildren(badge);
    const top = Array.isArray(qoe.topErrorCodes) ? qoe.topErrorCodes : [];
    if (!top.length) {
      errors.append(el("p", "No playback errors recorded in this window.", "admin-cms-empty"));
    } else {
      top.forEach(row => {
        const line = el("div", undefined, "admin-obs-row");
        line.append(el("strong", row.errorCode || "UNKNOWN"), el("span", formatCount(row.count) + "×"));
        errors.append(line);
      });
    }
  }

  function renderRequests(snapshot) {
    const host = $("adminRequestSummary"), list = $("adminRequestRoutes");
    host.replaceChildren(); list.replaceChildren();
    host.append(
      stat(formatCount(snapshot.totalRequests), "Requests this process"),
      stat(formatUptime(snapshot.uptimeSeconds), "Process uptime"),
      stat(formatPercent(serverErrorRate(snapshot)), "5xx rate"),
      stat(formatCount(snapshot.statusClasses?.["4xx"]), "4xx responses")
    );
    const routes = topRoutes(snapshot.routes);
    if (!routes.length) {
      list.append(el("p", "No requests recorded yet in this process.", "admin-cms-empty"));
      return;
    }
    routes.forEach(route => {
      const line = el("div", undefined, "admin-obs-row");
      const main = el("div", undefined, "admin-obs-route");
      main.append(el("strong", route.route));
      main.append(el("small",
        formatCount(route.requests) + " req · avg " + formatMs(route.avgDurationMs) +
        " · p95 ≤ " + formatMs(route.p95BucketMs) + " · max " + formatMs(route.maxDurationMs)));
      line.append(main, el("span", formatCount(route.serverErrors) + " 5xx",
        "admin-obs-errors" + (num(route.serverErrors) > 0 ? " has-errors" : "")));
      list.append(line);
    });
  }

  async function refresh() {
    if (!bridge()?.account() || bridge().account().role !== "ADMIN") return;
    const status = $("adminObsStatus"), button = $("adminObsRefresh");
    if (!status) return;
    if (button) button.disabled = true;
    const days = [1, 7, 30, 90].includes(Number($("adminObsDays")?.value))
      ? Number($("adminObsDays").value) : 7;
    status.textContent = "Loading playback QoE and request metrics…";
    try {
      const [qoe, snapshot] = await Promise.all([
        bridge().api("/admin/qoe/summary?days=" + days),
        bridge().api("/admin/metrics/requests")
      ]);
      renderQoe(qoe || {});
      renderRequests(snapshot || {});
      status.textContent = "Measured data only — QoE from signed-in playback, request metrics reset when the server restarts.";
    } catch (error) {
      status.textContent = error.message || "Observability data could not be loaded.";
    } finally {
      if (button) button.disabled = false;
    }
  }

  $("adminObsRefresh")?.addEventListener("click", refresh);
  $("adminObsDays")?.addEventListener("change", refresh);
  window.StoryspaceAdminObservability = { refresh, ...api };
})();
