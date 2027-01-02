/* Creator chunked-upload UI (roadmap #7 follow-up): create a video, then
   upload its original in fixed-size parts through the resumable session
   API. The session pointer (video + session + file fingerprint) is kept
   in localStorage so closing the tab or losing the connection resumes by
   re-selecting the same file — only parts the server lacks are re-sent.
   Storage stays fail-closed server-side: an unconfigured provider answers
   an honest 503, shown as-is. Server strings render via textContent. */
(() => {
  "use strict";

  const MIN_CHUNK = 262144;          // server floor (app.uploads.min-chunk-bytes)
  const MAX_CHUNK = 16777216;        // server ceiling (16 MB)
  const DEFAULT_CHUNK = 4 * 1024 * 1024;
  const ACCEPTED = {
    "video/mp4": "mp4", "video/webm": "webm",
    "video/quicktime": "mov", "video/x-matroska": "mkv"
  };
  const EXT_TYPES = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", mkv: "video/x-matroska" };
  const STORAGE_KEY = "storyspace.creatorUpload";

  /* Browsers often report "" or a generic type for .mkv/.mov; fall back to
     the extension, but only within the server's accepted container set. */
  const contentTypeFor = file => {
    if (!file) return null;
    const declared = String(file.type || "").trim().toLowerCase();
    if (ACCEPTED[declared]) return declared;
    const ext = String(file.name || "").split(".").pop().toLowerCase();
    return EXT_TYPES[ext] || null;
  };
  const clampChunk = bytes => {
    const n = Math.floor(Number(bytes));
    if (!Number.isFinite(n) || n <= 0) return DEFAULT_CHUNK;
    return Math.min(MAX_CHUNK, Math.max(MIN_CHUNK, n));
  };
  const partCount = (totalBytes, chunkBytes) =>
    totalBytes > 0 ? Math.ceil(totalBytes / clampChunk(chunkBytes)) : 0;
  /* 1-based part numbers the server has not confirmed yet. */
  const missingParts = (totalParts, receivedParts) => {
    const have = new Set((Array.isArray(receivedParts) ? receivedParts : [])
      .map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= totalParts));
    const missing = [];
    for (let part = 1; part <= totalParts; part++) if (!have.has(part)) missing.push(part);
    return missing;
  };
  const partRange = (part, totalBytes, chunkBytes) => {
    const chunk = clampChunk(chunkBytes);
    const start = (part - 1) * chunk;
    return { start, end: Math.min(totalBytes, start + chunk) };
  };
  const progressPercent = (receivedBytes, totalBytes) =>
    totalBytes > 0 ? Math.min(100, Math.max(0, (receivedBytes * 100) / totalBytes)) : 0;
  const formatBytes = bytes => {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return "—";
    if (n < 1024) return n + " B";
    const units = ["KB", "MB", "GB", "TB"];
    let value = n / 1024, unit = 0;
    while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
    return value.toFixed(value >= 100 ? 0 : 1) + " " + units[unit];
  };
  /* A saved session may only resume with the exact same file identity. */
  const matchesSaved = (saved, file) => Boolean(saved && file &&
    saved.fileName === file.name && Number(saved.totalBytes) === file.size &&
    saved.contentType === contentTypeFor(file) && saved.videoId && saved.sessionId);
  const errorMessage = (status, data) => {
    const server = data && typeof data === "object" ? (data.error || data.message) : null;
    if (server) return String(server);
    if (status === 401) return "Your session expired. Sign in again, then resume the upload.";
    if (status === 413) return "This video is larger than the server upload limit.";
    if (status === 415) return "Only MP4, WebM, MOV and MKV videos are accepted.";
    if (status === 503) return "Upload storage is not connected yet, so parts cannot be stored. Your session is saved — resume once storage is configured.";
    return "Upload request failed (" + status + ").";
  };

  /* Caption language tags mirror the server rule (en, bn, pt-br). */
  const validCaptionLanguage = raw => {
    const language = String(raw || "").trim().toLowerCase();
    return /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(language) && language.length <= 16
      ? language : null;
  };

  /* Edit & publish mirrors the server contract: 12 fixed categories, tags
     normalized to 2-30 chars of [a-z0-9-] (max 10, deduplicated), title
     1-160, description up to 2500. Invalid input returns null so the UI
     can refuse before any request instead of guessing. */
  const CATEGORIES = ["GENERAL", "MUSIC", "GAMING", "EDUCATION", "NEWS", "SPORTS",
    "FILM", "TECH", "COMEDY", "KIDS", "TRAVEL", "FOOD"];
  const parseTagsInput = raw => {
    const tags = [];
    for (const piece of String(raw || "").split(",")) {
      const tag = piece.trim().toLowerCase().replace(/ /g, "-");
      if (!tag) continue;
      if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(tag)) return null;
      if (!tags.includes(tag)) tags.push(tag);
    }
    return tags.length > 10 ? null : tags;
  };
  /* Two payloads, in save order: metadata first, then access (visibility +
     FREE/PLUS tier). The rights window the server already holds is sent
     back unchanged — editing a title must never widen or drop it. */
  const buildEditPayloads = (video, fields) => {
    const title = String(fields?.title || "").trim();
    const description = String(fields?.description || "").trim();
    const category = String(fields?.category || "").trim().toUpperCase();
    const visibility = String(fields?.visibility || "").trim().toUpperCase();
    const accessTier = String(fields?.accessTier || "").trim().toUpperCase();
    const tags = parseTagsInput(fields?.tags);
    if (!title || title.length > 160 || description.length > 2500 ||
        !CATEGORIES.includes(category) || tags === null ||
        !["PRIVATE", "PUBLIC"].includes(visibility) ||
        !["FREE", "PLUS"].includes(accessTier)) return null;
    return {
      metadata: { title, description: description || null, category, tags },
      access: { accessTier, visibility,
        rightsStart: video?.rightsStart || null, rightsEnd: video?.rightsEnd || null }
    };
  };
  /* Honest saved-note: PUBLIC only lists once the video is READY. */
  const editSavedMessage = (title, visibility, status) => {
    const name = "“" + (title || "Untitled") + "”";
    if (visibility !== "PUBLIC") return "Saved " + name + " — it stays private.";
    return status === "READY"
      ? "Saved " + name + " — it is now public."
      : "Saved " + name + " — public visibility is set; it will list publicly once transcoding finishes.";
  };


  /* Custom thumbnail mirrors the server contract: PNG/JPEG/WebP, 2 MB cap.
     Returns an error message, or null when the file may be sent (the
     server still magic-byte checks the contents). */
  const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;
  const thumbnailFileError = file => {
    if (!file) return "Choose a thumbnail image first.";
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      return "Thumbnail must be a PNG, JPEG or WebP image.";
    }
    if (file.size > MAX_THUMBNAIL_BYTES) return "Thumbnail is larger than the 2 MB limit.";
    return null;
  };

  const api = { MIN_CHUNK, MAX_CHUNK, DEFAULT_CHUNK, contentTypeFor, clampChunk,
    partCount, missingParts, partRange, progressPercent, formatBytes, matchesSaved, errorMessage,
    validCaptionLanguage, CATEGORIES, parseTagsInput, buildEditPayloads, editSavedMessage,
    MAX_THUMBNAIL_BYTES, thumbnailFileError };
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
  const apiRoot = () => window.StoryspaceBackendBridge?.root?.() || null;
  const loadSaved = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); } catch { return null; }
  };
  const savePointer = pointer => {
    try {
      if (pointer) localStorage.setItem(STORAGE_KEY, JSON.stringify(pointer));
      else localStorage.removeItem(STORAGE_KEY);
    } catch { /* private mode: resume just will not survive a reload */ }
  };

  let uploading = false;
  let pauseRequested = false;

  async function request(path, options = {}) {
    const root = apiRoot();
    if (!root) throw new Error(window.StoryspaceBackendBridge?.message?.() ||
      "The StorySpace API is not configured for this website.");
    const headers = { ...(options.headers || {}) };
    if (token()) headers.Authorization = "Bearer " + token();
    if (options.json !== undefined) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetch(root + path, {
        method: options.method || "GET",
        headers,
        body: options.json !== undefined ? JSON.stringify(options.json)
          : options.form !== undefined ? options.form : undefined
      });
    } catch {
      throw new Error("Unable to reach the StorySpace API. Check your connection — the upload can resume from the saved session.");
    }
    const raw = await response.text().catch(() => "");
    let data = null;
    if (raw) { try { data = JSON.parse(raw); } catch { data = raw; } }
    if (!response.ok) {
      const error = new Error(errorMessage(response.status, data));
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function setStatus(text) { const node = $("creatorUploadStatus"); if (node) node.textContent = text; }
  function setProgress(receivedBytes, totalBytes, label) {
    const wrap = $("creatorUploadProgress"), fill = $("creatorUploadProgressFill"),
      text = $("creatorUploadProgressText");
    if (!wrap || !fill || !text) return;
    wrap.hidden = false;
    const percent = progressPercent(receivedBytes, totalBytes);
    fill.style.width = percent.toFixed(1) + "%";
    wrap.setAttribute("aria-valuenow", String(Math.round(percent)));
    text.textContent = label || (formatBytes(receivedBytes) + " of " + formatBytes(totalBytes) +
      " · " + percent.toFixed(1) + "% confirmed by the server");
  }
  function setBusy(busy) {
    uploading = busy;
    for (const id of ["creatorUploadStart", "creatorUploadFile", "creatorUploadTitle",
      "creatorUploadCategory", "creatorUploadVisibility", "creatorUploadDescription"]) {
      const node = $(id); if (node) node.disabled = busy;
    }
    const pause = $("creatorUploadPause"); if (pause) pause.hidden = !busy;
    const abort = $("creatorUploadAbort"); if (abort) abort.disabled = busy;
  }

  async function refreshMine() {
    const list = $("creatorUploadMine");
    if (!list) return;
    list.replaceChildren();
    if (!token()) {
      list.append(el("p", "Sign in to upload a video and see your library here.", "creator-upload-muted"));
      return;
    }
    try {
      const videos = await request("/videos/mine");
      if (!Array.isArray(videos) || !videos.length) {
        list.append(el("p", "No videos yet. Your first upload will appear here.", "creator-upload-muted"));
        return;
      }
      videos.slice(0, 20).forEach(video => {
        const row = el("div", undefined, "creator-upload-row");
        const main = el("div");
        main.append(el("strong", video.title || "Untitled"));
        main.append(el("small",
          [video.status, video.visibility, video.category, video.accessTier,
            video.sizeBytes ? formatBytes(video.sizeBytes) : null,
            video.playable ? "playable" : null,
            video.hasThumbnail ? (video.thumbnailCustom ? "custom thumbnail" : "thumbnail") : null
          ].filter(Boolean).join(" · ")));
        row.append(main);
        const editButton = el("button", "Edit", "secondary-button");
        editButton.type = "button";
        editButton.setAttribute("aria-label",
          "Edit “" + (video.title || "Untitled") + "” details and visibility");
        editButton.setAttribute("aria-expanded", "false");
        editButton.addEventListener("click", () => toggleEditForm(video, row, editButton));
        row.append(editButton);
        const deleteButton = el("button", "Delete", "secondary-button");
        deleteButton.type = "button";
        deleteButton.setAttribute("aria-label",
          "Delete “" + (video.title || "Untitled") + "” permanently");
        deleteButton.addEventListener("click", async () => {
          const title = video.title || "Untitled";
          if (!window.confirm("Delete “" + title + "” permanently? " +
              "Its comments, likes and watch history go too. This cannot be undone.")) return;
          deleteButton.disabled = true;
          try {
            await request("/videos/" + encodeURIComponent(video.id), { method: "DELETE" });
            setStatus("Deleted “" + title + "”.");
            refreshMine();
          } catch (error) {
            setStatus(error.message);
            deleteButton.disabled = false;
          }
        });
        row.append(deleteButton);
        const captionButton = el("button", "Add captions (.vtt)", "secondary-button");
        captionButton.type = "button";
        captionButton.addEventListener("click", () => addCaptions(video, captionButton));
        row.append(captionButton);
        const thumbButton = el("button",
          video.hasThumbnail ? "Change thumbnail" : "Set thumbnail", "secondary-button");
        thumbButton.type = "button";
        thumbButton.setAttribute("aria-label",
          "Upload a custom thumbnail for \u201C" + (video.title || "Untitled") + "\u201D");
        thumbButton.addEventListener("click", () => setThumbnail(video, thumbButton));
        row.append(thumbButton);
        if (video.hasThumbnail) {
          const removeThumb = el("button", "Remove thumbnail", "secondary-button");
          removeThumb.type = "button";
          removeThumb.addEventListener("click", async () => {
            removeThumb.disabled = true;
            try {
              await request("/videos/" + encodeURIComponent(video.id) + "/thumbnail",
                { method: "DELETE" });
              setStatus("Thumbnail removed for \u201C" + (video.title || "Untitled") + "\u201D.");
              refreshMine();
            } catch (error) {
              setStatus(error.message);
              removeThumb.disabled = false;
            }
          });
          row.append(removeThumb);
        }
        if (video.status === "UPLOADED" || video.status === "FAILED") {
          const button = el("button", "Queue transcoding", "secondary-button");
          button.type = "button";
          button.addEventListener("click", async () => {
            button.disabled = true;
            try {
              await request("/videos/" + encodeURIComponent(video.id) + "/transcode", { method: "POST" });
              setStatus("Transcoding queued for “" + (video.title || "Untitled") + "”.");
              refreshMine();
            } catch (error) {
              setStatus(error.message);
              button.disabled = false;
            }
          });
          row.append(button);
        }
        list.append(row);
      });
    } catch (error) {
      list.append(el("p", error.message, "creator-upload-muted"));
    }
  }

  /* Inline edit & publish form under a library row. Save writes metadata
     first, then visibility/access tier; if the second write fails the
     status says exactly that instead of claiming everything saved. */
  function toggleEditForm(video, row, editButton) {
    const existing = row.nextElementSibling;
    if (existing && existing.classList.contains("creator-upload-edit-form")) {
      existing.remove();
      editButton.setAttribute("aria-expanded", "false");
      return;
    }
    const form = el("div", undefined, "creator-upload-edit-form");
    const field = (labelText, control) => {
      const label = el("label", labelText);
      label.append(control);
      form.append(label);
      return control;
    };
    const titleInput = field("Title", el("input"));
    titleInput.maxLength = 160;
    titleInput.value = video.title || "";
    const descriptionInput = field("Description", el("textarea"));
    descriptionInput.maxLength = 2500;
    descriptionInput.value = video.description || "";
    const categorySelect = field("Category", el("select"));
    for (const category of CATEGORIES) {
      const option = el("option", category);
      option.value = category;
      categorySelect.append(option);
    }
    categorySelect.value = CATEGORIES.includes(video.category) ? video.category : "GENERAL";
    const tagsInput = field("Tags (comma-separated, up to 10)", el("input"));
    tagsInput.maxLength = 320;
    tagsInput.value = Array.isArray(video.tags) ? video.tags.join(", ") : "";
    const visibilitySelect = field("Visibility", el("select"));
    for (const [value, label] of [["PRIVATE", "Private"], ["PUBLIC", "Public"]]) {
      const option = el("option", label);
      option.value = value;
      visibilitySelect.append(option);
    }
    visibilitySelect.value = video.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE";
    const tierSelect = field("Access", el("select"));
    for (const [value, label] of [["FREE", "Free for everyone"], ["PLUS", "PLUS members"]]) {
      const option = el("option", label);
      option.value = value;
      tierSelect.append(option);
    }
    tierSelect.value = video.accessTier === "FREE" ? "FREE" : "PLUS";
    const actions = el("div", undefined, "creator-upload-actions");
    const saveButton = el("button", "Save changes", "primary-button");
    saveButton.type = "button";
    const cancelButton = el("button", "Cancel", "secondary-button");
    cancelButton.type = "button";
    cancelButton.addEventListener("click", () => {
      form.remove();
      editButton.setAttribute("aria-expanded", "false");
      editButton.focus();
    });
    saveButton.addEventListener("click", async () => {
      const payloads = buildEditPayloads(video, {
        title: titleInput.value, description: descriptionInput.value,
        category: categorySelect.value, tags: tagsInput.value,
        visibility: visibilitySelect.value, accessTier: tierSelect.value
      });
      if (!payloads) {
        setStatus("Check the edit: a title is required, and tags must be up to 10 tags of 2–30 letters, digits or hyphens.");
        return;
      }
      saveButton.disabled = true;
      cancelButton.disabled = true;
      try {
        await request("/videos/" + encodeURIComponent(video.id) + "/metadata",
          { method: "PUT", json: payloads.metadata });
      } catch (error) {
        setStatus(error.message);
        saveButton.disabled = false;
        cancelButton.disabled = false;
        return;
      }
      try {
        await request("/videos/" + encodeURIComponent(video.id) + "/access",
          { method: "PUT", json: payloads.access });
      } catch (error) {
        setStatus("Details saved, but visibility/access could not be updated: " + error.message);
        saveButton.disabled = false;
        cancelButton.disabled = false;
        refreshMine();
        return;
      }
      setStatus(editSavedMessage(payloads.metadata.title,
        payloads.access.visibility, video.status));
      refreshMine();
    });
    actions.append(saveButton, cancelButton);
    form.append(actions);
    row.after(form);
    editButton.setAttribute("aria-expanded", "true");
    titleInput.focus();
  }


  /* Upload a custom thumbnail for a library video; the server magic-byte
     checks it and answers honestly (503 while storage is unconnected). */
  function setThumbnail(video, button) {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/png,image/jpeg,image/webp";
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      const problem = thumbnailFileError(file);
      if (problem) { setStatus(problem); return; }
      button.disabled = true;
      try {
        const form = new FormData();
        form.append("file", file);
        await request("/videos/" + encodeURIComponent(video.id) + "/thumbnail",
          { method: "PUT", form });
        setStatus("Thumbnail saved for \u201C" + (video.title || "Untitled")
          + "\u201D. It shows on the video card once the video is public.");
        refreshMine();
      } catch (error) {
        setStatus(error.message);
        button.disabled = false;
      }
    });
    picker.click();
  }

  /* Upload one WebVTT caption track for a library video. The language
     is asked first so the file picker opens with a clear purpose; the
     server re-validates format/size and answers honestly (503 while
     storage is unconnected). */
  function addCaptions(video, button) {
    const language = validCaptionLanguage(
      window.prompt("Caption language code (e.g. en, bn, pt-br):", "en"));
    if (!language) { setStatus("Enter a language code like en or bn."); return; }
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".vtt,text/vtt";
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      if (!/\.vtt$/i.test(file.name)) {
        setStatus("Captions must be a WebVTT (.vtt) file."); return;
      }
      if (file.size > 512 * 1024) {
        setStatus("Caption file is larger than the 512 KB limit."); return;
      }
      button.disabled = true;
      try {
        const form = new FormData();
        form.append("file", file);
        const saved = await request("/videos/" + encodeURIComponent(video.id)
          + "/captions/" + encodeURIComponent(language),
          { method: "PUT", form });
        setStatus("Captions (" + (saved.label || language) + ") saved for \u201C"
          + (video.title || "Untitled") + "\u201D.");
      } catch (error) {
        setStatus(error.message);
      } finally {
        button.disabled = false;
      }
    });
    picker.click();
  }

  function showSavedHint() {
    const saved = loadSaved(), hint = $("creatorUploadResumeHint");
    if (!hint) return;
    if (saved && saved.sessionId) {
      hint.hidden = false;
      hint.textContent = "Unfinished upload saved: “" + saved.fileName + "” (" +
        formatBytes(saved.totalBytes) + "). Select the same file and press Resume — " +
        "parts the server already holds are skipped. Sessions expire after 24 hours.";
      const start = $("creatorUploadStart");
      if (start && !uploading) start.textContent = "Resume upload";
    } else {
      hint.hidden = true;
      const start = $("creatorUploadStart");
      if (start && !uploading) start.textContent = "Upload video";
    }
  }

  async function startUpload() {
    if (uploading) return;
    const file = $("creatorUploadFile")?.files?.[0];
    if (!token()) { setStatus("Sign in first — uploads belong to your account."); return; }
    if (!file) { setStatus("Choose a video file first."); return; }
    const contentType = contentTypeFor(file);
    if (!contentType) { setStatus("Only MP4, WebM, MOV and MKV videos are accepted."); return; }
    if (!file.size) { setStatus("That file is empty."); return; }

    pauseRequested = false;
    setBusy(true);
    try {
      let saved = loadSaved();
      let videoId, session;
      if (matchesSaved(saved, file)) {
        videoId = saved.videoId;
        session = await request("/videos/" + encodeURIComponent(videoId) +
          "/upload-sessions/" + encodeURIComponent(saved.sessionId));
        if (session.status !== "ACTIVE") {
          savePointer(null);
          throw new Error("The saved upload session is " + String(session.status).toLowerCase() +
            ". Press Upload again to start a fresh session.");
        }
        setStatus("Resuming — the server already holds " +
          (session.receivedParts?.length || 0) + " of " + session.totalParts + " parts.");
      } else {
        const title = ($("creatorUploadTitle")?.value || "").trim() ||
          file.name.replace(/\.[^.]+$/, "");
        const tags = ($("creatorUploadTags")?.value || "").split(",")
          .map(tag => tag.trim()).filter(Boolean).slice(0, 10);
        const video = await request("/videos", { method: "POST", json: {
          title: title.slice(0, 160),
          description: ($("creatorUploadDescription")?.value || "").trim().slice(0, 2500) || null,
          visibility: $("creatorUploadVisibility")?.value || "PRIVATE",
          category: $("creatorUploadCategory")?.value || "GENERAL",
          tags
        } });
        videoId = video.id;
        session = await request("/videos/" + encodeURIComponent(videoId) + "/upload-sessions", {
          method: "POST",
          json: { contentType, totalBytes: file.size, chunkBytes: DEFAULT_CHUNK }
        });
        saved = { videoId, sessionId: session.id, fileName: file.name,
          totalBytes: file.size, contentType, chunkBytes: session.chunkBytes };
        savePointer(saved);
      }

      const chunkBytes = clampChunk(session.chunkBytes);
      setProgress(session.receivedBytes || 0, session.totalBytes);
      for (const part of missingParts(session.totalParts, session.receivedParts)) {
        if (pauseRequested) {
          setStatus("Paused. The session is saved — resume any time within 24 hours.");
          return;
        }
        const { start, end } = partRange(part, file.size, chunkBytes);
        const form = new FormData();
        form.append("file", file.slice(start, end, contentType), "part-" + part);
        session = await request("/videos/" + encodeURIComponent(videoId) +
          "/upload-sessions/" + encodeURIComponent(session.id) + "/parts/" + part,
          { method: "PUT", form });
        setProgress(session.receivedBytes || 0, session.totalBytes,
          "Part " + part + " of " + session.totalParts + " confirmed · " +
          formatBytes(session.receivedBytes || 0) + " of " + formatBytes(session.totalBytes));
      }

      const video = await request("/videos/" + encodeURIComponent(videoId) +
        "/upload-sessions/" + encodeURIComponent(session.id) + "/complete", { method: "POST" });
      savePointer(null);
      setProgress(file.size, file.size, "Upload complete and verified by the server.");
      setStatus("“" + (video.title || "Video") + "” uploaded (" + formatBytes(video.sizeBytes || file.size) +
        "). Queue transcoding from your library below to make it playable.");
      refreshMine();
    } catch (error) {
      setStatus(error.message || "Upload failed. The session is saved so you can resume.");
    } finally {
      setBusy(false);
      showSavedHint();
    }
  }

  async function abortSaved() {
    const saved = loadSaved();
    if (!saved?.sessionId) { setStatus("No saved upload session to discard."); return; }
    try {
      await request("/videos/" + encodeURIComponent(saved.videoId) +
        "/upload-sessions/" + encodeURIComponent(saved.sessionId), { method: "DELETE" });
      savePointer(null);
      setStatus("Saved upload session discarded; its parts were deleted on the server.");
    } catch (error) {
      if (error.status === 404) { savePointer(null); setStatus("Saved session no longer exists on the server; cleared locally."); }
      else setStatus(error.message);
    } finally {
      showSavedHint();
    }
  }

  function open() {
    const backdrop = $("creatorUploadBackdrop");
    if (!backdrop) return;
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    showSavedHint();
    refreshMine();
    $("creatorUploadTitle")?.focus();
  }
  function close() {
    const backdrop = $("creatorUploadBackdrop");
    if (!backdrop) return;
    backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  $("creatorUploadAction")?.addEventListener("click", () => {
    document.getElementById("profileMenu")?.setAttribute("hidden", "");
    open();
  });
  $("creatorUploadClose")?.addEventListener("click", close);
  $("creatorUploadBackdrop")?.addEventListener("click", event => {
    if (event.target === $("creatorUploadBackdrop") && !uploading) close();
  });
  $("creatorUploadStart")?.addEventListener("click", startUpload);
  $("creatorUploadPause")?.addEventListener("click", () => { pauseRequested = true; });
  $("creatorUploadAbort")?.addEventListener("click", abortSaved);
  $("creatorUploadRefresh")?.addEventListener("click", refreshMine);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("creatorUploadBackdrop")?.hidden && !uploading) close();
  });
  window.StoryspaceCreatorUpload = { open, close, refreshMine, ...api };
})();
