import React, { useState } from 'react';
import { HardDrive, Loader2, Sparkles } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { formatBytes } from '../data/catalog';
import { GroupCard, SectionHeading } from '../components/ShellSpaceUI';

const SYSTEM_COLOR = '#3B82F6';
const VMS_COLOR = '#38BDF8';
const HOME_COLOR = '#A78BFA';
const CACHE_COLOR = '#FBBF24';

export const StorageScreen: React.FC = () => {
  const { storageStats, vms, cleanPackageCache, showToast } = useAppState();
  const [cleaning, setCleaning] = useState(false);

  const { system, home, vms: vmBytes, cache, deviceFree, deviceTotal, packages } = storageStats;
  const shellSpaceTotal = system + home + vmBytes + cache;
  const other = Math.max(0, deviceTotal - deviceFree - shellSpaceTotal);

  const pct = (bytes: number) =>
    deviceTotal > 0 ? Math.max(bytes > 0 ? 1.5 : 0, (bytes / deviceTotal) * 100) : 0;

  const handleClean = async () => {
    setCleaning(true);
    const freed = await cleanPackageCache();
    setCleaning(false);
    showToast(`Freed ${formatBytes(freed)} from APT package cache`, 'success');
  };

  return (
    <div className="space-y-6 ss-fade-in">
      <div>
        <h1
          className="text-[26px] font-bold tracking-[-0.6px]"
          style={{ color: 'var(--ss-text-primary)' }}
        >
          Storage & Cleanup
        </h1>
        <p className="mt-1 text-[14px]" style={{ color: 'var(--ss-text-muted)' }}>
          Disk footprint across your Linux rootfs, QEMU/KVM virtual machine disks, home files, and
          package cache
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Breakdown Card */}
        <div className="lg:col-span-7">
          <GroupCard>
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div
                    className="text-[12px] font-semibold uppercase tracking-[0.5px]"
                    style={{ color: 'var(--ss-text-muted)' }}
                  >
                    ShellSpace Footprint
                  </div>
                  <div
                    className="tabular-nums mt-1.5 text-[34px] font-bold leading-none tracking-[-1px]"
                    style={{ color: 'var(--ss-text-primary)' }}
                  >
                    {formatBytes(shellSpaceTotal)}
                  </div>
                  <div
                    className="tabular-nums mt-2 text-[13px]"
                    style={{ color: 'var(--ss-text-muted)' }}
                  >
                    {packages} packages · {vms.length} VMs · {formatBytes(deviceFree)} free of{' '}
                    {formatBytes(deviceTotal)}
                  </div>
                </div>
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                  style={{
                    backgroundColor: 'var(--ss-primary-soft)',
                    color: 'var(--ss-primary)',
                  }}
                >
                  <HardDrive size={21} />
                </div>
              </div>

              {/* Stacked Usage Bar */}
              <div
                className="mt-5 flex h-3.5 w-full overflow-hidden rounded-lg"
                style={{ backgroundColor: 'var(--ss-surface-light)' }}
              >
                <div
                  title={`Linux system: ${formatBytes(system)}`}
                  style={{ width: `${pct(system)}%`, backgroundColor: SYSTEM_COLOR }}
                />
                <div
                  title={`Virtual Machine Disks: ${formatBytes(vmBytes)}`}
                  style={{ width: `${pct(vmBytes)}%`, backgroundColor: VMS_COLOR }}
                />
                <div
                  title={`Your files (home): ${formatBytes(home)}`}
                  style={{ width: `${pct(home)}%`, backgroundColor: HOME_COLOR }}
                />
                <div
                  title={`Package cache: ${formatBytes(cache)}`}
                  style={{ width: `${pct(cache)}%`, backgroundColor: CACHE_COLOR }}
                />
                <div
                  title={`Other apps & Android: ${formatBytes(other)}`}
                  style={{
                    width: `${pct(other)}%`,
                    backgroundColor: 'var(--ss-text-dim)',
                    opacity: 0.45,
                  }}
                />
              </div>

              {/* Legend */}
              <div className="mt-5 space-y-3">
                <LegendRow label="Linux rootfs & packages" bytes={system} color={SYSTEM_COLOR} />
                <LegendRow label="Virtual machine qcow2 disks" bytes={vmBytes} color={VMS_COLOR} />
                <LegendRow label="Your files (/home/shellspace)" bytes={home} color={HOME_COLOR} />
                <LegendRow label="APT package cache" bytes={cache} color={CACHE_COLOR} />
                <LegendRow
                  label="Other apps & system"
                  bytes={other}
                  color="var(--ss-text-dim)"
                />
                <LegendRow
                  label="Available free space"
                  bytes={deviceFree}
                  color="var(--ss-surface-border)"
                />
              </div>
            </div>
          </GroupCard>
        </div>

        {/* Cleanup & Maintenance Column */}
        <div className="lg:col-span-5 space-y-4">
          <SectionHeading title="Clean up" subtitle="Safe cache purge" />
          <GroupCard>
            <div className="p-5">
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                  style={{
                    backgroundColor: 'rgba(251, 191, 36, 0.16)',
                    color: CACHE_COLOR,
                  }}
                >
                  <Sparkles size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[15px] font-semibold"
                    style={{ color: 'var(--ss-text-primary)' }}
                  >
                    APT & package cache
                  </div>
                  <div
                    className="tabular-nums mt-0.5 text-[13px]"
                    style={{ color: 'var(--ss-text-muted)' }}
                  >
                    {cache > 0
                      ? `${formatBytes(cache)} of downloaded .deb archives in /var/cache/apt`
                      : 'Package cache is completely clean'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={cache <= 0 || cleaning}
                onClick={handleClean}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 text-[13px] font-semibold transition-opacity disabled:opacity-35 cursor-pointer"
                style={{
                  borderRadius: 'var(--ss-radius-btn)',
                  backgroundColor: 'rgba(251, 191, 36, 0.16)',
                  color: CACHE_COLOR,
                }}
              >
                {cleaning ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Cleaning cache…</span>
                  </>
                ) : (
                  <span>Clean package cache</span>
                )}
              </button>

              <p
                className="mt-3 text-[12px] leading-relaxed"
                style={{ color: 'var(--ss-text-muted)' }}
              >
                Runs <code className="font-mono-ss">apt clean</code> to remove cached installer
                archives only. Installed applications, virtual machines, and files in{' '}
                <code className="font-mono-ss">/home/shellspace</code> remain untouched.
              </p>
            </div>
          </GroupCard>

          <GroupCard>
            <div className="p-4">
              <div
                className="text-[13px] font-semibold"
                style={{ color: 'var(--ss-text-primary)' }}
              >
                Allocated VM storage
              </div>
              <div className="mt-2.5 space-y-2">
                {vms.map((vm) => (
                  <div
                    key={vm.id}
                    className="flex items-center justify-between text-[13px]"
                  >
                    <span className="truncate pr-2" style={{ color: 'var(--ss-text-secondary)' }}>
                      {vm.name}
                    </span>
                    <span
                      className="font-mono-ss tabular-nums shrink-0 text-[12px]"
                      style={{ color: 'var(--ss-text-muted)' }}
                    >
                      {vm.diskGB} GB qcow2
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </GroupCard>
        </div>
      </div>
    </div>
  );
};

const LegendRow: React.FC<{ label: string; bytes: number; color: string }> = ({
  label,
  bytes,
  color,
}) => (
  <div className="flex items-center gap-2.5 text-[14px]">
    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
    <span className="flex-1" style={{ color: 'var(--ss-text-secondary)' }}>
      {label}
    </span>
    <span className="tabular-nums font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
      {formatBytes(bytes)}
    </span>
  </div>
);
