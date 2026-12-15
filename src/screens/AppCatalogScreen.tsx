import React, { useMemo, useState } from 'react';
import {
  Box,
  Brush,
  Check,
  CheckCircle2,
  Code2,
  Cpu,
  FileText,
  Film,
  Globe,
  Grid2x2,
  Image as ImageIcon,
  Info,
  Package,
  Palette,
  PlayCircle,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppContext';
import {
  FEATURED_PACKAGES,
  OPTIONAL_DEBIAN_PACKAGE,
  PackageItem,
  REPOSITORY_PACKAGES,
} from '../data/catalog';
import {
  EmptyCard,
  GroupCard,
  InsetDivider,
  SearchField,
  SectionHeading,
  SegmentedTabs,
} from '../components/ShellSpaceUI';
import { PackageOperationCard } from '../components/PackageOperationCard';

function getCategoryColor(section: string): string {
  const s = section.toLowerCase();
  if (s.includes('virtual')) return '#3B82F6';
  if (s.includes('internet')) return '#38BDF8';
  if (s.includes('develop')) return '#818CF8';
  if (s.includes('graphic')) return '#F472B6';
  if (s.includes('media')) return '#FB923C';
  if (s.includes('office')) return '#34D399';
  return '#60A5FA';
}

function getPackageIcon(pkg: PackageItem, size = 21): React.ReactNode {
  switch (pkg.iconKey) {
    case 'firefox':
      return <Globe size={size} />;
    case 'code':
      return <Code2 size={size} />;
    case 'vm':
      return <Cpu size={size} />;
    case 'office':
      return <FileText size={size} />;
    case 'gimp':
      return <Brush size={size} />;
    case 'blender':
      return <Box size={size} />;
    case 'vlc':
      return <PlayCircle size={size} />;
    case 'nodejs':
      return <Code2 size={size} />;
    case 'python':
      return <Terminal size={size} />;
    case 'image':
      return <ImageIcon size={size} />;
    case 'debian':
      return <Package size={size} />;
  }
  const s = pkg.section.toLowerCase();
  if (s.includes('virtual')) return <Cpu size={size} />;
  if (s.includes('internet')) return <Globe size={size} />;
  if (s.includes('develop')) return <Code2 size={size} />;
  if (s.includes('graphic')) return <Palette size={size} />;
  if (s.includes('media')) return <Film size={size} />;
  if (s.includes('office')) return <FileText size={size} />;
  return pkg.gui ? <Grid2x2 size={size} /> : <Terminal size={size} />;
}

export const AppCatalogScreen: React.FC = () => {
  const {
    hasRoot,
    installedPackageNames,
    upgradablePackages,
    optionalApps,
    activePackage,
    packageProgress,
    packageCancelling,
    installPackage,
    removePackage,
    installOptionalApp,
    updateAllPackages,
    showToast,
  } = useAppState();

  const [tab, setTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<string>('All');
  const [confirmRemove, setConfirmRemove] = useState<PackageItem | null>(null);
  const [inspectPkg, setInspectPkg] = useState<PackageItem | null>(null);

  const featuredApps = useMemo(
    () => (hasRoot ? FEATURED_PACKAGES : [...FEATURED_PACKAGES, OPTIONAL_DEBIAN_PACKAGE]),
    [hasRoot]
  );

  const sections = ['All', 'Virtualization', 'Development', 'Internet', 'Graphics', 'Office', 'Media', 'System'];

  const browseResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REPOSITORY_PACKAGES.filter((p) => {
      const matchesSection = sectionFilter === 'All' || p.section === sectionFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.repo.toLowerCase().includes(q) ||
        p.section.toLowerCase().includes(q);
      return matchesSection && matchesQuery;
    });
  }, [searchQuery, sectionFilter]);

  const installedPackages = useMemo(
    () => REPOSITORY_PACKAGES.filter((p) => installedPackageNames.includes(p.name)),
    [installedPackageNames]
  );

  const isInstalled = (pkg: PackageItem) =>
    pkg.optional ? Boolean(optionalApps[pkg.name]) : installedPackageNames.includes(pkg.name);

  const handleInstall = async (pkg: PackageItem) => {
    const ok = pkg.optional
      ? await installOptionalApp(pkg.name, pkg.displayName)
      : await installPackage(pkg.name, pkg.displayName);
    if (ok) showToast(`${pkg.displayName} installed (${pkg.repo})`, 'success');
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemove) return;
    const pkg = confirmRemove;
    setConfirmRemove(null);
    const ok = await removePackage(pkg.name, pkg.displayName);
    if (ok) showToast(`${pkg.displayName} removed`, 'default');
  };

  const handleUpdateAll = async () => {
    const ok = await updateAllPackages();
    if (ok) showToast('All Linux & VM packages updated', 'success');
  };

  const busy = activePackage !== null;
  const hero = featuredApps[0];
  const restFeatured = featuredApps.slice(1);

  const renderAction = (pkg: PackageItem, opts?: { allowRemove?: boolean; prominent?: boolean }) => {
    const installed = isInstalled(pkg);
    const active = activePackage === pkg.name;
    const pct = Math.round(packageProgress * 100);

    if (active) {
      return (
        <div className="font-mono-ss text-[12px] font-semibold" style={{ color: 'var(--ss-primary)' }}>
          {packageCancelling ? 'Cancelling…' : `${pct}%`}
        </div>
      );
    }

    if (installed && opts?.allowRemove && pkg.removable) {
      return (
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirmRemove(pkg)}
          className="border px-3.5 py-1.5 text-[12px] font-semibold transition-colors hover:bg-[#ef4444]/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          style={{
            borderRadius: 'var(--ss-radius-btn)',
            borderColor: 'var(--ss-surface-border)',
            color: 'var(--ss-error)',
          }}
        >
          Remove
        </button>
      );
    }

    if (installed) {
      return (
        <span
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap"
          style={{ color: 'var(--ss-accent)' }}
        >
          <Check size={15} />
          <span>Installed</span>
        </span>
      );
    }

    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => handleInstall(pkg)}
        className={`font-semibold transition-opacity disabled:opacity-40 cursor-pointer whitespace-nowrap ${
          opts?.prominent ? 'ss-btn-primary px-5 py-2.5 text-[13px]' : 'ss-btn-primary px-4 py-1.5 text-[12px]'
        }`}
      >
        Install
      </button>
    );
  };

  return (
    <div className="space-y-6 pb-20 ss-fade-in">
      <SectionHeading
        title="Linux App Store"
        subtitle="Verified ARM64 & x86_64 desktop applications, dev toolchains, and QEMU/KVM hypervisor packages"
        action={
          <SegmentedTabs
            tabs={[
              { label: 'Featured' },
              { label: 'Browse', count: REPOSITORY_PACKAGES.length },
              { label: 'Updates', count: upgradablePackages.length },
              { label: 'Installed', count: installedPackages.length },
            ]}
            selected={tab}
            onChange={setTab}
          />
        }
      />

      {/* Featured Tab */}
      {tab === 0 && (
        <div className="space-y-6">
          {/* Spotlight Banner */}
          <div className="ss-card flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px]"
                style={{
                  backgroundColor: `${hero.featuredColor}24`,
                  color: hero.featuredColor,
                }}
              >
                {getPackageIcon(hero, 28)}
              </div>
              <div>
                <div className="text-[12px] font-semibold" style={{ color: 'var(--ss-primary)' }}>
                  Featured · {hero.repo} · v{hero.version}
                </div>
                <h3
                  className="mt-0.5 text-[20px] font-bold tracking-[-0.35px]"
                  style={{ color: 'var(--ss-text-primary)' }}
                >
                  {hero.displayName}
                </h3>
                <p className="mt-0.5 text-[13px]" style={{ color: 'var(--ss-text-secondary)' }}>
                  {hero.description}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setInspectPkg(hero)}
                className="border px-3.5 py-2.5 text-[13px] font-medium hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                style={{
                  borderRadius: 'var(--ss-radius-btn)',
                  borderColor: 'var(--ss-surface-border)',
                  color: 'var(--ss-text-secondary)',
                }}
              >
                Manifest
              </button>
              {renderAction(hero, { prominent: true })}
            </div>
          </div>

          {/* Popular & Virtualization Grid */}
          <div className="space-y-3">
            <div className="text-[14px] font-semibold" style={{ color: 'var(--ss-text-secondary)' }}>
              Popular Desktop & Virtualization Packages
            </div>
            <GroupCard>
              {restFeatured.map((pkg, idx) => {
                const color = pkg.featuredColor ?? getCategoryColor(pkg.section);
                return (
                  <React.Fragment key={pkg.name}>
                    {idx > 0 && <InsetDivider indent={74} />}
                    <div className="flex items-center gap-4 px-4 py-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        {getPackageIcon(pkg)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="truncate text-[15px] font-semibold"
                            style={{ color: 'var(--ss-text-primary)' }}
                          >
                            {pkg.displayName}
                          </span>
                          <span
                            className="font-mono-ss hidden sm:inline text-[11px]"
                            style={{ color: 'var(--ss-text-muted)' }}
                          >
                            {pkg.name} · v{pkg.version}
                          </span>
                        </div>
                        <div className="truncate text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
                          {pkg.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectPkg(pkg)}
                        title="Inspect package manifest & apt command"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                        style={{ color: 'var(--ss-text-muted)' }}
                      >
                        <Info size={16} />
                      </button>
                      <div className="shrink-0">{renderAction(pkg)}</div>
                    </div>
                  </React.Fragment>
                );
              })}
            </GroupCard>
          </div>
        </div>
      )}

      {/* Browse Tab */}
      {tab === 1 && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <SearchField
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search Linux packages, QEMU hypervisors, or repo names..."
              />
            </div>
            <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
              {sections.map((sec) => {
                const active = sectionFilter === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSectionFilter(sec)}
                    className="px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      borderRadius: 'var(--ss-radius-btn)',
                      backgroundColor: active ? 'var(--ss-primary-soft)' : 'var(--ss-surface-light)',
                      color: active ? 'var(--ss-primary)' : 'var(--ss-text-muted)',
                    }}
                  >
                    {sec}
                  </button>
                );
              })}
            </div>
          </div>

          {browseResults.length === 0 ? (
            <EmptyCard
              icon={<SearchX size={30} />}
              title="No matching packages"
              subtitle="Try searching by package name (e.g. qemu, firefox, podman, git)."
            />
          ) : (
            <GroupCard>
              {browseResults.map((pkg, idx) => {
                const color = pkg.featuredColor ?? getCategoryColor(pkg.section);
                return (
                  <React.Fragment key={pkg.name}>
                    {idx > 0 && <InsetDivider indent={74} />}
                    <div className="flex items-center gap-4 px-4 py-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        {getPackageIcon(pkg)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span
                            className="text-[15px] font-semibold"
                            style={{ color: 'var(--ss-text-primary)' }}
                          >
                            {pkg.displayName}
                          </span>
                          <span className="font-mono-ss text-[11px]" style={{ color: 'var(--ss-text-muted)' }}>
                            {pkg.name} · v{pkg.version} · {pkg.repo} · {pkg.sizeMB} MB
                          </span>
                        </div>
                        <div className="truncate text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
                          {pkg.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectPkg(pkg)}
                        title="Package manifest"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                        style={{ color: 'var(--ss-text-muted)' }}
                      >
                        <Info size={16} />
                      </button>
                      <div className="shrink-0">{renderAction(pkg)}</div>
                    </div>
                  </React.Fragment>
                );
              })}
            </GroupCard>
          )}
        </div>
      )}

      {/* Updates Tab */}
      {tab === 2 && (
        <div className="space-y-5">
          <GroupCard>
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                  style={{
                    backgroundColor:
                      upgradablePackages.length === 0
                        ? 'rgba(34, 197, 94, 0.14)'
                        : 'var(--ss-primary-soft)',
                    color: upgradablePackages.length === 0 ? 'var(--ss-accent)' : 'var(--ss-primary)',
                  }}
                >
                  {upgradablePackages.length === 0 ? (
                    <CheckCircle2 size={21} />
                  ) : (
                    <RefreshCw size={21} />
                  )}
                </div>
                <div>
                  <div className="text-[16px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                    {upgradablePackages.length === 0
                      ? 'All packages up to date'
                      : `${upgradablePackages.length} verified updates ready`}
                  </div>
                  <div className="text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
                    Synced against Ubuntu Noble, Termux X11, and QEMU upstream indexes
                  </div>
                </div>
              </div>
              {upgradablePackages.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUpdateAll}
                  className="ss-btn-primary px-4 py-2 text-[13px] font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  Update all
                </button>
              )}
            </div>
          </GroupCard>

          {upgradablePackages.length > 0 && (
            <GroupCard>
              {upgradablePackages.map((pkg, idx) => {
                const color = pkg.featuredColor ?? getCategoryColor(pkg.section);
                return (
                  <React.Fragment key={pkg.name}>
                    {idx > 0 && <InsetDivider indent={74} />}
                    <div className="flex items-center gap-4 px-4 py-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        {getPackageIcon(pkg)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                          {pkg.displayName}
                        </div>
                        <div className="font-mono-ss text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                          {pkg.currentVersion} → {pkg.version} · {pkg.repo}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleInstall(pkg)}
                        className="ss-btn-primary px-4 py-1.5 text-[12px] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Update
                      </button>
                    </div>
                  </React.Fragment>
                );
              })}
            </GroupCard>
          )}
        </div>
      )}

      {/* Installed Tab */}
      {tab === 3 && (
        <div className="space-y-3">
          {installedPackages.length === 0 ? (
            <EmptyCard
              icon={<Package size={30} />}
              title="Nothing installed yet"
              subtitle="Packages installed from Featured or Browse appear here."
            />
          ) : (
            <GroupCard>
              {installedPackages.map((pkg, idx) => {
                const color = pkg.featuredColor ?? getCategoryColor(pkg.section);
                return (
                  <React.Fragment key={pkg.name}>
                    {idx > 0 && <InsetDivider indent={74} />}
                    <div className="flex items-center gap-4 px-4 py-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        {getPackageIcon(pkg)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[15px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                            {pkg.displayName}
                          </span>
                          <span className="font-mono-ss text-[11px]" style={{ color: 'var(--ss-text-muted)' }}>
                            v{pkg.version} · {pkg.sizeMB} MB
                          </span>
                        </div>
                        <div className="truncate text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
                          {pkg.description}
                        </div>
                      </div>
                      <div className="shrink-0">{renderAction(pkg, { allowRemove: true })}</div>
                    </div>
                  </React.Fragment>
                );
              })}
            </GroupCard>
          )}
        </div>
      )}

      {/* Floating bottom progress card */}
      <div className="pointer-events-none fixed right-0 bottom-20 lg:bottom-4 left-0 lg:left-[252px] z-40 flex justify-center px-5">
        <div className="pointer-events-auto w-full max-w-[640px]">
          <PackageOperationCard />
        </div>
      </div>

      {/* Package Manifest Inspector Modal */}
      {inspectPkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setInspectPkg(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] border p-6 shadow-2xl ss-fade-in"
            style={{
              borderRadius: 'var(--ss-radius-card)',
              backgroundColor: 'var(--ss-surface)',
              borderColor: 'var(--ss-surface-border)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[12px] font-semibold" style={{ color: 'var(--ss-accent)' }}>
                  <ShieldCheck size={14} />
                  <span>Verified Linux Package Manifest</span>
                </div>
                <h3 className="mt-1 text-[19px] font-bold" style={{ color: 'var(--ss-text-primary)' }}>
                  {inspectPkg.displayName}
                </h3>
                <p className="text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
                  {inspectPkg.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectPkg(null)}
                className="rounded-full p-1 cursor-pointer"
                style={{ color: 'var(--ss-text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-[13px]">
              <ManifestRow label="Package ID" value={inspectPkg.name} mono />
              <ManifestRow label="Version" value={inspectPkg.version} mono />
              <ManifestRow label="Architecture" value={inspectPkg.arch} mono />
              <ManifestRow label="Repository" value={inspectPkg.repo} mono />
              <ManifestRow label="Size" value={`${inspectPkg.sizeMB} MB`} mono />
              <ManifestRow label="Dependencies" value={inspectPkg.dependencies.join(', ')} mono />
              <div>
                <div className="mb-1 text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                  Initiation Command
                </div>
                <pre className="font-mono-ss overflow-x-auto rounded-xl border border-[#213457] bg-[#060B16] px-3 py-2 text-[12px] text-[#4ADE80]">
                  $ {inspectPkg.installCmd}
                </pre>
              </div>
              <div className="font-mono-ss truncate text-[11px]" style={{ color: 'var(--ss-text-muted)' }}>
                Upstream: {inspectPkg.sourceUrl}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInspectPkg(null)}
                className="rounded-xl px-4 py-2 text-[13px] font-medium hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Close
              </button>
              {!isInstalled(inspectPkg) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const target = inspectPkg;
                    setInspectPkg(null);
                    void handleInstall(target);
                  }}
                  className="ss-btn-primary px-4 py-2 text-[13px] font-semibold cursor-pointer"
                >
                  Install Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Remove Dialog */}
      {confirmRemove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setConfirmRemove(null)}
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
            <h3 className="text-[17px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
              Remove {confirmRemove.displayName}?
            </h3>
            <p className="mt-2 text-[13px]" style={{ color: 'var(--ss-text-secondary)' }}>
              Dependent packages may also be affected.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemove(null)}
                className="rounded-xl px-4 py-2 text-[13px] font-medium cursor-pointer"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                className="rounded-xl bg-[#ef4444] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ManifestRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <div className="flex items-start justify-between gap-4">
    <span className="shrink-0" style={{ color: 'var(--ss-text-muted)' }}>
      {label}
    </span>
    <span
      className={`text-right ${mono ? 'font-mono-ss text-[12px]' : ''}`}
      style={{ color: 'var(--ss-text-primary)' }}
    >
      {value}
    </span>
  </div>
);
