# Licensed media integration contract

StorySpace currently has a catalogue and authenticated media API, but it does **not** have a licensed media ingest, storage, transcoding, CDN or DRM provider connected. The player must not treat a sample clip as the featured title.

## Current behavior

- `GET /api/media/{titleId}/preview` returns a clearly marked CC0 sample clip (`previewOnly: true`, `sourceType: CC0_SAMPLE`). It is not the film or episode.
- `GET /api/media/{titleId}/playback` requires an authenticated account and an active playback entitlement. Until a licensed asset is configured for a title, it fails closed with HTTP 503 and `code: LICENSED_MEDIA_NOT_CONFIGURED`.
- Both media responses use `Cache-Control: no-store` so private access decisions and media metadata are not stored by shared caches.
- The web player calls the playback endpoint first. It only accepts a playback URL when the response is `status: READY` and the URL passes the client HTTPS/same-origin safety check. Otherwise it shows a labelled sample preview.

## Playback-ready response contract

When a title has a verified rights record and a playable asset, the media service may return:

```json
{
  "titleId": "catalogue-title-uuid",
  "status": "READY",
  "playbackUrl": "https://media.example.com/signed/title/master.m3u8",
  "contentType": "application/vnd.apple.mpegurl",
  "expiresAt": "2026-12-03T08:00:00Z",
  "drm": {
    "scheme": "widevine",
    "licenseUrl": "https://license.example.com/widevine"
  }
}
```

The values above are an interface example only, not working media endpoints or credentials. Never commit signed URLs, license tokens, storage keys or provider secrets.

## Required production work

1. Attach a per-title media asset record with territory, rights owner, license start/end, allowed devices, and publication state.
2. Ingest only media supplied by a rights holder or an authorized distributor; verify the chain of rights before publication.
3. Transcode to adaptive HLS/DASH renditions, generate thumbnails, captions and audio-language tracks.
4. Store originals and renditions in private object storage; serve through a CDN with short-lived signed URLs.
5. Integrate DRM/license acquisition where the rights contract requires it (for example Widevine/FairPlay/PlayReady).
6. Check subscription entitlement, title availability, territory and license dates on every playback-token request.
7. Return a short-lived playback token/manifest URL and optional caption/audio metadata. Never expose origin storage credentials.
8. Add provider webhooks, playback audit events, revocation, concurrency limits, monitoring and a takedown workflow.
9. Test HLS/DASH playback on supported browsers and Android devices, including expired tokens, revoked rights, offline mode and seek/resume.

## Acceptance checks

- Unconfigured titles return `503 LICENSED_MEDIA_NOT_CONFIGURED`.
- Accounts without entitlement receive `403 SUBSCRIPTION_REQUIRED`.
- Unpublished or unknown titles are not playable.
- No sample clip is ever labelled as the title's actual content.
- A playback URL is issued only after a server-side rights and entitlement check.
- Media responses are private and not cacheable by shared caches.

Do not enable production playback by simply setting a public URL on a catalogue item. Connect a verified media provider and rights-aware asset service first.
