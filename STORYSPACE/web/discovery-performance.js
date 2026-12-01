(() => {
  "use strict";
  function memoize(keyOf, compute, limit = 128) {
    const cache = new Map();
    const read = value => {
      const key = String(keyOf(value));
      if (cache.has(key)) { const hit = cache.get(key); cache.delete(key); cache.set(key, hit); return hit; }
      const result = compute(value); cache.set(key, result);
      while (cache.size > Math.max(1, Number(limit) || 128)) cache.delete(cache.keys().next().value);
      return result;
    };
    read.clear = () => cache.clear(); read.size = () => cache.size;
    return read;
  }
  function frameScheduler(callback) {
    let frame = 0, latestArgs = [], latestThis = null;
    const schedule = function (...args) {
      latestArgs = args; latestThis = this; if (frame) return;
      const run = () => { frame = 0; callback.apply(latestThis, latestArgs); };
      frame = typeof window.requestAnimationFrame === "function" ? window.requestAnimationFrame(run) : window.setTimeout(run, 16);
    };
    schedule.cancel = () => {
      if (!frame) return;
      if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(frame); else window.clearTimeout(frame);
      frame = 0;
    };
    return schedule;
  }
  function appendFragment(host, nodes) {
    const fragment = document.createDocumentFragment();
    for (const node of nodes) if (node) fragment.append(node);
    host.replaceChildren(fragment);
    return nodes.length;
  }
  window.StoryspacePerformance = Object.freeze({ memoize, frameScheduler, appendFragment });
})();