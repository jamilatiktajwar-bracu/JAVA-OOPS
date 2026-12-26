// StorySpace spotlight carousel + quick filters over the legal demo/test catalog.
// Original code; content comes from the app catalog (open-license + public test streams).
(function () {
  "use strict";
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  ready(function () {
    var bridge = window.StoryspaceQueueBridge;
    var main = document.getElementById("mainContent");
    if (!bridge || !main || document.getElementById("ssSpotlight")) return;
    var catalog = bridge.catalog().filter(function (m) { return m.demo && m.streamUrl; });
    if (!catalog.length) return;
    var featured = catalog.filter(function (m) { return m.id >= 201; }).concat(catalog.slice(0, 4)).slice(0, 6);

    var section = document.createElement("section");
    section.className = "ss-spotlight";
    section.id = "ssSpotlight";
    section.setAttribute("aria-label", "Spotlight test streams");
    section.innerHTML =
      '<div class="ss-spotlight-art" id="ssSpotArt"></div>' +
      '<div class="ss-spotlight-body">' +
      '<span class="ss-spotlight-tag" id="ssSpotTag">TEST STREAM</span>' +
      '<h1 id="ssSpotTitle"></h1><p id="ssSpotDesc"></p>' +
      '<div class="ss-spotlight-meta" id="ssSpotMeta"></div>' +
      '<div class="ss-spotlight-actions">' +
      '<button type="button" class="primary-button" id="ssSpotPlay">▶ Play now</button>' +
      '<button type="button" class="secondary-button" id="ssSpotInfo">Details</button>' +
      "</div></div>" +
      '<div class="ss-dots" id="ssSpotDots" role="group" aria-label="Spotlight slides"></div>';
    main.insertBefore(section, main.firstChild);

    var bar = document.createElement("nav");
    bar.className = "ss-filterbar";
    bar.setAttribute("aria-label", "Quick filters");
    var filters = [
      ["All demos", function () { return true; }],
      ["HLS test streams", function (m) { return /\.m3u8/.test(m.streamUrl || ""); }],
      ["Live tests", function (m) { return /^LIVE/.test(m.title || ""); }],
      ["Open films", function (m) { return !/\.m3u8/.test(m.streamUrl || ""); }],
      ["Animation", function (m) { return /anim/i.test(m.genre || ""); }]
    ];
    bar.innerHTML = filters.map(function (f, i) {
      return '<button type="button" data-ss-filter="' + i + '" aria-pressed="' + (i === 0) + '">' + f[0] + "</button>";
    }).join("");
    section.after(bar);

    bar.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-ss-filter]");
      if (!btn) return;
      bar.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      var test = filters[Number(btn.dataset.ssFilter)][1];
      var row = document.getElementById("demoCinemaRow");
      var demoSection = document.getElementById("demoCinemaSection");
      if (row && bridge.render) bridge.render("demoCinemaRow", catalog.filter(test));
      if (demoSection) demoSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    var index = 0, timer = null;
    var dots = document.getElementById("ssSpotDots");
    featured.forEach(function (_, i) {
      var d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", "Spotlight " + (i + 1));
      d.addEventListener("click", function () { show(i); restart(); });
      dots.appendChild(d);
    });

    function show(i) {
      index = (i + featured.length) % featured.length;
      var m = featured[index];
      document.getElementById("ssSpotTag").textContent = /^LIVE/.test(m.title) ? "● LIVE TEST" : "TEST STREAM · LEGAL DEMO";
      document.getElementById("ssSpotTitle").textContent = m.title;
      document.getElementById("ssSpotDesc").textContent = m.description || "";
      document.getElementById("ssSpotMeta").innerHTML =
        [m.cast, m.genre, m.duration, "★ " + (m.score || "—")]
          .filter(Boolean).map(function (x) { return "<span>" + String(x).replace(/</g, "&lt;") + "</span>"; }).join("");
      var art = document.getElementById("ssSpotArt");
      art.style.backgroundImage = m.poster ? 'url("' + m.poster + '")' : "none";
      document.getElementById("ssSpotPlay").onclick = function () { bridge.play(m); };
      document.getElementById("ssSpotInfo").onclick = function () { bridge.openDetails(m); };
      dots.querySelectorAll("button").forEach(function (d, j) {
        d.setAttribute("aria-current", String(j === index));
      });
    }
    function restart() {
      clearInterval(timer);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        timer = setInterval(function () { show(index + 1); }, 6000);
      }
    }
    show(0); restart();
  });
})();
