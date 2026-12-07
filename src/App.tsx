import React, { useCallback, useEffect, useState } from 'react';
import { WallpaperCanvas } from './components/WallpaperCanvas';
import { VesperDesktop } from './components/os/VesperDesktop';
import {
  DEFAULT_PINNED_SYSTEM,
  DEFAULT_SHORTCUTS,
  DEFAULT_WIDGETS,
  type DesktopSettings,
} from './components/os/types';
import { DownloadsPage } from './components/website/DownloadsPage';
import { LandingPage } from './components/website/LandingPage';
import { STORE_CATALOG } from './data/storeCatalog';

type AppMode = 'website' | 'desktop' | 'downloads';

function resolveModeFromPath(pathname: string): AppMode {
  if (pathname === '/desktop') return 'desktop';
  if (pathname === '/download' || pathname === '/downloads' || pathname === '/downloads/') {
    return 'downloads';
  }
  return 'website';
}

const STORAGE_SETTINGS = 'vesper_desktop_settings_v2';

const DEFAULT_PINNED_STORE = STORE_CATALOG.filter((a) => a.defaultInstalled).map((a) => a.slug);

const DEFAULT_SETTINGS: DesktopSettings = {
  username: 'vesper',
  displayName: 'Vesper User',
  hostname: 'twilight',
  theme: 'dark',
  wallpaperId: 'obsidian-bloom',
  customWallpaperUrl: null,
  accentHex: '#7c8cff',
  glassBlur: 'medium',
  reduceMotion: false,
  uiScale: 1,
  clock24h: true,
  dockSize: 46,
  dockMagnification: true,
  dockAutoHide: false,
  pinnedSystemApps: [...DEFAULT_PINNED_SYSTEM],
  pinnedStoreSlugs: [...DEFAULT_PINNED_STORE],
  showDesktopIcons: false,
  desktopItems: ['sys:store', 'sys:finder', 'sys:terminal', 'sys:settings'],
  widgets: { ...DEFAULT_WIDGETS },
  lockEnabled: false,
  lockPasswordHash: '',
  lockGreeting: 'Welcome back to Twilight',
  autoLockMinutes: 0,
  shortcuts: { ...DEFAULT_SHORTCUTS },
  brightness: 100,
  volume: 74,
  wifiEnabled: true,
  bluetoothEnabled: true,
  wineBridgeEnabled: true,
  waydroidEnabled: true,
};

function mergeSettings(raw: Partial<DesktopSettings> | null): DesktopSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    pinnedSystemApps:
      Array.isArray(raw.pinnedSystemApps) && raw.pinnedSystemApps.length > 0
        ? raw.pinnedSystemApps
        : [...DEFAULT_PINNED_SYSTEM],
    pinnedStoreSlugs: Array.isArray(raw.pinnedStoreSlugs)
      ? [...new Set(['chromium', ...raw.pinnedStoreSlugs.map(s => s === 'chrome' ? 'chromium' : s)])]
      : [...DEFAULT_PINNED_STORE],
    desktopItems: Array.isArray(raw.desktopItems)
      ? raw.desktopItems.map(s => s === 'app:chrome' ? 'app:chromium' : s)
      : [...DEFAULT_SETTINGS.desktopItems],
    widgets: {
      ...DEFAULT_WIDGETS,
      ...(raw.widgets && typeof raw.widgets === 'object' ? raw.widgets : {}),
      positions:
        raw.widgets &&
        typeof raw.widgets === 'object' &&
        raw.widgets.positions &&
        typeof raw.widgets.positions === 'object'
          ? Object.fromEntries(
              Object.entries(raw.widgets.positions).filter(
                ([, p]) =>
                  p &&
                  typeof p === 'object' &&
                  typeof (p as { x?: unknown }).x === 'number' &&
                  Number.isFinite((p as { x: number }).x) &&
                  typeof (p as { y?: unknown }).y === 'number' &&
                  Number.isFinite((p as { y: number }).y)
              )
            )
          : {},
    },
    shortcuts: {
      ...DEFAULT_SHORTCUTS,
      ...(raw.shortcuts && typeof raw.shortcuts === 'object' ? raw.shortcuts : {}),
    },
  };
}

export function App() {
  const [mode, setMode] = useState<AppMode>(() => {
    if (typeof window !== 'undefined') {
      return resolveModeFromPath(window.location.pathname);
    }
    return 'website';
  });

  const [settings, setSettings] = useState<DesktopSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS);
      if (saved) return mergeSettings(JSON.parse(saved));
    } catch {
      /* ignore */
    }
    return DEFAULT_SETTINGS;
  });

  const [desktopLocked, setDesktopLocked] = useState(
    () => settings.lockEnabled && Boolean(settings.lockPasswordHash)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings]);

  // Apply global glass blur, reduced motion & accent tokens
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.blur = settings.glassBlur;
    root.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
    root.style.fontSize = `${Math.round(settings.uiScale * 100)}%`;
  }, [settings.glassBlur, settings.reduceMotion, settings.uiScale]);

  useEffect(() => {
    const onPop = () => {
      setMode(resolveModeFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const updateSettings = useCallback((patch: Partial<DesktopSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const enterDesktop = useCallback(() => {
    if (settings.lockEnabled && settings.lockPasswordHash) {
      setDesktopLocked(true);
    }
    setMode('desktop');
    try {
      window.history.pushState({}, '', '/desktop');
    } catch {
      /* ignore */
    }
  }, [settings.lockEnabled, settings.lockPasswordHash]);

  const openDownloadsPage = useCallback(() => {
    setMode('downloads');
    try {
      window.history.pushState({}, '', '/download');
    } catch {
      /* ignore */
    }
  }, []);

  const returnToLanding = useCallback(() => {
    setMode('website');
    try {
      window.history.pushState({}, '', '/');
    } catch {
      /* ignore */
    }
  }, []);

  const isDark = settings.theme === 'dark';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#04060c]">
      {/* Persistent crossfading wallpaper shared seamlessly across Website, Downloads & Live Desktop */}
      <WallpaperCanvas
        wallpaperId={settings.wallpaperId}
        customWallpaperUrl={settings.customWallpaperUrl}
        brightness={settings.brightness}
        parallax={mode === 'website' || desktopLocked}
        dimmed={mode === 'website' || mode === 'downloads'}
        blurred={mode === 'desktop' && desktopLocked}
        reduceMotion={settings.reduceMotion}
      />

      {mode === 'website' ? (
        <LandingPage
          wallpaperId={settings.wallpaperId}
          accentHex={settings.accentHex}
          isDark={isDark}
          onSelectWallpaper={(id, theme) => updateSettings({ wallpaperId: id, theme })}
          onEnterDesktop={enterDesktop}
          onOpenDownloads={openDownloadsPage}
        />
      ) : mode === 'downloads' ? (
        <DownloadsPage
          accentHex={settings.accentHex}
          isDark={isDark}
          onToggleTheme={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
          onBackHome={returnToLanding}
          onEnterDesktop={enterDesktop}
        />
      ) : (
        <VesperDesktop
          settings={settings}
          locked={desktopLocked}
          onLockChange={setDesktopLocked}
          onUpdateSettings={updateSettings}
          onReturnToLanding={returnToLanding}
          onOpenDownloads={openDownloadsPage}
        />
      )}
    </div>
  );
}

export default App;
