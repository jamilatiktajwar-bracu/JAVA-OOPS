# Production-signed Android release

The production release workflow is `.github/workflows/storyspace-android-release.yml`. It builds an installable release APK and uploads it as the `storyspace-android-production-release` artifact after verifying its APK signature and archive integrity.

## One-time signing setup

Create or obtain the app's permanent Android upload/release keystore. Keep a secure offline backup. **Do not commit the keystore or passwords to this repository.** Losing the key can prevent updates to installations signed with it.

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret | Value |
|---|---|
| `STORYSPACE_ANDROID_KEYSTORE_BASE64` | Base64-encoded contents of the `.jks`/ `.keystore` file |
| `STORYSPACE_ANDROID_STORE_PASSWORD` | Keystore password |
| `STORYSPACE_ANDROID_KEY_ALIAS` | Alias of the release key |
| `STORYSPACE_ANDROID_KEY_PASSWORD` | Private-key password |

Generate the base64 value locally (keep the keystore private):
```sh
base64 -w 0 storyspace-release.jks
```

Optionally set the Actions variable `STORYSPACE_API_ROOT` if the mobile app needs a production API endpoint.

## Build

After adding all four secrets, open **Actions → Storyspace Android production release → Run workflow**. A tag matching `storyspace-v*` also starts a release build.

On success, download `storyspace-android-production-release` from the workflow run's Artifacts section. The APK is `app-release.apk`. The separate verification artifact contains the signer certificate details and SHA-256 checksum.

The workflow intentionally fails before building if any signing secret is absent. It never falls back to the Android debug signing key.
