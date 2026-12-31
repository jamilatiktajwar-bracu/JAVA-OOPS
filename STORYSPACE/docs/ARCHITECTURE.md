# StorySpace architecture

One Spring Boot service serves the REST API and (in the production Docker image) the
static web/PWA client from the same origin. PostgreSQL in production, H2 locally,
Flyway migrations (V1–V27 at the time of writing) own the schema.

```
Creator upload ─► POST /api/videos/{id}/upload or resumable upload-sessions (magic-byte verified, SHA-256)
                       │ original file
                       ▼
                 ObjectStorage ── local disk, or S3/R2/MinIO (SigV4, JDK-only) when configured
                       │
                       ▼
                 Transcode queue (DB-backed, leased claims, backoff retry)
                 FFmpeg worker: HLS ladder 360/720/1080 (never upscale) + thumbnail
                       │
                       ▼
Viewer ─► Catalog / Discover / Recommendations ─► POST /api/playback/{id}/session
                       │                              entitlement: READY + rights
                       │                              window + PLUS subscription
                       ▼                              │
                 Continue watching / progress ◄── signed stream token (30 min)
                                                      master/rendition playlists
                                                      + segments, re-checked
                                                      on every request
```

## Packages (`backend/src/main/java/io/storyspace`)

| Package | Responsibility |
|---|---|
| `api` | REST controllers (thin; see [API.md](API.md)) |
| `accounts`, `security` | Registration/login, HMAC access tokens, rotating refresh families, rate limits, email verification + password reset tokens |
| `catalog`, `library` | Admin catalogue titles/episodes, personal library, progress, ratings |
| `video`, `storage`, `transcode` | Creator video assets, upload/ingest, object-storage abstraction, FFmpeg HLS pipeline |
| `playback` | Entitlement, signed stream tokens, HLS playlist/segment serving, progress + continue watching |
| `channels`, `discovery`, `recommendations`, `engagement`, `analytics` | Creator channels/subscriptions, search/ranking, explainable shelves, likes/comments/playlists/moderation, measured views/watch time |
| `payments`, `subscriptions` | Hosted checkout + signed webhook + reconciliation; PLUS entitlement |
| `mail` | Fail-closed mail provider for verify/reset links |
| `media` | Licensed catalogue media assets, rights windows, signed playback grants |
| `share` | Public OG/Twitter/JSON-LD share pages, sitemap, robots |
| `observability` | Request-id correlation, structured request logs, per-route metrics, playback QoE ingest/summary |
| `social`, `reviews`, `notifications`, `service`, `config` | Profiles/follows, reviews + moderation, notifications, shared services, configuration |

## Fail-closed provider rule

Every external integration sits behind a provider interface that is **disabled by
default** and refuses to fake success: unknown provider names fail startup, and a
disabled provider answers an honest `503`. Today that covers object storage
(`STORAGE_PROVIDER=none`; `local` for dev; `s3` for an S3-compatible bucket —
AWS S3, Cloudflare R2 or MinIO via JDK-only SigV4, presigned GET URLs ready
for a CDN origin, incomplete `STORAGE_S3_*` config fails startup),
transcoding (`TRANSCODE_ENABLED=false`),
payments (`PAYMENT_PROVIDER=none`; `sandbox` for signed test checkout only), mail
(`MAIL_PROVIDER=none`), and stream signing (`STREAM_TOKEN_SECRET` unset → no
playback sessions). A real bucket + CDN, a live payment provider, an email provider
and hosting each need the owner's own account before they can be switched on;
see [STATUS.md](STATUS.md) for exactly what is and is not live.

## Clients

- `web/` — vanilla-JS PWA: main app (`index.html`), Cinema streaming UI
  (`cinema.html`), account recovery pages (`verify-email.html`,
  `reset-password.html`), service-worker offline shell (API responses are never
  cached; token URLs are never cached). Demo content is legal test streams and
  public-domain/open-license titles only.
- `platforms/` — Capacitor Android/iOS, Electron, Android TV and tvOS scaffolds;
  debug/unsigned builds only until signing keys exist (roadmap #20).
