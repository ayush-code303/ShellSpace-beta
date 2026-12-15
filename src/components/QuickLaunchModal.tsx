import React, { useMemo, useState } from 'react';
import { Cpu, Folder, Search, Settings, Smartphone, Terminal } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { QuickLaunchItem, REPOSITORY_PACKAGES, SAMPLE_ANDROID_APPS } from '../data/catalog';

export const QuickLaunchModal: React.FC<{
  onClose: () => void;
  onOpenTerminal: () => void;
}> = ({ onClose, onOpenTerminal }) => {
  const { installedPackageNames, vms, navigate, openDesktopView, toggleVMStatus, showToast } =
    useAppState();
  const [query, setQuery] = useState('');

  const items = useMemo<QuickLaunchItem[]>(() => {
    const vmItems: QuickLaunchItem[] = vms.map((v) => ({
      id: v.id,
      label: v.name,
      subtitle: `${v.version} · ${v.arch} · ${v.status}`,
      source: 'Virtual Machine',
      kind: 'vm',
    }));

    const linuxItems: QuickLaunchItem[] = REPOSITORY_PACKAGES.filter((p) =>
      installedPackageNames.includes(p.name)
    ).map((p) => ({
      id: p.name,
      label: p.displayName,
      subtitle: `${p.repo} · ${p.version}`,
      source: 'Linux App',
      kind: 'linux',
    }));

    const androidItems: QuickLaunchItem[] = SAMPLE_ANDROID_APPS.slice(0, 6).map((a) => ({
      id: a.package,
      label: a.label,
      subtitle: a.package,
      source: 'Android App',
      kind: 'android',
    }));

    const folders: QuickLaunchItem[] = [
      { id: '/home/shellspace', label: 'Home Folder', subtitle: '/home/shellspace', source: 'Folder', kind: 'folder' },
      { id: '/var/lib/libvirt/images', label: 'VM Images', subtitle: '/var/lib/libvirt/images', source: 'Folder', kind: 'folder' },
    ];

    const settings: QuickLaunchItem[] = [
      { id: 'machines', label: 'Machines & VMs', subtitle: 'Manage QEMU/KVM & Linux containers', source: 'ShellSpace', kind: 'setting' },
      { id: 'storage', label: 'Storage & Cleanup', subtitle: 'Inspect disk space and clear cache', source: 'ShellSpace', kind: 'setting' },
      { id: 'tools', label: 'Desktop Tools', subtitle: 'Dock apps and snapshots', source: 'ShellSpace', kind: 'setting' },
      { id: 'terminal', label: 'Linux Terminal', subtitle: 'Interactive shell', source: 'ShellSpace', kind: 'setting' },
    ];

    const all = [...vmItems, ...linuxItems, ...folders, ...settings, ...androidItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q)
    );
  }, [installedPackageNames, query, vms]);

  const handleLaunch = (item: QuickLaunchItem) => {
    onClose();
    if (item.kind === 'vm') {
      toggleVMStatus(item.id, 'running');
      navigate('machines');
      return;
    }
    if (item.kind === 'setting') {
      if (item.id === 'machines') navigate('machines');
      else if (item.id === 'storage') navigate('storage');
      else if (item.id === 'tools') navigate('desktopTools');
      else if (item.id === 'terminal') onOpenTerminal();
      return;
    }
    if (item.kind === 'linux' || item.kind === 'folder') {
      showToast(`Launching ${item.label} in Desktop Session`, 'success');
      openDesktopView();
      return;
    }
    showToast(`Android App Bridge: launched ${item.label}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[74vh] w-full max-w-[580px] flex-col overflow-hidden border shadow-2xl ss-fade-in"
        style={{
          borderRadius: 'var(--ss-radius-card)',
          backgroundColor: 'var(--ss-surface)',
          borderColor: 'var(--ss-surface-border)',
        }}
      >
        <div
          className="flex items-center gap-3 border-b px-4 py-3.5"
          style={{ borderColor: 'var(--ss-surface-border)' }}
        >
          <Search size={18} style={{ color: 'var(--ss-text-muted)' }} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Linux apps, VMs, folders, or settings..."
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-[var(--ss-text-muted)]"
            style={{ color: 'var(--ss-text-primary)' }}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-14 text-center text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
              No matching apps, VMs, or shortcuts
            </div>
          ) : (
            <div className="space-y-0.5">
              {items.map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => handleLaunch(item)}
                  className="flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: 'var(--ss-primary-soft)', color: 'var(--ss-primary)' }}
                  >
                    {item.kind === 'vm' && <Cpu size={17} />}
                    {item.kind === 'linux' && <Terminal size={17} />}
                    {item.kind === 'android' && <Smartphone size={17} />}
                    {item.kind === 'folder' && <Folder size={17} />}
                    {item.kind === 'setting' && <Settings size={17} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[14px] font-semibold"
                      style={{ color: 'var(--ss-text-primary)' }}
                    >
                      {item.label}
                    </div>
                    <div className="truncate text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                      {item.source} · {item.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
