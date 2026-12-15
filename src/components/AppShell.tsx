import React from 'react';
import {
  Cpu,
  HardDrive,
  Home,
  Layers,
  Monitor,
  Package,
  Settings,
  Terminal,
} from 'lucide-react';
import { AppScreen, useAppState } from '../context/AppContext';
import { APP_ICON_SRC, deLabel } from '../data/catalog';

const NAV_ITEMS: { id: AppScreen; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Overview', icon: <Home size={18} /> },
  { id: 'machines', label: 'Machines & VMs', icon: <Cpu size={18} /> },
  { id: 'catalog', label: 'Linux App Store', icon: <Package size={18} /> },
  { id: 'desktopTools', label: 'Desktop Tools', icon: <Layers size={18} /> },
  { id: 'storage', label: 'Storage', icon: <HardDrive size={18} /> },
];

const SCREEN_TITLES: Record<AppScreen, string> = {
  welcome: 'Welcome',
  setup: 'Setup',
  home: 'Overview',
  machines: 'Machines & Virtual Machines',
  catalog: 'Linux App Store',
  desktopTools: 'Desktop Tools',
  storage: 'Storage & Cleanup',
  desktopView: 'Desktop Session',
};

export const AppShell: React.FC<{
  children: React.ReactNode;
  onOpenTerminal: () => void;
  onOpenSettings: () => void;
}> = ({ children, onOpenTerminal, onOpenSettings }) => {
  const {
    screen,
    navigate,
    isRunning,
    installedDE,
    effectiveTheme,
    openDesktopView,
    startLinux,
  } = useAppState();

  const isMaterial = effectiveTheme === 'material';

  return (
    <div className="ss-bg-gradient flex min-h-screen w-full">
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex w-[252px] shrink-0 flex-col border-r"
        style={{
          backgroundColor: 'var(--ss-sidebar)',
          borderColor: 'var(--ss-surface-border)',
        }}
      >
        {/* Brand mark */}
        <div className="flex items-center gap-3 px-5 py-5">
          <div
            className="h-10 w-10 shrink-0 overflow-hidden rounded-[12px] border"
            style={{
              borderColor: 'var(--ss-surface-border)',
              background: 'linear-gradient(135deg, #0b1324, #1c2f54)',
            }}
          >
            <img
              src={APP_ICON_SRC}
              alt="ShellSpace App Icon"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <span
            className="text-[18px] font-bold tracking-[-0.4px] whitespace-nowrap shrink-0"
            style={{ color: 'var(--ss-text-primary)' }}
          >
            ShellSpace
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer"
                style={{
                  borderRadius: 'var(--ss-radius-nav)',
                  backgroundColor: active ? 'var(--ss-primary-soft)' : 'transparent',
                  color: active ? 'var(--ss-primary)' : 'var(--ss-text-secondary)',
                }}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Utility footer */}
        <div
          className="space-y-1 border-t px-3 py-3"
          style={{ borderColor: 'var(--ss-surface-border)' }}
        >
          <button
            type="button"
            onClick={onOpenTerminal}
            className="flex w-full items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer"
            style={{
              borderRadius: 'var(--ss-radius-nav)',
              color: 'var(--ss-text-secondary)',
            }}
          >
            <Terminal size={18} />
            <span>Terminal</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium transition-colors hover:bg-[var(--ss-surface-hover)] cursor-pointer"
            style={{
              borderRadius: 'var(--ss-radius-nav)',
              color: 'var(--ss-text-secondary)',
            }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header
          className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-4 border-b px-5 lg:px-8 backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--ss-sidebar) 86%, transparent)',
            borderColor: 'var(--ss-surface-border)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex lg:hidden h-8 w-8 shrink-0 overflow-hidden rounded-[9px] border"
              style={{ borderColor: 'var(--ss-surface-border)' }}
            >
              <img
                src={APP_ICON_SRC}
                alt="ShellSpace"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex min-w-0 items-center gap-2 text-[14px]">
              <span
                className="hidden sm:inline font-medium"
                style={{ color: 'var(--ss-text-muted)' }}
              >
                ShellSpace
              </span>
              <span className="hidden sm:inline" style={{ color: 'var(--ss-text-dim)' }}>
                /
              </span>
              <span
                className="truncate font-semibold"
                style={{ color: 'var(--ss-text-primary)' }}
              >
                {SCREEN_TITLES[screen]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full border cursor-pointer"
              style={{
                borderColor: 'var(--ss-surface-border)',
                color: 'var(--ss-text-secondary)',
              }}
              aria-label="Settings"
            >
              <Settings size={17} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isRunning) startLinux();
                openDesktopView();
              }}
              className="ss-btn-primary flex h-9 items-center gap-2 px-4 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Monitor size={15} />
              <span>{isRunning ? `Return to ${deLabel(installedDE)}` : 'Launch Desktop'}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-5 py-6 pb-24 lg:px-8 lg:pb-10">
          <div className="mx-auto w-full max-w-[1120px]">{children}</div>
        </main>
      </div>

      {/* Mobile / Material Bottom Navigation Bar (compact <= 64px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 flex lg:hidden h-[62px] items-center justify-around border-t px-2"
        style={{
          backgroundColor: 'var(--ss-sidebar)',
          borderColor: 'var(--ss-surface-border)',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const active = screen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className="flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium cursor-pointer"
              style={{
                color: active ? 'var(--ss-primary)' : 'var(--ss-text-muted)',
              }}
            >
              <span
                className="flex h-7 w-12 items-center justify-center transition-colors"
                style={{
                  borderRadius: isMaterial ? '9999px' : '10px',
                  backgroundColor: active ? 'var(--ss-primary-soft)' : 'transparent',
                }}
              >
                {item.icon}
              </span>
              <span className="truncate max-w-[68px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
