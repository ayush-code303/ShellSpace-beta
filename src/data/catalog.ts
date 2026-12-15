import appIconUrl from '../assets/images/shellspace_app_icon_1797353537634.jpg';
import mainWallpaperUrl from '../assets/images/shellspace_main_wallpaper_1797353536958.jpg';

export const APP_ICON_SRC = appIconUrl;
export const MAIN_WALLPAPER_SRC = mainWallpaperUrl;

export interface PackageItem {
  name: string;
  displayName: string;
  description: string;
  version: string;
  currentVersion?: string;
  section: string;
  repo: string;
  sourceUrl: string;
  installCmd: string;
  arch: 'aarch64' | 'x86_64' | 'all';
  dependencies: string[];
  gui: boolean;
  removable: boolean;
  sizeMB: number;
  featuredColor?: string;
  iconKey?: string;
  optional?: boolean;
}

export interface MachineVMTemplate {
  id: string;
  name: string;
  distro: string;
  version: string;
  arch: 'aarch64' | 'x86_64';
  engine: 'qemu-kvm' | 'qemu-tcg' | 'proot' | 'chroot';
  imageUrl: string;
  sha256Prefix: string;
  defaultVcpu: number;
  defaultRamGB: number;
  defaultDiskGB: number;
  packageManager: 'apt' | 'apk' | 'dnf' | 'pacman';
  description: string;
}

export interface MachineVMInstance {
  id: string;
  templateId: string;
  name: string;
  distro: string;
  version: string;
  arch: 'aarch64' | 'x86_64';
  engine: 'qemu-kvm' | 'qemu-tcg' | 'proot' | 'chroot';
  imageUrl: string;
  sha256Prefix: string;
  vcpu: number;
  ramGB: number;
  diskGB: number;
  status: 'running' | 'stopped' | 'paused';
  gpuAccel: 'Turnip/VirGL' | 'VirtIO-GPU' | 'llvmpipe';
  networkMode: 'NAT (SLIRP)' | 'Bridged' | 'Host-Only';
  packageManager: 'apt' | 'apk' | 'dnf' | 'pacman';
  createdAt: number;
  verified: boolean;
}

export interface AndroidAppItem {
  package: string;
  label: string;
  color: string;
}

export interface DesktopSnapshot {
  name: string;
  created: number;
  sizeBytes: number;
  distro: string;
  de: string;
}

export interface QuickLaunchItem {
  id: string;
  label: string;
  subtitle: string;
  source: string;
  kind: 'linux' | 'vm' | 'android' | 'folder' | 'setting';
}

export const VM_CATALOG_TEMPLATES: MachineVMTemplate[] = [
  {
    id: 'ubuntu-24-04-arm64',
    name: 'Ubuntu 24.04.2 LTS',
    distro: 'ubuntu',
    version: '24.04.2 Noble',
    arch: 'aarch64',
    engine: 'qemu-kvm',
    imageUrl: 'https://cdimage.ubuntu.com/ubuntu-base/releases/24.04/release/ubuntu-base-24.04.2-base-arm64.tar.gz',
    sha256Prefix: 'e3b0c44298fc1c14',
    defaultVcpu: 4,
    defaultRamGB: 4,
    defaultDiskGB: 24,
    packageManager: 'apt',
    description: 'Long-term support Linux workstation with full APT repositories and Wayland/X11 desktop packages.',
  },
  {
    id: 'debian-12-9-arm64',
    name: 'Debian 12.9 Bookworm',
    distro: 'debian',
    version: '12.9 Stable',
    arch: 'aarch64',
    engine: 'proot',
    imageUrl: 'https://deb.debian.org/debian/dists/bookworm/main/installer-arm64/',
    sha256Prefix: '9f86d081884c7d65',
    defaultVcpu: 4,
    defaultRamGB: 3,
    defaultDiskGB: 16,
    packageManager: 'apt',
    description: 'Rock-solid Debian stable container & VM ideal for development servers and compatibility packages.',
  },
  {
    id: 'alpine-3-21-virt',
    name: 'Alpine Linux 3.21 Virt',
    distro: 'alpine',
    version: '3.21.3 Virt',
    arch: 'aarch64',
    engine: 'qemu-kvm',
    imageUrl: 'https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/aarch64/alpine-virt-3.21.3-aarch64.iso',
    sha256Prefix: '4b227777d4dd1fc6',
    defaultVcpu: 2,
    defaultRamGB: 1,
    defaultDiskGB: 8,
    packageManager: 'apk',
    description: 'Ultra-fast musl/BusyBox micro-VM (~65 MB ISO) optimized for containers, Docker, and networking.',
  },
  {
    id: 'fedora-41-arm64',
    name: 'Fedora 41 Workstation',
    distro: 'fedora',
    version: '41 ARM64',
    arch: 'aarch64',
    engine: 'qemu-kvm',
    imageUrl: 'https://download.fedoraproject.org/pub/fedora/linux/releases/41/Workstation/aarch64/images/Fedora-Workstation-41-1.4.aarch64.raw.xz',
    sha256Prefix: '7d865e959b246691',
    defaultVcpu: 4,
    defaultRamGB: 4,
    defaultDiskGB: 32,
    packageManager: 'dnf',
    description: 'Upstream Linux developer environment featuring DNF5, Podman, and latest kernel toolchains.',
  },
  {
    id: 'arch-arm64',
    name: 'Arch Linux ARM',
    distro: 'arch',
    version: 'Rolling aarch64',
    arch: 'aarch64',
    engine: 'chroot',
    imageUrl: 'http://os.archlinuxarm.org/os/ArchLinuxARM-aarch64-latest.tar.gz',
    sha256Prefix: '2c26b46b68ffc68f',
    defaultVcpu: 4,
    defaultRamGB: 4,
    defaultDiskGB: 20,
    packageManager: 'pacman',
    description: 'Minimal rolling-release Linux distribution with Pacman for custom desktop workflows.',
  },
  {
    id: 'kali-2024-4-arm64',
    name: 'Kali Linux ARM64',
    distro: 'kali',
    version: '2024.4 Rolling',
    arch: 'aarch64',
    engine: 'qemu-kvm',
    imageUrl: 'https://cdimage.kali.org/kali-2024.4/kali-linux-2024.4-installer-arm64.iso',
    sha256Prefix: '5e884898da280471',
    defaultVcpu: 4,
    defaultRamGB: 4,
    defaultDiskGB: 32,
    packageManager: 'apt',
    description: 'Security auditing and penetration testing VM with Wireshark, Nmap, and Metasploit toolkits.',
  },
  {
    id: 'ubuntu-24-04-x86',
    name: 'Ubuntu 24.04 (x86_64 Emulated)',
    distro: 'ubuntu-x86',
    version: '24.04.2 amd64',
    arch: 'x86_64',
    engine: 'qemu-tcg',
    imageUrl: 'https://releases.ubuntu.com/24.04.2/ubuntu-24.04.2-live-server-amd64.iso',
    sha256Prefix: 'd4735e3a265e16ee',
    defaultVcpu: 2,
    defaultRamGB: 4,
    defaultDiskGB: 24,
    packageManager: 'apt',
    description: 'Full x86_64 machine emulation via qemu-system-x86_64 TCG for running amd64-only binaries.',
  },
];

export const FEATURED_PACKAGES: PackageItem[] = [
  {
    name: 'firefox',
    displayName: 'Firefox',
    description: 'Fast, private desktop web browser with hardware compositing.',
    version: '134.0.2',
    section: 'Internet',
    repo: 'ubuntu-main / tur-repo',
    sourceUrl: 'https://packages.ubuntu.com/noble/firefox',
    installCmd: 'apt install -y firefox',
    arch: 'aarch64',
    dependencies: ['libgtk-3-0', 'libdbus-glib-1-2', 'mesa-vulkan-drivers'],
    gui: true,
    removable: true,
    sizeMB: 218,
    featuredColor: '#FF7139',
    iconKey: 'firefox',
  },
  {
    name: 'code-oss',
    displayName: 'Code OSS',
    description: 'Open-source desktop code editor with integrated terminal & extensions.',
    version: '1.96.4',
    section: 'Development',
    repo: 'tur-repo',
    sourceUrl: 'https://github.com/termux-user-repository/tur',
    installCmd: 'pkg install -y code-oss',
    arch: 'aarch64',
    dependencies: ['nodejs', 'libxkbfile1', 'libsecret-1-0'],
    gui: true,
    removable: true,
    sizeMB: 342,
    featuredColor: '#23A8F2',
    iconKey: 'code',
  },
  {
    name: 'qemu-system-aarch64',
    displayName: 'QEMU ARM64 / KVM',
    description: 'Native ARM64 virtual machine hypervisor with KVM & VirtIO-GPU support.',
    version: '9.2.0',
    section: 'Virtualization',
    repo: 'ubuntu-main / qemu-upstream',
    sourceUrl: 'https://packages.ubuntu.com/noble/qemu-system-arm',
    installCmd: 'apt install -y qemu-system-arm qemu-utils',
    arch: 'aarch64',
    dependencies: ['qemu-utils', 'ipxe-qemu', 'seabios', 'qemu-efi-aarch64'],
    gui: false,
    removable: true,
    sizeMB: 148,
    featuredColor: '#3B82F6',
    iconKey: 'vm',
  },
  {
    name: 'qemu-system-x86-64',
    displayName: 'QEMU x86_64 Emulator',
    description: 'Full-system x86_64 machine emulator for running amd64 Linux & OS VMs.',
    version: '9.2.0',
    section: 'Virtualization',
    repo: 'ubuntu-main / qemu-upstream',
    sourceUrl: 'https://packages.ubuntu.com/noble/qemu-system-x86',
    installCmd: 'apt install -y qemu-system-x86 ovmf',
    arch: 'aarch64',
    dependencies: ['qemu-utils', 'ovmf', 'libslirp0'],
    gui: false,
    removable: true,
    sizeMB: 162,
    featuredColor: '#6366F1',
    iconKey: 'vm',
  },
  {
    name: 'libreoffice',
    displayName: 'LibreOffice',
    description: 'Complete office suite for documents, spreadsheets, and presentations.',
    version: '24.8.4',
    section: 'Office',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/libreoffice',
    installCmd: 'apt install -y libreoffice',
    arch: 'aarch64',
    dependencies: ['libreoffice-writer', 'libreoffice-calc', 'libreoffice-impress'],
    gui: true,
    removable: true,
    sizeMB: 620,
    featuredColor: '#18A303',
    iconKey: 'office',
  },
  {
    name: 'gimp',
    displayName: 'GIMP',
    description: 'GNU Image Manipulation Program for retouching and graphic design.',
    version: '2.10.38',
    section: 'Graphics',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/gimp',
    installCmd: 'apt install -y gimp',
    arch: 'aarch64',
    dependencies: ['libgegl-0.4-0', 'libbabl-0.1-0'],
    gui: true,
    removable: true,
    sizeMB: 285,
    featuredColor: '#9A7654',
    iconKey: 'gimp',
  },
  {
    name: 'blender',
    displayName: 'Blender',
    description: 'Open-source 3D modeling, animation, and rendering suite.',
    version: '4.3.2',
    section: 'Graphics',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/blender',
    installCmd: 'apt install -y blender',
    arch: 'aarch64',
    dependencies: ['libopenimageio2.4', 'python3', 'mesa-vulkan-drivers'],
    gui: true,
    removable: true,
    sizeMB: 510,
    featuredColor: '#F5792A',
    iconKey: 'blender',
  },
  {
    name: 'vlc',
    displayName: 'VLC Media Player',
    description: 'Cross-platform multimedia player supporting virtually all codecs.',
    version: '3.0.21',
    section: 'Media',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/vlc',
    installCmd: 'apt install -y vlc',
    arch: 'aarch64',
    dependencies: ['libavcodec60', 'libqt5widgets5'],
    gui: true,
    removable: true,
    sizeMB: 134,
    featuredColor: '#FF8800',
    iconKey: 'vlc',
  },
  {
    name: 'nodejs',
    displayName: 'Node.js + npm',
    description: 'JavaScript runtime built on V8 with npm package manager.',
    version: '22.13.0',
    section: 'Development',
    repo: 'ubuntu-main / nodesource',
    sourceUrl: 'https://packages.ubuntu.com/noble/nodejs',
    installCmd: 'apt install -y nodejs npm',
    arch: 'aarch64',
    dependencies: ['libuv1', 'openssl', 'ca-certificates'],
    gui: false,
    removable: true,
    sizeMB: 68,
    featuredColor: '#68A063',
    iconKey: 'nodejs',
  },
  {
    name: 'python3',
    displayName: 'Python 3 + pip',
    description: 'Python 3.12 interpreter, virtual environments, and pip toolchain.',
    version: '3.12.8',
    section: 'Development',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/python3',
    installCmd: 'apt install -y python3 python3-pip python3-venv',
    arch: 'aarch64',
    dependencies: ['libpython3.12', 'python3-minimal'],
    gui: false,
    removable: true,
    sizeMB: 94,
    featuredColor: '#F59E0B',
    iconKey: 'python',
  },
];

export const OPTIONAL_DEBIAN_PACKAGE: PackageItem = {
  name: 'proot-distro',
  displayName: 'Debian PRoot Container',
  description: 'Run full Debian 12 Bookworm packages in rootless user-space.',
  version: '4.17.1',
  section: 'Virtualization',
  repo: 'termux-main',
  sourceUrl: 'https://github.com/termux/proot-distro',
  installCmd: 'pkg install -y proot-distro && proot-distro install debian',
  arch: 'all',
  dependencies: ['proot', 'tar', 'curl', 'xz-utils'],
  gui: false,
  removable: false,
  sizeMB: 412,
  featuredColor: '#D70A53',
  iconKey: 'debian',
  optional: true,
};

export const REPOSITORY_PACKAGES: PackageItem[] = [
  ...FEATURED_PACKAGES,
  {
    name: 'libvirt-daemon-system',
    displayName: 'Libvirt + virsh',
    description: 'Virtualization management daemon and virsh CLI for QEMU/KVM guests.',
    version: '10.0.0',
    section: 'Virtualization',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/libvirt-daemon-system',
    installCmd: 'apt install -y libvirt-daemon-system libvirt-clients',
    arch: 'aarch64',
    dependencies: ['qemu-utils', 'dnsmasq-base', 'bridge-utils'],
    gui: false,
    removable: true,
    sizeMB: 42,
  },
  {
    name: 'podman',
    displayName: 'Podman Containers',
    description: 'Daemonless OCI container engine compatible with Docker images.',
    version: '5.3.1',
    section: 'Virtualization',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/podman',
    installCmd: 'apt install -y podman crun slirp4netns',
    arch: 'aarch64',
    dependencies: ['crun', 'slirp4netns', 'fuse-overlayfs'],
    gui: false,
    removable: true,
    sizeMB: 78,
  },
  {
    name: 'thunar',
    displayName: 'Thunar File Manager',
    description: 'Fast, lightweight XFCE desktop file manager with archive integration.',
    version: '4.20.0',
    section: 'System',
    repo: 'ubuntu-universe / x11-repo',
    sourceUrl: 'https://packages.ubuntu.com/noble/thunar',
    installCmd: 'apt install -y thunar thunar-archive-plugin',
    arch: 'aarch64',
    dependencies: ['libxfce4ui-2-0', 'exo-utils', 'gvfs'],
    gui: true,
    removable: false,
    sizeMB: 24,
  },
  {
    name: 'git',
    displayName: 'Git',
    description: 'Fast distributed version control system.',
    version: '2.47.1',
    section: 'Development',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/git',
    installCmd: 'apt install -y git',
    arch: 'aarch64',
    dependencies: ['libcurl4', 'zlib1g', 'openssh-client'],
    gui: false,
    removable: true,
    sizeMB: 32,
  },
  {
    name: 'neovim',
    displayName: 'Neovim',
    description: 'Hyperextensible Vim-based terminal text editor with Lua scripting.',
    version: '0.10.3',
    section: 'Development',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/neovim',
    installCmd: 'apt install -y neovim',
    arch: 'aarch64',
    dependencies: ['libluajit-5.1-2', 'libtree-sitter0'],
    gui: false,
    removable: true,
    sizeMB: 28,
  },
  {
    name: 'chromium',
    displayName: 'Chromium',
    description: 'Open-source desktop web browser built for ARM64 Linux.',
    version: '132.0.6834',
    section: 'Internet',
    repo: 'tur-repo',
    sourceUrl: 'https://github.com/termux-user-repository/tur',
    installCmd: 'pkg install -y chromium',
    arch: 'aarch64',
    dependencies: ['libnss3', 'libgbm1', 'mesa-vulkan-drivers'],
    gui: true,
    removable: true,
    sizeMB: 310,
  },
  {
    name: 'inkscape',
    displayName: 'Inkscape',
    description: 'Vector graphics editor for SVG illustration and icon crafting.',
    version: '1.4.0',
    section: 'Graphics',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/inkscape',
    installCmd: 'apt install -y inkscape',
    arch: 'aarch64',
    dependencies: ['libgtkmm-3.0-1v5', 'libcairo2'],
    gui: true,
    removable: true,
    sizeMB: 264,
  },
  {
    name: 'wireshark',
    displayName: 'Wireshark',
    description: 'Network protocol analyzer and deep packet inspection suite.',
    version: '4.4.3',
    section: 'Internet',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/wireshark',
    installCmd: 'apt install -y wireshark',
    arch: 'aarch64',
    dependencies: ['libpcap0.8', 'tshark'],
    gui: true,
    removable: true,
    sizeMB: 175,
  },
  {
    name: 'htop',
    displayName: 'htop',
    description: 'Interactive process viewer and real-time CPU/memory monitor.',
    version: '3.3.0',
    section: 'System',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/htop',
    installCmd: 'apt install -y htop',
    arch: 'aarch64',
    dependencies: ['libncursesw6'],
    gui: false,
    removable: true,
    sizeMB: 6,
  },
  {
    name: 'ffmpeg',
    displayName: 'FFmpeg',
    description: 'Complete multimedia framework to decode, encode, and stream.',
    version: '7.1',
    section: 'Media',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/ffmpeg',
    installCmd: 'apt install -y ffmpeg',
    arch: 'aarch64',
    dependencies: ['libavformat60', 'libswscale7'],
    gui: false,
    removable: true,
    sizeMB: 84,
  },
  {
    name: 'tmux',
    displayName: 'tmux',
    description: 'Terminal multiplexer for split panes and persistent sessions.',
    version: '3.5a',
    section: 'System',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/tmux',
    installCmd: 'apt install -y tmux',
    arch: 'aarch64',
    dependencies: ['libevent-core-2.1-7'],
    gui: false,
    removable: true,
    sizeMB: 8,
  },
  {
    name: 'curl',
    displayName: 'cURL',
    description: 'Command-line tool and library for transferring data with URLs.',
    version: '8.11.1',
    section: 'Internet',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/curl',
    installCmd: 'apt install -y curl',
    arch: 'aarch64',
    dependencies: ['libcurl4', 'openssl'],
    gui: false,
    removable: false,
    sizeMB: 5,
  },
  {
    name: 'openssh-client',
    displayName: 'OpenSSH',
    description: 'Secure shell client, scp, and sftp remote workstation utilities.',
    version: '9.9p1',
    section: 'Internet',
    repo: 'ubuntu-main',
    sourceUrl: 'https://packages.ubuntu.com/noble/openssh-client',
    installCmd: 'apt install -y openssh-client',
    arch: 'aarch64',
    dependencies: ['openssl', 'zlib1g'],
    gui: false,
    removable: true,
    sizeMB: 14,
  },
  {
    name: 'rustc',
    displayName: 'Rust + Cargo',
    description: 'Systems programming language compiler and Cargo package manager.',
    version: '1.84.0',
    section: 'Development',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/rustc',
    installCmd: 'apt install -y rustc cargo',
    arch: 'aarch64',
    dependencies: ['cargo', 'llvm', 'gcc'],
    gui: false,
    removable: true,
    sizeMB: 410,
  },
  {
    name: 'imagemagick',
    displayName: 'ImageMagick',
    description: 'Image conversion, resizing, and batch processing toolkit.',
    version: '7.1.1',
    section: 'Graphics',
    repo: 'ubuntu-universe',
    sourceUrl: 'https://packages.ubuntu.com/noble/imagemagick',
    installCmd: 'apt install -y imagemagick',
    arch: 'aarch64',
    dependencies: ['libmagickcore-6.q16-7'],
    gui: false,
    removable: true,
    sizeMB: 46,
    featuredColor: '#38BDF8',
    iconKey: 'image',
  },
];

export const INITIAL_UPGRADABLE_PACKAGES: PackageItem[] = [
  {
    ...REPOSITORY_PACKAGES.find((p) => p.name === 'git')!,
    currentVersion: '2.46.2',
  },
  {
    ...REPOSITORY_PACKAGES.find((p) => p.name === 'python3')!,
    currentVersion: '3.12.6',
  },
  {
    ...REPOSITORY_PACKAGES.find((p) => p.name === 'qemu-system-aarch64')!,
    currentVersion: '9.1.2',
  },
];

export const SAMPLE_ANDROID_APPS: AndroidAppItem[] = [
  { package: 'com.android.chrome', label: 'Chrome', color: '#4285F4' },
  { package: 'com.google.android.apps.docs', label: 'Google Drive', color: '#34A853' },
  { package: 'com.whatsapp', label: 'WhatsApp', color: '#25D366' },
  { package: 'org.telegram.messenger', label: 'Telegram', color: '#2AABEE' },
  { package: 'com.spotify.music', label: 'Spotify', color: '#1DB954' },
  { package: 'com.discord', label: 'Discord', color: '#5865F2' },
  { package: 'com.google.android.youtube', label: 'YouTube', color: '#FF0000' },
  { package: 'com.android.settings', label: 'Android Settings', color: '#64748B' },
  { package: 'com.google.android.apps.photos', label: 'Photos', color: '#EA4335' },
  { package: 'com.google.android.gm', label: 'Gmail', color: '#EA4335' },
  { package: 'com.slack', label: 'Slack', color: '#7C3AED' },
  { package: 'com.github.android', label: 'GitHub', color: '#6366F1' },
];

export const DISPLAY_PRESETS = [
  { id: 'scaled_150', label: 'Balanced (150%)', title: 'Balanced (150% scaled)', subtitle: 'Recommended for phone screens' },
  { id: 'scaled_125', label: 'Compact (125%)', title: 'Compact (125% scaled)', subtitle: 'More screen space for editors' },
  { id: 'scaled_175', label: 'Large (175%)', title: 'Large (175% scaled)', subtitle: 'Larger touch targets and text' },
  { id: 'native_100', label: 'Native (100%)', title: 'Native (100%)', subtitle: 'Full device pixel resolution' },
  { id: 'exact_1080p', label: '1080p HD (1920×1080)', title: '1080p HD (1920×1080)', subtitle: 'Ideal for external monitors & desktop docks' },
] as const;

export function distroLabel(distro: string): string {
  switch (distro) {
    case 'ubuntu-chroot':
      return 'Ubuntu 24.04 LTS (chroot)';
    case 'ubuntu':
      return 'Ubuntu 24.04 LTS';
    case 'debian':
      return 'Debian 12.9 Bookworm';
    case 'alpine':
      return 'Alpine Linux 3.21';
    case 'fedora':
      return 'Fedora 41 Workstation';
    case 'arch':
      return 'Arch Linux ARM';
    case 'kali':
      return 'Kali Linux 2024.4';
    case 'termux-native':
      return 'Linux Native Userspace';
    default:
      return distro || 'Ubuntu 24.04 LTS';
  }
}

export function deLabel(de: string): string {
  switch (de) {
    case 'xfce4':
      return 'XFCE4';
    case 'lxqt':
      return 'LXQt';
    case 'mate':
      return 'MATE';
    default:
      return de ? de.toUpperCase() : 'XFCE4';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${bytes} B`;
}
