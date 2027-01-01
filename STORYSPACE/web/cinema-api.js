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
  const CATALOG_PREFIX = "cat:";

  function isServerId(id) {
    return typeof id === "string" && id.startsWith(SERVER_PREFIX) &&
      id.length > SERVER_PREFIX.length;
  }

  function serverUuid(id) {
    return isServerId(id) ? id.slice(SERVER_PREFIX.length) : null;
  }

  function isCatalogId(id) {
    return typeof id === "string" && id.startsWith(CATALOG_PREFIX) &&
      id.length > CATALOG_PREFIX.length;
  }

  function catalogUuid(id) {
    return isCatalogId(id) ? id.slice(CATALOG_PREFIX.length) : null;
  }

  /** Only https artwork from admin-entered metadata is ever rendered. */
  function httpsUrl(value) {
    const url = String(value || "").trim();
    return /^https:\/\//i.test(url) ? url : "";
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
      channelHandle: String(dto.channelHandle || "").trim().toLowerCase(),
      channelName: String(dto.channelDisplayName || "").trim(),
      tags: Array.isArray(dto.tags) ? dto.tags.map(String) : [],
    };
  }

  /**
   * TitleDto (GET /api/catalog, the admin-curated catalogue) -> cinema card
   * with a "cat:<uuid>" id. SERIES titles become TV cards whose detail sheet
   * loads seasons/episodes; FILM titles play through the entitlement-checked
   * media grant. Scores are the catalogue's own community score, artwork is
   * https-only, and playback needs a paid plan, hence the PLUS badge.
   */
  function mapCatalogTitle(dto) {
    if (!dto || !dto.id || !String(dto.name || "").trim()) return null;
    const series = String(dto.format || "").toUpperCase() === "SERIES";
    const genres = (Array.isArray(dto.genres) ? dto.genres : [])
      .map((g) => String(g).trim()).filter(Boolean);
    const moods = (Array.isArray(dto.moods) ? dto.moods : [])
      .map((m) => String(m).trim()).filter(Boolean);
    const score = Number(dto.score);
    const year = Number(dto.releaseYear);
    const age = String(dto.ageRating || "").trim();
    const language = String(dto.language || "").trim();
    return {
      id: CATALOG_PREFIX + dto.id,
      catalogId: String(dto.id),
      catalog: true,
      series,
      t: String(dto.name).trim(),
      type: series ? "tv" : "movie",
      y: Number.isFinite(year) && year > 1900 ? year : null,
      g: genres[0] || "StorySpace",
      s: Number.isFinite(score) && score > 0 ? score : null,
      d: age || (series ? "Series" : "Film"),
      q: "PLUS",
      img: httpsUrl(dto.posterUrl) || httpsUrl(dto.backdropUrl),
      src: "",
      desc: String(dto.synopsis || "").trim() ||
        "A StorySpace catalogue title.",
      cast: [language, age, dto.original ? "StorySpace Original" : ""]
        .filter(Boolean).join(" · ") || "StorySpace catalogue",
      tags: [...genres, ...moods],
    };
  }

  /**
   * EpisodeSummary list (GET /api/titles/{id}/episodes) -> seasons in
   * order, each with its episodes in order. Entries without an id or a
   * usable episode number are dropped; season 0 is labelled Specials.
   * Nothing here invents an episode the catalogue does not list.
   */
  function groupEpisodes(episodes) {
    const bySeason = new Map();
    for (const dto of Array.isArray(episodes) ? episodes : []) {
      if (!dto || !dto.id) continue;
      const season = Number(dto.seasonNumber);
      const number = Number(dto.episodeNumber);
      if (!Number.isInteger(season) || season < 0 ||
          !Number.isInteger(number) || number < 1) continue;
      const episode = {
        id: String(dto.id),
        season,
        number,
        name: String(dto.name || "").trim() || "Episode " + number,
        synopsis: String(dto.synopsis || "").trim(),
        runtimeLabel: formatDuration(dto.runtimeSeconds),
        releaseDate: String(dto.releaseDate || "").trim(),
        thumbnailUrl: httpsUrl(dto.thumbnailUrl),
      };
      if (!bySeason.has(season)) bySeason.set(season, []);
      bySeason.get(season).push(episode);
    }
    return [...bySeason.keys()].sort((a, b) => a - b).map((season) => ({
      season,
      label: season === 0 ? "Specials" : "Season " + season,
      episodes: bySeason.get(season).sort((a, b) => a.number - b.number),
    }));
  }

  /** "2 Seasons · 16 Episodes" summary for a grouped episode list. */
  function seasonsLabel(seasons) {
    const list = Array.isArray(seasons) ? seasons : [];
    const episodeTotal = list.reduce((sum, s) => sum + s.episodes.length, 0);
    if (!episodeTotal) return "";
    const seasonPart = list.length === 1
      ? list[0].label
      : list.length + " Seasons";
    return seasonPart + " · " + episodeTotal +
      (episodeTotal === 1 ? " Episode" : " Episodes");
  }

  /** "S2 E3" / "Special E1" label for one grouped episode. */
  function episodeLabel(episode) {
    if (!episode) return "";
    return (episode.season === 0 ? "Special" : "S" + episode.season) +
      " E" + episode.number;
  }

  /**
   * The episode after `currentId` in viewing order (season order, then
   * episode number), crossing season boundaries. Returns null at the end
   * of the series or when the current episode is not in the list — the
   * player then shows "all caught up" instead of guessing a next title.
   */
  function nextEpisode(seasons, currentId) {
    const flat = [];
    for (const group of Array.isArray(seasons) ? seasons : []) {
      for (const episode of group?.episodes || []) flat.push(episode);
    }
    const index = flat.findIndex((episode) => episode.id === String(currentId));
    return index >= 0 && index + 1 < flat.length ? flat[index + 1] : null;
  }

  /**
   * Resume point for an episode from local history + the account-synced
   * server progress. A server-completed episode restarts from 0 (local
   * history is stale); otherwise the furthest point wins, so watching on
   * another device moves this one forward, never backward.
   */
  function episodeResume(localSeconds, serverProgress) {
    const local = Math.max(0, Number(localSeconds) || 0);
    if (!serverProgress) return local;
    if (serverProgress.completed) return 0;
    const server = Math.max(0, Number(serverProgress.resumePositionSeconds) || 0);
    return Math.max(local, server);
  }

  /**
   * EpisodeContinueWatchingDto (GET /api/episodes/continue-watching) ->
   * shelf entry for the Cinema home rail. The card id points at the series
   * ("cat:<titleId>") so artwork/metadata merge with the catalogue card
   * when it is loaded; playback still goes through the per-episode grant.
   * Entries that are barely started or effectively finished are dropped —
   * the backend already filters, this keeps a stale payload honest too.
   */
  function mapEpisodeContinueWatching(dto) {
    if (!dto || !dto.episodeId || !dto.titleId ||
        !String(dto.titleName || "").trim()) return null;
    const season = Number(dto.seasonNumber);
    const number = Number(dto.episodeNumber);
    if (!Number.isInteger(season) || season < 0 ||
        !Number.isInteger(number) || number < 1) return null;
    const position = Math.max(0, Number(dto.positionSeconds) || 0);
    if (position <= 5) return null;
    const duration = Math.max(0, Number(dto.durationSeconds) || 0);
    const percent = Math.min(100, Math.max(0, Math.round(
      Number(dto.percentWatched) ||
      (duration > 0 ? position * 100 / duration : 0))));
    if (percent >= 95) return null;
    const left = duration > position ? duration - position : 0;
    return {
      episodeId: String(dto.episodeId),
      titleId: String(dto.titleId),
      cardId: CATALOG_PREFIX + dto.titleId,
      title: String(dto.titleName).trim(),
      episodeName: String(dto.episodeName || "").trim() || "Episode " + number,
      season,
      number,
      label: episodeLabel({ season, number }),
      positionSeconds: position,
      durationSeconds: duration || null,
      percent,
      timeLeftLabel: left > 0 ? formatDuration(left) + " left" : "",
      updatedAt: String(dto.updatedAt || ""),
    };
  }

  /** Shelf list: mapped, de-duplicated by episode, newest first, capped. */
  function mapEpisodeShelf(list) {
    const seen = new Set();
    const entries = [];
    for (const dto of Array.isArray(list) ? list : []) {
      const entry = mapEpisodeContinueWatching(dto);
      if (!entry || seen.has(entry.episodeId)) continue;
      seen.add(entry.episodeId);
      entries.push(entry);
    }
    entries.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return entries.slice(0, 20);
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
      channelHandle: String(item.channelHandle || "").trim().toLowerCase(),
      channelName: String(item.channelDisplayName || "").trim(),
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
   * WatchHistoryDto (GET /api/playback/history) -> {card, progress,
   * completed, watchedAt}. Finished videos stay in history marked
   * completed; they must never re-enter the local continue-watching
   * store, so callers keep them in a separate synced list.
   */
  function mapWatchHistory(item) {
    const base = mapContinueWatching(item);
    if (!base) return null;
    const watchedAt = Date.parse(item.updatedAt || "");
    return {
      card: base.card,
      progress: base.progress,
      completed: item.completed === true,
      watchedAt: Number.isFinite(watchedAt) ? watchedAt : 0,
    };
  }

  /** History list: newest first, duplicates/malformed dropped, capped. */
  function mapWatchHistoryList(items) {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    const out = [];
    for (const item of items) {
      const entry = mapWatchHistory(item);
      if (!entry || seen.has(entry.card.id)) continue;
      seen.add(entry.card.id);
      out.push(entry);
      if (out.length >= 50) break;
    }
    return out.sort((a, b) => b.watchedAt - a.watchedAt);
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

  /**
   * Quality selector options for a granted playback session: Auto (the
   * adaptive master playlist) plus the session's rendition ladder, lowest
   * bitrate first. Renditions without a label are dropped and duplicate
   * labels collapse, so the selector never offers a quality the session
   * did not grant.
   */
  function qualityOptions(session) {
    const renditions = Array.isArray(session?.renditions) ? session.renditions : [];
    const seen = new Set();
    const options = [{ value: "auto", label: "Auto (adaptive)" }];
    const sorted = [...renditions].sort(
      (a, b) => (Number(a?.bitrateKbps) || 0) - (Number(b?.bitrateKbps) || 0));
    for (const rendition of sorted) {
      const label = String(rendition?.qualityLabel || "").trim();
      if (!label || seen.has(label)) continue;
      seen.add(label);
      const width = Number(rendition.width) || 0;
      const height = Number(rendition.height) || 0;
      options.push({
        value: label,
        label: height ? label + " · " + width + "×" + height : label,
      });
    }
    return options;
  }

  /**
   * Playlist URL for a quality choice. Auto resolves the session master
   * playlist (native adaptive switching); a fixed quality loads that
   * rendition's playlist with the same signed stream token. A quality the
   * session did not grant returns null instead of guessing a URL.
   */
  function playlistUrlFor(apiRoot, session, quality) {
    if (!session) return null;
    if (!quality || quality === "auto") {
      return resolveStreamUrl(apiRoot, session.masterPlaylistUrl);
    }
    const granted = qualityOptions(session).some((o) => o.value === quality);
    const root = String(apiRoot || "").trim().replace(/\/+$/, "");
    if (!granted || !root || !session.videoId || !session.streamToken) return null;
    return root + "/playback/" + encodeURIComponent(session.videoId) +
      "/" + encodeURIComponent(quality) + "/index.m3u8" +
      "?token=" + encodeURIComponent(session.streamToken);
  }

  /** Honest, specific message for each playback denial the API can return. */
  function denialMessage(status, serverMessage) {
    const detail = String(serverMessage || "").trim();
    switch (status) {
      case 401:
        return "Sign in to watch this title.";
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

  /**
   * Denial message for catalogue film/episode playback grants. The server
   * explains 503s precisely (media not configured, rights window, delivery
   * provider unavailable), so its message wins; 403 always means the paid
   * entitlement is missing.
   */
  function grantDenialMessage(status, serverMessage) {
    const detail = String(serverMessage || "").trim();
    if (status === 403) {
      return "This title needs an active PLUS subscription to watch.";
    }
    if (status === 503 && detail) return detail;
    return denialMessage(status, serverMessage);
  }

  /**
   * Builds one playback QoE event payload for POST /api/qoe/events, or null
   * when the event cannot be reported honestly (unknown content, missing
   * measurement). Values are clamped to the server's accepted ranges so a
   * weird clock never turns into a rejected beacon.
   */
  function qoePayload(context, eventType, fields) {
    const contentType = context?.contentType;
    const contentId = String(context?.contentId || "").trim();
    if (!["VIDEO", "EPISODE", "TITLE"].includes(contentType) || !contentId) return null;
    const f = fields || {};
    const payload = { contentType, contentId, eventType };
    const clampMs = (value, min, max) => {
      const n = Number(value);
      if (!Number.isFinite(n)) return null;
      return Math.min(max, Math.max(min, Math.round(n)));
    };
    if (eventType === "STARTUP") {
      payload.startupMs = clampMs(f.startupMs, 0, 120000);
      if (payload.startupMs === null) return null;
    } else if (eventType === "REBUFFER") {
      payload.rebufferMs = clampMs(f.rebufferMs, 1, 600000);
      if (payload.rebufferMs === null) return null;
    } else if (eventType === "ERROR") {
      const code = String(f.errorCode || "").toUpperCase()
        .replace(/[^A-Z0-9_.\-]/g, "_").slice(0, 64);
      if (!code) return null;
      payload.errorCode = code;
    } else if (eventType === "QUALITY_SWITCH") {
      const quality = String(f.quality || "").trim();
      if (!/^[A-Za-z0-9_.\-]{1,32}$/.test(quality)) return null;
      payload.quality = quality;
    } else {
      return null;
    }
    const position = Number(f.positionSeconds);
    if (Number.isFinite(position) && position >= 0) {
      payload.positionSeconds = Math.min(86400, position);
    }
    return payload;
  }


  /**
   * Share-card URL for a creator upload (GET /share/videos/{id} serves
   * the OG/Twitter card). Demo/catalogue titles have no public share
   * page, so they return "" instead of an invented link; the origin
   * must be a clean http(s) origin.
   */
  function shareUrl(origin, card) {
    const base = String(origin || "").trim().replace(/\/+$/, "");
    if (!/^https?:\/\/[^\s/]+$/i.test(base)) return "";
    const uuid = String(card?.serverId || serverUuid(card?.id) || "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)) return "";
    return base + "/share/videos/" + uuid;
  }

  /**
   * Engagement (likes/dislikes/comments on READY+PUBLIC creator videos).
   * Counts are the server's measured numbers only, clamped to sane
   * non-negative integers; myReaction is LIKE/DISLIKE or null.
   */
  function mapEngagementSummary(dto) {
    if (!dto || typeof dto !== "object") return null;
    const count = (v) => {
      const n = Math.floor(Number(v));
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const mine = String(dto.myReaction || "").toUpperCase();
    return {
      likeCount: count(dto.likeCount),
      dislikeCount: count(dto.dislikeCount),
      commentCount: count(dto.commentCount),
      myReaction: mine === "LIKE" || mine === "DISLIKE" ? mine : null,
      canModerate: dto.canModerate === true,
    };
  }

  /** Tapping the active reaction clears it; tapping the other switches. */
  function reactionAction(current, tapped) {
    const tap = String(tapped || "").toUpperCase();
    if (tap !== "LIKE" && tap !== "DISLIKE") return null;
    return String(current || "").toUpperCase() === tap
      ? { method: "DELETE", reaction: null }
      : { method: "PUT", reaction: tap };
  }

  /** CommentDto -> cinema comment. Hidden/malformed rows never render. */
  function mapComment(dto, myAccountId) {
    if (!dto || !/^[0-9a-f-]{36}$/i.test(String(dto.id || ""))) return null;
    if (String(dto.status || "VISIBLE").toUpperCase() !== "VISIBLE") return null;
    const body = String(dto.body || "").trim();
    if (!body) return null;
    const replies = Math.floor(Number(dto.replyCount));
    return {
      id: String(dto.id),
      authorName: String(dto.authorName || "").trim() || "StorySpace viewer",
      body: body.slice(0, 1000),
      createdAt: String(dto.createdAt || ""),
      mine: Boolean(myAccountId) && String(dto.authorId || "") === String(myAccountId),
      parentId: /^[0-9a-f-]{36}$/i.test(String(dto.parentId || ""))
        ? String(dto.parentId) : null,
      replyCount: Number.isFinite(replies) && replies > 0 ? replies : 0,
      pinned: dto.pinned === true && !dto.parentId,
    };
  }

  /** Relative comment age ("just now", "5m", "3h", "2d", then a date). */
  function commentTimeLabel(instant, nowMs) {
    const then = Date.parse(instant || "");
    if (!Number.isFinite(then)) return "";
    const diff = Math.max(0, (Number(nowMs) || Date.now()) - then);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + "m ago";
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + "h ago";
    const days = Math.floor(hours / 24);
    if (days < 30) return days + "d ago";
    return new Date(then).toISOString().slice(0, 10);
  }

  /** Server rule mirrored: 1-1000 chars after trimming, else null. */
  function validateCommentBody(text) {
    const body = String(text || "").trim();
    return body && body.length <= 1000 ? body : null;
  }


  /**
   * RecommendationsDto (GET /api/recommendations) -> home shelves. Each
   * item maps through mapPublicVideo (no invented ratings) and carries
   * the server's explanation reasons, trimmed and capped, as `why` so
   * the UI can say why a title was picked. Empty/malformed shelves and
   * duplicate videos inside one shelf are dropped; shelf order and the
   * honest `personalized` flag (false = cold-start trending/new) are
   * preserved exactly as the server sent them.
   */
  function mapRecommendationShelves(dto) {
    const shelves = [];
    for (const shelf of Array.isArray(dto?.shelves) ? dto.shelves : []) {
      const title = String(shelf?.title || "").trim().slice(0, 60);
      if (!title) continue;
      const seen = new Set();
      const items = [];
      for (const item of Array.isArray(shelf.items) ? shelf.items : []) {
        const card = mapPublicVideo(item?.video);
        if (!card || seen.has(card.id)) continue;
        seen.add(card.id);
        const reasons = (Array.isArray(item.reasons) ? item.reasons : [])
          .map((r) => String(r || "").trim().slice(0, 80)).filter(Boolean)
          .slice(0, 3);
        items.push({ ...card, why: reasons[0] || "", reasons });
        if (items.length >= 20) break;
      }
      if (items.length) {
        shelves.push({
          key: String(shelf.key || title).trim().slice(0, 40),
          title, items,
        });
      }
      if (shelves.length >= 4) break;
    }
    return { personalized: dto?.personalized === true, shelves };
  }

  /**
   * Related list (GET /api/discover/videos/{id}/related) -> More Like
   * This cards. Same honesty rules as recommendation shelves: server
   * order and explanation reasons preserved, the seed video itself,
   * duplicates and malformed rows dropped, no invented ratings.
   */
  function mapRelatedVideos(list, seedServerId) {
    const seen = new Set();
    if (seedServerId) seen.add(SERVER_PREFIX + String(seedServerId));
    const items = [];
    for (const item of Array.isArray(list) ? list : []) {
      const card = mapPublicVideo(item?.video);
      if (!card || seen.has(card.id)) continue;
      seen.add(card.id);
      const reasons = (Array.isArray(item.reasons) ? item.reasons : [])
        .map((r) => String(r || "").trim().slice(0, 80)).filter(Boolean)
        .slice(0, 3);
      items.push({ ...card, why: reasons[0] || "", reasons });
      if (items.length >= 12) break;
    }
    return items;
  }

  /**
   * Creator-video Up Next: first related card (server order kept) that
   * has not already played in this autoplay chain, so two videos that
   * recommend each other never loop forever. Played ids may be bare
   * server uuids or srv: card ids; non-server/malformed rows never win.
   */
  function pickUpNext(items, playedIds) {
    const played = new Set();
    for (const id of playedIds || []) {
      const raw = String(id || "").trim();
      if (!raw) continue;
      played.add(raw);
      played.add(SERVER_PREFIX + raw.replace(/^srv:/, ""));
    }
    for (const item of Array.isArray(items) ? items : []) {
      if (!item || item.server !== true || !item.serverId) continue;
      if (item.id !== SERVER_PREFIX + String(item.serverId)) continue;
      if (played.has(item.id) || played.has(String(item.serverId))) continue;
      return item;
    }
    return null;
  }

  /**
   * PublicChannelDto (GET /api/channels/{handle}) -> channel page header.
   * The handle must look like a server-normalized handle or the page is
   * refused; subscriber count is the server's measured number, clamped;
   * subscribed/ownChannel are true only when the server said so for the
   * presented token (anonymous readers get both false).
   */
  function mapChannelPage(dto) {
    const handle = String(dto?.handle || "").trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(handle)) return null;
    const count = Math.floor(Number(dto.subscriberCount));
    return {
      handle,
      displayName: String(dto.displayName || "").trim().slice(0, 80) ||
        "@" + handle,
      bio: String(dto.bio || "").trim().slice(0, 1000),
      subscriberCount: Number.isFinite(count) && count > 0 ? count : 0,
      subscribed: dto.subscribed === true,
      ownChannel: dto.ownChannel === true,
      // Only this channel's own public avatar path is trusted; anything
      // else (external URLs, other handles) falls back to the initial.
      avatarUrl: dto.avatarUrl === "/api/channels/" + handle + "/avatar"
        ? dto.avatarUrl : null,
      joinedYear: yearOf(dto.createdAt),
    };
  }

  /** "1 subscriber" / "2 subscribers" — measured count, never rounded up. */
  function subscriberLabel(count) {
    const n = Math.floor(Number(count));
    const safe = Number.isFinite(n) && n > 0 ? n : 0;
    return safe + (safe === 1 ? " subscriber" : " subscribers");
  }

  /**
   * ChannelVideoDto list (GET /api/channels/{handle}/videos, READY +
   * PUBLIC only server-side) -> cinema cards carrying the channel so the
   * detail sheet can link back. Server order (newest first) is kept,
   * duplicates/malformed rows drop, no invented ratings.
   */
  function mapChannelVideos(list, channel) {
    const handle = String(channel?.handle || "").trim().toLowerCase();
    const name = String(channel?.displayName || "").trim();
    const seen = new Set();
    const items = [];
    for (const dto of Array.isArray(list) ? list : []) {
      if (!dto || !dto.id || !String(dto.title || "").trim()) continue;
      const id = SERVER_PREFIX + dto.id;
      if (seen.has(id)) continue;
      seen.add(id);
      items.push({
        id,
        serverId: String(dto.id),
        server: true,
        t: String(dto.title).trim(),
        type: "movie",
        y: yearOf(dto.createdAt),
        g: "Creator Upload",
        s: null,
        d: formatDuration(dto.durationSeconds),
        q: String(dto.accessTier || "").toUpperCase() === "PLUS" ? "PLUS" : "FREE",
        img: "",
        src: "",
        desc: String(dto.description || "").trim() ||
          "Uploaded by a StorySpace creator.",
        cast: channelLabel({ channelDisplayName: name, channelHandle: handle }),
        channelHandle: handle,
        channelName: name,
        tags: [],
      });
      if (items.length >= 60) break;
    }
    return items;
  }


  /** PlaylistDto -> picker/section row; watch-later stays flagged so the
   * UI can keep it as My List instead of a second copy. */
  function mapPlaylist(dto) {
    if (!dto || !dto.id || !String(dto.name || "").trim()) return null;
    const count = Math.floor(Number(dto.itemCount));
    return {
      id: String(dto.id),
      name: String(dto.name).trim(),
      description: String(dto.description || "").trim(),
      visibility: String(dto.visibility || "").toUpperCase() === "PUBLIC"
        ? "PUBLIC" : "PRIVATE",
      watchLater: dto.watchLater === true,
      itemCount: Number.isFinite(count) && count > 0 ? count : 0,
    };
  }

  /** Own playlists: server order kept, duplicates/malformed dropped. */
  function mapPlaylists(list) {
    const seen = new Set();
    const out = [];
    for (const dto of Array.isArray(list) ? list : []) {
      const row = mapPlaylist(dto);
      if (!row || seen.has(row.id)) continue;
      seen.add(row.id);
      out.push(row);
      if (out.length >= 100) break;
    }
    return out;
  }

  /** PlaylistDetailDto items -> cards in playlist position order. */
  function mapPlaylistItems(detail) {
    const items = Array.isArray(detail?.items) ? [...detail.items] : [];
    items.sort((a, b) => (Number(a?.position) || 0) - (Number(b?.position) || 0));
    const seen = new Set();
    const out = [];
    for (const item of items) {
      const card = mapWatchLaterItem(item);
      if (!card || seen.has(card.id)) continue;
      seen.add(card.id);
      out.push(card);
    }
    return out;
  }

  function playlistContains(detail, videoId) {
    const wanted = String(videoId || "");
    if (!wanted || !Array.isArray(detail?.items)) return false;
    return detail.items.some(item => String(item?.videoId || "") === wanted);
  }

  /** CategoryCountDto list -> browse chips: valid enum names only,
   * duplicates dropped, measured counts kept as-is (never invented),
   * busiest category first. Zero-count rows stay mapped; the UI hides
   * them so empty categories never look browsable. */
  function mapDiscoveryCategories(list) {
    const seen = new Set();
    const out = [];
    for (const dto of Array.isArray(list) ? list : []) {
      const category = String(dto?.category || "").trim().toUpperCase();
      if (!/^[A-Z][A-Z0-9_]{0,29}$/.test(category) || seen.has(category)) continue;
      const count = Math.floor(Number(dto.videoCount));
      seen.add(category);
      out.push({
        category,
        label: categoryLabel(category),
        count: Number.isFinite(count) && count > 0 ? count : 0,
      });
      if (out.length >= 24) break;
    }
    out.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    return out;
  }

  /** VideoPageDto -> cards + paging facts; duplicate/malformed rows
   * drop, totals are the server's (falling back to the mapped count
   * only when the server sent none). */
  function mapDiscoveryPage(page) {
    const seen = new Set();
    const items = [];
    for (const dto of Array.isArray(page?.items) ? page.items : []) {
      const card = mapPublicVideo(dto);
      if (!card || seen.has(card.id)) continue;
      seen.add(card.id);
      items.push(card);
    }
    const total = Math.floor(Number(page?.totalItems));
    const pages = Math.floor(Number(page?.totalPages));
    const pageNo = Math.floor(Number(page?.page));
    return {
      items,
      page: Number.isFinite(pageNo) && pageNo > 0 ? pageNo : 0,
      totalItems: Number.isFinite(total) && total >= items.length ? total : items.length,
      totalPages: Number.isFinite(pages) && pages > 0 ? pages : (items.length ? 1 : 0),
    };
  }

  return Object.freeze({
    SERVER_PREFIX, CATALOG_PREFIX, isServerId, serverUuid,
    isCatalogId, catalogUuid, categoryLabel, formatDuration,
    hueFor, mapPublicVideo, mapCatalogTitle, groupEpisodes, seasonsLabel,
    episodeLabel, nextEpisode, episodeResume,
    mapEpisodeContinueWatching, mapEpisodeShelf,
    mapWatchLaterItem, mapContinueWatching, mapWatchHistory, mapWatchHistoryList,
    mergeCatalogue, mergeIdLists, resolveStreamUrl, qualityOptions,
    playlistUrlFor, denialMessage, grantDenialMessage, qoePayload, shareUrl,
    mapEngagementSummary, reactionAction, mapComment, commentTimeLabel,
    validateCommentBody, mapRecommendationShelves, mapRelatedVideos,
    mapChannelPage, subscriberLabel, mapChannelVideos, pickUpNext,
    mapPlaylist, mapPlaylists, mapPlaylistItems, playlistContains,
    mapDiscoveryCategories, mapDiscoveryPage,
  });
});
