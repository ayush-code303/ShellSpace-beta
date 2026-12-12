# ShellSpace Architecture

ShellSpace runs a full Linux desktop on ARM64 Android devices without requiring an external VNC client or a separate Termux installation.

## High-Level Components

```mermaid
flowchart TB
    UI["Flutter UI (app/lib/)"]
    Bridge["MethodChannel 'com.shellspace/core' (MainActivity.kt)"]
    Native["Non-Root Native Mode (LinuxRuntime.kt)<br/>filesDir/usr + libsocket_hook.so (LD_PRELOAD)<br/>Optional PRoot Debian"]
    Chroot["Rooted Chroot Mode (ChrootRuntime.kt)<br/>filesDir/rootfs (Ubuntu 24.04) + su<br/>libshellspace-close-range.so"]
    X11["X11ServerService (:x11 process)<br/>libXlorie.so on DISPLAY=:0"]
    Desktop["DesktopActivity (UI process)<br/>LorieView + X11InputController + ExtraKeysBar"]
    AppBridge["AndroidAppBridge<br/>Abstract socket: shellspace.android-app-launcher"]

    UI --> Bridge
    Bridge --> Native
    Bridge --> Chroot
    Native --> X11
    Chroot --> X11
    X11 -- "AIDL IX11Service (ParcelFileDescriptor)" --> Desktop
    Native --> AppBridge
    Chroot --> AppBridge
```

## Execution Modes

### 1. Non-Root Native Mode (`LinuxRuntime.kt`)
- **Prefix layout**: Extracts `app/assets/bootstrap-aarch64.zip` into `filesDir/usr` (`PREFIX`) and uses `filesDir/home` (`HOME`) and `filesDir/tmp` (`TMPDIR`).
- **Path relocation without PRoot**: Uses `libsocket_hook.so` (`app/assets/socket_hook.c`) via `LD_PRELOAD` to rewrite hardcoded `/data/data/com.termux/files/usr` and FHS paths (`/usr/`, `/bin/`, `/lib/`, `/etc/`, `/var/`, `/tmp/`) and `/tmp/.X11-unix/X0` socket connections into `SHELLSPACE_PREFIX` / `TMPDIR`.
- **Package management**: Configures a `dpkgroot` symlink tree, `apt` path overrides (`99-shellspace-paths.conf`), `shellspace-relocate-shebangs`, and an `update-alternatives` no-op wrapper so `pkg`/`apt`/`dpkg` packages from Termux, X11, and TUR repositories install cleanly into the app-private prefix.
- **Optional PRoot Debian**: For packages unavailable in Termux/TUR, users can install `proot_debian` from the Featured tab (`AppCatalogScreen`).
- **Services**: Starts a dedicated `dbus-daemon` child process and PulseAudio (AAudio on API 26+).

### 2. Rooted Chroot Mode (`ChrootRuntime.kt`, `RootfsManager.kt`, `RootShell.kt`)
- **Rootfs**: Downloads and extracts Ubuntu 24.04 Base or Kali Linux NetHunter ARM64 tarballs into `filesDir/rootfs`.
- **Mounts**: Binds `/proc`, `/sys`, `/dev`, `/dev/pts`, `/dev/shm`, `/run`, `/tmp`, and `filesDir/tmp/.X11-unix` into the chroot.
- **Kernel compatibility**: Compiles `app/android/app/src/main/assets/shellspace/close_range_compat.c` into `/usr/local/lib/libshellspace-close-range.so` and preloads it so GLib/XFCE processes fall back cleanly on Android 5.4-derived kernels where `close_range()` returns `EINVAL`.
- **Services & Package Store**: Starts a bounded PulseAudio daemon inside chroot (with `module-null-sink` fallback) and implements full App Store (`apt-cache`/`apt-get`/`dpkg-query`) and storage management parity with native mode.
- **Profile & launcher staging**: Because `apt` makes `/root` and `/usr` root-owned inside `rootfs`, `ChrootRuntime` stages XFCE mobile configs (`XfceMobileProfile.kt`) and Android app launchers (`AndroidAppBridge.kt`) in `cacheDir/shellspace-xfce-profile` and copies them into `rootfs` via `su` with `chown -R 0:0`.

## Embedded X11 Display (`:x11` Process)

- `X11ServerService` (`app/android/app/src/main/kotlin/com/orailnoor/shellspace/x11/X11ServerService.kt`) runs in its own Android process (`android:process=":x11"`) so `libXlorie.so` owns an isolated file-descriptor table.
- `X11ServiceClient` binds to `IX11Service` (`IX11Service.aidl`) from `DesktopActivity` and receives `ParcelFileDescriptor` handles for `LorieView` (`com.termux.x11.LorieView`) and logcat diagnostics.
- `X11InputController` and `ExtraKeysBar` handle touch/trackpad/mouse input and modifier keys, while `ClipboardSync` synchronizes Android and X11 clipboards via `xclip`.

## Android ↔ Linux Desktop Integration

- **Foreground service (`ShellSpaceService.kt`)**: Runs as a `dataSync` foreground service with a `PARTIAL_WAKE_LOCK`, notification Open/Stop actions, and starts `AndroidAppBridge`.
- **AndroidAppBridge (`AndroidAppBridge.kt`)**: Listens on the abstract Unix domain socket `\0shellspace.android-app-launcher`. Generated `.desktop` entries and XFCE dock launchers invoke `.local/bin/shellspace-launch-android-app.py`, which writes an Android package name or `action:<setting>` command to the socket so Android launches the target app or system settings screen.
- **DesktopIntegration (`DesktopIntegration.kt`)**: Provides unified search (`searchDesktopItems`) across Android apps, Linux `.desktop` files, folders, and settings, plus home/package snapshot backup and restore (`ShellSpace-YYYYMMDD-HHmmss.zip`).
