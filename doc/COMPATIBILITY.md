# ShellSpace Compatibility & Troubleshooting

## GPU Acceleration Matrix

| Device GPU | Non-Root Native Mode | Rooted Chroot Mode | Legacy `termux-linux-setup.sh` |
|---|---|---|---|
| **Qualcomm Adreno** (`/dev/kgsl-3d0`) | Turnip (`mesa-vulkan-icd-freedreno`) + Zink (`GALLIUM_DRIVER=zink`) | Software (`LIBGL_ALWAYS_SOFTWARE=true`, `GALLIUM_DRIVER=llvmpipe`) | Turnip + Zink (`GPU_DRIVER=freedreno`) |
| **ARM Mali / PowerVR / Other** | Software (`llvmpipe` / `swrast`) | Software (`llvmpipe`) | Software (`llvmpipe`) |

## Android Background Process Restrictions

Android 12+ devices (MIUI, One UI, ColorOS, stock Android 13+) enforce **Phantom Process Killer** and aggressive battery optimization limits that can terminate background X11/Linux child processes.

1. In ShellSpace **Settings → Battery optimization**, grant unrestricted background execution.
2. In Android **Settings → Developer Options**, disable child-process restrictions (often labeled **"Disable child process restrictions"**) if sessions still drop unexpectedly.

## Electron, Chromium & VLC Root Checks

In rooted chroot or PRoot containers running as `uid 0` (`root`), Electron/Chromium apps (VS Code, Chromium, Obsidian, Discord) fail with `Running as root without --no-sandbox is not supported`, and VLC blocks startup as root.

See [APP_TROUBLESHOOTING.md](../APP_TROUBLESHOOTING.md) for automatic `apt`/`dpkg` hook patching and manual wrapper / binary-patch instructions.

## External Displays

- **USB-C DisplayPort Alt Mode**: Connect a USB-C to HDMI adapter directly.
- **Raspberry Pi Zero 2W VNC Bridge** (for USB 2.0 phones without video out): Enable USB tethering on the phone and run [pi-launch_phone.sh](../pi-launch_phone.sh) on the Raspberry Pi over a VNC session.
