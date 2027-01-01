# StorySpace honest status

What actually works, what is deliberately switched off, and what needs the
owner's accounts. If this file and the code disagree, the code wins — fix this
file in the same commit (enforced for routes by `web/docs-truth-smoke.js`).

## Working today (tested)

- Accounts: register/login, rotating refresh tokens with reuse revocation,
  logout/logout-all, change password, login/register rate limits, email
  verification + password reset token flows (single-use, hashed, expiring).
- Creator pipeline: video assets, multipart + resumable chunked upload (parts in any
  order, resume ledger, whole-file SHA-256 verified at assembly) with magic-byte verification,
  FFmpeg HLS transcoding (360/720/1080, never upscale) behind a leased DB queue.
- Playback: entitlement-checked sessions (READY + rights window + PLUS tier),
  signed stream tokens, adaptive master playlist + quality selector, resume,
  continue watching for videos and episodes, next-episode autoplay.
- Discovery: channels + subscriptions (incl. authenticated
  "Channels you follow" list with measured counts/latest public upload), category/tag search with explainable
  ranking, recommendation shelves, likes/comments with one-level reply threads + creator-pinned comment/playlists/watch-later,
  comment moderation, creator analytics from measured view events
  (dashboard + per-video audience-retention curve in 10% steps +
  traffic-source breakdown; playback sessions accept an allowlisted
  `?source=` — home/search/browse/channel/related/playlist/notification,
  anything else records UNKNOWN and old views stay UNKNOWN).
- Cinema web UI: cinematic home rails, Movies/TV/Anime catalogues, seasons and
  episodes, My List / Watch History sync, in-app account, share links.
- Operations: request-id correlation, structured request logs, admin request
  metrics + playback QoE dashboard, SEO share pages + sitemap/robots,
  performance/accessibility budgets measured in CI smoke tests.
- Payments in **sandbox only**: signed checkout URL, HMAC webhook, PLUS
  activation/revocation, reconciliation — no real money moves.

## Switched off until the owner connects accounts (fail-closed, honest 503)

| Capability | Switch | Needs |
|---|---|---|
| Object storage + CDN | `STORAGE_PROVIDER=s3` + `STORAGE_S3_*` | Owner's S3/R2 bucket + credentials; provider is implemented and tested, CDN in front of it comes with hosting (roadmap #18) |
| Live payments | `PAYMENT_PROVIDER` | SSLCommerz/Stripe account |
| Email sending | `MAIL_PROVIDER` | Email provider account (verify/reset links return 503 until then) |
| Hosting | Render blueprint in repo | Owner approval + `TOKEN_SECRET`, `STREAM_TOKEN_SECRET`, `PUBLIC_BASE_URL`, database |
| Store releases | `platforms/` | Signing keys + store accounts (roadmap #20) |

## Content

Seed/demo catalogue only: fictional titles, legal public test streams and
public-domain/open-license films. No licensed catalogue, no third-party site's
streams or assets. A real catalogue needs licensed or original content with
rights windows recorded per title.

## Known limits

- HLS playback needs native HLS support in the browser; an MSE player for
  Chrome/Firefox is still on the roadmap.
- Search ranking is in-app; a Postgres full-text index comes when the catalogue
  outgrows it. Metrics/QoE are per-process; Prometheus/OTel come with hosting.
- No trademark clearance or legal review has been done; see
  [../LEGAL-AND-RELEASE.md](../LEGAL-AND-RELEASE.md).
