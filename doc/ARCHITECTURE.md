# ShellSpace Architecture (v0.5)

ShellSpace is a modular Linux Desktop & Virtual Machine workstation built with React 19,
TypeScript, Vite, and Tailwind CSS v4, designed to run natively in the browser or packaged
for Android (`com.shellspace.desktop`).

## Core Architecture

```mermaid
flowchart TB
    Shell["AppShell (Sidebar + Topbar + Material Bottom Nav)"]
    State["AppContext (Persisted Workstation State & Theme Engine)"]
    Catalog["Verified Catalog (src/data/catalog.ts)<br/>APT/Debian Packages & Upstream VM Images"]
    Home["Overview Dashboard (HomeScreen)"]
    Machines["Machines & VMs (MachinesScreen)<br/>QEMU/KVM + PRoot + Podman"]
    Store["Linux App Store (AppCatalogScreen)<br/>Manifest Inspector + apt/dpkg Queue"]
    Desktop["Desktop Session (DesktopEnvironmentScreen)<br/>XFCE4/LXQt/MATE + Terminal + Files + Code OSS + Monitor"]
    Tools["Desktop Tools & Storage<br/>Android Bridge Dock + Snapshots + Disk Telemetry"]

    Shell --> State
    State --> Catalog
    Shell --> Home
    Shell --> Machines
    Shell --> Store
    Shell --> Tools
    State --> Desktop
```

## Key Subsystems

- **Theme Engine (`src/index.css`, `src/context/AppContext.tsx`)**:
  Supports **Dark Navy** (default midnight palette), **Material Native** (Android Material 3
  tonal surfaces and rounded pill controls), **Light** (crisp slate daylight), and **System**
  (tracks `prefers-color-scheme`).
- **Verified Linux & VM Registry (`src/data/catalog.ts`)**:
  Defines authentic Linux packages (`firefox`, `code-oss`, `qemu-system-aarch64`,
  `qemu-system-x86-64`, `libvirt-daemon-system`, `podman`, `thunar`, `python3`, `nodejs`,
  `libreoffice`, `gimp`, `blender`, `vlc`, `neovim`, `wireshark`, etc.) alongside verified
  upstream ARM64 and x86_64 VM templates (Ubuntu 24.04.2 LTS, Debian 12.9, Alpine 3.21.3,
  Fedora 41, Arch Linux ARM, Kali 2024.4).
- **Interactive Shell & Serial Console (`TerminalSheet.tsx`)**:
  Provides Linux shell and per-VM serial console execution (`apt show`, `apt search`,
  `virsh list`, `qemu-system-aarch64 --version`, `proot-distro list`, `neofetch`, `uname -a`).
- **Desktop Environment Workspace (`DesktopEnvironmentScreen.tsx`)**:
  Full-screen desktop workspace with floating dock, trackpad/touch toggle, interactive file
  explorer, Code OSS editor, browser preview, live system/VM monitor, and Android bridge pins.
