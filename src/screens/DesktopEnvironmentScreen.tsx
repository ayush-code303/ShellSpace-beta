import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Code2,
  Cpu,
  FileCode2,
  Folder,
  Globe,
  Keyboard,
  MousePointer2,
  Play,
  Power,
  Terminal,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppContext';
import {
  APP_ICON_SRC,
  deLabel,
  distroLabel,
  MAIN_WALLPAPER_SRC,
  SAMPLE_ANDROID_APPS,
} from '../data/catalog';

interface DesktopWindow {
  id: 'terminal' | 'files' | 'browser' | 'editor' | 'monitor';
  title: string;
}

const VIRTUAL_FS: Record<string, { name: string; type: 'dir' | 'file'; size: string }[]> = {
  '/home/shellspace': [
    { name: 'Desktop', type: 'dir', size: '4 KB' },
    { name: 'Documents', type: 'dir', size: '12 KB' },
    { name: 'Downloads', type: 'dir', size: '148 MB' },
    { name: 'Projects', type: 'dir', size: '34 MB' },
    { name: 'VMs', type: 'dir', size: '14.2 GB' },
    { name: '.bashrc', type: 'file', size: '3.6 KB' },
  ],
  '/home/shellspace/Projects': [
    { name: 'hello.py', type: 'file', size: '420 B' },
    { name: 'vm-boot.sh', type: 'file', size: '1.1 KB' },
    { name: 'README.md', type: 'file', size: '2.4 KB' },
  ],
  '/home/shellspace/VMs': [
    { name: 'ubuntu-24.04-arm64.qcow2', type: 'file', size: '6.4 GB' },
    { name: 'alpine-3.21-virt.qcow2', type: 'file', size: '1.1 GB' },
  ],
  '/home/shellspace/Documents': [
    { name: 'linux-packages.txt', type: 'file', size: '1.8 KB' },
    { name: 'network-notes.md', type: 'file', size: '4.2 KB' },
  ],
  '/home/shellspace/Desktop': [
    { name: 'shellspace.desktop', type: 'file', size: '310 B' },
  ],
  '/home/shellspace/Downloads': [
    { name: 'noble-server-cloudimg-arm64.img', type: 'file', size: '592 MB' },
  ],
};

export const DesktopEnvironmentScreen: React.FC = () => {
  const {
    goBack,
    stopLinux,
    installedDE,
    installedDistro,
    displayPresetLabel,
    installedPackageNames,
    dockPackages,
    vms,
    deviceInfo,
    terminalLines,
    executeCommand,
    showToast,
  } = useAppState();

  const [openWindows, setOpenWindows] = useState<DesktopWindow[]>([
    { id: 'terminal', title: 'xfce4-terminal — shellspace@localhost' },
  ]);
  const [activeWin, setActiveWin] = useState<DesktopWindow['id']>('terminal');
  const [inputMode, setInputMode] = useState<'touch' | 'mouse'>('mouse');
  const [termInput, setTermInput] = useState('');
  const [currentDir, setCurrentDir] = useState('/home/shellspace');
  const [editorCode, setEditorCode] = useState(`#!/usr/bin/env python3
import platform
import os

print("ShellSpace v0.5 Linux Workstation")
print("Host Arch:", platform.machine())
print("Kernel:", platform.release())
print("Active User:", os.environ.get("USER", "shellspace"))`);

  const openApp = (win: DesktopWindow) => {
    setOpenWindows((prev) => (prev.some((w) => w.id === win.id) ? prev : [...prev, win]));
    setActiveWin(win.id);
  };

  const closeApp = (id: DesktopWindow['id']) => {
    setOpenWindows((prev) => {
      const next = prev.filter((w) => w.id !== id);
      if (activeWin === id && next.length > 0) {
        setActiveWin(next[next.length - 1].id);
      }
      return next;
    });
  };

  const pinnedAndroidApps = dockPackages
    .map((pkg) => SAMPLE_ANDROID_APPS.find((a) => a.package === pkg))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const runningVMs = vms.filter((v) => v.status === 'running');
  const dirEntries = VIRTUAL_FS[currentDir] ?? VIRTUAL_FS['/home/shellspace'];

  return (
    <div
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#060B16] text-white select-none"
      style={{
        backgroundImage: `url(${MAIN_WALLPAPER_SRC})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Subtle dark navy atmospheric vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,11,22,0.45) 0%, rgba(6,11,22,0.18) 50%, rgba(6,11,22,0.55) 100%)',
        }}
      />

      {/* Top Desktop Panel */}
      <header className="relative z-20 flex h-10 items-center justify-between border-b border-white/10 bg-[#070D19]/85 px-3.5 text-[12px] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <img
              src={APP_ICON_SRC}
              alt="ShellSpace"
              referrerPolicy="no-referrer"
              className="h-5 w-5 rounded-[5px] object-cover"
            />
            <span>{deLabel(installedDE)}</span>
          </div>
          <span className="hidden text-white/55 sm:inline">
            {distroLabel(installedDistro)} · DISPLAY=:0 · {displayPresetLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInputMode((m) => (m === 'mouse' ? 'touch' : 'mouse'))}
            className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-[11px] hover:bg-white/20 cursor-pointer"
            title="Toggle trackpad or direct touch mode"
          >
            <MousePointer2 size={12} />
            <span>{inputMode === 'mouse' ? 'Trackpad' : 'Touch'}</span>
          </button>
          <span className="font-mono-ss tabular-nums text-white/80">{timeStr}</span>
          <button
            type="button"
            onClick={goBack}
            className="flex items-center gap-1 rounded-md bg-[#3B82F6]/25 px-2.5 py-1 text-[11px] font-medium text-[#BFDBFE] hover:bg-[#3B82F6]/40 cursor-pointer"
          >
            <ArrowLeft size={12} />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopLinux();
              goBack();
            }}
            title="Stop Linux Server"
            className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F87171]/20 text-[#F87171] hover:bg-[#F87171]/35 cursor-pointer"
          >
            <Power size={13} />
          </button>
        </div>
      </header>

      {/* Desktop Workspace Area */}
      <main className="relative z-10 flex flex-1 items-center justify-center p-4 pb-20">
        {openWindows.length === 0 ? (
          <div className="rounded-2xl border border-[#213457] bg-[#0B1426]/80 px-6 py-5 text-center backdrop-blur-md">
            <img
              src={APP_ICON_SRC}
              alt="ShellSpace"
              referrerPolicy="no-referrer"
              className="mx-auto mb-3 h-12 w-12 rounded-xl object-cover"
            />
            <p className="text-[15px] font-semibold">ShellSpace Desktop Ready</p>
            <p className="mt-1 text-[12px] text-[#9CB0D1]">
              Launch Terminal, Files, Browser, Code OSS, or System Monitor from the dock below.
            </p>
          </div>
        ) : (
          <div className="flex h-full max-h-[620px] w-full max-w-[880px] flex-col overflow-hidden rounded-[16px] border border-[#213457] bg-[#0B1426]/92 shadow-2xl backdrop-blur-xl">
            {/* Window Title Bar + Tabs */}
            <div className="flex items-center justify-between border-b border-[#1A2A47] bg-[#0F1B33] px-3 py-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {openWindows.map((win) => (
                  <div
                    key={win.id}
                    onClick={() => setActiveWin(win.id)}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1 text-[12px] cursor-pointer ${
                      activeWin === win.id
                        ? 'bg-[#3B82F6]/25 text-white font-medium'
                        : 'text-[#9CB0D1] hover:bg-white/5'
                    }`}
                  >
                    <span className="max-w-[220px] truncate">{win.title}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeApp(win.id);
                      }}
                      className="rounded p-0.5 hover:bg-white/15 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <span className="hidden font-mono-ss text-[11px] text-[#7D93B8] sm:inline">
                X11 :0 · VirGL
              </span>
            </div>

            {/* Active Window Body */}
            <div className="flex-1 overflow-auto p-4">
              {activeWin === 'terminal' && (
                <div className="flex h-full flex-col">
                  <div className="font-mono-ss flex-1 overflow-y-auto text-[12px] leading-relaxed whitespace-pre-wrap text-[#DCE6F5]">
                    {terminalLines.map((line, i) => (
                      <div
                        key={i}
                        className={
                          line.startsWith('$ ') || line.startsWith('root@')
                            ? 'text-[#4ADE80]'
                            : undefined
                        }
                      >
                        {line || '\u00A0'}
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!termInput.trim()) return;
                      executeCommand(termInput);
                      setTermInput('');
                    }}
                    className="mt-2 flex items-center gap-2 border-t border-[#1A2A47] pt-2"
                  >
                    <span className="font-mono-ss text-[12px] font-bold text-[#4ADE80]">
                      shellspace@linux:~$
                    </span>
                    <input
                      type="text"
                      value={termInput}
                      onChange={(e) => setTermInput(e.target.value)}
                      placeholder="Try neofetch, virsh list, apt show firefox, ls, help..."
                      className="font-mono-ss flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#576F96]"
                    />
                  </form>
                </div>
              )}

              {activeWin === 'files' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#1A2A47] pb-2.5">
                    <div className="font-mono-ss text-[12px] text-[#9CB0D1]">{currentDir}</div>
                    {currentDir !== '/home/shellspace' && (
                      <button
                        type="button"
                        onClick={() => setCurrentDir('/home/shellspace')}
                        className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-medium hover:bg-white/20 cursor-pointer"
                      >
                        Up to /home/shellspace
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {dirEntries.map((entry) => (
                      <button
                        key={entry.name}
                        type="button"
                        onClick={() => {
                          if (entry.type === 'dir') {
                            const nextPath = `${currentDir}/${entry.name}`;
                            if (VIRTUAL_FS[nextPath]) {
                              setCurrentDir(nextPath);
                            } else {
                              showToast(`Opened ${nextPath}`);
                            }
                          } else {
                            showToast(`Selected ${entry.name} (${entry.size})`);
                          }
                        }}
                        className="flex items-center gap-3 rounded-xl border border-[#1E3154] bg-[#101C33] p-3 text-left hover:bg-[#172847] cursor-pointer"
                      >
                        {entry.type === 'dir' ? (
                          <Folder size={22} className="shrink-0 text-[#38BDF8]" />
                        ) : (
                          <FileCode2 size={22} className="shrink-0 text-[#A78BFA]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-medium">{entry.name}</div>
                          <div className="font-mono-ss text-[11px] text-[#7D93B8]">
                            {entry.size}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeWin === 'browser' && (
                <div className="flex h-full flex-col gap-3">
                  <div className="flex items-center gap-2 rounded-lg border border-[#1E3154] bg-[#101C33] px-3 py-1.5 text-[12px] text-[#DCE6F5]">
                    <Globe size={14} className="text-[#38BDF8]" />
                    <span className="font-mono-ss">shellspace://workstation/start</span>
                  </div>
                  <div className="flex-1 rounded-xl border border-[#1E3154] bg-[#101C33] p-5">
                    <div className="flex items-center gap-3">
                      <img
                        src={APP_ICON_SRC}
                        alt="ShellSpace"
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-xl object-cover"
                      />
                      <div>
                        <h3 className="text-[17px] font-semibold">
                          ShellSpace v0.5 Desktop Browser
                        </h3>
                        <p className="text-[12px] text-[#9CB0D1]">
                          Accelerated Linux browsing over X11 · Turnip / VirGL ready
                        </p>
                      </div>
                    </div>
                    <p className="mt-4 text-[13px] leading-relaxed text-[#C4D3EC]">
                      Firefox and Chromium launch with hardware-accelerated compositing in your
                      ShellSpace Linux workstation. Package updates and VM endpoints are verified
                      directly against official Ubuntu, Debian, Alpine, Fedora, and Arch Linux
                      mirrors.
                    </p>
                    <div className="mt-4 border-t border-[#1E3154] pt-3">
                      <div className="text-[12px] font-semibold text-[#9CB0D1]">
                        Installed Linux packages ({installedPackageNames.length})
                      </div>
                      <p className="font-mono-ss mt-1 text-[11px] leading-relaxed text-[#7D93B8]">
                        {installedPackageNames.join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeWin === 'editor' && (
                <div className="flex h-full flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[12px] text-[#9CB0D1]">
                    <span className="font-mono-ss">~/Projects/hello.py — Code OSS</span>
                    <button
                      type="button"
                      onClick={() => {
                        executeCommand('python3 ~/Projects/hello.py');
                        openApp({ id: 'terminal', title: 'xfce4-terminal — shellspace@localhost' });
                      }}
                      className="flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90 cursor-pointer"
                    >
                      <Play size={11} />
                      <span>Run in Terminal</span>
                    </button>
                  </div>
                  <textarea
                    value={editorCode}
                    onChange={(e) => setEditorCode(e.target.value)}
                    spellCheck={false}
                    className="font-mono-ss flex-1 resize-none rounded-xl border border-[#1E3154] bg-[#060B16] p-3.5 text-[12px] leading-relaxed text-[#93C5FD] outline-none"
                  />
                </div>
              )}

              {activeWin === 'monitor' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#1E3154] bg-[#101C33] p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7D93B8]">
                        Host Device
                      </div>
                      <div className="mt-1 text-[17px] font-bold">
                        {deviceInfo.brand} {deviceInfo.model}
                      </div>
                      <div className="text-[12px] text-[#9CB0D1]">
                        {deviceInfo.graphicsMode} · ARM64
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#1E3154] bg-[#101C33] p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7D93B8]">
                        VM Allocation
                      </div>
                      <div className="tabular-nums mt-1 text-[17px] font-bold">
                        {runningVMs.reduce((acc, v) => acc + v.vcpu, 0)} vCPU ·{' '}
                        {runningVMs.reduce((acc, v) => acc + v.ramGB, 0)} GB RAM
                      </div>
                      <div className="text-[12px] text-[#9CB0D1]">
                        {Math.round(deviceInfo.availableStorageMB / 1024)} GB storage free
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#1E3154] bg-[#101C33] p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7D93B8]">
                        Active Machines
                      </div>
                      <div className="tabular-nums mt-1 text-[17px] font-bold">
                        {runningVMs.length} / {vms.length} Running
                      </div>
                      <div className="text-[12px] text-[#4ADE80]">KVM / PRoot healthy</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1E3154] bg-[#101C33] p-3.5">
                    <div className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold">
                      <Cpu size={15} className="text-[#38BDF8]" />
                      <span>Virtual Machine Processes</span>
                    </div>
                    <div className="space-y-2">
                      {vms.map((vm) => (
                        <div
                          key={vm.id}
                          className="flex items-center justify-between rounded-lg bg-[#0B1426] px-3 py-2 text-[12px]"
                        >
                          <div>
                            <span className="font-semibold text-white">{vm.name}</span>
                            <span className="ml-2 font-mono-ss text-[#7D93B8]">
                              {vm.engine} · {vm.arch}
                            </span>
                          </div>
                          <span
                            className="font-mono-ss font-semibold"
                            style={{
                              color:
                                vm.status === 'running'
                                  ? '#4ADE80'
                                  : vm.status === 'paused'
                                  ? '#FBBF24'
                                  : '#7D93B8',
                            }}
                          >
                            {vm.status.toUpperCase()} · {vm.vcpu} vCPU / {vm.ramGB} GB
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Floating Dock (Linux + Pinned Android Bridge Apps) */}
      <footer className="relative z-20 flex justify-center pb-3.5 px-3">
        <div className="flex items-center gap-2 overflow-x-auto rounded-[20px] border border-[#213457] bg-[#070D19]/85 px-3 py-2 shadow-2xl backdrop-blur-xl">
          <DockButton
            label="Terminal"
            color="#4ADE80"
            icon={<Terminal size={20} />}
            active={openWindows.some((w) => w.id === 'terminal')}
            onClick={() =>
              openApp({ id: 'terminal', title: 'xfce4-terminal — shellspace@localhost' })
            }
          />
          <DockButton
            label="Files"
            color="#38BDF8"
            icon={<Folder size={20} />}
            active={openWindows.some((w) => w.id === 'files')}
            onClick={() => openApp({ id: 'files', title: 'Thunar — /home/shellspace' })}
          />
          <DockButton
            label="Firefox"
            color="#FB923C"
            icon={<Globe size={20} />}
            active={openWindows.some((w) => w.id === 'browser')}
            onClick={() => openApp({ id: 'browser', title: 'Mozilla Firefox' })}
          />
          <DockButton
            label="Code OSS"
            color="#60A5FA"
            icon={<Code2 size={20} />}
            active={openWindows.some((w) => w.id === 'editor')}
            onClick={() => openApp({ id: 'editor', title: 'Code OSS — ~/Projects' })}
          />
          <DockButton
            label="System Monitor"
            color="#A78BFA"
            icon={<Activity size={20} />}
            active={openWindows.some((w) => w.id === 'monitor')}
            onClick={() => openApp({ id: 'monitor', title: 'System & VM Monitor' })}
          />

          {pinnedAndroidApps.length > 0 && (
            <>
              <div className="mx-1 h-7 w-px bg-white/15" />
              {pinnedAndroidApps.map((app) => (
                <button
                  key={app.package}
                  type="button"
                  title={`${app.label} (Android App Bridge)`}
                  onClick={() => showToast(`Android App Bridge: launching ${app.label}`)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold transition-transform hover:scale-105 cursor-pointer"
                  style={{ backgroundColor: `${app.color}30`, color: app.color }}
                >
                  {app.label[0]}
                </button>
              ))}
            </>
          )}

          <div className="mx-1 h-7 w-px bg-white/15" />
          <button
            type="button"
            title="Extra Keys & Terminal"
            onClick={() =>
              openApp({ id: 'terminal', title: 'xfce4-terminal — shellspace@localhost' })
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/80 hover:bg-white/20 cursor-pointer"
          >
            <Keyboard size={18} />
          </button>
        </div>
      </footer>
    </div>
  );
};

const DockButton: React.FC<{
  label: string;
  color: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}> = ({ label, color, icon, active, onClick }) => (
  <button
    type="button"
    title={label}
    onClick={onClick}
    className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform hover:scale-105 cursor-pointer"
    style={{ backgroundColor: `${color}28`, color }}
  >
    {icon}
    {active && <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-white" />}
  </button>
);
