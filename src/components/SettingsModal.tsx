import React, { useState } from 'react';
import {
  BatteryCharging,
  Check,
  ChevronRight,
  Download,
  HardDrive,
  Home,
  Laptop,
  Monitor,
  Moon,
  RefreshCw,
  Scale,
  Smartphone,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { ThemeMode, useAppState } from '../context/AppContext';
import { DISPLAY_PRESETS } from '../data/catalog';
import { GroupCard, InsetDivider } from './ShellSpaceUI';

export const SettingsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    themeMode,
    setThemeMode,
    autoStartDesktop,
    setAutoStartDesktop,
    displayPreset,
    displayPresetLabel,
    setDisplayPreset,
    appVersion,
    isCheckingUpdate,
    updateCheckResult,
    checkForUpdate,
    isDefaultLauncher,
    setDefaultLauncher,
    batteryUnrestricted,
    setBatteryUnrestricted,
    navigate,
    resetSetup,
    showToast,
  } = useAppState();

  const [showDisplayPicker, setShowDisplayPicker] = useState(false);
  const [showLegal, setShowLegal] = useState(false);

  const themeOptions: {
    mode: ThemeMode;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    preview: [string, string, string];
  }[] = [
    {
      mode: 'navy',
      label: 'Dark Navy',
      subtitle: 'Default midnight palette',
      icon: <Moon size={15} />,
      preview: ['#070D19', '#101C33', '#3B82F6'],
    },
    {
      mode: 'material',
      label: 'Material Native',
      subtitle: 'Android Material You',
      icon: <Smartphone size={15} />,
      preview: ['#10131B', '#1E2433', '#A8C7FA'],
    },
    {
      mode: 'light',
      label: 'Light',
      subtitle: 'Crisp daylight slate',
      icon: <Sun size={15} />,
      preview: ['#F3F6FB', '#FFFFFF', '#2563EB'],
    },
    {
      mode: 'system',
      label: 'System',
      subtitle: 'Match device theme',
      icon: <Laptop size={15} />,
      preview: ['#070D19', '#F3F6FB', '#3B82F6'],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-[580px] overflow-y-auto border p-6 shadow-2xl ss-fade-in"
        style={{
          borderRadius: 'var(--ss-radius-card)',
          backgroundColor: 'var(--ss-surface)',
          borderColor: 'var(--ss-surface-border)',
        }}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              className="text-[22px] font-bold tracking-[-0.5px]"
              style={{ color: 'var(--ss-text-primary)' }}
            >
              Settings
            </h2>
            <p className="text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
              Theme, display scaling, and workstation system preferences
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--ss-surface-light)] cursor-pointer"
            style={{ color: 'var(--ss-text-muted)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Theme Selector */}
        <div className="mb-6">
          <div className="mb-2.5 text-[13px] font-semibold" style={{ color: 'var(--ss-text-secondary)' }}>
            Appearance & Theme
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {themeOptions.map((opt) => {
              const selected = themeMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => {
                    setThemeMode(opt.mode);
                    showToast(`Theme switched to ${opt.label}`, 'success');
                  }}
                  className="flex flex-col items-start border p-3 text-left transition-all cursor-pointer"
                  style={{
                    borderRadius: 'var(--ss-radius-btn)',
                    backgroundColor: 'var(--ss-card-bg)',
                    borderColor: selected ? 'var(--ss-primary)' : 'var(--ss-surface-border)',
                    boxShadow: selected ? '0 0 0 1px var(--ss-primary)' : 'none',
                  }}
                >
                  <div
                    className="mb-2.5 flex h-9 w-full overflow-hidden rounded-lg border"
                    style={{ borderColor: 'var(--ss-surface-border)' }}
                  >
                    <div className="w-1/2" style={{ backgroundColor: opt.preview[0] }} />
                    <div className="w-1/3" style={{ backgroundColor: opt.preview[1] }} />
                    <div className="w-1/6" style={{ backgroundColor: opt.preview[2] }} />
                  </div>
                  <div
                    className="flex items-center gap-1.5 text-[13px] font-semibold"
                    style={{ color: selected ? 'var(--ss-primary)' : 'var(--ss-text-primary)' }}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ss-text-muted)' }}>
                    {opt.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Preferences */}
        <div className="mb-6">
          <div className="mb-2.5 text-[13px] font-semibold" style={{ color: 'var(--ss-text-secondary)' }}>
            Desktop
          </div>
          <GroupCard>
            <SettingsRow
              icon={<Zap size={18} />}
              color="var(--ss-primary)"
              title="Open automatically"
              subtitle="Start the Linux desktop on launch"
              onClick={() => setAutoStartDesktop(!autoStartDesktop)}
              trailing={
                <div
                  className="relative h-6 w-11 rounded-full transition-colors"
                  style={{
                    backgroundColor: autoStartDesktop
                      ? 'var(--ss-accent)'
                      : 'var(--ss-surface-border)',
                  }}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      autoStartDesktop ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </div>
              }
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<Monitor size={18} />}
              color="var(--ss-secondary)"
              title="Display resolution & scale"
              subtitle={displayPresetLabel}
              onClick={() => setShowDisplayPicker(true)}
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<Sparkles size={18} />}
              color="var(--ss-accent)"
              title="Desktop Tools"
              subtitle="Dock apps and desktop snapshots"
              onClick={() => {
                onClose();
                navigate('desktopTools');
              }}
            />
          </GroupCard>
        </div>

        {/* System */}
        <div>
          <div className="mb-2.5 text-[13px] font-semibold" style={{ color: 'var(--ss-text-secondary)' }}>
            System
          </div>
          <GroupCard>
            <SettingsRow
              icon={<Download size={18} />}
              color="var(--ss-primary)"
              title="App version"
              subtitle={
                isCheckingUpdate
                  ? 'Checking for updates…'
                  : updateCheckResult ?? `v${appVersion} · Tap to check for updates`
              }
              onClick={checkForUpdate}
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<HardDrive size={18} />}
              color="#A78BFA"
              title="Storage"
              subtitle="Space used by Linux, VMs, and cache cleanup"
              onClick={() => {
                onClose();
                navigate('storage');
              }}
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<BatteryCharging size={18} />}
              color={batteryUnrestricted ? 'var(--ss-accent)' : 'var(--ss-warning)'}
              title="Battery optimization"
              subtitle={
                batteryUnrestricted
                  ? 'Unrestricted in background · Allowed'
                  : 'Keep Linux and VM sessions alive in background'
              }
              onClick={() => {
                setBatteryUnrestricted(!batteryUnrestricted);
                showToast(
                  !batteryUnrestricted
                    ? 'Background battery mode set to Unrestricted'
                    : 'Battery optimization restored'
                );
              }}
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<Home size={18} />}
              color={isDefaultLauncher ? 'var(--ss-error)' : 'var(--ss-secondary)'}
              title={isDefaultLauncher ? 'Stop using as Home app' : 'Set as Home app'}
              subtitle={
                isDefaultLauncher
                  ? 'Restore standard Android launcher'
                  : 'Launch ShellSpace directly on boot'
              }
              onClick={() => {
                setDefaultLauncher(!isDefaultLauncher);
                showToast(
                  !isDefaultLauncher
                    ? 'ShellSpace enabled as Home launcher'
                    : 'Default launcher cleared'
                );
              }}
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<RefreshCw size={18} />}
              color="var(--ss-warning)"
              title="Re-run setup wizard"
              subtitle="Reconfigure Linux distribution or desktop environment"
              onClick={() => {
                onClose();
                resetSetup();
              }}
            />
            <InsetDivider indent={60} />
            <SettingsRow
              icon={<Scale size={18} />}
              color="var(--ss-text-muted)"
              title="Open-source license"
              subtitle="GNU GPL v3.0 · ShellSpace v0.5"
              onClick={() => setShowLegal(true)}
            />
          </GroupCard>
        </div>

        {/* Display Preset Picker */}
        {showDisplayPicker && (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4"
            onClick={() => setShowDisplayPicker(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[400px] border p-5 shadow-2xl"
              style={{
                borderRadius: 'var(--ss-radius-card)',
                backgroundColor: 'var(--ss-surface)',
                borderColor: 'var(--ss-surface-border)',
              }}
            >
              <h3 className="mb-3 text-[17px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                Display resolution & scale
              </h3>
              <div className="space-y-1">
                {DISPLAY_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDisplayPreset(preset.id);
                      setShowDisplayPicker(false);
                      showToast(`Display preset set to ${preset.label}`, 'success');
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--ss-surface-light)] cursor-pointer"
                  >
                    <div>
                      <div className="text-[14px] font-medium" style={{ color: 'var(--ss-text-primary)' }}>
                        {preset.title}
                      </div>
                      <div className="text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                        {preset.subtitle}
                      </div>
                    </div>
                    {displayPreset === preset.id && (
                      <Check size={17} style={{ color: 'var(--ss-primary)' }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* License Dialog */}
        {showLegal && (
          <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4"
            onClick={() => setShowLegal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] border p-5 shadow-2xl"
              style={{
                borderRadius: 'var(--ss-radius-card)',
                backgroundColor: 'var(--ss-surface)',
                borderColor: 'var(--ss-surface-border)',
              }}
            >
              <h3 className="text-[17px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                ShellSpace v{appVersion}
              </h3>
              <p className="mt-3 text-[13px] leading-relaxed" style={{ color: 'var(--ss-text-secondary)' }}>
                ShellSpace is an independent open-source Linux Desktop and Virtual Machine
                workstation licensed under the GNU General Public License v3.0 (GPL-3.0).
                <br />
                <br />
                Built for clean, modular Linux desktop workflows, verified ARM64/x86_64 QEMU &
                container VMs, and native Material Android & Dark Navy themes.
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowLegal(false)}
                  className="ss-btn-primary px-4 py-2 text-[13px] font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SettingsRow: React.FC<{
  icon: React.ReactNode;
  color: string;
  title: string;
  subtitle: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
}> = ({ icon, color, title, subtitle, trailing, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer"
  >
    <div
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
      style={{ backgroundColor: 'var(--ss-surface-light)', color }}
    >
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-[14px] font-medium" style={{ color: 'var(--ss-text-primary)' }}>
        {title}
      </div>
      <div className="truncate text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
        {subtitle}
      </div>
    </div>
    {trailing ?? <ChevronRight size={16} style={{ color: 'var(--ss-text-dim)' }} />}
  </button>
);
