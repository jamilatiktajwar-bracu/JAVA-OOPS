# Licensed media and catalogue integration

StorySpace now has a rights-aware media asset registry linked to catalogue titles and a provider-neutral playback delivery interface. This is an integration foundation, **not a connected streaming provider**. The default delivery adapter deliberately returns no playback grant.

## Catalogue CMS

Admin-only catalogue endpoints:

- `GET /api/admin/catalog` — all titles, including unpublished.
- `POST /api/admin/catalog` — create a title.
- `PUT /api/admin/catalog/{id}` — update title metadata.
- `PATCH /api/admin/catalog/{id}/publication` — publish or unpublish.
- `DELETE /api/admin/catalog/{id}` — soft archive (sets `published=false`; does not delete the record).

Public catalogue endpoints continue to return published titles only. Catalogue metadata is independent of media availability: publishing a title does not imply that its film or episodes are licensed or playable.

## Title-linked media CMS

Migration V8 creates one `media_assets` record per catalogue title. It stores a provider key, private object-storage keys, HLS/DASH content type, rights holder, agreement reference, territory codes, license start/end, rights-verification flag and ingest status. Migration V9 persists the upload session ID, ingest provider, source and manifest SHA-256 checksums, verified duration and ingest verification timestamp. It does **not** store a public playback URL, signed URL, DRM token or storage credential.

Admin-only endpoints:

- `GET /api/admin/media/assets` — list configured title assets.
- `GET /api/admin/media/titles/{titleId}` — inspect a title's media record.
- `PUT /api/admin/media/titles/{titleId}` — create/update private storage references and rights metadata. The request cannot set `ingestVerified` or `READY`.
- `POST /api/admin/media/titles/{titleId}/upload-session` — ask the ingest provider for a short-lived upload grant for an authorized source file.
- `POST /api/admin/media/titles/{titleId}/verify-ingest` — ask the provider to confirm completed ingest, manifest, checksum and duration. The server alone updates `ingestVerified` and the derived status.
- `POST /api/admin/media/titles/{titleId}/revoke` — revoke an asset while retaining its current metadata record.

Example request body (the object keys below are examples only):

```json
{
  "providerKey": "MUX",
  "storageObjectKey": "private/source/title-123/master.mov",
  "manifestObjectKey": "private/hls/title-123/master.m3u8",
  "contentType": "application/vnd.apple.mpegurl",
  "rightsHolder": "Example Rights Holder",
  "agreementReference": "CONTRACT-2026-001",
  "territories": "BD,IN",
  "rightsStart": "2026-01-01T00:00:00Z",
  "rightsEnd": "2027-01-01T00:00:00Z",
  "rightsVerified": false,
  "ingestVerified": false,
  "status": "INGEST_PENDING"
}
```

Storage references must be private object keys, not URLs or file-system paths. Territory values are comma-separated ISO alpha-2 country codes. Only HLS and DASH manifest content types are accepted. A record cannot be set to `READY` until an administrator explicitly sets both `rightsVerified=true` and `ingestVerified=true`. These flags are operator assertions; they do not automatically validate a contract, confirm that a file exists, or run quality checks.

Current asset states are:

- `INGEST_PENDING` — uploaded/registered, but not approved for playback.
- `READY` — rights and ingest/manifest quality are both declared verified; the asset can be considered by a delivery adapter.
- `REVOKED` — disabled while preserving its metadata record.

## Playback and provider boundary

`GET /api/media/{titleId}/playback` requires an authenticated account and an active playback entitlement. It then checks that the title is published, that a title-linked asset exists, that the asset is `READY`, that rights are marked verified and that the current time is inside the license window.

The server then calls `MediaDeliveryProvider.issuePlayback(asset, account, request)`. A production adapter must:

1. Use trusted edge/network metadata to resolve the client country; never trust a client-supplied country header.
2. Enforce the asset's territory list, device policy, subscription/entitlement and any rights restrictions.
3. Resolve the private manifest object key using provider credentials stored only in deployment secrets.
4. Issue a short-lived HTTPS signed manifest URL or a DRM playback session; do not return a permanent origin URL.
5. Integrate DRM/license acquisition when required by the content agreement.
6. Return a grant with an expiry between five seconds and thirty minutes from issue time.
7. Record playback authorization/audit events and support immediate revocation.

The current membership/billing flows are also demo-only and do not verify a real payment. A production entitlement/billing integration is still required.

The `MediaIngestProvider` interface is a separate provider boundary for private source upload and ingest verification. `POST .../upload-session` returns a single-use, short-lived HTTPS upload grant only when a configured adapter issues one. The browser uploads the selected source file directly to that grant with credentials omitted; the file bytes do not pass through the StorySpace application server. `POST .../verify-ingest` asks the adapter to inspect the resulting private source, transcoding job and adaptive manifest. The adapter must return the matching upload session ID, a verified manifest object key, HLS/DASH content type, source and manifest SHA-256 checksums and positive duration before the server marks ingest verified. The verification evidence is retained on the media asset record for later auditing.

The default adapter in `MediaIngestConfig` returns empty results and issues no upload URLs. Until a provider-specific implementation replaces it, upload-session requests return `503`, and ingest verification cannot be completed. The default adapter in `MediaDeliveryConfig` also returns an empty result. Until a delivery adapter is installed, playback returns `503 MEDIA_DELIVERY_PROVIDER_UNAVAILABLE` even for an asset with verified rights and ingest metadata. This is intentional fail-closed behavior.

Important playback outcomes:

- `403 SUBSCRIPTION_REQUIRED` — the account has no active paid playback entitlement.
- `503 MEDIA_ASSET_NOT_CONFIGURED` — no title-linked asset exists.
- `503 MEDIA_ASSET_NOT_READY` — ingest is pending or revoked.
- `503 MEDIA_RIGHTS_NOT_VERIFIED` — rights approval is absent.
- `503 MEDIA_INGEST_NOT_VERIFIED` — the source object and manifest quality have not been confirmed.
- `503 MEDIA_ASSET_INCOMPLETE` — private object/manifest keys are incomplete.
- `503 MEDIA_RIGHTS_OUTSIDE_WINDOW` — license dates do not cover the request.
- `503 MEDIA_DELIVERY_PROVIDER_UNAVAILABLE` — no production delivery adapter is connected.
- `502 INVALID_PLAYBACK_GRANT` — a provider returned an insecure URL or invalid expiry.

Media responses use `Cache-Control: no-store`. The web player only switches from its labelled sample preview when the API responds with `status: READY`, a secure URL and an expiry. CC0 sample footage is never labelled as the real title.

## Production work still required

1. Choose and contract an authorized media/storage provider.
2. Build a signed-upload workflow and ingest queue; do not upload multi-gigabyte files through the catalogue JSON API.
3. Validate rights-holder provenance and contract terms before setting `rightsVerified=true`.
4. Transcode originals into adaptive HLS/DASH profiles and validate every rendition.
5. Generate subtitle/caption and audio-language tracks, artwork and content checksums.
6. Store originals and renditions in private object storage; deliver through a CDN.
7. Implement the provider adapter, short-lived URL signing, territory/device checks, DRM and provider webhooks.
8. Add episode-level asset records for series (the current V8 model is one asset per title).
9. Add ingest/audit history, concurrent stream policy, monitoring, takedown workflow, billing verification and security review.
10. Test migration V8 on a disposable H2 database and a production-like PostgreSQL database before deployment.

Do not enable production playback by entering a public URL in a catalogue field or manually checking an ingest-verification box. Use the media CMS to register private object references, verify rights, upload through a provider-issued private grant, complete provider-side ingest verification and connect both ingest and delivery adapters.
