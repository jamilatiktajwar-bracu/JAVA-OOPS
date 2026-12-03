# Storyspace platform build status

This repository contains a shared web client and platform shells. The current cross-platform PRs are development milestones, not public store releases.

| Platform | Foundation | CI build | Release readiness |
| --- | --- | --- | --- |
| Web / PWA | Shared web client served by the backend image; PWA/offline shell | Syntax + runtime API configuration checks | Needs Render Blueprint approval and live-origin QA |
| Android phone | Capacitor shell, shared cloud API root, native lifecycle/network/back/haptic plugins | Debug APK + API-root configuration checks | Needs deployed API variable; debug-signed only and device QA required |
| iOS / iPadOS | Capacitor native shell | Unsigned iOS Simulator workflow | Simulator archive only; signing and device QA pending |
| Windows | Electron shell | NSIS package workflow | Unsigned developer installer |
| macOS | Electron shell | DMG package workflow | Unsigned; notarization/signing pending |
| Linux | Electron shell | AppImage package workflow | Developer package |
| Android TV / Google TV | Optional Leanback launcher metadata/banner; D-pad auto TV mode | Same Android APK includes TV launcher support | Emulator/physical TV QA and TV-specific UX pending |
| Apple TV / tvOS | SwiftUI starter | No project build pipeline yet | Native app integration and provisioning pending |
| PlayStation | Browser-first compatibility approach | No native build | Sony SDK/partner access and certification required |

## CI artifacts
- **Android:** `storyspace-android-debug` → debug APK for phone and TV sideload testing.
- **iOS:** `storyspace-ios-simulator` → unsigned simulator app archive.
- **Desktop:** `storyspace-windows`, `storyspace-macos`, and `storyspace-linux` → development packages.

Artifacts are only available for successful runs and expire after 14 days. Debug and Simulator artifacts are not signed production releases. Optional manual signed-build workflows are available for Android AAB and iOS IPA once the required signing secrets are configured.

## Recent QA and security improvements

- Native Android D-pad automatically enables TV mode without losing the first key event; a smoke assertion guards this behavior.
- APK workflow verifies the Leanback manifest and compiled TV banner resource, then boots the APK in an Android emulator, sends remote-arrow events, checks for fatal crash signatures, and uploads a screenshot.
- Backend CORS now uses explicit configurable origins (`CORS_ALLOWED_ORIGINS`), not a wildcard. Production profile refuses the default development token secret; token lifetime is bounded and unit-tested.

## Dynamic website and shared API
The Render Docker Blueprint deploys the Spring Boot API and bundles the shared web client into the same service. The service root URL is the dynamic website; /api/* is its REST API; PostgreSQL is the shared source of truth. Approving the Blueprint in Render is required before this service exists.

The GitHub Pages site is hosted separately. Set the repository Actions variable STORYSPACE_API_ROOT to the full HTTPS API base URL ending in /api after Render deployment. The Pages workflow injects it at build time; Android, iOS Simulator and desktop workflows use the same variable. Never put credentials in this variable. If unset, GitHub Pages/native clients show that the cloud service is not configured instead of mistakenly calling a local static /api path. Local browser development defaults to http://localhost:8080/api.

## Release blockers
1. Approve and deploy the Render Blueprint, verify the combined website/API and PostgreSQL service, then set STORYSPACE_API_ROOT for GitHub Pages and packaged clients.
2. Complete secure session refresh/revocation, device limits, and account security before public release.
3. Integrate licensed media delivery, HLS/DASH, CDN, DRM, subtitles, and audio tracks.
4. Integrate a compliant billing provider and subscription lifecycle.
5. Configure and validate the Android keystore / Apple distribution certificate and provisioning profile, store accounts, review, notarization, and physical-device QA.
6. Complete Android TV, tvOS, and console-specific UX and approvals.


## Upgrade batch — profile / search / player

- Added device-local profile switching and profile-specific saved items, preferences, history and resume points (maximum 8 profiles).
- Added My Universe filter/sort and advanced search filters (genre, format, age rating, release year).
- Improved preview controls (skip, speed, PiP/fullscreen affordances) and refreshed service-worker cache version.
- CI smoke checks added. Real phone and player testing remains pending.
