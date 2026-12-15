import React from 'react';
import { ArrowRight, Cpu, Lock, Monitor, Palette, Zap } from 'lucide-react';
import { useAppState } from '../context/AppContext';
import { APP_ICON_SRC, MAIN_WALLPAPER_SRC } from '../data/catalog';

export const WelcomeScreen: React.FC = () => {
  const { effectiveTheme, cycleThemeMode, navigate } = useAppState();

  const themeLabel =
    effectiveTheme === 'material'
      ? 'Material Native'
      : effectiveTheme === 'light'
      ? 'Light'
      : 'Dark Navy';

  return (
    <div className="ss-bg-gradient flex min-h-screen w-full items-center justify-center p-5 lg:p-10">
      <div className="ss-card grid w-full max-w-[1040px] grid-cols-1 overflow-hidden lg:grid-cols-12 shadow-2xl ss-fade-in">
        {/* Left: Onboarding Content */}
        <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-12 overflow-hidden rounded-[14px] border"
                style={{
                  borderColor: 'var(--ss-surface-border)',
                  background: '#0b1324',
                }}
              >
                <img
                  src={APP_ICON_SRC}
                  alt="ShellSpace App Icon"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div
                  className="text-[18px] font-bold tracking-[-0.35px]"
                  style={{ color: 'var(--ss-text-primary)' }}
                >
                  ShellSpace
                </div>
                <div className="text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                  Version 0.5 · Open Source
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={cycleThemeMode}
              className="flex items-center gap-1.5 border px-3 py-1.5 text-[12px] font-semibold transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer"
              style={{
                borderRadius: 'var(--ss-radius-btn)',
                borderColor: 'var(--ss-surface-border)',
                color: 'var(--ss-text-secondary)',
              }}
            >
              <Palette size={14} />
              <span>{themeLabel}</span>
            </button>
          </div>

          <div className="my-10">
            <h1
              className="text-[34px] sm:text-[38px] font-bold leading-[1.1] tracking-[-1px]"
              style={{ color: 'var(--ss-text-primary)', textWrap: 'balance' }}
            >
              Your Linux desktop and virtual machines, anywhere.
            </h1>

            <p
              className="mt-4 text-[16px] leading-[1.55]"
              style={{ color: 'var(--ss-text-secondary)' }}
            >
              A modular Linux workstation with verified ARM64 & x86_64 machine VMs, desktop
              environments, and native Material Android & Dark Navy themes.
            </p>

            <div className="mt-7 space-y-3">
              <FeatureLine icon={<Lock size={16} />} text="Local and private — runs directly on your device" />
              <FeatureLine icon={<Cpu size={16} />} text="Verified QEMU/KVM, PRoot, and Chroot Linux VMs" />
              <FeatureLine icon={<Zap size={16} />} text="Turnip/VirGL GPU acceleration & desktop scaling" />
              <FeatureLine icon={<Monitor size={16} />} text="XFCE4, LXQt, and MATE ready out of the box" />
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => navigate('setup')}
              className="ss-btn-primary flex h-[52px] w-full items-center justify-center gap-2 px-6 text-[15px] font-semibold cursor-pointer"
            >
              <span>Set Up Workstation</span>
              <ArrowRight size={18} />
            </button>
            <p className="mt-3 text-center text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
              Ubuntu · Debian · Alpine · Fedora · Arch · Kali
            </p>
          </div>
        </div>

        {/* Right: Main Artwork Showcase */}
        <div
          className="relative min-h-[260px] lg:col-span-6"
          style={{ background: 'linear-gradient(135deg, #070d19 0%, #101e38 100%)' }}
        >
          <img
            src={MAIN_WALLPAPER_SRC}
            alt="ShellSpace Panther Workstation Artwork"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070d19]/90 via-transparent to-[#070d19]/20" />
          <div className="absolute right-6 bottom-6 left-6">
            <div className="text-[14px] font-semibold text-white">
              ShellSpace v0.5 Desktop & VM Engine
            </div>
            <div className="mt-1 text-[12px] text-[#CBD5E1]">
              Dark Navy default · Material Android Native theme included
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const FeatureLine: React.FC<{ icon: React.ReactNode; text: string }> = ({ icon, text }) => (
  <div className="flex items-center gap-3 text-[14px]">
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
      style={{ backgroundColor: 'var(--ss-primary-soft)', color: 'var(--ss-primary)' }}
    >
      {icon}
    </div>
    <span style={{ color: 'var(--ss-text-primary)' }}>{text}</span>
  </div>
);
