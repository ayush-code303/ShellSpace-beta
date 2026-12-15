<p align="center">
  <img src="public/app-icon.jpg" alt="ShellSpace App Icon" width="120" style="border-radius: 24px;" />
</p>

<h1 align="center">ShellSpace</h1>

<p align="center">
  <strong>Open-Source Linux Desktop & Virtual Machine Workstation</strong><br />
  Run full Linux desktop environments, manage ARM64 & x86_64 virtual machines, and install verified Linux packages with a modern Dark Navy & Material Native interface.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.5.0-3B82F6?style=flat-square" alt="Version 0.5.0" />
  <img src="https://img.shields.io/badge/license-GPL--3.0-22C55E?style=flat-square" alt="GPL-3.0 License" />
  <img src="https://img.shields.io/badge/theme-Dark%20Navy%20%7C%20Material%20Native-1E3A8A?style=flat-square" alt="Themes" />
  <img src="https://img.shields.io/badge/stack-React%2019%20%C2%B7%20TypeScript%20%C2%B7%20Vite-38BDF8?style=flat-square" alt="Tech Stack" />
</p>

<p align="center">
  <img src="public/main-wallpaper.jpg" alt="ShellSpace Workstation Banner" width="100%" />
</p>

---

## Overview

**ShellSpace v0.5** is an open-source Linux workstation and virtualization control center. It brings together a Linux desktop launcher (XFCE4, LXQt, MATE), a QEMU/KVM & PRoot Virtual Machine manager, a verified Linux App Store with package manifest inspection, interactive terminal & VM serial console, snapshot backups, and storage management — all wrapped in a crisp, responsive interface designed for both desktop monitors and Android devices.

---

## Key Features

- **Custom Dark Navy & Material Android Native Themes**
  - **Dark Navy** (Default): Midnight navy surfaces (`#070D19` → `#101C33`) with high-contrast cobalt accents (`#3B82F6`).
  - **Material Native**: Android Material You / Material 3 tonal surfaces (`#10131B` → `#1E2433`), periwinkle accents (`#A8C7FA`), pill-shaped controls, and a Material bottom navigation bar.
  - **Light & System**: Crisp slate daylight theme or automatic OS detection.
- **Machines & Virtual Machines Manager**
  - Deploy and manage **Ubuntu 24.04.2 LTS**, **Debian 12.9**, **Alpine 3.21.3 Virt**, **Fedora 41 ARM64**, **Arch Linux ARM**, **Kali 2024.4**, and **Ubuntu 24.04 x86_64** images.
  - Configure vCPUs, RAM, `qcow2` disk size, GPU acceleration (`Turnip/VirGL`, `Zink/Vulkan`, `Software`), and networking (`NAT/SLIRP`, `Bridged`).
  - One-click **Verify Linux & VM Sources** health check against upstream mirror endpoints and SHA-256 digests.
  - Direct **Serial Console** attachment for running VMs.
- **Verified Linux App Store**
  - Audited upstream Linux packages across Browsers, Development, Virtualization (`qemu-system-aarch64`, `qemu-system-x86-64`, `libvirt-daemon-system`, `podman`, `proot-distro`), Office, Creative, Media, and Utilities.
  - Built-in **Package Manifest Inspector** displaying exact `apt` / `pkg` initiation commands, dependency lists, target architecture, and official upstream URLs.
- **Interactive Desktop Environment Session**
  - Full-screen workspace with custom Panther wallpaper, top panel, floating dock, and trackpad/touch toggle.
  - Includes live **Terminal**, interactive **Thunar File Explorer**, runnable **Code OSS** editor, **Firefox** preview, **System & VM Monitor**, and pinned **Android App Bridge** shortcuts.
- **Desktop Tools, Snapshots & Storage Analytics**
  - Pin and reorder up to 8 Android bridge apps on the Linux dock.
  - Create, restore, and delete full workstation snapshots.
  - Inspect disk usage across Linux rootfs, `qcow2` VM images, `/home`, and `/var/cache/apt` with one-tap cache cleanup.

---

## Quick Start

### Prerequisites

- **Node.js** `20+` (Node 22 recommended)
- **npm** `10+`

### Run Locally

```bash
git clone https://github.com/<your-username>/ShellSpace.git
cd ShellSpace
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build & Verification

```bash
npm run lint
npm run build
```

---

## Publishing a `v0.5` Android APK on GitHub

Packaging and publishing ShellSpace `v0.5` as an Android APK takes just a few minutes on your machine:

### 1. Package the Web Build into an Android APK

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init ShellSpace com.shellspace.desktop --web-dir dist
npx cap add android
npx cap sync android
```

Build the signed APK in Android Studio (**Build → Generate Signed Bundle / APK → APK**) or via Gradle (`cd android && ./gradlew assembleRelease`), then rename it to `ShellSpace-v0.5.apk`.

### 2. Publish the `v0.5` Release on GitHub

- **Via GitHub Website (Easiest)**:
  1. Go to your repository on GitHub → click **Releases** → **Draft a new release**.
  2. Click **Choose a tag** → enter `v0.5` → click **Create new tag: v0.5 on publish**.
  3. Title it **ShellSpace v0.5**, drag and drop `ShellSpace-v0.5.apk` into **Attach binaries**, and click **Publish release**.
- **Via GitHub CLI (`gh`)**:
  ```bash
  gh release create v0.5 ./ShellSpace-v0.5.apk --title "ShellSpace v0.5" --generate-notes
  ```

See [RELEASING.md](RELEASING.md) for keystore signing details.

---

## Documentation

- [Architecture Overview](doc/ARCHITECTURE.md)
- [Development Guide](doc/DEVELOPMENT.md)
- [Releasing & APK Publishing](RELEASING.md)
- [Roadmap](doc/ROADMAP.md)
- [Compliance & Licensing](COMPLIANCE.md)

---

## License

ShellSpace is free and open-source software licensed under the **GNU General Public License v3.0 (GPL-3.0)**.
See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) for details.
