# StorySpace dynamic platform

Java 17 / Spring Boot REST API with H2 local persistence and PostgreSQL production persistence. The production Docker image also bundles STORYSPACE/web, so one HTTPS origin serves the full website/PWA and the authenticated REST API.

## Dynamic website and API deployment

The Render Blueprint at the repository root builds the Docker image from the repository root and bundles the shared web client into Spring Boot public static resources. After the Blueprint is approved and deployed:

- The service root URL serves the dynamic StorySpace website/PWA.
- /api/health verifies the REST API.
- /api/catalog serves the database-backed published catalogue.
- Accounts, preferences, My Universe, playback progress, reviews, follows and notifications use the same PostgreSQL-backed API across supported clients.

The Render URL is the connected website and API origin. GitHub Pages remains a separately hosted option and must be given this API URL through the repository Actions variable STORYSPACE_API_ROOT (ending in /api). The Pages workflow injects the value into the build. Android/iOS/desktop builds use the same variable.

## Build and test (one command)
The Maven wrapper pins Maven 3.9.9 (same version as the Docker build image and CI), so no local Maven install is needed; only a JDK 17+ is required. First run downloads the pinned Maven distribution and verifies its SHA-256.
\`\`\`bash
cd STORYSPACE/backend
./mvnw -B test
\`\`\`
On Windows use \`mvnw.cmd -B test\` instead. If \`./mvnw\` reports permission denied (executable bit lost in transit), run \`sh ./mvnw -B test\` or \`chmod +x mvnw\` once; CI invokes it via \`sh\` for the same reason.

## Run
\`\`\`bash
cd STORYSPACE/backend
./mvnw spring-boot:run
\`\`\`
The API listens at \`http://localhost:8080\`; health check \`GET /api/health\`.

## Admin bootstrap
Set \`BOOTSTRAP_ADMIN_EMAIL\` and \`BOOTSTRAP_ADMIN_PASSWORD\` before startup to create the first admin account. Do not commit credentials. For deployment set a long random \`TOKEN_SECRET\` (32+ characters), \`CORS_ALLOWED_ORIGINS\` as a comma-separated exact origin allowlist (no \`*\`), TLS, and production database. The development defaults allow local web ports and Capacitor origins only; add your deployed web app's origin explicitly.

## Routes
- Auth: \`POST /api/auth/register\`, \`POST /api/auth/login\`
- Account: \`GET /api/profile\`, \`PUT /api/profile/preferences\`
- Catalog: \`GET /api/catalog\`, \`/featured\`, \`/for-you\`, \`/search?q=\`
- Personal library: \`GET /api/library\`, \`PUT/DELETE /api/library/{titleId}\`, progress and rating PATCH; progress accepts \`progressPercent\` plus optional \`currentTime\`/\`duration\` seconds for cross-device resume. Visibility PATCH is opt-in per saved title.
- Social: \`GET /api/social/profiles?q=\`, \`GET /api/social/profiles/{id}\`, \`PUT /api/social/profile\`, follow/unfollow and following routes. Profiles and individual saved titles are private until explicitly shared.
- Reviews: `GET /api/reviews/title/{titleId}`, `POST /api/reviews/title/{titleId}`, helpful toggle, author delete, and `POST /api/reviews/{reviewId}/reports`. Members can report a published review once, with a limit of five reports per rolling 24 hours; reports are private to moderators.
- Notifications: `GET /api/notifications`, `POST /api/notifications/{id}/read`, and `POST /api/notifications/read-all`. The inbox is private to the signed-in account and covers new followers and review/report moderation outcomes.
- Admin dashboard metrics now include the number of registered media assets. Admin CMS: catalogue list/create/edit/archive at `GET/POST /api/admin/catalog`, `PUT /api/admin/catalog/{id}`, and publication control at `PATCH /api/admin/catalog/{id}/publication` (archive is a soft-unpublish). Title-linked media asset and rights metadata at `GET /api/admin/media/assets`, `GET/PUT /api/admin/media/titles/{titleId}`, and `POST /api/admin/media/titles/{titleId}/revoke`. These endpoints are role protected. Review moderation at `GET/PATCH /api/admin/reviews`, report moderation at `GET/PATCH /api/admin/reports`, metrics and read-only moderation history at `GET /api/admin/moderation/events`. Dismissing a report keeps a review published; actioning it rejects the review so it leaves the public feed. Moderator actions are recorded with the moderator, target, status change and timestamp.
- Membership: `GET /api/subscriptions/plans`, `GET /api/subscriptions/me`, `POST /api/subscriptions/activate` (FREE only), and `POST /api/subscriptions/cancel` (PLUS cancellation at period end; verified renewals extend the current paid period).
- Payments: `POST /api/payments/checkout` creates a server-referenced hosted checkout; `POST /api/payments/webhook` accepts signed PAID/FAILED/REFUNDED provider events; `GET /api/payments/history` returns only the authenticated account’s transactions. Duplicate webhook events are idempotent and the transaction row is pessimistically locked. Hosted checkout references expire after 30 minutes and a background sweep marks stale pending attempts EXPIRED; a subsequently verified PAID event can still reconcile that attempt safely. Provider adapters are disabled by default, so checkout and payment activation fail closed until a verified provider is configured.
- Media: authenticated CC0 preview sample; playback checks subscription, title publication, per-title media asset status, verified rights/ingest state, license window and a short-lived provider grant. Creating a replacement upload session immediately clears the previous ingest approval and suspends playback until the provider verifies the replacement manifest. Admin media CMS supports `PUT /api/admin/media/titles/{titleId}`, `POST /api/admin/media/titles/{titleId}/upload-session`, `POST /api/admin/media/titles/{titleId}/verify-ingest`, and `POST /api/admin/media/titles/{titleId}/revoke`. Upload grants and ingest verification come only from `MediaIngestProvider`; the default ingest and delivery adapters are disabled and issue no URLs. See `LICENSED-MEDIA-INTEGRATION.md`.

## Database configuration
H2 file storage remains the zero-setup local default. PostgreSQL is also supported by adding:
- \`DATABASE_URL=jdbc:postgresql://HOST:5432/storyspace\`
- \`DATABASE_DRIVER=org.postgresql.Driver\`
- \`DATABASE_USER\` and \`DATABASE_PASSWORD\`
- \`JPA_DDL_AUTO=validate\` after a reviewed schema migration has been applied
- Optional pool tuning: \`DB_POOL_SIZE\`, \`DB_POOL_MIN_IDLE\`, \`DB_CONNECTION_TIMEOUT_MS\`, and \`DB_VALIDATION_TIMEOUT_MS\`

For local development, leave \`DATABASE_DRIVER\` unset and H2 is selected automatically. H2 console remains disabled. Flyway applies versioned migrations from \`src/main/resources/db/migration\` on startup for H2 and PostgreSQL; Hibernate validates the resulting schema by default. Migration V3 adds private-by-default social profile visibility, per-title public visibility, follows, moderated reviews and helpful votes. Migration V4 adds one-report-per-member review flags and the admin report queue. Migration V5 adds private per-account notifications and unread/read state. Migration V6 adds the append-only moderation event log and a report-rate query index. Migration V13 adds period-end subscription cancellation, V14 links renewals to verified payment timestamps, and V15 adds hosted checkout expiry. Migration V8 adds a private title-linked media asset table with rights, territory, ingest and manifest-object metadata. Review and back up production data before deploying migrations.

## Recommendation ranking
The account recommendation endpoint blends preferred genres, moods and languages with saved-title ratings. Repeated positive/negative genre signals are bounded so a single rating cannot dominate the feed.

## Security and production gaps
Passwords are BCrypt-hashed; private routes use signed bearer tokens; admin endpoints use role checks. Public profile and public review reads expose only fields intended for display. Public sharing is opt-in at both profile and title level. This foundation still needs email verification/recovery, refresh/revocation, rate limits, security review, production persistence, billing integration, licensed media ingest, CDN/DRM, monitoring, privacy policy and deletion controls before launch.

## Account data export

Authenticated members can download a JSON export from `GET /api/profile/export`. The export contains the caller's account profile (excluding credentials), library and playback progress, authored reviews, reports filed and received, helpful votes, social connections, notifications and subscription history. Responses are private and marked `Cache-Control: no-store`.

## Account deletion

Authenticated members can permanently delete their account with `DELETE /api/profile` and a current-password confirmation. The deletion service removes authored reviews, reports filed or received, helpful votes, follows, library entries and subscriptions; account notifications are removed by the account foreign-key cascade. Moderation events are retained with the moderator reference anonymized. The V7 migration makes that reference nullable with `ON DELETE SET NULL`.
## Payment reconciliation queue
Admins can inspect `GET /api/admin/payments/reconciliation` for the oldest 200 pending or expired hosted checkouts. Reading the queue first expires overdue pending rows and returns provider references, amounts, currencies and checkout timestamps with `Cache-Control: no-store`. Use it to compare unsettled references against the payment provider dashboard; it is deliberately read-only. Never grant or revoke paid access from this queue: only a signature-verified provider webhook that matches the merchant reference, provider transaction, amount and currency can settle a transaction.
