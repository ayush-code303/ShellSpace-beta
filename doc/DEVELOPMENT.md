# ShellSpace Development Guide

## Prerequisites

- **Flutter SDK**: Dart `^3.10.3` (see [pubspec.yaml](../app/pubspec.yaml))
- **Android SDK & JDK**: Java 17 (`sourceCompatibility = JavaVersion.VERSION_17`), Android NDK (configured by Flutter Gradle plugin)
- **Target Architecture**: `arm64-v8a` only (see [build.gradle.kts](../app/android/app/build.gradle.kts))

## Why `minSdk = 28` and `targetSdk = 28`

In [build.gradle.kts](../app/android/app/build.gradle.kts), both `minSdk` and `targetSdk` are pinned to `28` (Android 9). On Android 10+ (`targetSdk >= 29`), SELinux W^X restrictions block `execve()` on binaries written to the app's writable data directory (`filesDir/usr/bin/*`). Targeting API 28 preserves direct native binary execution in app-private storage without PRoot.

## Local Build & Testing

```bash
cd app
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```

### Release Signing

See [RELEASING.md](../RELEASING.md) for keystore creation, `app/android/key.properties`, and CI environment variables (`SHELLSPACE_KEYSTORE`, `SHELLSPACE_KEYSTORE_PASSWORD`, `SHELLSPACE_KEY_ALIAS`, `SHELLSPACE_KEY_PASSWORD`).

## Native Libraries (`jniLibs/arm64-v8a`)

Bundled ARM64 shared libraries live in `app/android/app/src/main/jniLibs/arm64-v8a/`:
- `libsocket_hook.so` — built from [socket_hook.c](../app/assets/socket_hook.c) (uses `SHELLSPACE_PREFIX` env var at runtime with fallback to `/data/user/0/com.orailnoor.shellspace/files/usr`).
- `libXlorie.so` — native Termux:X11 X server (keep `com.termux.x11` Java classes in `app/android/app/src/main/java/com/termux/x11/` because `libXlorie.so` binds JNI symbols to `com.termux.x11`).
- `libproot.so`, `libproot-loader.so`, `libtalloc.so`, `libandroid-shmem.so` — PRoot and shared-memory dependencies.

> [!IMPORTANT]
> Any time `applicationId` changes, recompile `libsocket_hook.so` from `app/assets/socket_hook.c` (and rebuild `libXlorie.so` from Termux:X11 source) so the fallback paths inside the `.so` binaries match the package ID.

To fetch optional wlroots headers/libraries for native experiments, run [fetch_deps.sh](../fetch_deps.sh) from a macOS/Linux shell.
