import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  Monitor,
  Package,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { APP_ICON_SRC } from '../data/catalog';

export const SetupProgressScreen: React.FC = () => {
  const {
    effectiveTheme,
    cycleThemeMode,
    selectedDE,
    selectedDistro,
    setupProgress,
    setupStatus,
    setupLog,
    isSettingUp,
    isSetupComplete,
    hasRoot,
    runSetup,
    navigate,
    goBack,
  } = useAppState();

  const [showConfigDialog, setShowConfigDialog] = useState(true);
  const [useRoot, setUseRoot] = useState(false);
  const [chosenDistro, setChosenDistro] = useState(selectedDistro || 'ubuntu');
  const [chosenDe, setChosenDe] = useState(selectedDE || 'xfce4');
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [setupLog]);

  const handleStart = () => {
    setShowConfigDialog(false);
    void runSetup({ useRoot, distro: chosenDistro, de: chosenDe });
  };

  const pct = Math.round(setupProgress * 100);
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, setupProgress)));

  const phaseTitle =
    isSetupComplete && !isSettingUp
      ? 'Workstation Ready'
      : setupProgress < 0.14
      ? 'Initializing Bootstrap'
      : useRoot || hasRoot
      ? setupProgress < 0.55
        ? 'Fetching & Extracting Rootfs'
        : 'Installing Desktop & QEMU'
      : 'Configuring Linux Packages';

  const phaseMessage =
    isSetupComplete && !isSettingUp
      ? 'Your Linux desktop and VM runtime are ready to launch.'
      : setupStatus || 'Preparing ARM64 Linux environment...';

  const checklist =
    useRoot || hasRoot
      ? [
          { label: 'Verify root shell access', done: setupProgress >= 0.1, active: isSettingUp && setupProgress < 0.1 },
          { label: `Fetch verified ${chosenDistro} rootfs`, done: setupProgress >= 0.28, active: isSettingUp && setupProgress >= 0.1 && setupProgress < 0.28 },
          { label: 'Extract root filesystem & mount points', done: setupProgress >= 0.52, active: isSettingUp && setupProgress >= 0.28 && setupProgress < 0.52 },
          { label: `Install ${chosenDe.toUpperCase()} & QEMU/KVM`, done: isSetupComplete && !isSettingUp, active: isSettingUp && setupProgress >= 0.52 },
        ]
      : [
          { label: 'Initialize ARM64 userspace', done: setupProgress >= 0.12, active: isSettingUp && setupProgress < 0.12 },
          { label: 'Sync verified Linux & X11 mirrors', done: setupProgress >= 0.34, active: isSettingUp && setupProgress >= 0.12 && setupProgress < 0.34 },
          { label: `Install ${chosenDe.toUpperCase()} & Vulkan drivers`, done: setupProgress >= 0.64, active: isSettingUp && setupProgress >= 0.34 && setupProgress < 0.64 },
          { label: 'Apply Dark Navy profile & finish', done: isSetupComplete && !isSettingUp, active: isSettingUp && setupProgress >= 0.64 },
        ];

  return (
    <div className="ss-bg-gradient flex min-h-screen w-full items-center justify-center p-5">
      <div className="ss-card flex w-full max-w-[540px] flex-col p-7 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={APP_ICON_SRC}
              alt="ShellSpace"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover"
            />
            <span className="text-[15px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
              ShellSpace Setup
            </span>
          </div>
          <button
            type="button"
            onClick={cycleThemeMode}
            className="flex items-center gap-1.5 border px-2.5 py-1 text-[12px] font-medium cursor-pointer"
            style={{
              borderRadius: 'var(--ss-radius-btn)',
              borderColor: 'var(--ss-surface-border)',
              color: 'var(--ss-text-muted)',
            }}
          >
            <Palette size={13} />
            <span>{effectiveTheme === 'material' ? 'Material' : effectiveTheme === 'light' ? 'Light' : 'Navy'}</span>
          </button>
        </div>

        <div className="my-7 flex flex-col items-center">
          <div className="relative flex h-[164px] w-[164px] items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 164 164">
              <circle
                cx="82"
                cy="82"
                r={radius}
                fill="none"
                stroke="var(--ss-surface-border)"
                strokeWidth="6"
              />
              <circle
                cx="82"
                cy="82"
                r={radius}
                fill="none"
                stroke={isSetupComplete && !isSettingUp ? 'var(--ss-accent)' : 'var(--ss-primary)'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-400 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              {isSetupComplete && !isSettingUp ? (
                <CheckCircle2 size={34} style={{ color: 'var(--ss-accent)' }} />
              ) : setupProgress < 0.14 ? (
                <Package size={32} style={{ color: 'var(--ss-primary)' }} />
              ) : (
                <Terminal size={32} style={{ color: 'var(--ss-primary)' }} />
              )}
              <span
                className="font-mono-ss mt-1 text-[16px] font-bold"
                style={{ color: 'var(--ss-text-primary)' }}
              >
                {pct}%
              </span>
            </div>
          </div>

          <h2
            className="mt-6 text-center text-[23px] font-bold tracking-[-0.5px]"
            style={{ color: 'var(--ss-text-primary)' }}
          >
            {phaseTitle}
          </h2>
          <p className="mt-1.5 text-center text-[14px]" style={{ color: 'var(--ss-text-secondary)' }}>
            {phaseMessage}
          </p>

          <div className="mt-7 w-full space-y-2.5">
            {checklist.map((item) => (
              <div key={item.label} className="flex items-center gap-3 text-[14px]">
                <div className="flex h-5 w-5 items-center justify-center">
                  {item.done ? (
                    <CheckCircle2 size={18} style={{ color: 'var(--ss-accent)' }} />
                  ) : item.active ? (
                    <Loader2 size={17} className="animate-spin" style={{ color: 'var(--ss-primary)' }} />
                  ) : (
                    <Circle size={17} style={{ color: 'var(--ss-text-dim)' }} />
                  )}
                </div>
                <span
                  style={{
                    color: item.done
                      ? 'var(--ss-text-primary)'
                      : item.active
                      ? 'var(--ss-text-secondary)'
                      : 'var(--ss-text-dim)',
                  }}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {setupLog && (
            <div
              ref={logRef}
              className="font-mono-ss mt-5 h-[136px] w-full overflow-y-auto rounded-xl border border-[#213457] bg-[#060B16] p-3 text-[11px] leading-[1.45] text-[#DCE6F5] whitespace-pre-wrap"
            >
              {setupLog}
            </div>
          )}
        </div>

        <div className="min-h-[48px]">
          {isSetupComplete && !isSettingUp && (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="ss-btn-primary flex h-[50px] w-full items-center justify-center gap-2 text-[15px] font-semibold cursor-pointer ss-fade-in"
            >
              <Monitor size={18} />
              <span>Open ShellSpace</span>
            </button>
          )}
        </div>
      </div>

      {/* Config Dialog */}
      {showConfigDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-5 backdrop-blur-xs">
          <div
            className="w-full max-w-[430px] border p-6 shadow-2xl ss-fade-in"
            style={{
              borderRadius: 'var(--ss-radius-card)',
              backgroundColor: 'var(--ss-surface)',
              borderColor: 'var(--ss-surface-border)',
            }}
          >
            <div className="flex flex-col items-center text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--ss-primary-soft)',
                  color: useRoot ? 'var(--ss-accent)' : 'var(--ss-primary)',
                }}
              >
                {useRoot ? <ShieldCheck size={24} /> : <SlidersHorizontal size={22} />}
              </div>
              <h3 className="mt-3 text-[19px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                {useRoot ? 'Configure Rooted Workstation' : 'Configure Workstation'}
              </h3>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-medium" style={{ color: 'var(--ss-text-primary)' }}>
                    Use rooted Linux chroot
                  </div>
                  <div className="text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                    Leave off for rootless ARM64 userspace & QEMU VMs
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUseRoot((v) => !v)}
                  className="relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer"
                  style={{
                    backgroundColor: useRoot ? 'var(--ss-accent)' : 'var(--ss-surface-border)',
                  }}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      useRoot ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                  Base Linux Distribution
                </label>
                <select
                  value={chosenDistro}
                  onChange={(e) => setChosenDistro(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-[14px] outline-none"
                  style={{
                    backgroundColor: 'var(--ss-card-bg)',
                    borderColor: 'var(--ss-surface-border)',
                    color: 'var(--ss-text-primary)',
                  }}
                >
                  <option value="ubuntu">Ubuntu 24.04.2 LTS (Noble)</option>
                  <option value="debian">Debian 12.9 Bookworm</option>
                  <option value="alpine">Alpine Linux 3.21</option>
                  <option value="fedora">Fedora 41 Workstation</option>
                  <option value="kali">Kali Linux 2024.4</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                  Desktop Environment
                </label>
                <select
                  value={chosenDe}
                  onChange={(e) => setChosenDe(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-[14px] outline-none"
                  style={{
                    backgroundColor: 'var(--ss-card-bg)',
                    borderColor: 'var(--ss-surface-border)',
                    color: 'var(--ss-text-primary)',
                  }}
                >
                  <option value="xfce4">XFCE4 (Recommended)</option>
                  <option value="lxqt">LXQt (Lightweight)</option>
                  <option value="mate">MATE Desktop</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={goBack}
                className="rounded-xl px-4 py-2 text-[13px] font-medium hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="ss-btn-primary px-5 py-2 text-[13px] font-semibold cursor-pointer"
              >
                Start Setup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
