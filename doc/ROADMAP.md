# ShellSpace Roadmap & Release Status

## Release Compliance Blockers

Before publishing a signed public APK release, complete the open items in [COMPLIANCE.md](../COMPLIANCE.md):
- Record exact upstream commits, patches, and reproducible build scripts for `libXlorie.so`, `libproot.so`, `libproot-loader.so`, `libtalloc.so`, and `libandroid-shmem.so`.
- Rebuild `libsocket_hook.so` and `libXlorie.so` for `com.orailnoor.shellspace` and generate a machine-readable bootstrap manifest for `bootstrap-aarch64.zip`.
- Verify redistribution terms for `sunset-wave-wallpaper.jpg` or replace with an explicitly licensed asset.
- Automate dependency notice generation from `pubspec.lock` and Gradle dependencies, and add an in-app legal/notices view.

## Implemented Features (Phase 4)

- **In-App Quick Launcher**: `HomeScreen` exposes `searchDesktopItems` / `launchDesktopItem` for unified search across Linux apps, Android apps, folders, and Android settings.
- **Rooted Chroot Parity**: `ChrootRuntime` supports the full graphical App Store (`apt-cache`/`apt-get`/`dpkg-query`), `StorageScreen` metrics and cache clean-up, and PulseAudio daemon startup (`module-null-sink` fallback).
- **Multi-Distro & Multi-DE Selection**: Setup configuration lets users choose between `XFCE4`, `LXQt`, and `MATE`, plus `Ubuntu 24.04 Base` or `Kali Linux NetHunter` in rooted chroot mode.
- **Display Resolution & Scale Control**: Settings lets users choose `150%`, `125%`, `175%` scaled, `Native (100%)`, or `1080p HD (1920×1080)`, forwarded to `DesktopActivity` and `X11InputController`.
- **In-App Legal & License Notices**: Accessible from Settings (`showLicensePage`).

## Future Enhancements

1. **Hardware GPU Acceleration in Rooted Chroot**: Explore Turnip/Zink passthrough inside chroot on supported Adreno kernels.
2. **External Display / Multi-Monitor Profiles**: Automatic profile switching when USB-C DisplayPort Alt Mode or DeX is attached.
3. **Expanded Automated Testing**: Add widget and integration tests covering setup, App Catalog search/installs, Desktop Tools, and platform channel mocks.
