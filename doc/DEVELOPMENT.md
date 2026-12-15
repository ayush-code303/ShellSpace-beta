# ShellSpace Development Guide

## Prerequisites

- **Node.js**: 20+ (22 recommended)
- **npm**: 10+
- Optional for Android APK builds: **Android Studio** + **JDK 17** + **Capacitor CLI**

## Local Development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

## Build & Type-Check

```bash
npm run lint
npm run build
```

Production assets are emitted into `dist/`.

## Project Layout

- `src/index.css` — Theme variables (`theme-navy`, `theme-material`, `theme-light`) and typography.
- `src/data/catalog.ts` — Verified Linux package definitions, upstream VM templates, and branding exports.
- `src/context/AppContext.tsx` — Persistent state, VM lifecycle actions, package queue, and shell engine.
- `src/components/` — `AppShell`, `SettingsModal`, `TerminalSheet`, `QuickLaunchModal`, `PackageOperationCard`, `ShellSpaceUI`.
- `src/screens/` — `HomeScreen`, `MachinesScreen`, `AppCatalogScreen`, `DesktopToolsScreen`, `StorageScreen`, `DesktopEnvironmentScreen`, `WelcomeScreen`, `SetupProgressScreen`.

## Packaging for Android (`com.shellspace.desktop`)

See [RELEASING.md](../RELEASING.md) for packaging `dist/` into a signed Android APK and
publishing a GitHub release (`v0.5`).
