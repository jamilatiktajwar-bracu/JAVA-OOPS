(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceCinemaApi = api;
})(typeof window !== "undefined" ? window : globalThis, function createCinemaApi() {
  "use strict";

  // Pure mapping layer between the StorySpace backend DTOs and the Cinema
  // app's card model. Demo titles keep numeric ids; creator uploads from
  // GET /api/discover/videos carry "srv:<uuid>" ids so My List / Watch
  // History can hold both, and only server titles sync to the account
  // (watch-later playlist + playback progress / continue-watching).

  const SERVER_PREFIX = "srv:";

  function isServerId(id) {
    return typeof id === "string" && id.startsWith(SERVER_PREFIX) &&
      id.length > SERVER_PREFIX.length;
  }

  function serverUuid(id) {
    return isServerId(id) ? id.slice(SERVER_PREFIX.length) : null;
  }

  function categoryLabel(category) {
    const raw = String(category || "").trim();
    if (!raw) return "Creator Upload";
    return raw.toLowerCase().replace(/(^|[\s_-])(\w)/g,
      (m, sep, ch) => (sep === "_" || sep === "-" ? " " : sep) + ch.toUpperCase());
  }

  function formatDuration(seconds) {
    const total = Math.round(Number(seconds) || 0);
    if (total <= 0) return "—";
    if (total < 60) return total + "s";
    const minutes = Math.round(total / 60);
    if (minutes < 60) return minutes + "m";
    return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
  }

  /** Deterministic poster-gradient hue for any id (numeric demo or srv:). */
  function hueFor(id) {
    const text = String(id);
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return hash % 360;
  }

  function channelLabel(dto) {
    const name = String(dto?.channelDisplayName || "").trim();
    const handle = String(dto?.channelHandle || "").trim();
    if (name && handle) return name + " · @" + handle;
    if (name) return name;
    if (handle) return "@" + handle;
    return "StorySpace creator";
  }

  function yearOf(instant) {
    const year = new Date(instant || "").getFullYear();
    return Number.isFinite(year) && year > 1970 ? year : null;
  }

  /** PublicVideoDto (discovery) -> cinema card. Null when unusable. */
  function mapPublicVideo(dto) {
    if (!dto || !dto.id || !String(dto.title || "").trim()) return null;
    return {
      id: SERVER_PREFIX + dto.id,
      serverId: String(dto.id),
      server: true,
      t: String(dto.title).trim(),
      type: "movie",
      y: yearOf(dto.createdAt),
      g: categoryLabel(dto.category),
      s: null, // no invented ratings for creator uploads
      d: formatDuration(dto.durationSeconds),
      q: String(dto.accessTier || "").toUpperCase() === "PLUS" ? "PLUS" : "FREE",
      img: "",
      src: "",
      desc: String(dto.description || "").trim() ||
        "Uploaded by a StorySpace creator.",
      cast: channelLabel(dto),
      tags: Array.isArray(dto.tags) ? dto.tags.map(String) : [],
    };
  }

  /** PlaylistItemDto (watch-later) -> cinema card stub. */
  function mapWatchLaterItem(item) {
    if (!item || !item.videoId || !String(item.title || "").trim()) return null;
    return {
      id: SERVER_PREFIX + item.videoId,
      serverId: String(item.videoId),
      server: true,
      t: String(item.title).trim(),
      type: "movie",
      y: null,
      g: "Creator Upload",
      s: null,
      d: formatDuration(item.durationSeconds),
      q: String(item.accessTier || "").toUpperCase() === "PLUS" ? "PLUS" : "FREE",
      img: "",
      src: "",
      desc: String(item.description || "").trim() ||
        "Saved from your StorySpace account.",
      cast: channelLabel(item),
      tags: [],
    };
  }

  /** ContinueWatchingDto -> {card, progress} for Watch History merging. */
  function mapContinueWatching(item) {
    if (!item || !item.videoId || !String(item.title || "").trim()) return null;
    const percent = Math.min(100, Math.max(0,
      Math.round(Number(item.percentWatched) || 0)));
    return {
      card: {
        id: SERVER_PREFIX + item.videoId,
        serverId: String(item.videoId),
        server: true,
        t: String(item.title).trim(),
        type: "movie",
        y: null,
        g: "Creator Upload",
        s: null,
        d: formatDuration(item.durationSeconds),
        q: "HD",
        img: "",
        src: "",
        desc: "Pick up where you left off.",
        cast: "StorySpace creator",
        tags: [],
      },
      progress: { t: Math.max(0, Number(item.positionSeconds) || 0), p: percent },
    };
  }

  /**
   * Merge server cards into the catalogue: fresher server metadata replaces
   * a stub with the same id in place, new titles append, demo titles and
   * their order are never dropped.
   */
  function mergeCatalogue(existing, incoming) {
    const merged = [...existing];
    const indexById = new Map(merged.map((c, i) => [String(c.id), i]));
    for (const card of incoming || []) {
      if (!card) continue;
      const key = String(card.id);
      if (indexById.has(key)) merged[indexById.get(key)] = card;
      else {
        indexById.set(key, merged.length);
        merged.push(card);
      }
    }
    return merged;
  }

  /** Union of id lists (local demo ids + account watch-later ids), as strings. */
  function mergeIdLists(localIds, serverIds) {
    const seen = new Set();
    const merged = [];
    for (const id of [...(localIds || []), ...(serverIds || [])]) {
      const key = String(id);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(key);
      }
    }
    return merged;
  }

  /**
   * The playback session's masterPlaylistUrl is a server-relative path
   * ("/api/playback/<id>/master.m3u8?token=…"); when the API lives on
   * another origin it must be resolved against that origin.
   */
  function resolveStreamUrl(apiRoot, masterPlaylistUrl) {
    const url = String(masterPlaylistUrl || "").trim();
    if (!url) return null;
    if (/^https?:\/\//i.test(url)) return url;
    const root = String(apiRoot || "").trim();
    if (/^https?:\/\//i.test(root)) {
      try {
        return new URL(url, new URL(root).origin).href;
      } catch {
        return url;
      }
    }
    return url;
  }

  /** Honest, specific message for each playback denial the API can return. */
  function denialMessage(status, serverMessage) {
    const detail = String(serverMessage || "").trim();
    switch (status) {
      case 401:
        return "Sign in to watch this title — open the full StorySpace app to sign in, then come back.";
      case 403:
        return detail || "This title needs a PLUS subscription or is outside its rights window.";
      case 404:
        return "This title could not be found.";
      case 409:
        return detail || "This title is still processing and is not ready to play yet.";
      case 503:
        return "Streaming is not configured on this server yet. Playback will unlock once the stream service is enabled.";
      default:
        return detail || "Playback could not start. Please try again.";
    }
  }

  return Object.freeze({
    SERVER_PREFIX, isServerId, serverUuid, categoryLabel, formatDuration,
    hueFor, mapPublicVideo, mapWatchLaterItem, mapContinueWatching,
    mergeCatalogue, mergeIdLists, resolveStreamUrl, denialMessage,
  });
});
