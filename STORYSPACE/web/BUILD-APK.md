# Android APK build

The Android debug APK is built by the `.github/workflows/storyspace-android.yml` workflow whenever files under `STORYSPACE/web/` or the mobile platform project change on `main`.

The workflow builds the Capacitor Android app, verifies the phone and Android TV launcher metadata, checks the APK signature/archive, and uploads `storyspace-android-debug` as a GitHub Actions artifact (14-day retention).

Download instructions: see [ANDROID-INSTALL.md](../ANDROID-INSTALL.md).

This file also provides a harmless, documented web-scope change to request a fresh APK build after frontend updates.
