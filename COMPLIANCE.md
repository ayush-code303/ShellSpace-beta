# Release Compliance

This document outlines the open-source licensing and verification practices for ShellSpace
v0.5 web and packaged Android APK releases.

## Project License

ShellSpace is licensed under the GNU General Public License v3.0 (GPL-3.0). See
[LICENSE](LICENSE) for the full text.

All upstream Linux distributions, package archives, and virtualization images referenced
by ShellSpace remain governed by their respective upstream licenses and official mirrors.

## Release Checklist

Before publishing a tagged release (`v0.5` and later):

- [x] Include GPL-3.0 [LICENSE](LICENSE), [NOTICE.md](NOTICE.md), and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- [x] Use original, custom-generated branding artwork (`public/app-icon.jpg` and `public/main-wallpaper.jpg`).
- [x] Verify all Linux package names, repositories, and upstream VM image download URLs in `src/data/catalog.ts`.
- [x] Provide an in-app license and version dialog inside Settings.
- [ ] Sign the Android APK with a dedicated release keystore (`com.shellspace.desktop`).
- [ ] Attach the signed APK and SHA-256 checksum alongside the matching Git tag on GitHub Releases.

## Upstream Compatibility

ShellSpace references official upstream repositories (Ubuntu, Debian, Alpine, Fedora, Arch
Linux, Kali Linux, QEMU/KVM, and libvirt) solely to describe verified compatibility and
standard installation commands. All third-party trademarks belong to their respective owners.
