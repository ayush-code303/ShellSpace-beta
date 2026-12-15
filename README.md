<p align="center">
  <img src="public/app-icon.jpg" alt="ShellSpace App Icon" width="112" />
</p>

<h1 align="center">ShellSpace</h1>

<p align="center">
  <strong>Open-Source Linux Desktop &amp; Virtual Machine Workstation</strong><br />
  Manage ARM64 &amp; x86_64 virtual machines, inspect verified Linux packages, and launch an interactive desktop session with Dark Navy and Material Native themes.
</p>

<p align="center">
  <a href="https://github.com/ayush-code303/ShellSpace/releases/tag/v0.5.0">
    <img src="https://img.shields.io/badge/release-v0.5.0-3B82F6?style=flat-square" alt="Release v0.5.0" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/license-GPL--3.0-22C55E?style=flat-square" alt="GPL-3.0 License" />
  </a>
  <img src="https://img.shields.io/badge/stack-React%2019%20%C2%B7%20TypeScript%20%C2%B7%20Vite-38BDF8?style=flat-square" alt="Tech Stack" />
  <img src="https://img.shields.io/badge/styling-Tailwind%20CSS%20v4-0EA5E9?style=flat-square" alt="Tailwind CSS v4" />
</p>

<p align="center">
  <img src="public/main-wallpaper.jpg" alt="ShellSpace Workstation Banner" width="100%" />
</p>

---

## Overview

**ShellSpace** (`v0.5.0`) is an open-source Linux workstation and virtualization control center built with React 19, TypeScript, Vite, and Tailwind CSS v4. It unifies desktop environment launching (`XFCE4`, `LXQt`, `MATE`), QEMU/KVM & container VM orchestration, a Linux App Store with package manifest inspection, an interactive terminal and per-VM serial console, snapshot management, and storage analytics inside a responsive interface tailored for both desktop browsers and Android viewports.

---

## Key Features

- **Adaptive Theme Engine**
  - **Dark Navy** (default): Midnight navy surfaces (`#070D19` → `#101C33`) with cobalt accents (`#3B82F6`).
  - **Material Native**: Material 3 tonal surfaces (`#10131B` → `#1E2433`), periwinkle accents (`#A8C7FA`), pill-shaped controls, and a bottom navigation bar.
  - **Light & System**: Slate daylight palette or automatic `prefers-color-scheme` matching.
- **Machines & Virtual Machines Manager**
  - Pre-configured templates for **Ubuntu 24.04.2 LTS** (`aarch64` & `x86_64`), **Debian 12.9**, **Alpine Linux 3.21.3 Virt**, **Fedora 41 ARM64**, **Arch Linux ARM**, and **Kali Linux 2024.4**.
  - Configure vCPUs, RAM, `qcow2` disk allocation, GPU acceleration (`Turnip/VirGL`, `VirtIO-GPU`, `llvmpipe`), and networking (`NAT (SLIRP)`, `Bridged`, `Host-Only`).
  - Built-in **Verify Linux & VM Sources** check and direct **Serial Console** attachment for active VMs.
- **Verified Linux App Store**
  - Curated upstream Linux packages spanning Internet, Development, Virtualization (`qemu-system-aarch64`, `qemu-system-x86-64`, `libvirt-daemon-system`, `podman`, `proot-distro`), Office, Graphics, Media, and Utilities.
  - **Package Manifest Inspector** showing `apt` / `pkg` install commands, dependency lists, target architecture, and upstream repository URLs.
- **Interactive Desktop Environment Session**
  - Full-screen workspace with custom Panther wallpaper, top bar, floating dock, and trackpad/touch toggle.
  - Includes an interactive **Terminal**, **Thunar-style File Explorer**, **Code OSS** editor scratchpad, **Firefox** preview, **System & VM Monitor**, and pinned **Android App Bridge** shortcuts.
- **Desktop Tools, Snapshots & Storage**
  - Pin and reorder up to 8 Android App Bridge shortcuts on the desktop dock.
  - Create, restore, and remove workstation snapshots.
  - Inspect storage breakdown across Linux system rootfs, `qcow2` VM images, `/home`, and `/var/cache/apt` with one-tap cache cleanup.

---

## Pre-built Releases

Download packaged static builds and SHA-256 verification checksums from [GitHub Releases](https://github.com/ayush-code303/ShellSpace/releases).

---

## Getting Started

### Prerequisites

- **Node.js** `20+` (Node 22+ recommended)
- **npm** `10+`

### Run Locally

```bash
git clone https://github.com/ayush-code303/ShellSpace.git
cd ShellSpace
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server on port `3000` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` build locally on port `3000` |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |

---

## Project Structure

```text
ShellSpace/
├── public/                 # Static branding assets (app-icon.jpg, main-wallpaper.jpg)
├── src/
│   ├── assets/images/      # Bundled icon and wallpaper artwork
│   ├── components/         # AppShell, SettingsModal, TerminalSheet, QuickLaunchModal, UI primitives
│   ├── context/            # AppContext (persisted state, VM lifecycle, package queue, shell engine)
│   ├── data/               # Verified package catalog, VM templates, display presets
│   ├── screens/            # Home, Machines, AppCatalog, DesktopTools, Storage, DesktopEnvironment, Welcome, Setup
│   ├── App.tsx             # Top-level router and modal/toast orchestration
│   └── index.css           # Tailwind CSS v4 setup and theme tokens
├── doc/                    # Architecture, Development, Compatibility, and Roadmap docs
├── COMPLIANCE.md           # Licensing and release verification checklist
├── NOTICE.md               # Upstream attribution and non-endorsement notice
├── RELEASING.md            # Maintainer guide for Android APK wrapping and GitHub releases
└── package.json
```

---

## Documentation

- [Architecture Overview](doc/ARCHITECTURE.md)
- [Development Guide](doc/DEVELOPMENT.md)
- [Roadmap](doc/ROADMAP.md)
- [Releasing & APK Packaging](RELEASING.md)
- [Compliance & Licensing](COMPLIANCE.md)
- [Notices](NOTICE.md)

---

## License

ShellSpace is free and open-source software licensed under the **GNU General Public License v3.0 (GPL-3.0)**.
See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) for full details.
