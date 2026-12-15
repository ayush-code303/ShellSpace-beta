import React from 'react';
import {
  ArrowRight,
  Cpu,
  Grid2x2,
  Maximize2,
  Monitor,
  Package,
  Search,
  Square,
  Terminal,
} from 'lucide-react';
import { useAppState } from '../context/AppContext';
import {
  APP_ICON_SRC,
  deLabel,
  distroLabel,
  formatBytes,
  MAIN_WALLPAPER_SRC,
} from '../data/catalog';
import { PackageOperationCard } from '../components/PackageOperationCard';
import { GroupCard, InsetDivider } from '../components/ShellSpaceUI';

export const HomeScreen: React.FC<{
  onOpenTerminal: () => void;
  onOpenQuickLaunch: () => void;
}> = ({ onOpenTerminal, onOpenQuickLaunch }) => {
  const {
    isRunning,
    hasRoot,
    installedDistro,
    installedDE,
    displayPresetLabel,
    optionalApps,
    deviceInfo,
    vms,
    installedPackageNames,
    upgradablePackages,
    storageStats,
    startLinux,
    stopLinux,
    openDesktopView,
    setProotTerminal,
    setActiveVmConsoleId,
    startDebianShell,
    dismissPackageResult,
    navigate,
  } = useAppState();

  const runningVMs = vms.filter((v) => v.status === 'running').length;
  const totalLinuxBytes = storageStats.system + storageStats.vms + storageStats.home + storageStats.cache;

  return (
    <div className="space-y-6 ss-fade-in">
      {/* Main Hero Card with Panther Main Image & App Icon */}
      <section className="ss-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Visual Hero Backdrop using main.png-derived artwork */}
          <div
            className="relative min-h-[220px] lg:col-span-7 overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #070d19 0%, #101e38 100%)',
            }}
          >
            <img
              src={MAIN_WALLPAPER_SRC}
              alt="ShellSpace Desktop Environment Preview"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070d19]/92 via-[#070d19]/45 to-transparent" />
            <div className="absolute right-0 bottom-0 left-0 flex items-end justify-between gap-4 p-6">
              <div className="flex items-center gap-4">
                <div
                  className="h-14 w-14 shrink-0 overflow-hidden rounded-[16px] border border-white/15 shadow-lg"
                  style={{ background: '#0b1324' }}
                >
                  <img
                    src={APP_ICON_SRC}
                    alt="ShellSpace Icon"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <h1 className="text-[22px] font-bold tracking-[-0.4px] text-white leading-tight">
                    {isRunning ? 'Desktop session active' : 'ShellSpace Workstation'}
                  </h1>
                  <p className="mt-0.5 text-[13px] text-[#CBD5E1]">
                    {deLabel(installedDE)} · {distroLabel(installedDistro)} · {displayPresetLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Launch Controls */}
          <div className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--ss-text-muted)' }}>
                Runtime Status
              </div>
              <div
                className="mt-1 text-[18px] font-semibold"
                style={{
                  color: isRunning ? 'var(--ss-accent)' : 'var(--ss-text-primary)',
                }}
              >
                {isRunning ? 'Active on DISPLAY=:0' : 'Ready to launch'}
              </div>
              <p className="mt-2 text-[13px] leading-relaxed" style={{ color: 'var(--ss-text-secondary)' }}>
                Run native ARM64 desktop applications, manage QEMU/KVM virtual machines, and
                verify upstream Linux packages from one unified console.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {isRunning ? (
                <>
                  <button
                    type="button"
                    onClick={openDesktopView}
                    className="ss-btn-primary flex h-11 flex-1 items-center justify-center gap-2 px-4 text-[14px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Maximize2 size={16} />
                    <span>Return to Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopLinux}
                    className="flex h-11 items-center justify-center gap-1.5 border px-4 text-[13px] font-semibold transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer whitespace-nowrap"
                    style={{
                      borderRadius: 'var(--ss-radius-btn)',
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-error)',
                    }}
                  >
                    <Square size={14} />
                    <span>Stop</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    startLinux();
                    openDesktopView();
                  }}
                  className="ss-btn-primary flex h-11 w-full items-center justify-center gap-2 px-5 text-[14px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Monitor size={16} />
                  <span>Launch Desktop Environment</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <MetricCell
          label="Virtual Machines"
          value={`${runningVMs} / ${vms.length}`}
          detail="Running · Configured"
          onClick={() => navigate('machines')}
        />
        <MetricCell
          label="Verified Packages"
          value={`${installedPackageNames.length}`}
          detail={
            upgradablePackages.length > 0
              ? `${upgradablePackages.length} updates available`
              : 'All packages current'
          }
          onClick={() => navigate('catalog')}
        />
        <MetricCell
          label="Linux & VM Storage"
          value={formatBytes(totalLinuxBytes)}
          detail={`${formatBytes(storageStats.deviceFree)} free`}
          onClick={() => navigate('storage')}
        />
        <MetricCell
          label="Graphics Pipeline"
          value={hasRoot ? 'llvmpipe' : 'Turnip'}
          detail={deviceInfo.graphicsMode}
        />
      </section>

      {/* Pinned Package Operation Card */}
      <PackageOperationCard
        showResult
        onTap={() => {
          dismissPackageResult();
          navigate('catalog');
        }}
      />

      {/* Two-Column Workspace Actions & System Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Actions */}
        <section className="space-y-3 lg:col-span-7">
          <h2
            className="text-[17px] font-semibold tracking-[-0.25px]"
            style={{ color: 'var(--ss-text-primary)' }}
          >
            Workspace Actions
          </h2>

          <GroupCard>
            <ActionRow
              icon={<Terminal size={19} />}
              title="Linux & VM Terminal"
              subtitle="Execute bash, apt, virsh, and QEMU commands"
              onClick={() => {
                setActiveVmConsoleId(null);
                setProotTerminal(false);
                onOpenTerminal();
              }}
            />
            <InsetDivider indent={64} />
            <ActionRow
              icon={<Cpu size={19} />}
              title="Machines & Virtual Machines"
              subtitle="Provision Ubuntu, Debian, Alpine, Fedora, Arch, or Kali VMs"
              onClick={() => navigate('machines')}
            />
            <InsetDivider indent={64} />
            <ActionRow
              icon={<Grid2x2 size={19} />}
              title="Linux App Store"
              subtitle="Install verified desktop apps, IDEs, and hypervisor tools"
              onClick={() => navigate('catalog')}
            />
            <InsetDivider indent={64} />
            <ActionRow
              icon={<Search size={19} />}
              title="Quick Launch"
              subtitle="Jump straight to Linux apps, VMs, folders, and Android shortcuts"
              onClick={onOpenQuickLaunch}
            />
            {!hasRoot && optionalApps['proot-distro'] && (
              <>
                <InsetDivider indent={64} />
                <ActionRow
                  icon={<Package size={19} />}
                  title="Debian PRoot Shell"
                  subtitle="Open rootless Debian 12 Bookworm compatibility environment"
                  onClick={() => {
                    startDebianShell();
                    onOpenTerminal();
                  }}
                />
              </>
            )}
          </GroupCard>
        </section>

        {/* System & Runtime Details */}
        <section className="space-y-3 lg:col-span-5">
          <h2
            className="text-[17px] font-semibold tracking-[-0.25px]"
            style={{ color: 'var(--ss-text-primary)' }}
          >
            Environment Details
          </h2>

          <GroupCard className="px-4 py-1.5">
            <SpecRow label="Desktop Environment" value={`${deLabel(installedDE)}`} />
            <InsetDivider indent={0} />
            <SpecRow label="Base Distribution" value={distroLabel(installedDistro)} />
            <InsetDivider indent={0} />
            <SpecRow label="Display Scale" value={displayPresetLabel} />
            <InsetDivider indent={0} />
            <SpecRow label="Renderer" value={deviceInfo.graphicsMode} />
            <InsetDivider indent={0} />
            <SpecRow label="Architecture" value="aarch64 / x86_64 (TCG)" />
            <InsetDivider indent={0} />
            <SpecRow
              label="Available Storage"
              value={`${deviceInfo.availableStorageMB.toLocaleString()} MB`}
            />
          </GroupCard>
        </section>
      </div>
    </div>
  );
};

const MetricCell: React.FC<{
  label: string;
  value: string;
  detail: string;
  onClick?: () => void;
}> = ({ label, value, detail, onClick }) => (
  <div
    onClick={onClick}
    className={`ss-card p-4 transition-colors ${
      onClick ? 'cursor-pointer hover:bg-[var(--ss-surface-hover)]' : ''
    }`}
  >
    <div className="text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
      {label}
    </div>
    <div
      className="font-mono-ss mt-1.5 text-[22px] font-bold tracking-[-0.5px]"
      style={{ color: 'var(--ss-text-primary)' }}
    >
      {value}
    </div>
    <div className="mt-1 truncate text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
      {detail}
    </div>
  </div>
);

const ActionRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer"
  >
    <div
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]"
      style={{ backgroundColor: 'var(--ss-primary-soft)', color: 'var(--ss-primary)' }}
    >
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-[14px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
        {title}
      </div>
      <div className="truncate text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
        {subtitle}
      </div>
    </div>
    <ArrowRight size={16} style={{ color: 'var(--ss-text-dim)' }} className="shrink-0" />
  </button>
);

const SpecRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
    <span style={{ color: 'var(--ss-text-muted)' }}>{label}</span>
    <span
      className="font-mono-ss truncate text-right text-[12px]"
      style={{ color: 'var(--ss-text-primary)' }}
    >
      {value}
    </span>
  </div>
);
