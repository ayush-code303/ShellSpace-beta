import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  History,
  LayoutDashboard,
  Loader2,
  Package,
  Pin,
  Plus,
  RotateCcw,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { formatBytes, SAMPLE_ANDROID_APPS } from '../data/catalog';
import {
  EmptyCard,
  GroupCard,
  InsetDivider,
  SearchField,
  SectionHeading,
  SegmentedTabs,
} from '../components/ShellSpaceUI';

const MAX_DOCK_APPS = 8;

function formatDate(ms: number): string {
  const d = new Date(ms);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
}

export const DesktopToolsScreen: React.FC = () => {
  const {
    dockPackages,
    saveDockPackages,
    snapshots,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,
  } = useAppState();

  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');
  const [snapshotBusy, setSnapshotBusy] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const byPackage = useMemo(() => {
    return new Map(SAMPLE_ANDROID_APPS.map((a) => [a.package, a]));
  }, []);

  const dockFull = dockPackages.length >= MAX_DOCK_APPS;

  const availableApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_ANDROID_APPS.filter((a) => {
      if (dockPackages.includes(a.package)) return false;
      return !q || a.label.toLowerCase().includes(q) || a.package.toLowerCase().includes(q);
    });
  }, [dockPackages, search]);

  const moveDockItem = (index: number, delta: number) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= dockPackages.length) return;
    const copy = [...dockPackages];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    saveDockPackages(copy);
  };

  const handleCreateSnapshot = async () => {
    setSnapshotBusy(true);
    await createSnapshot();
    setSnapshotBusy(false);
  };

  const handleRestore = async () => {
    if (!confirmRestore) return;
    const name = confirmRestore;
    setConfirmRestore(null);
    setSnapshotBusy(true);
    await restoreSnapshot(name);
    setSnapshotBusy(false);
  };

  return (
    <div className="space-y-6 ss-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="text-[26px] font-bold tracking-[-0.6px]"
            style={{ color: 'var(--ss-text-primary)' }}
          >
            Desktop Tools
          </h1>
          <p className="mt-1 text-[14px]" style={{ color: 'var(--ss-text-muted)' }}>
            Manage pinned Android bridge apps in the Linux dock and system snapshots
          </p>
        </div>

        <div className="w-full sm:w-[280px]">
          <SegmentedTabs
            tabs={[
              { label: 'Dock', icon: <LayoutDashboard size={15} /> },
              { label: 'Backups', icon: <History size={15} /> },
            ]}
            selected={tab}
            onChange={setTab}
          />
        </div>
      </div>

      {tab === 0 ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Pinned to Dock */}
          <div className="lg:col-span-5 space-y-3">
            <SectionHeading
              title="Pinned to dock"
              subtitle={`${dockPackages.length} of ${MAX_DOCK_APPS} slots`}
            />

            {dockPackages.length === 0 ? (
              <EmptyCard
                icon={<Pin size={26} />}
                title="No apps pinned"
                subtitle="Select Android apps on the right to launch them straight from the Linux desktop dock."
              />
            ) : (
              <GroupCard>
                {dockPackages.map((pkg, idx) => {
                  const app = byPackage.get(pkg);
                  const label = app?.label ?? pkg;
                  const color = app?.color ?? '#3B82F6';
                  return (
                    <React.Fragment key={pkg}>
                      {idx > 0 && <InsetDivider />}
                      <div className="flex items-center gap-3 px-3.5 py-2.5">
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveDockItem(idx, -1)}
                            className="rounded p-0.5 hover:bg-[var(--ss-surface-light)] disabled:opacity-25 cursor-pointer"
                            style={{ color: 'var(--ss-text-muted)' }}
                            title="Move up"
                            aria-label={`Move ${label} up`}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === dockPackages.length - 1}
                            onClick={() => moveDockItem(idx, 1)}
                            className="rounded p-0.5 hover:bg-[var(--ss-surface-light)] disabled:opacity-25 cursor-pointer"
                            style={{ color: 'var(--ss-text-muted)' }}
                            title="Move down"
                            aria-label={`Move ${label} down`}
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] text-[15px] font-bold"
                          style={{ backgroundColor: `${color}24`, color }}
                        >
                          {label[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className="truncate text-[14px] font-semibold"
                            style={{ color: 'var(--ss-text-primary)' }}
                          >
                            {label}
                          </div>
                          <div
                            className="font-mono-ss truncate text-[12px]"
                            style={{ color: 'var(--ss-text-muted)' }}
                          >
                            {pkg}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            saveDockPackages(dockPackages.filter((p) => p !== pkg))
                          }
                          title="Remove from dock"
                          aria-label={`Remove ${label} from dock`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[#F87171]/15 cursor-pointer"
                          style={{ color: 'var(--ss-error)' }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </React.Fragment>
                  );
                })}
              </GroupCard>
            )}
          </div>

          {/* Add Android App */}
          <div className="lg:col-span-7 space-y-3">
            <SectionHeading
              title="Available Android bridge apps"
              subtitle={dockFull ? 'Dock full — remove an app to add more' : `${availableApps.length} available`}
            />
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search installed Android apps or package IDs"
            />
            {availableApps.length === 0 ? (
              <EmptyCard
                icon={<SearchX size={26} />}
                title="No matching apps"
                subtitle={
                  search.trim()
                    ? 'Try searching for a different app or package name.'
                    : 'Every detected Android app is already pinned to the dock.'
                }
              />
            ) : (
              <GroupCard>
                {availableApps.map((app, idx) => (
                  <React.Fragment key={app.package}>
                    {idx > 0 && <InsetDivider />}
                    <div className="flex items-center gap-3.5 px-4 py-2.5">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] text-[15px] font-bold"
                        style={{ backgroundColor: `${app.color}24`, color: app.color }}
                      >
                        {app.label[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className="truncate text-[14px] font-semibold"
                          style={{ color: 'var(--ss-text-primary)' }}
                        >
                          {app.label}
                        </div>
                        <div
                          className="font-mono-ss truncate text-[12px]"
                          style={{ color: 'var(--ss-text-muted)' }}
                        >
                          {app.package}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={dockFull}
                        onClick={() => saveDockPackages([...dockPackages, app.package])}
                        className="flex h-8 items-center gap-1.5 px-3 text-[12px] font-semibold transition-opacity disabled:opacity-35 cursor-pointer whitespace-nowrap"
                        style={{
                          borderRadius: 'var(--ss-radius-btn)',
                          backgroundColor: 'var(--ss-primary-soft)',
                          color: 'var(--ss-primary)',
                        }}
                      >
                        <Plus size={14} />
                        <span>Pin</span>
                      </button>
                    </div>
                  </React.Fragment>
                ))}
              </GroupCard>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Create Snapshot */}
          <div className="lg:col-span-5">
            <GroupCard>
              <div className="p-5">
                <div className="flex items-start gap-3.5">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                    style={{
                      backgroundColor: 'var(--ss-primary-soft)',
                      color: 'var(--ss-primary)',
                    }}
                  >
                    <Archive size={21} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2
                      className="text-[16px] font-semibold"
                      style={{ color: 'var(--ss-text-primary)' }}
                    >
                      Create workstation snapshot
                    </h2>
                    <p
                      className="mt-1 text-[13px] leading-relaxed"
                      style={{ color: 'var(--ss-text-muted)' }}
                    >
                      Captures home files, XFCE/desktop settings, custom wallpaper, VM configs, and
                      your installed Linux package list so you can roll back cleanly at any time.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={snapshotBusy}
                  onClick={handleCreateSnapshot}
                  className="ss-btn-primary mt-5 flex h-11 w-full items-center justify-center gap-2 text-[14px] font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {snapshotBusy ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Plus size={17} />
                  )}
                  <span>{snapshotBusy ? 'Creating snapshot…' : 'Create snapshot'}</span>
                </button>
              </div>
            </GroupCard>
          </div>

          {/* Snapshots List */}
          <div className="lg:col-span-7 space-y-3">
            <SectionHeading
              title="Saved snapshots"
              subtitle={`${snapshots.length} archive${snapshots.length === 1 ? '' : 's'}`}
            />

            {snapshots.length === 0 ? (
              <EmptyCard
                icon={<Package size={26} />}
                title="No snapshots yet"
                subtitle="Create one before installing new desktop environments or testing VM updates."
              />
            ) : (
              <GroupCard>
                {snapshots.map((snap, idx) => (
                  <React.Fragment key={snap.name}>
                    {idx > 0 && <InsetDivider />}
                    <div className="flex items-center gap-3.5 px-4 py-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]"
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--ss-accent) 16%, transparent)',
                          color: 'var(--ss-accent)',
                        }}
                      >
                        <Package size={19} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className="font-mono-ss truncate text-[14px] font-semibold"
                          style={{ color: 'var(--ss-text-primary)' }}
                        >
                          {snap.name}
                        </div>
                        <div
                          className="tabular-nums text-[12px]"
                          style={{ color: 'var(--ss-text-muted)' }}
                        >
                          {formatDate(snap.created)} · {formatBytes(snap.sizeBytes)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmRestore(snap.name)}
                        title="Restore snapshot"
                        className="flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium hover:bg-[var(--ss-surface-hover)] cursor-pointer whitespace-nowrap"
                        style={{
                          borderColor: 'var(--ss-surface-border)',
                          color: 'var(--ss-text-primary)',
                        }}
                      >
                        <RotateCcw size={14} />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(snap.name)}
                        title="Delete snapshot"
                        aria-label={`Delete ${snap.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[#F87171]/15 cursor-pointer"
                        style={{ color: 'var(--ss-error)' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </React.Fragment>
                ))}
              </GroupCard>
            )}
          </div>
        </div>
      )}

      {/* Restore Confirm */}
      {confirmRestore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmRestore(null)}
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
            <h3 className="text-[18px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
              Restore this snapshot?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed" style={{ color: 'var(--ss-text-secondary)' }}>
              The active Linux session will stop. Current home files and desktop settings will be
              replaced with <span className="font-mono-ss">{confirmRestore}</span>, and missing
              packages will be restored.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRestore(null)}
                className="rounded-lg px-4 py-2 text-[13px] font-medium cursor-pointer"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRestore}
                className="ss-btn-primary px-4 py-2 text-[13px] font-semibold cursor-pointer"
              >
                Restore
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] border p-5 shadow-2xl"
            style={{
              borderRadius: 'var(--ss-radius-card)',
              backgroundColor: 'var(--ss-surface)',
              borderColor: 'var(--ss-surface-border)',
            }}
          >
            <h3 className="text-[18px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
              Delete snapshot?
            </h3>
            <p className="font-mono-ss mt-2 text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
              {confirmDelete}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg px-4 py-2 text-[13px] font-medium cursor-pointer"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteSnapshot(confirmDelete);
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 text-[13px] font-semibold text-white cursor-pointer"
                style={{
                  borderRadius: 'var(--ss-radius-btn)',
                  backgroundColor: 'var(--ss-error)',
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
