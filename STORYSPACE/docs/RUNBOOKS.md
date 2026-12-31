# StorySpace runbooks

Short, honest procedures for the system as it exists today. Anything requiring
an external account says so instead of pretending.

## Run / test locally

```bash
cd STORYSPACE/backend
sh ./mvnw -B test          # full backend suite (JDK 17+; wrapper pins Maven 3.9.9)
sh ./mvnw spring-boot:run  # API + web on http://localhost:8080, health: /api/health
node ../web/cinema-smoke.js            # Cinema mapping/UI smoke
node ../web/docs-truth-smoke.js        # docs vs code route check
node ../web/perf-a11y-budget-smoke.js  # payload + contrast budgets
```

## Transcoding worker process

Encoding runs in a separate process from the API so uploads never compete
with playback traffic. The worker is the same jar with the `worker`
profile: no HTTP server, it only polls the DB transcode queue.

```bash
# Dedicated worker (needs FFmpeg on PATH, same DATABASE_URL + storage as web)
SPRING_PROFILES_ACTIVE=worker STORAGE_PROVIDER=s3 sh ./mvnw spring-boot:run
# or the image with FFmpeg baked in (build from the repository root)
docker build -f STORYSPACE/backend/Dockerfile.worker -t storyspace-worker .
```

The worker refuses to start without FFmpeg or configured object storage
(`STORAGE_PROVIDER=local|s3`), naming what is missing. Scale by running
more worker processes — job claiming is optimistic-lock guarded and leases
reclaim dead workers. Conversely, an API-only node sets
`TRANSCODE_WORKER_ENABLED=false` so it queues jobs but never encodes;
leaving it blank keeps the single-process shape (web process encodes when
`TRANSCODE_ENABLED=true`).

First admin: set `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` before
startup. Never commit credentials; deployed environments must set a 32+
character `TOKEN_SECRET`, `STREAM_TOKEN_SECRET`, an exact-origin
`CORS_ALLOWED_ORIGINS` allowlist (no `*`), and `PUBLIC_BASE_URL`.

## Backup / restore

- Production database is PostgreSQL (`DATABASE_URL`/`DATABASE_USER`/
  `DATABASE_PASSWORD`). Take scheduled `pg_dump` backups from the hosting
  provider; this repo does not automate backups yet, so until hosting exists
  there is nothing to back up beyond the local H2 file.
- Restore = provision an empty database, restore the dump, start the app;
  Flyway validates the schema version on boot and refuses to run against a
  newer schema. Never edit an applied migration — add a new `V<n>__*.sql`.
- Uploaded originals/renditions live behind `ObjectStorage` (local disk under
  `STORAGE_LOCAL_ROOT` today). Back that directory up with the database; a
  database restore without the media files leaves READY assets unplayable.

## Content takedown

1. Catalogue title: unpublish it in the admin catalogue
   (`PATCH /api/admin/catalog/{id}/publication`) — public listing, episode
   listing and share pages stop serving it immediately. Revoke its media
   (`POST /api/admin/media/titles/{titleId}/revoke`) to cut signed playback.
2. Creator video: set visibility to PRIVATE / move the rights window into the
   past (`PUT /api/videos/{id}/access` as admin) — discovery, channel pages,
   share pages and new playback sessions stop; already-issued stream tokens
   expire within `STREAM_TOKEN_TTL_MINUTES` (30 by default) and entitlement is
   re-checked on every segment request, so playback stops at once.
3. Comments: hide via the moderation queue (`/api/admin/video-comment-reports`);
   the author is notified.
4. Record what was taken down and why in the moderation audit trail; do not
   hard-delete rows that payments/analytics reference.

## Incident basics

- `GET /api/health` first; then admin `GET /api/admin/metrics/requests`
  (per-route counts, 5xx rate, latency) and `GET /api/admin/qoe/summary`
  (playback startup/rebuffer/error rates). Every response carries
  `X-Request-Id`; structured request logs (`REQUEST_LOG_ENABLED`) log method,
  route template, status and duration — never query strings or tokens.
- A provider returning 503 is usually a fail-closed switch doing its job
  (storage/mail/payments/stream secret unset), not an outage. Check
  [STATUS.md](STATUS.md) before "fixing" it by enabling a sandbox provider —
  sandbox payments must never run for real users.
- Transcode jobs stuck in PROCESSING: leases expire after
  `TRANSCODE_LEASE_SECONDS` and are reclaimed automatically; repeated failures
  land in FAILED with backoff up to `TRANSCODE_MAX_ATTEMPTS`.
- Suspected token leak: rotate `TOKEN_SECRET` (invalidates all access tokens)
  and `STREAM_TOKEN_SECRET` (invalidates stream tokens); users sign in again.
  Per-account: `POST /api/auth/logout-all` or a password reset revokes every
  session family.

## Enabling a real provider (owner accounts required)

Storage/CDN, live payments, email and hosting each need the owner's own
account and credentials supplied through environment variables — never in code
or chat. Until then the corresponding switch stays `none`/disabled and the API
answers an honest 503. When a provider is connected, update
[STATUS.md](STATUS.md) in the same commit that enables it.
