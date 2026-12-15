import React, { useState } from 'react';
import { AppProvider, useAppState } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { TerminalSheet } from './components/TerminalSheet';
import { SettingsModal } from './components/SettingsModal';
import { QuickLaunchModal } from './components/QuickLaunchModal';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { SetupProgressScreen } from './screens/SetupProgressScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MachinesScreen } from './screens/MachinesScreen';
import { AppCatalogScreen } from './screens/AppCatalogScreen';
import { DesktopToolsScreen } from './screens/DesktopToolsScreen';
import { StorageScreen } from './screens/StorageScreen';
import { DesktopEnvironmentScreen } from './screens/DesktopEnvironmentScreen';

const ShellSpaceRouter: React.FC = () => {
  const { screen, toast } = useAppState();
  const [showTerminal, setShowTerminal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showQuickLaunch, setShowQuickLaunch] = useState(false);

  const isFullscreenScreen =
    screen === 'welcome' || screen === 'setup' || screen === 'desktopView';

  return (
    <>
      {isFullscreenScreen ? (
        <>
          {screen === 'welcome' && <WelcomeScreen />}
          {screen === 'setup' && <SetupProgressScreen />}
          {screen === 'desktopView' && <DesktopEnvironmentScreen />}
        </>
      ) : (
        <AppShell
          onOpenTerminal={() => setShowTerminal(true)}
          onOpenSettings={() => setShowSettings(true)}
        >
          {screen === 'home' && (
            <HomeScreen
              onOpenTerminal={() => setShowTerminal(true)}
              onOpenQuickLaunch={() => setShowQuickLaunch(true)}
            />
          )}
          {screen === 'machines' && (
            <MachinesScreen onOpenTerminal={() => setShowTerminal(true)} />
          )}
          {screen === 'catalog' && <AppCatalogScreen />}
          {screen === 'desktopTools' && <DesktopToolsScreen />}
          {screen === 'storage' && <StorageScreen />}
        </AppShell>
      )}

      {showTerminal && <TerminalSheet onClose={() => setShowTerminal(false)} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showQuickLaunch && (
        <QuickLaunchModal
          onClose={() => setShowQuickLaunch(false)}
          onOpenTerminal={() => setShowTerminal(true)}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed right-0 bottom-20 left-0 z-[100] flex justify-center px-4 lg:bottom-6">
          <div
            key={toast.id}
            className="border px-4 py-2.5 text-[13px] font-medium shadow-xl ss-fade-in"
            style={{
              borderRadius: 'var(--ss-radius-btn)',
              borderColor: 'var(--ss-surface-border)',
              backgroundColor:
                toast.tone === 'success'
                  ? '#15803D'
                  : toast.tone === 'error'
                  ? '#B91C1C'
                  : toast.tone === 'warning'
                  ? '#B45309'
                  : 'var(--ss-surface-light)',
              color:
                toast.tone === 'success' || toast.tone === 'error' || toast.tone === 'warning'
                  ? '#FFFFFF'
                  : 'var(--ss-text-primary)',
            }}
          >
            {toast.text}
          </div>
        </div>
      )}
    </>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <ShellSpaceRouter />
  </AppProvider>
);

export default App;
