import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  HardDrive,
  Loader2,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppContext';
import {
  MachineVMInstance,
  MachineVMTemplate,
  VM_CATALOG_TEMPLATES,
} from '../data/catalog';
import { EmptyCard, GroupCard, SectionHeading } from '../components/ShellSpaceUI';

export const MachinesScreen: React.FC<{ onOpenTerminal: () => void }> = ({ onOpenTerminal }) => {
  const {
    vms,
    createVM,
    toggleVMStatus,
    deleteVM,
    setActiveVmConsoleId,
    verifyAllSources,
    showToast,
  } = useAppState();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<MachineVMTemplate>(
    VM_CATALOG_TEMPLATES[0]
  );
  const [vmName, setVmName] = useState('');
  const [vcpu, setVcpu] = useState(4);
  const [ramGB, setRamGB] = useState(4);
  const [diskGB, setDiskGB] = useState(24);
  const [gpuAccel, setGpuAccel] = useState<MachineVMInstance['gpuAccel']>('Turnip/VirGL');
  const [networkMode, setNetworkMode] = useState<MachineVMInstance['networkMode']>('NAT (SLIRP)');

  const [verifying, setVerifying] = useState(false);
  const [verifySummary, setVerifySummary] = useState<string | null>(null);

  const openCreateWithTemplate = (tpl: MachineVMTemplate) => {
    setSelectedTemplate(tpl);
    setVmName(tpl.name);
    setVcpu(tpl.defaultVcpu);
    setRamGB(tpl.defaultRamGB);
    setDiskGB(tpl.defaultDiskGB);
    setShowCreateModal(true);
  };

  const handleVerify = async () => {
    setVerifying(true);
    const res = await verifyAllSources();
    setVerifying(false);
    const msg = `Verified ${res.vmsChecked} Linux VM image URLs and ${res.packagesChecked} APT/PKG package manifests.`;
    setVerifySummary(msg);
    showToast(msg, 'success');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createVM(selectedTemplate, {
      name: vmName,
      vcpu,
      ramGB,
      diskGB,
      gpuAccel,
      networkMode,
    });
    setShowCreateModal(false);
  };

  const runningCount = vms.filter((v) => v.status === 'running').length;

  return (
    <div className="space-y-8 ss-fade-in">
      {/* Header & Source Verification Bar */}
      <SectionHeading
        title="Machines & Virtual Machines"
        subtitle={`${runningCount} running · ${vms.length} configured · QEMU/KVM, PRoot & Chroot runtimes`}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleVerify}
              disabled={verifying}
              className="flex h-10 items-center gap-2 border px-4 text-[13px] font-semibold transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer whitespace-nowrap"
              style={{
                borderRadius: 'var(--ss-radius-btn)',
                borderColor: 'var(--ss-surface-border)',
                color: 'var(--ss-text-primary)',
              }}
            >
              {verifying ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <ShieldCheck size={15} style={{ color: 'var(--ss-accent)' }} />
              )}
              <span>{verifying ? 'Verifying sources…' : 'Verify Linux & VM Sources'}</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateWithTemplate(VM_CATALOG_TEMPLATES[0])}
              className="ss-btn-primary flex h-10 items-center gap-2 px-4 text-[13px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus size={16} />
              <span>New Machine VM</span>
            </button>
          </div>
        }
      />

      {verifySummary && (
        <div
          className="flex items-center gap-3 border px-4 py-3 text-[13px]"
          style={{
            borderRadius: 'var(--ss-radius-btn)',
            backgroundColor: 'var(--ss-card-bg)',
            borderColor: 'var(--ss-active-border)',
            color: 'var(--ss-active-title)',
          }}
        >
          <CheckCircle2 size={17} className="shrink-0" />
          <span className="flex-1">{verifySummary}</span>
        </div>
      )}

      {/* Configured VM Instances */}
      <section className="space-y-3">
        <div className="text-[14px] font-semibold" style={{ color: 'var(--ss-text-secondary)' }}>
          Your Instances
        </div>

        {vms.length === 0 ? (
          <EmptyCard
            icon={<Cpu size={32} />}
            title="No virtual machines yet"
            subtitle="Provision an ARM64 or x86_64 Linux VM from verified upstream distribution images."
            action={
              <button
                type="button"
                onClick={() => openCreateWithTemplate(VM_CATALOG_TEMPLATES[0])}
                className="ss-btn-primary px-4 py-2 text-[13px] font-semibold cursor-pointer"
              >
                Create first VM
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {vms.map((vm) => {
              const isVmRunning = vm.status === 'running';
              const isPaused = vm.status === 'paused';
              return (
                <GroupCard key={vm.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3
                          className="truncate text-[16px] font-semibold"
                          style={{ color: 'var(--ss-text-primary)' }}
                        >
                          {vm.name}
                        </h3>
                      </div>
                      <p
                        className="mt-0.5 text-[13px]"
                        style={{ color: 'var(--ss-text-muted)' }}
                      >
                        {vm.version} · {vm.engine.toUpperCase()} · {vm.arch} ·{' '}
                        <span
                          className="font-semibold"
                          style={{
                            color: isVmRunning
                              ? 'var(--ss-accent)'
                              : isPaused
                              ? 'var(--ss-warning)'
                              : 'var(--ss-text-muted)',
                          }}
                        >
                          {vm.status === 'running'
                            ? 'Running'
                            : vm.status === 'paused'
                            ? 'Paused'
                            : 'Stopped'}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isVmRunning ? (
                        <button
                          type="button"
                          onClick={() => toggleVMStatus(vm.id, 'running')}
                          title="Start VM"
                          className="ss-btn-primary flex h-9 items-center gap-1.5 px-3.5 text-[12px] font-semibold cursor-pointer"
                        >
                          <Play size={13} />
                          <span>Start</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleVMStatus(vm.id, 'paused')}
                            title="Pause VM"
                            className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                            style={{
                              borderColor: 'var(--ss-surface-border)',
                              color: 'var(--ss-warning)',
                            }}
                          >
                            <Pause size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleVMStatus(vm.id, 'stopped')}
                            title="Stop VM"
                            className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                            style={{
                              borderColor: 'var(--ss-surface-border)',
                              color: 'var(--ss-error)',
                            }}
                          >
                            <Square size={14} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!isVmRunning) toggleVMStatus(vm.id, 'running');
                          setActiveVmConsoleId(vm.id);
                          onOpenTerminal();
                        }}
                        title="Open serial console"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                        style={{
                          borderColor: 'var(--ss-surface-border)',
                          color: 'var(--ss-text-primary)',
                        }}
                      >
                        <Terminal size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteVM(vm.id)}
                        title="Delete VM"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                        style={{
                          borderColor: 'var(--ss-surface-border)',
                          color: 'var(--ss-text-muted)',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Specs Grid */}
                  <div
                    className="mt-4 grid grid-cols-3 gap-3 border-t pt-3.5 text-[12px]"
                    style={{ borderColor: 'var(--ss-surface-border)' }}
                  >
                    <div>
                      <div style={{ color: 'var(--ss-text-muted)' }}>Compute</div>
                      <div
                        className="font-mono-ss mt-0.5 font-medium"
                        style={{ color: 'var(--ss-text-primary)' }}
                      >
                        {vm.vcpu} vCPU · {vm.ramGB} GB RAM
                      </div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--ss-text-muted)' }}>Disk & Pkg</div>
                      <div
                        className="font-mono-ss mt-0.5 font-medium"
                        style={{ color: 'var(--ss-text-primary)' }}
                      >
                        {vm.diskGB} GB · {vm.packageManager}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--ss-text-muted)' }}>Graphics & Net</div>
                      <div
                        className="font-mono-ss mt-0.5 truncate font-medium"
                        style={{ color: 'var(--ss-text-primary)' }}
                      >
                        {vm.gpuAccel}
                      </div>
                    </div>
                  </div>

                  {/* Verified Source URL */}
                  <div
                    className="font-mono-ss mt-3 truncate border-t pt-2.5 text-[11px]"
                    style={{
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-text-muted)',
                    }}
                    title={vm.imageUrl}
                  >
                    Image: {vm.imageUrl} · SHA256 {vm.sha256Prefix}…
                  </div>
                </GroupCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Verified Upstream Linux & VM Image Catalog */}
      <section className="space-y-3">
        <div>
          <h3 className="text-[16px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
            Verified Linux Distributions & VM Images
          </h3>
          <p className="text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
            Official ARM64 and x86_64 rootfs tarballs and bootable ISO images checked for checksum integrity
          </p>
        </div>

        <GroupCard>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead>
                <tr
                  className="border-b text-[12px]"
                  style={{
                    borderColor: 'var(--ss-surface-border)',
                    color: 'var(--ss-text-muted)',
                  }}
                >
                  <th className="px-4 py-3 font-semibold">Distribution</th>
                  <th className="px-4 py-3 font-semibold">Engine / Arch</th>
                  <th className="px-4 py-3 font-semibold">Pkg Manager</th>
                  <th className="px-4 py-3 font-semibold">Upstream Mirror</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--ss-surface-border)' }}>
                {VM_CATALOG_TEMPLATES.map((tpl) => (
                  <tr
                    key={tpl.id}
                    className="transition-colors hover:bg-[var(--ss-surface-hover)]/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                        {tpl.name}
                      </div>
                      <div className="text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                        {tpl.version}
                      </div>
                    </td>
                    <td
                      className="font-mono-ss px-4 py-3 text-[12px]"
                      style={{ color: 'var(--ss-text-secondary)' }}
                    >
                      {tpl.engine} · {tpl.arch}
                    </td>
                    <td
                      className="font-mono-ss px-4 py-3 text-[12px]"
                      style={{ color: 'var(--ss-text-secondary)' }}
                    >
                      {tpl.packageManager}
                    </td>
                    <td
                      className="font-mono-ss max-w-[260px] truncate px-4 py-3 text-[11px]"
                      style={{ color: 'var(--ss-text-muted)' }}
                      title={tpl.imageUrl}
                    >
                      {tpl.imageUrl.replace(/^https?:\/\//, '')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openCreateWithTemplate(tpl)}
                        className="border px-3 py-1.5 text-[12px] font-semibold transition-colors hover:bg-[var(--ss-primary-soft)] cursor-pointer whitespace-nowrap"
                        style={{
                          borderRadius: 'var(--ss-radius-btn)',
                          borderColor: 'var(--ss-surface-border)',
                          color: 'var(--ss-primary)',
                        }}
                      >
                        Deploy VM
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GroupCard>
      </section>

      {/* Create VM Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] border p-6 shadow-2xl ss-fade-in"
            style={{
              borderRadius: 'var(--ss-radius-card)',
              backgroundColor: 'var(--ss-surface)',
              borderColor: 'var(--ss-surface-border)',
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[18px] font-semibold" style={{ color: 'var(--ss-text-primary)' }}>
                Deploy Virtual Machine
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-full p-1 cursor-pointer"
                style={{ color: 'var(--ss-text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                  Distribution Image
                </label>
                <select
                  value={selectedTemplate.id}
                  onChange={(e) => {
                    const found = VM_CATALOG_TEMPLATES.find((t) => t.id === e.target.value);
                    if (found) {
                      setSelectedTemplate(found);
                      setVmName(found.name);
                      setVcpu(found.defaultVcpu);
                      setRamGB(found.defaultRamGB);
                      setDiskGB(found.defaultDiskGB);
                    }
                  }}
                  className="w-full rounded-xl border px-3 py-2.5 text-[14px] outline-none"
                  style={{
                    backgroundColor: 'var(--ss-card-bg)',
                    borderColor: 'var(--ss-surface-border)',
                    color: 'var(--ss-text-primary)',
                  }}
                >
                  {VM_CATALOG_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.arch} · {t.engine})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                  Machine Name
                </label>
                <input
                  type="text"
                  required
                  value={vmName}
                  onChange={(e) => setVmName(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-[14px] outline-none"
                  style={{
                    backgroundColor: 'var(--ss-card-bg)',
                    borderColor: 'var(--ss-surface-border)',
                    color: 'var(--ss-text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                    vCPU Cores
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={vcpu}
                    onChange={(e) => setVcpu(Number(e.target.value))}
                    className="font-mono-ss w-full rounded-xl border px-3 py-2 text-[14px]"
                    style={{
                      backgroundColor: 'var(--ss-card-bg)',
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                    RAM (GB)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={ramGB}
                    onChange={(e) => setRamGB(Number(e.target.value))}
                    className="font-mono-ss w-full rounded-xl border px-3 py-2 text-[14px]"
                    style={{
                      backgroundColor: 'var(--ss-card-bg)',
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                    Disk (GB)
                  </label>
                  <input
                    type="number"
                    min={4}
                    max={128}
                    value={diskGB}
                    onChange={(e) => setDiskGB(Number(e.target.value))}
                    className="font-mono-ss w-full rounded-xl border px-3 py-2 text-[14px]"
                    style={{
                      backgroundColor: 'var(--ss-card-bg)',
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                    GPU Renderer
                  </label>
                  <select
                    value={gpuAccel}
                    onChange={(e) => setGpuAccel(e.target.value as MachineVMInstance['gpuAccel'])}
                    className="w-full rounded-xl border px-3 py-2 text-[13px]"
                    style={{
                      backgroundColor: 'var(--ss-card-bg)',
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-text-primary)',
                    }}
                  >
                    <option value="Turnip/VirGL">Turnip / VirGL</option>
                    <option value="VirtIO-GPU">VirtIO-GPU</option>
                    <option value="llvmpipe">Mesa llvmpipe (CPU)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium" style={{ color: 'var(--ss-text-muted)' }}>
                    Network Stack
                  </label>
                  <select
                    value={networkMode}
                    onChange={(e) =>
                      setNetworkMode(e.target.value as MachineVMInstance['networkMode'])
                    }
                    className="w-full rounded-xl border px-3 py-2 text-[13px]"
                    style={{
                      backgroundColor: 'var(--ss-card-bg)',
                      borderColor: 'var(--ss-surface-border)',
                      color: 'var(--ss-text-primary)',
                    }}
                  >
                    <option value="NAT (SLIRP)">NAT (SLIRP)</option>
                    <option value="Bridged">Bridged</option>
                    <option value="Host-Only">Host-Only</option>
                  </select>
                </div>
              </div>

              <div
                className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[11px] font-mono-ss"
                style={{
                  borderColor: 'var(--ss-surface-border)',
                  backgroundColor: 'var(--ss-surface-light)',
                  color: 'var(--ss-text-muted)',
                }}
              >
                <HardDrive size={14} className="shrink-0" />
                <span className="truncate">{selectedTemplate.imageUrl}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl px-4 py-2 text-[13px] font-medium hover:bg-[var(--ss-surface-hover)] cursor-pointer"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ss-btn-primary px-5 py-2 text-[13px] font-semibold cursor-pointer"
              >
                Create & Provision VM
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
