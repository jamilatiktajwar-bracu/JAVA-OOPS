# StorySpace API reference

Generated from the Spring controller annotations in `backend/src/main/java` and kept honest by `web/docs-truth-smoke.js`, which fails if a route exists in code but not in this file. Regenerate the table whenever a controller changes; do not hand-edit rows.

Auth: `Authorization: Bearer <access token>` unless a route is listed as public below. Access tokens are HMAC-SHA256, 72h by default (`TOKEN_TTL_HOURS`); refresh tokens rotate and reuse revokes the family. Errors use standard HTTP status codes: 401 unauthenticated/bad credentials, 403 forbidden or entitlement denied, 404 not found (also used to hide other users' private resources), 409 conflict/processing, 429 rate limited (with `Retry-After`), 503 provider not configured (fail-closed integrations).

Public (no token): `GET /api/health`, `/api/auth/**` (register/login/refresh/verify/reset; the other auth routes check the token in-controller), `GET /api/catalog/**`, `GET /api/titles/{titleId}/episodes`, `GET /api/discover/**`, `GET /api/channels/{handle}`, its videos and its avatar image, `GET /api/reviews/title/{titleId}`, `GET /api/social/profiles*`, `GET /api/videos/{videoId}/engagement|comments` and comment replies, `GET /api/videos/{videoId}/captions` and its language tracks (READY+PUBLIC+in-rights only; private titles' captions need the owner token), `GET /api/playlists/{id}` (public playlists only; private ones 404), `GET /api/subscriptions/plans`, share/sitemap/robots pages, static web assets, `POST /api/payments/webhook` (the provider signature is the authentication) and the HLS manifest/segment GETs under `/api/playback/` (the short-lived signed stream token is the authentication, entitlement re-checked per request). Everything else needs a token; `/api/admin/*` additionally needs the ADMIN role.

Total routes: **161**.

## /api/admin

| Method | Path |
|---|---|
| GET | `/api/admin/catalog` |
| POST | `/api/admin/catalog` |
| PUT | `/api/admin/catalog/episodes/{episodeId}/media` |
| POST | `/api/admin/catalog/episodes/{episodeId}/media/upload-session` |
| POST | `/api/admin/catalog/episodes/{episodeId}/media/verify-ingest` |
| GET | `/api/admin/catalog/titles/{titleId}/episodes` |
| POST | `/api/admin/catalog/titles/{titleId}/episodes` |
| DELETE | `/api/admin/catalog/titles/{titleId}/episodes/{episodeId}` |
| PUT | `/api/admin/catalog/titles/{titleId}/episodes/{episodeId}` |
| DELETE | `/api/admin/catalog/{id}` |
| PUT | `/api/admin/catalog/{id}` |
| PATCH | `/api/admin/catalog/{id}/publication` |
| GET | `/api/admin/media/assets` |
| GET | `/api/admin/media/titles/{titleId}` |
| PUT | `/api/admin/media/titles/{titleId}` |
| POST | `/api/admin/media/titles/{titleId}/revoke` |
| POST | `/api/admin/media/titles/{titleId}/upload-session` |
| POST | `/api/admin/media/titles/{titleId}/verify-ingest` |
| GET | `/api/admin/metrics` |
| GET | `/api/admin/metrics/requests` |
| GET | `/api/admin/moderation/events` |
| GET | `/api/admin/payments/reconciliation` |
| GET | `/api/admin/qoe/summary` |
| GET | `/api/admin/reports` |
| PATCH | `/api/admin/reports/{id}` |
| GET | `/api/admin/reviews` |
| PATCH | `/api/admin/reviews/{id}` |
| GET | `/api/admin/video-comment-reports` |
| PUT | `/api/admin/video-comment-reports/{id}` |

## /api/analytics

| Method | Path |
|---|---|
| GET | `/api/analytics/dashboard` |
| GET | `/api/analytics/videos/{videoId}` |

## /api/auth

| Method | Path |
|---|---|
| POST | `/api/auth/change-password` |
| POST | `/api/auth/login` |
| POST | `/api/auth/logout` |
| POST | `/api/auth/logout-all` |
| POST | `/api/auth/password-reset/confirm` |
| POST | `/api/auth/password-reset/request` |
| POST | `/api/auth/refresh` |
| POST | `/api/auth/register` |
| POST | `/api/auth/verify-email/confirm` |
| POST | `/api/auth/verify-email/request` |

## /api/catalog

| Method | Path |
|---|---|
| GET | `/api/catalog` |
| GET | `/api/catalog/featured` |
| GET | `/api/catalog/for-you` |
| GET | `/api/catalog/search` |

## /api/channels

| Method | Path |
|---|---|
| POST | `/api/channels` |
| GET | `/api/channels/mine` |
| GET | `/api/channels/mine/subscriptions` |
| PUT | `/api/channels/mine` |
| PUT | `/api/channels/mine/avatar` |
| DELETE | `/api/channels/mine/avatar` |
| GET | `/api/channels/{handle}` |
| GET | `/api/channels/{handle}/avatar` |
| DELETE | `/api/channels/{handle}/subscribe` |
| POST | `/api/channels/{handle}/subscribe` |
| GET | `/api/channels/{handle}/videos` |

## /api/discover

| Method | Path |
|---|---|
| GET | `/api/discover/categories` |
| GET | `/api/discover/tags` |
| GET | `/api/discover/videos` |
| GET | `/api/discover/videos/{id}` |
| GET | `/api/discover/videos/{id}/related` |
| GET | `/api/discover/videos/{id}/thumbnail` |

## /api/episodes

| Method | Path |
|---|---|
| GET | `/api/episodes/continue-watching` |
| GET | `/api/episodes/{episodeId}/playback` |
| GET | `/api/episodes/{episodeId}/progress` |
| PUT | `/api/episodes/{episodeId}/progress` |

## /api/health

| Method | Path |
|---|---|
| GET | `/api/health` |

## /api/library

| Method | Path |
|---|---|
| GET | `/api/library` |
| DELETE | `/api/library/{titleId}` |
| PUT | `/api/library/{titleId}` |
| PATCH | `/api/library/{titleId}/progress` |
| PATCH | `/api/library/{titleId}/rating` |
| PATCH | `/api/library/{titleId}/visibility` |

## /api/media

| Method | Path |
|---|---|
| GET | `/api/media/{titleId}/playback` |
| GET | `/api/media/{titleId}/preview` |

## /api/notifications

| Method | Path |
|---|---|
| GET | `/api/notifications` |
| POST | `/api/notifications/read-all` |
| POST | `/api/notifications/{id}/read` |

## /api/payments

| Method | Path |
|---|---|
| POST | `/api/payments/checkout` |
| GET | `/api/payments/history` |
| POST | `/api/payments/sandbox/simulate` |
| POST | `/api/payments/webhook` |

## /api/playback

| Method | Path |
|---|---|
| GET | `/api/playback/continue-watching` |
| DELETE | `/api/playback/history` |
| GET | `/api/playback/history` |
| DELETE | `/api/playback/history/{videoId}` |
| GET | `/api/playback/{videoId}/master.m3u8` |
| GET | `/api/playback/{videoId}/progress` |
| PUT | `/api/playback/{videoId}/progress` |
| POST | `/api/playback/{videoId}/session` |
| GET | `/api/playback/{videoId}/{quality}/index.m3u8` |
| GET | `/api/playback/{videoId}/{quality}/{segment}` |

## /api/playlists

| Method | Path |
|---|---|
| POST | `/api/playlists` |
| GET | `/api/playlists/mine` |
| GET | `/api/playlists/watch-later` |
| POST | `/api/playlists/watch-later/items` |
| DELETE | `/api/playlists/watch-later/items/{videoId}` |
| DELETE | `/api/playlists/{id}` |
| GET | `/api/playlists/{id}` |
| PUT | `/api/playlists/{id}` |
| POST | `/api/playlists/{id}/items` |
| PUT | `/api/playlists/{id}/items/order` |
| DELETE | `/api/playlists/{id}/items/{videoId}` |

## /api/profile

| Method | Path |
|---|---|
| DELETE | `/api/profile` |
| GET | `/api/profile` |
| GET | `/api/profile/export` |
| PUT | `/api/profile/preferences` |

## /api/qoe

| Method | Path |
|---|---|
| POST | `/api/qoe/events` |

## /api/recommendations

| Method | Path |
|---|---|
| GET | `/api/recommendations` |

## /api/reviews

| Method | Path |
|---|---|
| GET | `/api/reviews/title/{titleId}` |
| POST | `/api/reviews/title/{titleId}` |
| DELETE | `/api/reviews/{reviewId}` |
| POST | `/api/reviews/{reviewId}/helpful` |
| POST | `/api/reviews/{reviewId}/reports` |

## /api/social

| Method | Path |
|---|---|
| GET | `/api/social/following` |
| GET | `/api/social/profile` |
| PUT | `/api/social/profile` |
| GET | `/api/social/profiles` |
| GET | `/api/social/profiles/{id}` |
| DELETE | `/api/social/profiles/{id}/follow` |
| POST | `/api/social/profiles/{id}/follow` |

## /api/subscriptions

| Method | Path |
|---|---|
| POST | `/api/subscriptions/activate` |
| POST | `/api/subscriptions/cancel` |
| GET | `/api/subscriptions/me` |
| GET | `/api/subscriptions/plans` |

## /api/titles

| Method | Path |
|---|---|
| GET | `/api/titles/{titleId}/episodes` |

## /api/videos

| Method | Path |
|---|---|
| POST | `/api/videos` |
| GET | `/api/videos/mine` |
| GET | `/api/videos/{id}` |
| DELETE | `/api/videos/{id}` |
| PUT | `/api/videos/{id}/access` |
| PUT | `/api/videos/{id}/channel` |
| PUT | `/api/videos/{id}/metadata` |
| GET | `/api/videos/{id}/transcode` |
| POST | `/api/videos/{id}/transcode` |
| POST | `/api/videos/{id}/upload` |
| POST | `/api/videos/{id}/upload-sessions` |
| GET | `/api/videos/{id}/upload-sessions/{sessionId}` |
| PUT | `/api/videos/{id}/upload-sessions/{sessionId}/parts/{partNumber}` |
| POST | `/api/videos/{id}/upload-sessions/{sessionId}/complete` |
| DELETE | `/api/videos/{id}/upload-sessions/{sessionId}` |
| GET | `/api/videos/{videoId}/comments` |
| GET | `/api/videos/{videoId}/comments/{commentId}/replies` |
| POST | `/api/videos/{videoId}/comments` |
| DELETE | `/api/videos/{videoId}/comments/{commentId}` |
| POST | `/api/videos/{videoId}/comments/{commentId}/report` |
| PUT | `/api/videos/{videoId}/comments/{commentId}/pin` |
| PUT | `/api/videos/{videoId}/comments/{commentId}/visibility` |
| GET | `/api/videos/{videoId}/engagement` |
| DELETE | `/api/videos/{videoId}/reaction` |
| PUT | `/api/videos/{videoId}/captions/{language}` |
| DELETE | `/api/videos/{videoId}/captions/{language}` |
| PUT | `/api/videos/{id}/thumbnail` |
| DELETE | `/api/videos/{id}/thumbnail` |
| GET | `/api/videos/{videoId}/captions` |
| GET | `/api/videos/{videoId}/captions/{language}` |
| PUT | `/api/videos/{videoId}/reaction` |

## Public pages

| Method | Path |
|---|---|
| GET | `/robots.txt` |
| GET | `/share/channels/{handle}` |
| GET | `/share/videos/{id}` |
| GET | `/sitemap.xml` |
