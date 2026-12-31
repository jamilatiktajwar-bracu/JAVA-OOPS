# Storyspace product

An independent original streaming/discovery product concept. The working brand is provisional.

## Launch locally
```bash
cd STORYSPACE/backend
sh ./mvnw spring-boot:run
```
Then open `STORYSPACE/web/index.html` in your browser. Backend health: `http://localhost:8080/api/health`.

## Adaptive UX
- Onboarding to choose genres, moods, languages and discovery balance.
- Ranking reacts to selections and recent browsing/saving, with day-based variation.
- Featured story rotates automatically.
- Guest preferences/library are stored in local browser storage.
- Sign-up/login syncs profile preferences and watchlist to the backend.
- Search supports phrase queries plus `genre:`, `mood:`, `language:`, and `type:` filters (for example: `genre:Sci-Fi type:series`). Browse results can be filtered by genre and sorted by recommendation, rating, release year, or title.
- Recent activity is available from the clock/bell control and is stored locally for the guest/device experience.
- Continue Watching now stores playback position locally, resumes the last preview, clears completed previews, and syncs progress for signed-in titles already saved to My Universe. A Restart Preview action clears the resume point. When signing into the same account on another device, the saved library progress can seed the resume position there.
- User data can be exported/imported as a versioned JSON file; exports deliberately exclude authentication tokens.
- Keyboard shortcuts: `/` or `Ctrl/Cmd+K` for search, `H` for Discover, `M` for My Universe, `?` for the shortcut hint, and `Esc` to close overlays.
- The profile menu exposes the browser's native PWA install prompt when available, with Add to Home Screen guidance on browsers such as iOS Safari.
- Offline shell caching is versioned and bounded, leaves unrelated origin caches untouched, and never caches API responses.

## Backend
Java 17 / Spring Boot, H2 locally and PostgreSQL in production. Accounts with rotating refresh tokens and email verification/password reset, catalogue + episodes, creator channels, video upload with an FFmpeg HLS transcoding pipeline, entitlement-checked signed playback, discovery/recommendations, engagement and creator analytics, sandbox payments, and admin observability. External providers (object storage/CDN, live payments, email, hosting) stay fail-closed until the owner's accounts are connected. See `backend/README.md`.

## Docs
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system shape, packages, fail-closed provider rule
- [docs/API.md](docs/API.md) — every route, generated from the controllers and checked by `web/docs-truth-smoke.js`
- [docs/STATUS.md](docs/STATUS.md) — honest status: what works, what is switched off, what needs owner accounts
- [docs/RUNBOOKS.md](docs/RUNBOOKS.md) — run/test, backup/restore, takedown, incident basics

## Admin bootstrap
Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` before starting. Use a non-default 32+ character `TOKEN_SECRET` for any deployed environment. Restrict allowed CORS origins.

## Legal/release status
No trademark clearance or patentability/freedom-to-operate determination has been made. Sample titles are fictional and demo streams are legal test streams / public-domain or open-license titles only. The streaming pipeline exists (upload → transcode → signed HLS playback) and payments run in sandbox mode; a licensed catalog, live payment/storage/email providers, hosting, and legal documents still need the owner's accounts and review — see [docs/STATUS.md](docs/STATUS.md) and [LEGAL-AND-RELEASE.md](LEGAL-AND-RELEASE.md).


## Multi-platform starter (November 2026)
- Installable PWA manifest and cached offline shell are in `web/`.
- Living-room focus navigation is available by launching the web app with `?tv=1` (example `http://localhost:5173/?tv=1`).
- Desktop Electron, Capacitor mobile, tvOS SwiftUI, and Android TV integration scaffolds live in `platforms/`.
- Platform build, signing, device testing, licensed streaming, and store approvals remain platform-specific. See [platform guide](platforms/README.md).

- Player keyboard shortcuts: `←/→` seek 5 seconds, `Shift+←/→` seek 10 seconds, `J/L` seek 10 seconds, `R` restarts at the beginning of the current seekable window (VOD or live DVR), `T` toggles theater mode, and `?` opens the player shortcut guide. Successful seek actions announce the destination in player feedback.

- Player caption selection filters out metadata, chapter and audio-description text tracks, while retaining the source track indexes so saved language preferences remain stable.

- Saved regional audio-language preferences continue to resolve against indexed audio tracks independently of caption-track filtering.

- Player caption and audio settings announce the available track counts and the currently selected track through a polite status message.

- Native/browser caption and audio track changes synchronize the visible player selectors, saved language preferences, and accessible status feedback.
