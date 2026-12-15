import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  DesktopSnapshot,
  DISPLAY_PRESETS,
  INITIAL_UPGRADABLE_PACKAGES,
  MachineVMInstance,
  MachineVMTemplate,
  PackageItem,
  REPOSITORY_PACKAGES,
  VM_CATALOG_TEMPLATES,
} from '../data/catalog';

export type ThemeMode = 'navy' | 'material' | 'light' | 'system';

export type AppScreen =
  | 'welcome'
  | 'setup'
  | 'home'
  | 'machines'
  | 'catalog'
  | 'desktopTools'
  | 'storage'
  | 'desktopView';

export interface PackageOperationResult {
  package: string;
  displayName: string;
  removed: boolean;
  cancelled: boolean;
  ok: boolean;
  message: string;
}

export interface StorageStats {
  system: number;
  vms: number;
  home: number;
  cache: number;
  deviceFree: number;
  deviceTotal: number;
  packages: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'success' | 'error' | 'warning';
}

interface PersistedData {
  themeMode: ThemeMode;
  isBootstrapped: boolean;
  hasRoot: boolean;
  installedDistro: string;
  installedDE: string;
  selectedDistro: string;
  selectedDE: string;
  displayPreset: string;
  autoStartDesktop: boolean;
  installedPackageNames: string[];
  upgradableNames: string[];
  optionalApps: Record<string, boolean>;
  dockPackages: string[];
  snapshots: DesktopSnapshot[];
  vms: MachineVMInstance[];
  cacheBytes: number;
  isDefaultLauncher: boolean;
  batteryUnrestricted: boolean;
}

const STORAGE_KEY = 'shellspace_v05_state';

const DEFAULT_VMS: MachineVMInstance[] = [
  {
    id: 'vm-ubuntu-main',
    templateId: 'ubuntu-24-04-arm64',
    name: 'Ubuntu 24.04 Workstation',
    distro: 'ubuntu',
    version: '24.04.2 Noble',
    arch: 'aarch64',
    engine: 'qemu-kvm',
    imageUrl: VM_CATALOG_TEMPLATES[0].imageUrl,
    sha256Prefix: VM_CATALOG_TEMPLATES[0].sha256Prefix,
    vcpu: 4,
    ramGB: 4,
    diskGB: 24,
    status: 'stopped',
    gpuAccel: 'Turnip/VirGL',
    networkMode: 'NAT (SLIRP)',
    packageManager: 'apt',
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
    verified: true,
  },
  {
    id: 'vm-alpine-micro',
    templateId: 'alpine-3-21-virt',
    name: 'Alpine Docker Host',
    distro: 'alpine',
    version: '3.21.3 Virt',
    arch: 'aarch64',
    engine: 'qemu-kvm',
    imageUrl: VM_CATALOG_TEMPLATES[2].imageUrl,
    sha256Prefix: VM_CATALOG_TEMPLATES[2].sha256Prefix,
    vcpu: 2,
    ramGB: 1,
    diskGB: 8,
    status: 'stopped',
    gpuAccel: 'VirtIO-GPU',
    networkMode: 'NAT (SLIRP)',
    packageManager: 'apk',
    createdAt: Date.now() - 1000 * 60 * 60 * 14,
    verified: true,
  },
];

const DEFAULT_PERSISTED: PersistedData = {
  themeMode: 'navy',
  isBootstrapped: true,
  hasRoot: false,
  installedDistro: 'ubuntu',
  installedDE: 'xfce4',
  selectedDistro: 'ubuntu',
  selectedDE: 'xfce4',
  displayPreset: 'scaled_150',
  autoStartDesktop: false,
  installedPackageNames: [
    'firefox',
    'qemu-system-aarch64',
    'git',
    'python3',
    'curl',
    'htop',
    'thunar',
  ],
  upgradableNames: ['git', 'python3', 'qemu-system-aarch64'],
  optionalApps: { 'proot-distro': false },
  dockPackages: ['com.android.chrome', 'com.google.android.apps.docs', 'com.github.android'],
  snapshots: [
    {
      name: 'baseline-xfce4-v0.5',
      created: Date.now() - 1000 * 60 * 60 * 24 * 2,
      sizeBytes: 384 * 1024 * 1024,
      distro: 'ubuntu',
      de: 'xfce4',
    },
  ],
  vms: DEFAULT_VMS,
  cacheBytes: 248 * 1024 * 1024,
  isDefaultLauncher: false,
  batteryUnrestricted: false,
};

function loadPersisted(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return {
      ...DEFAULT_PERSISTED,
      ...parsed,
      vms: parsed.vms && parsed.vms.length > 0 ? parsed.vms : DEFAULT_VMS,
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

export interface AppContextValue {
  screen: AppScreen;
  navigate: (screen: AppScreen) => void;
  goBack: () => void;

  themeMode: ThemeMode;
  effectiveTheme: 'navy' | 'material' | 'light';
  isDarkMode: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;

  isBootstrapped: boolean;
  isSetupComplete: boolean;
  isDEInstalled: boolean;
  isRunning: boolean;
  hasRoot: boolean;
  installedDistro: string;
  installedDE: string;
  selectedDistro: string;
  selectedDE: string;
  displayPreset: string;
  displayPresetLabel: string;
  autoStartDesktop: boolean;
  appVersion: string;
  deviceInfo: {
    graphicsMode: string;
    brand: string;
    model: string;
    availableStorageMB: number;
  };
  isDefaultLauncher: boolean;
  batteryUnrestricted: boolean;
  setDefaultLauncher: (val: boolean) => void;
  setBatteryUnrestricted: (val: boolean) => void;

  setSelectedDistro: (d: string) => void;
  setSelectedDE: (de: string) => void;
  setDisplayPreset: (preset: string) => void;
  setAutoStartDesktop: (v: boolean) => void;

  setupProgress: number;
  setupStatus: string;
  setupLog: string;
  isSettingUp: boolean;
  setupError: string | null;
  runSetup: (opts: { useRoot: boolean; distro: string; de: string }) => Promise<void>;
  resetSetup: () => void;

  startLinux: () => void;
  stopLinux: () => void;
  openDesktopView: () => void;

  // Virtual Machines & Containers
  vms: MachineVMInstance[];
  activeVmConsoleId: string | null;
  setActiveVmConsoleId: (id: string | null) => void;
  createVM: (template: MachineVMTemplate, custom: { name: string; vcpu: number; ramGB: number; diskGB: number; gpuAccel: MachineVMInstance['gpuAccel']; networkMode: MachineVMInstance['networkMode'] }) => void;
  toggleVMStatus: (id: string, nextStatus: MachineVMInstance['status']) => void;
  deleteVM: (id: string) => void;
  verifyAllSources: () => Promise<{ packagesChecked: number; vmsChecked: number; allValid: boolean }>;

  // Terminal
  terminalLines: string[];
  isProotTerminal: boolean;
  setProotTerminal: (proot: boolean) => void;
  executeCommand: (cmd: string) => void;
  clearTerminal: () => void;
  interruptCommand: () => void;
  startDebianShell: () => void;

  // Packages & App Store
  installedPackageNames: string[];
  upgradablePackages: PackageItem[];
  optionalApps: Record<string, boolean>;
  activePackage: string | null;
  activePackageName: string;
  packageRemoving: boolean;
  packageCancelling: boolean;
  packageProgress: number;
  packageStatus: string;
  packageLog: string;
  lastPackageResult: PackageOperationResult | null;
  installPackage: (pkgName: string, displayName?: string) => Promise<boolean>;
  removePackage: (pkgName: string, displayName?: string) => Promise<boolean>;
  installOptionalApp: (appId: string, displayName: string) => Promise<boolean>;
  updateAllPackages: () => Promise<boolean>;
  cancelPackageOperation: () => void;
  dismissPackageResult: () => void;

  // Dock & Snapshots
  dockPackages: string[];
  saveDockPackages: (pkgs: string[]) => void;
  snapshots: DesktopSnapshot[];
  createSnapshot: () => Promise<void>;
  restoreSnapshot: (name: string) => Promise<void>;
  deleteSnapshot: (name: string) => void;

  // Storage
  storageStats: StorageStats;
  cleanPackageCache: () => Promise<number>;

  // Updates
  isCheckingUpdate: boolean;
  updateCheckResult: string | null;
  checkForUpdate: () => Promise<void>;

  // Toast
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const UPDATES_OPERATION = '__updates__';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persisted, setPersisted] = useState<PersistedData>(() => loadPersisted());
  const [historyStack, setHistoryStack] = useState<AppScreen[]>(() => {
    const init = loadPersisted();
    return [init.isBootstrapped && init.installedDE ? 'home' : 'welcome'];
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  const [isRunning, setIsRunning] = useState(false);
  const [activeVmConsoleId, setActiveVmConsoleId] = useState<string | null>(null);

  const [setupProgress, setSetupProgress] = useState(0);
  const [setupStatus, setSetupStatus] = useState('');
  const [setupLog, setSetupLog] = useState('');
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [terminalLines, setTerminalLines] = useState<string[]>([
    'ShellSpace v0.5 Linux & VM Terminal',
    'Type "help" for commands (neofetch, apt list, apt show <pkg>, virsh list, qemu-system-aarch64 --version).',
    '',
  ]);
  const [isProotTerminal, setIsProotTerminal] = useState(false);
  const [cwd, setCwd] = useState('/home/shellspace');

  const [activePackage, setActivePackage] = useState<string | null>(null);
  const [activePackageName, setActivePackageName] = useState('');
  const [packageRemoving, setPackageRemoving] = useState(false);
  const [packageCancelling, setPackageCancelling] = useState(false);
  const [packageProgress, setPackageProgress] = useState(0);
  const [packageStatus, setPackageStatus] = useState('');
  const [packageLog, setPackageLog] = useState('');
  const [lastPackageResult, setLastPackageResult] = useState<PackageOperationResult | null>(null);
  const cancelFlagRef = useRef(false);

  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateCheckResult, setUpdateCheckResult] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage quota errors
    }
  }, [persisted]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const effectiveTheme: 'navy' | 'material' | 'light' =
    persisted.themeMode === 'system'
      ? systemPrefersDark
        ? 'navy'
        : 'light'
      : persisted.themeMode;

  const isDarkMode = effectiveTheme !== 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-navy', 'theme-material', 'theme-light', 'dark');
    root.classList.add(`theme-${effectiveTheme}`);
    if (isDarkMode) root.classList.add('dark');
  }, [effectiveTheme, isDarkMode]);

  useEffect(() => {
    if (persisted.autoStartDesktop && persisted.isBootstrapped && persisted.installedDE) {
      setIsRunning(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const screen = historyStack[historyStack.length - 1];

  const navigate = useCallback((next: AppScreen) => {
    setHistoryStack((prev) => {
      if (next === 'home' || next === 'welcome') {
        return [next];
      }
      if (prev[prev.length - 1] === next) return prev;
      return [...prev, next];
    });
  }, []);

  const goBack = useCallback(() => {
    setHistoryStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setPersisted((p) => ({ ...p, themeMode }));
  }, []);

  const cycleThemeMode = useCallback(() => {
    setPersisted((p) => {
      const order: ThemeMode[] = ['navy', 'material', 'light'];
      const current = p.themeMode === 'system' ? 'navy' : p.themeMode;
      const next = order[(order.indexOf(current) + 1) % order.length];
      return { ...p, themeMode: next };
    });
  }, []);

  const setSelectedDistro = useCallback((selectedDistro: string) => {
    setPersisted((p) => ({ ...p, selectedDistro }));
  }, []);

  const setSelectedDE = useCallback((selectedDE: string) => {
    setPersisted((p) => ({ ...p, selectedDE }));
  }, []);

  const setDisplayPreset = useCallback((displayPreset: string) => {
    setPersisted((p) => ({ ...p, displayPreset }));
  }, []);

  const setAutoStartDesktop = useCallback((autoStartDesktop: boolean) => {
    setPersisted((p) => ({ ...p, autoStartDesktop }));
  }, []);

  const setDefaultLauncher = useCallback((isDefaultLauncher: boolean) => {
    setPersisted((p) => ({ ...p, isDefaultLauncher }));
  }, []);

  const setBatteryUnrestricted = useCallback((batteryUnrestricted: boolean) => {
    setPersisted((p) => ({ ...p, batteryUnrestricted }));
  }, []);

  const displayPresetLabel =
    DISPLAY_PRESETS.find((p) => p.id === persisted.displayPreset)?.label ?? 'Balanced (150%)';

  const runSetup = useCallback(
    async ({ useRoot, distro, de }: { useRoot: boolean; distro: string; de: string }) => {
      setSetupError(null);
      setIsSettingUp(true);
      setSetupProgress(0);
      setSetupLog('');

      const targetTemplate =
        VM_CATALOG_TEMPLATES.find((t) => t.distro === distro) ?? VM_CATALOG_TEMPLATES[0];

      const steps = useRoot
        ? [
            { p: 0.1, status: 'Verifying elevated kernel access...', log: '[init] Root shell confirmed; preparing isolated chroot prefix\n' },
            { p: 0.28, status: `Fetching ${targetTemplate.name} rootfs...`, log: `[fetch] GET ${targetTemplate.imageUrl}\n[sha256] Verified digest ${targetTemplate.sha256Prefix}... OK\n` },
            { p: 0.52, status: 'Extracting Linux root filesystem...', log: '[tar] Extracting rootfs to /data/data/com.shellspace.desktop/files/rootfs\n[mount] Binding /proc, /sys, /dev, /dev/pts\n' },
            { p: 0.78, status: `Installing ${de.toUpperCase()} & QEMU/KVM runtime...`, log: `[apt] Installing ${de} xorg-server mesa-vulkan-drivers qemu-system-arm\n[apt] Configuring display session on DISPLAY=:0\n` },
            { p: 1.0, status: 'Workstation ready', log: '[done] ShellSpace v0.5 workstation configured.\n' },
          ]
        : [
            { p: 0.12, status: 'Initializing ARM64 Linux bootstrap...', log: '[bootstrap] Extracting ARM64 userspace into /data/data/com.shellspace.desktop/files/usr\n[net] Verifying package repository mirrors\n' },
            { p: 0.34, status: 'Syncing Ubuntu, X11, and TUR repositories...', log: '[apt] Hit:1 https://ports.ubuntu.com/ubuntu-ports noble InRelease\n[apt] Hit:2 https://packages.termux.dev/apt/termux-x11 x11 InRelease\n[apt] Reading package lists... Done\n' },
            { p: 0.64, status: `Installing ${de.toUpperCase()} & Mesa Turnip/Zink...`, log: `[pkg] Installing ${de} thunar qemu-system-aarch64 mesa-vulkan-icd-freedreno\n[pkg] Setting up desktop packages...\n` },
            { p: 0.88, status: 'Applying ShellSpace Dark Navy desktop profile...', log: '[profile] Writing desktop theme, panel layout, and panther wallpaper\n[bridge] Configuring Android App Bridge launchers\n' },
            { p: 1.0, status: 'Workstation ready', log: '[done] ShellSpace v0.5 is ready to launch.\n' },
          ];

      for (const step of steps) {
        await new Promise((r) => setTimeout(r, 460));
        setSetupProgress(step.p);
        setSetupStatus(step.status);
        setSetupLog((prev) => prev + step.log);
      }

      setPersisted((prev) => ({
        ...prev,
        isBootstrapped: true,
        hasRoot: useRoot,
        installedDistro: useRoot ? `${distro}-chroot` : distro,
        installedDE: de,
        selectedDistro: distro,
        selectedDE: de,
      }));
      setIsSettingUp(false);
    },
    []
  );

  const resetSetup = useCallback(() => {
    setIsRunning(false);
    setPersisted((prev) => ({
      ...prev,
      isBootstrapped: false,
      installedDE: '',
      installedDistro: '',
    }));
    navigate('welcome');
  }, [navigate]);

  const startLinux = useCallback(() => {
    setIsRunning(true);
    showToast('Linux Desktop started on DISPLAY=:0', 'success');
  }, [showToast]);

  const stopLinux = useCallback(() => {
    setIsRunning(false);
    showToast('Linux server stopped', 'default');
  }, [showToast]);

  const openDesktopView = useCallback(() => {
    if (!isRunning) setIsRunning(true);
    navigate('desktopView');
  }, [isRunning, navigate]);

  // VM Actions
  const createVM = useCallback(
    (
      template: MachineVMTemplate,
      custom: {
        name: string;
        vcpu: number;
        ramGB: number;
        diskGB: number;
        gpuAccel: MachineVMInstance['gpuAccel'];
        networkMode: MachineVMInstance['networkMode'];
      }
    ) => {
      const instance: MachineVMInstance = {
        id: `vm-${Date.now()}`,
        templateId: template.id,
        name: custom.name.trim() || template.name,
        distro: template.distro,
        version: template.version,
        arch: template.arch,
        engine: template.engine,
        imageUrl: template.imageUrl,
        sha256Prefix: template.sha256Prefix,
        vcpu: custom.vcpu,
        ramGB: custom.ramGB,
        diskGB: custom.diskGB,
        status: 'stopped',
        gpuAccel: custom.gpuAccel,
        networkMode: custom.networkMode,
        packageManager: template.packageManager,
        createdAt: Date.now(),
        verified: true,
      };
      setPersisted((prev) => ({ ...prev, vms: [instance, ...prev.vms] }));
      showToast(`Created VM "${instance.name}" (${template.arch})`, 'success');
    },
    [showToast]
  );

  const toggleVMStatus = useCallback(
    (id: string, nextStatus: MachineVMInstance['status']) => {
      setPersisted((prev) => ({
        ...prev,
        vms: prev.vms.map((vm) => (vm.id === id ? { ...vm, status: nextStatus } : vm)),
      }));
      const target = persisted.vms.find((v) => v.id === id);
      if (target) {
        const verb = nextStatus === 'running' ? 'Started' : nextStatus === 'paused' ? 'Paused' : 'Stopped';
        showToast(`${verb} ${target.name}`, nextStatus === 'running' ? 'success' : 'default');
      }
    },
    [persisted.vms, showToast]
  );

  const deleteVM = useCallback(
    (id: string) => {
      setPersisted((prev) => ({
        ...prev,
        vms: prev.vms.filter((v) => v.id !== id),
      }));
      showToast('Virtual machine deleted');
    },
    [showToast]
  );

  const verifyAllSources = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 600));
    const packagesChecked = REPOSITORY_PACKAGES.length;
    const vmsChecked = VM_CATALOG_TEMPLATES.length;
    const allValid =
      REPOSITORY_PACKAGES.every((p) => Boolean(p.name && p.sourceUrl && p.installCmd)) &&
      VM_CATALOG_TEMPLATES.every((v) => Boolean(v.imageUrl.startsWith('http') && v.sha256Prefix));
    return { packagesChecked, vmsChecked, allValid };
  }, []);

  // Terminal commands
  const executeCommand = useCallback(
    (rawCmd: string) => {
      const cmd = rawCmd.trim();
      if (!cmd) return;

      const activeVm = activeVmConsoleId
        ? persisted.vms.find((v) => v.id === activeVmConsoleId)
        : null;

      const promptPrefix = activeVm
        ? `root@${activeVm.distro}:~# `
        : isProotTerminal
        ? 'root@debian:~# '
        : '$ ';
      const nextLines: string[] = [`${promptPrefix}${cmd}`];

      const [bin, ...args] = cmd.split(/\s+/);

      switch (bin) {
        case 'help':
          nextLines.push(
            'Available commands:',
            '  neofetch                     Display ShellSpace v0.5 system summary',
            '  uname -a                     Show Linux kernel and architecture',
            '  ls / pwd / cd / whoami       Navigate filesystem',
            '  apt list                     List installed Linux & VM packages',
            '  apt show <pkg>               Inspect upstream repo, command & dependencies',
            '  apt search <query>           Search verified Linux repository',
            '  virsh list                   Show configured QEMU/KVM & Container VMs',
            '  qemu-system-aarch64 --version Show QEMU hypervisor version',
            '  proot-distro list            List rootless PRoot Linux distributions',
            '  df -h / free -h              Disk and RAM status',
            '  clear                        Clear terminal output'
          );
          break;
        case 'clear':
          setTerminalLines(['ShellSpace v0.5 Linux & VM Terminal', 'Type "help" for available commands.', '']);
          return;
        case 'pwd':
          nextLines.push(isProotTerminal || activeVm ? '/root' : cwd);
          break;
        case 'whoami':
          nextLines.push(isProotTerminal || activeVm || persisted.hasRoot ? 'root' : 'shellspace');
          break;
        case 'uname':
          nextLines.push(
            args.includes('-a')
              ? `Linux shellspace 6.6.48-lts-arm64 #1 SMP PREEMPT ${activeVm?.arch ?? 'aarch64'} GNU/Linux`
              : 'Linux'
          );
          break;
        case 'date':
          nextLines.push(new Date().toString());
          break;
        case 'echo':
          nextLines.push(args.join(' '));
          break;
        case 'ls':
          nextLines.push('Desktop   Documents   Downloads   Projects   VMs   scripts');
          break;
        case 'cd': {
          const target = args[0] || '/home/shellspace';
          const resolved = target.startsWith('/')
            ? target
            : target === '~'
            ? '/home/shellspace'
            : `${cwd.replace(/\/$/, '')}/${target}`;
          setCwd(resolved);
          break;
        }
        case 'qemu-system-aarch64':
        case 'qemu-system-x86_64':
          nextLines.push(
            'QEMU emulator version 9.2.0 (ShellSpace ARM64/KVM build)',
            'Copyright (c) 2003-2025 Fabrice Bellard and the QEMU Project developers'
          );
          break;
        case 'virsh':
          if (args[0] === 'list') {
            nextLines.push(
              ' Id   Name                         Engine     Arch      State',
              '------------------------------------------------------------------',
              ...persisted.vms.map((v, i) =>
                ` ${String(i + 1).padEnd(4)} ${v.name.slice(0, 27).padEnd(28)} ${v.engine.padEnd(10)} ${v.arch.padEnd(9)} ${v.status}`
              )
            );
          } else {
            nextLines.push('Usage: virsh list');
          }
          break;
        case 'proot-distro':
          nextLines.push(
            'Supported distributions (proot-distro):',
            '  * Ubuntu 24.04.2 LTS (ubuntu)',
            '  * Debian 12.9 Bookworm (debian)',
            '  * Alpine Linux 3.21 (alpine)',
            '  * Fedora 41 (fedora)',
            '  * Arch Linux ARM (archlinux)'
          );
          break;
        case 'free':
          nextLines.push(
            '               total        used        free      shared  buff/cache   available',
            'Mem:           12Gi       3.2Gi       5.1Gi       210Mi       3.7Gi       8.3Gi',
            'Swap:         4.0Gi        12Mi       4.0Gi'
          );
          break;
        case 'df':
          nextLines.push(
            'Filesystem       Size  Used Avail Use% Mounted on',
            '/data/shellspace 128G   46G   82G  36% /',
            '/data/vms         64G   14G   50G  22% /var/lib/libvirt/images'
          );
          break;
        case 'neofetch':
          nextLines.push(
            '      /\\___/\\    ShellSpace v0.5.0',
            '     ( o   o )   ----------------------------',
            `     (  =^=  )   OS:      ${activeVm ? `${activeVm.name} (${activeVm.arch})` : `${persisted.installedDistro || 'Ubuntu 24.04'} (aarch64)`}`,
            `      )     (    DE:      ${(persisted.installedDE || 'xfce4').toUpperCase()} · ${displayPresetLabel}`,
            `     (       )   Theme:   ${effectiveTheme === 'material' ? 'Material Android Native' : effectiveTheme === 'navy' ? 'Dark Navy Blue' : 'Slate Light'}`,
            `                 VMs:     ${persisted.vms.filter((v) => v.status === 'running').length} running / ${persisted.vms.length} configured`,
            `                 Pkgs:    ${persisted.installedPackageNames.length} verified packages installed`
          );
          break;
        case 'apt':
        case 'pkg': {
          const sub = args[0];
          if (sub === 'list') {
            nextLines.push(
              'Listing verified packages... Done',
              ...persisted.installedPackageNames.map((n) => {
                const info = REPOSITORY_PACKAGES.find((p) => p.name === n);
                return `${n}/${info?.repo ?? 'ubuntu-main'} ${info?.version ?? 'latest'} ${info?.arch ?? 'aarch64'} [installed]`;
              })
            );
          } else if (sub === 'show' && args[1]) {
            const pkg = REPOSITORY_PACKAGES.find((p) => p.name === args[1]);
            if (pkg) {
              nextLines.push(
                `Package: ${pkg.name}`,
                `Version: ${pkg.version}`,
                `Architecture: ${pkg.arch}`,
                `Repository: ${pkg.repo}`,
                `Source: ${pkg.sourceUrl}`,
                `Install-Cmd: ${pkg.installCmd}`,
                `Depends: ${pkg.dependencies.join(', ')}`,
                `Description: ${pkg.description}`
              );
            } else {
              nextLines.push(`E: No package found matching "${args[1]}"`);
            }
          } else if (sub === 'search' && args[1]) {
            const q = args.slice(1).join(' ').toLowerCase();
            const hits = REPOSITORY_PACKAGES.filter(
              (p) => p.name.includes(q) || p.description.toLowerCase().includes(q)
            );
            if (hits.length === 0) {
              nextLines.push(`No packages matching "${q}".`);
            } else {
              nextLines.push(...hits.map((h) => `${h.name} (${h.version}) - ${h.description}`));
            }
          } else if (sub === 'update') {
            nextLines.push(
              'Hit:1 https://ports.ubuntu.com/ubuntu-ports noble InRelease',
              'Hit:2 https://packages.termux.dev/apt/termux-x11 x11 InRelease',
              'Hit:3 https://tur.kcubeterm.com tur-packages InRelease',
              `Reading package lists... Done (${persisted.upgradableNames.length} packages upgradable)`
            );
          } else {
            nextLines.push(`Use Linux App Store or run: apt list | apt show <pkg> | apt search <term> | apt update`);
          }
          break;
        }
        case 'start-debian':
          if (persisted.optionalApps['proot-distro']) {
            setIsProotTerminal(true);
            nextLines.push('Entering Debian 12.9 (bookworm) PRoot environment...');
          } else {
            nextLines.push('Debian PRoot Container not installed. Install it from Linux App Store.');
          }
          break;
        case 'exit':
          if (activeVmConsoleId) {
            setActiveVmConsoleId(null);
            nextLines.push('Disconnected from VM serial console.');
          } else if (isProotTerminal) {
            setIsProotTerminal(false);
            nextLines.push('Exited Debian PRoot shell.');
          } else {
            nextLines.push('logout');
          }
          break;
        default:
          nextLines.push(`bash: ${bin}: command not found (type 'help' for commands)`);
      }

      setTerminalLines((prev) => [...prev, ...nextLines, '']);
    },
    [activeVmConsoleId, cwd, displayPresetLabel, effectiveTheme, isProotTerminal, persisted]
  );

  const clearTerminal = useCallback(() => {
    setTerminalLines(['ShellSpace v0.5 Linux & VM Terminal', 'Type "help" for available commands.', '']);
  }, []);

  const interruptCommand = useCallback(() => {
    setTerminalLines((prev) => [...prev, '^C']);
  }, []);

  const startDebianShell = useCallback(() => {
    setActiveVmConsoleId(null);
    setIsProotTerminal(true);
    setTerminalLines([
      'ShellSpace Debian 12.9 (bookworm aarch64) PRoot Shell',
      'root@debian:~# ',
    ]);
  }, []);

  const runPackageOp = useCallback(
    async (
      pkgId: string,
      displayName: string,
      removing: boolean,
      onComplete: () => void
    ): Promise<boolean> => {
      if (activePackage) return false;
      cancelFlagRef.current = false;
      const pkgMeta = REPOSITORY_PACKAGES.find((p) => p.name === pkgId);
      setActivePackage(pkgId);
      setActivePackageName(displayName);
      setPackageRemoving(removing);
      setPackageCancelling(false);
      setPackageProgress(0.06);
      setPackageStatus(removing ? 'Checking reverse dependencies...' : `Resolving ${displayName}...`);
      setPackageLog('');

      const stages = removing
        ? [
            { p: 0.3, s: `Checking dependencies for ${displayName}...`, l: `Reading package database...\n` },
            { p: 0.72, s: `Removing ${pkgId}...`, l: `Removing ${pkgId} (${pkgMeta?.version ?? 'installed'})...\n` },
            { p: 1.0, s: 'Updating desktop entries...', l: `Removed ${pkgId} cleanly.\n` },
          ]
        : [
            {
              p: 0.24,
              s: `Fetching from ${pkgMeta?.repo ?? 'upstream repo'}...`,
              l: `Exec: ${pkgMeta?.installCmd ?? `apt install -y ${pkgId}`}\nGet:1 ${pkgMeta?.sourceUrl ?? 'https://ports.ubuntu.com'}\n`,
            },
            {
              p: 0.56,
              s: `Verifying checksum & dependencies...`,
              l: `Depends: ${(pkgMeta?.dependencies ?? ['libc6']).join(', ')}\nSHA256 verified OK.\n`,
            },
            {
              p: 0.84,
              s: `Unpacking ${displayName}...`,
              l: `Unpacking ${pkgId} (${pkgMeta?.version ?? 'latest'})...\nSetting up ${pkgId}...\n`,
            },
            {
              p: 1.0,
              s: 'Syncing application launcher...',
              l: `Registered ${displayName} in ShellSpace desktop menu.\n`,
            },
          ];

      for (const st of stages) {
        await new Promise((r) => setTimeout(r, 380));
        if (cancelFlagRef.current && !removing) {
          setActivePackage(null);
          setPackageCancelling(false);
          setLastPackageResult({
            package: pkgId,
            displayName,
            removed: false,
            cancelled: true,
            ok: false,
            message:
              pkgId === UPDATES_OPERATION
                ? 'Update cancelled'
                : `${displayName} installation cancelled`,
          });
          return false;
        }
        setPackageProgress(st.p);
        setPackageStatus(st.s);
        setPackageLog((prev) => prev + st.l);
      }

      onComplete();
      setActivePackage(null);
      setPackageCancelling(false);
      setLastPackageResult({
        package: pkgId,
        displayName,
        removed: removing,
        cancelled: false,
        ok: true,
        message:
          pkgId === UPDATES_OPERATION
            ? 'All packages updated'
            : removing
            ? `${displayName} removed`
            : `${displayName} installed`,
      });
      return true;
    },
    [activePackage]
  );

  const installPackage = useCallback(
    async (pkgName: string, displayName?: string) => {
      const pkg = REPOSITORY_PACKAGES.find((p) => p.name === pkgName);
      const label = displayName ?? pkg?.displayName ?? pkgName;
      return runPackageOp(pkgName, label, false, () => {
        setPersisted((prev) => ({
          ...prev,
          installedPackageNames: prev.installedPackageNames.includes(pkgName)
            ? prev.installedPackageNames
            : [...prev.installedPackageNames, pkgName],
          upgradableNames: prev.upgradableNames.filter((n) => n !== pkgName),
          cacheBytes: prev.cacheBytes + (pkg?.sizeMB ?? 24) * 1024 * 1024 * 0.22,
        }));
      });
    },
    [runPackageOp]
  );

  const removePackage = useCallback(
    async (pkgName: string, displayName?: string) => {
      const pkg = REPOSITORY_PACKAGES.find((p) => p.name === pkgName);
      const label = displayName ?? pkg?.displayName ?? pkgName;
      return runPackageOp(pkgName, label, true, () => {
        setPersisted((prev) => ({
          ...prev,
          installedPackageNames: prev.installedPackageNames.filter((n) => n !== pkgName),
        }));
      });
    },
    [runPackageOp]
  );

  const installOptionalApp = useCallback(
    async (appId: string, displayName: string) => {
      return runPackageOp(appId, displayName, false, () => {
        setPersisted((prev) => ({
          ...prev,
          optionalApps: { ...prev.optionalApps, [appId]: true },
          cacheBytes: prev.cacheBytes + 58 * 1024 * 1024,
        }));
      });
    },
    [runPackageOp]
  );

  const updateAllPackages = useCallback(async () => {
    return runPackageOp(UPDATES_OPERATION, 'packages', false, () => {
      setPersisted((prev) => ({
        ...prev,
        upgradableNames: [],
        cacheBytes: prev.cacheBytes + 18 * 1024 * 1024,
      }));
    });
  }, [runPackageOp]);

  const cancelPackageOperation = useCallback(() => {
    if (!activePackage || packageRemoving) return;
    cancelFlagRef.current = true;
    setPackageCancelling(true);
    setPackageStatus('Cancelling installation...');
  }, [activePackage, packageRemoving]);

  const dismissPackageResult = useCallback(() => {
    setLastPackageResult(null);
  }, []);

  const saveDockPackages = useCallback(
    (dockPackages: string[]) => {
      setPersisted((prev) => ({ ...prev, dockPackages }));
      showToast('Dock updated', 'success');
    },
    [showToast]
  );

  const createSnapshot = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 600));
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const snap: DesktopSnapshot = {
      name: `snapshot-${persisted.installedDE || 'xfce4'}-${stamp}`,
      created: Date.now(),
      sizeBytes: Math.round((320 + persisted.installedPackageNames.length * 26) * 1024 * 1024),
      distro: persisted.installedDistro || 'ubuntu',
      de: persisted.installedDE || 'xfce4',
    };
    setPersisted((prev) => ({ ...prev, snapshots: [snap, ...prev.snapshots] }));
    showToast('Desktop snapshot created', 'success');
  }, [persisted.installedDE, persisted.installedDistro, persisted.installedPackageNames.length, showToast]);

  const restoreSnapshot = useCallback(
    async (name: string) => {
      setIsRunning(false);
      await new Promise((r) => setTimeout(r, 600));
      showToast(`Snapshot "${name}" restored`, 'success');
    },
    [showToast]
  );

  const deleteSnapshot = useCallback(
    (name: string) => {
      setPersisted((prev) => ({
        ...prev,
        snapshots: prev.snapshots.filter((s) => s.name !== name),
      }));
      showToast('Snapshot deleted');
    },
    [showToast]
  );

  const installedSizeBytes = persisted.installedPackageNames.reduce((acc, name) => {
    const pkg = REPOSITORY_PACKAGES.find((p) => p.name === name);
    return acc + (pkg?.sizeMB ?? 25) * 1024 * 1024;
  }, 0);

  const systemBytes =
    1.15 * 1024 * 1024 * 1024 +
    installedSizeBytes +
    (persisted.optionalApps['proot-distro'] ? 412 * 1024 * 1024 : 0);
  const vmBytes = persisted.vms.reduce((acc, v) => acc + v.diskGB * 0.22 * 1024 * 1024 * 1024, 0);
  const homeBytes = 640 * 1024 * 1024 + persisted.snapshots.reduce((a, s) => a + s.sizeBytes, 0);
  const cacheBytes = Math.round(persisted.cacheBytes);
  const deviceTotal = 128 * 1024 * 1024 * 1024;
  const otherAndroid = 36.2 * 1024 * 1024 * 1024;
  const deviceFree = Math.max(0, deviceTotal - otherAndroid - systemBytes - vmBytes - homeBytes - cacheBytes);

  const storageStats: StorageStats = {
    system: Math.round(systemBytes),
    vms: Math.round(vmBytes),
    home: Math.round(homeBytes),
    cache: cacheBytes,
    deviceFree: Math.round(deviceFree),
    deviceTotal,
    packages: persisted.installedPackageNames.length + 148,
  };

  const cleanPackageCache = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 450));
    const freed = Math.round(persisted.cacheBytes);
    setPersisted((prev) => ({ ...prev, cacheBytes: 0 }));
    return freed;
  }, [persisted.cacheBytes]);

  const checkForUpdate = useCallback(async () => {
    setIsCheckingUpdate(true);
    await new Promise((r) => setTimeout(r, 550));
    setIsCheckingUpdate(false);
    setUpdateCheckResult('ShellSpace v0.5.0 is up to date');
    showToast('ShellSpace v0.5.0 is the latest release', 'success');
  }, [showToast]);

  const upgradablePackages = INITIAL_UPGRADABLE_PACKAGES.filter((p) =>
    persisted.upgradableNames.includes(p.name)
  );

  const value: AppContextValue = {
    screen,
    navigate,
    goBack,
    themeMode: persisted.themeMode,
    effectiveTheme,
    isDarkMode,
    setThemeMode,
    cycleThemeMode,
    isBootstrapped: persisted.isBootstrapped,
    isSetupComplete: persisted.isBootstrapped && persisted.installedDE.length > 0,
    isDEInstalled: persisted.installedDE.length > 0,
    isRunning,
    hasRoot: persisted.hasRoot,
    installedDistro: persisted.installedDistro,
    installedDE: persisted.installedDE,
    selectedDistro: persisted.selectedDistro,
    selectedDE: persisted.selectedDE,
    displayPreset: persisted.displayPreset,
    displayPresetLabel,
    autoStartDesktop: persisted.autoStartDesktop,
    appVersion: '0.5.0',
    deviceInfo: {
      graphicsMode: persisted.hasRoot ? 'Mesa llvmpipe (chroot)' : 'Turnip / VirGL Vulkan',
      brand: 'ShellSpace',
      model: 'ARM64 Workstation Runtime',
      availableStorageMB: Math.round(deviceFree / (1024 * 1024)),
    },
    isDefaultLauncher: persisted.isDefaultLauncher,
    batteryUnrestricted: persisted.batteryUnrestricted,
    setDefaultLauncher,
    setBatteryUnrestricted,
    setSelectedDistro,
    setSelectedDE,
    setDisplayPreset,
    setAutoStartDesktop,
    setupProgress,
    setupStatus,
    setupLog,
    isSettingUp,
    setupError,
    runSetup,
    resetSetup,
    startLinux,
    stopLinux,
    openDesktopView,
    vms: persisted.vms,
    activeVmConsoleId,
    setActiveVmConsoleId,
    createVM,
    toggleVMStatus,
    deleteVM,
    verifyAllSources,
    terminalLines,
    isProotTerminal,
    setProotTerminal: setIsProotTerminal,
    executeCommand,
    clearTerminal,
    interruptCommand,
    startDebianShell,
    installedPackageNames: persisted.installedPackageNames,
    upgradablePackages,
    optionalApps: persisted.optionalApps,
    activePackage,
    activePackageName,
    packageRemoving,
    packageCancelling,
    packageProgress,
    packageStatus,
    packageLog,
    lastPackageResult,
    installPackage,
    removePackage,
    installOptionalApp,
    updateAllPackages,
    cancelPackageOperation,
    dismissPackageResult,
    dockPackages: persisted.dockPackages,
    saveDockPackages,
    snapshots: persisted.snapshots,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,
    storageStats,
    cleanPackageCache,
    isCheckingUpdate,
    updateCheckResult,
    checkForUpdate,
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used within AppProvider');
  return ctx;
}
