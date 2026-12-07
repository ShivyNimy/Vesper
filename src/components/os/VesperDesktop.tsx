import { BROWSER_URL, openBrowserLink } from './browserLink';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home, Image as ImageIcon, LayoutGrid, Lock, RotateCcw, Settings, Store, Terminal } from 'lucide-react';
import { STORE_CATALOG, getAppBySlug, type StoreApp } from '../../data/storeCatalog';
import { createInitialFs, type FsNode } from '../../data/virtualFs';
import { WALLPAPERS } from '../../data/wallpapers';
import type { SystemAppId } from '../VesperLogo';
import { DownloadModal } from '../website/DownloadModal';
import { ControlCenter } from './ControlCenter';
import { DesktopWidgets } from './DesktopWidgets';
import { Dock } from './Dock';
import { Launchpad } from './Launchpad';
import { LockScreen } from './LockScreen';
import { Spotlight } from './Spotlight';
import { TopIsland } from './TopIsland';
import { WindowFrame, type SnapZone } from './WindowFrame';
import { ActivityMonitorApp } from './apps/ActivityMonitorApp';
import { CalculatorApp } from './apps/CalculatorApp';
import { FinderApp } from './apps/FinderApp';
import { InstalledAppRunner } from './apps/InstalledAppRunner';
import { NotesApp } from './apps/NotesApp';
import { SettingsApp } from './apps/SettingsApp';
import { TerminalApp } from './apps/TerminalApp';
import { VesperStoreApp } from './apps/VesperStoreApp';
import {
  eventToShortcut,
  type DesktopSettings,
  type IslandNotice,
  type OSWindow,
  type ShortcutAction,
} from './types';

const STORAGE_INSTALLED = 'vesper_installed_apps_v3';

interface VesperDesktopProps {
  settings: DesktopSettings;
  locked: boolean;
  onLockChange: (locked: boolean) => void;
  onUpdateSettings: (patch: Partial<DesktopSettings>) => void;
  onReturnToLanding: () => void;
  onOpenDownloads?: () => void;
}

export function VesperDesktop({
  settings,
  locked,
  onLockChange,
  onUpdateSettings,
  onReturnToLanding,
  onOpenDownloads,
}: VesperDesktopProps) {
  const [fs, setFs] = useState<FsNode>(() => createInitialFs());
  const [installedSlugs, setInstalledSlugs] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_INSTALLED);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) return [...new Set(parsed.map(s => s === 'chrome' ? 'chromium' : s).filter((s): s is string => typeof s === 'string' && !!getAppBySlug(s)))];
      }
      // Retire the old seeded demo apps once; later user installs remain untouched.
      const legacy: unknown = JSON.parse(localStorage.getItem('vesper_installed_apps_v2') || '[]');
      if (Array.isArray(legacy)) return [...new Set(['chromium', ...legacy.filter((s): s is string =>
        typeof s === 'string' && !!getAppBySlug(s) && !['vscode', 'spotify', 'whatsapp'].includes(s))])];
    } catch {
      /* ignore */
    }
    return STORE_CATALOG.filter((a) => a.defaultInstalled).map((a) => a.slug);
  });

  const [browserBlocked, setBrowserBlocked] = useState(false);
  const [copyStatus, setCopyStatus] = useState('Copy link');
  const [windows, setWindows] = useState<OSWindow[]>([]);
  const [controlCenterOpen, setControlCenterOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [launchpadOpen, setLaunchpadOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [notice, setNotice] = useState<IslandNotice | null>(null);
  const [snapPreview, setSnapPreview] = useState<SnapZone>(null);
  const [bigTime, setBigTime] = useState('');

  const zCounter = useRef(20);
  const noticeTimer = useRef<number | null>(null);

  const showNotice = useCallback((title: string, detail?: string, accent?: string) => {
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    setNotice({ id: `${Date.now()}`, title, detail, accent });
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3200);
  }, []);

  useEffect(() => {
    const syncClock = () => {
      setBigTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: !settings.clock24h,
        })
      );
    };
    syncClock();
    const id = window.setInterval(syncClock, 1000);
    return () => window.clearInterval(id);
  }, [settings.clock24h]);

  // Close transient popovers/overlays immediately whenever the screen locks
  useEffect(() => {
    if (locked) {
      setControlCenterOpen(false);
      setSpotlightOpen(false);
      setLaunchpadOpen(false);
      setDownloadOpen(false);
      setContextMenu(null);
      setSnapPreview(null);
    }
  }, [locked]);

  // Keep open windows inside viewport bounds when browser is resized or rotated
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setWindows((prev) =>
        prev.map((w) => {
          if (w.maximized) return w;
          const maxW = Math.max(w.minWidth, vw - 24);
          const maxH = Math.max(w.minHeight, vh - 156);
          const width = Math.min(w.width, maxW);
          const height = Math.min(w.height, maxH);
          const x = Math.max(8, Math.min(Math.max(8, vw - width - 8), w.x));
          const y = Math.max(58, Math.min(Math.max(58, vh - height - 98), w.y));
          if (x === w.x && y === w.y && width === w.width && height === w.height) return w;
          return { ...w, x, y, width, height };
        })
      );
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Auto-lock inactivity timer (when configured in Settings → Password & Lock)
  useEffect(() => {
    if (locked || !settings.autoLockMinutes) return;
    let timer: number | null = null;
    const ms = settings.autoLockMinutes * 60_000;
    const reset = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => onLockChange(true), ms);
    };
    const evs: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    evs.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      if (timer) window.clearTimeout(timer);
      evs.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [locked, settings.autoLockMinutes, onLockChange]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INSTALLED, JSON.stringify(installedSlugs));
    } catch {
      /* ignore */
    }
  }, [installedSlugs]);

  const focusWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const ordered = [...prev].sort((a, b) => a.zIndex - b.zIndex);
      const target = ordered.find((w) => w.id === id);
      if (!target) return prev;
      const rest = ordered.filter((w) => w.id !== id);
      const reindexed = [...rest, target];
      zCounter.current = 20 + reindexed.length;
      const zMap = new Map(reindexed.map((w, idx) => [w.id, 20 + idx]));
      return prev.map((w) =>
        w.id === id
          ? { ...w, zIndex: zMap.get(w.id) ?? 20, minimized: false, minimizing: false }
          : { ...w, zIndex: zMap.get(w.id) ?? w.zIndex }
      );
    });
  }, []);

  const openSystemApp = useCallback(
    (appId: Exclude<SystemAppId, 'launchpad'>, payload?: Record<string, string>) => {
      setWindows((prev) => {
        const existing = prev.find((w) => !w.closing && w.kind.type === 'system' && w.kind.appId === appId);
        const nextZ = ++zCounter.current;
        if (existing) {
          return prev.map((w) =>
            w.id === existing.id
              ? {
                  ...w,
                  minimized: false,
                  minimizing: false,
                  zIndex: nextZ,
                  payload: payload ? { ...w.payload, ...payload } : w.payload,
                }
              : w
          );
        }

        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

        const presets: Record<typeof appId, { title: string; w: number; h: number; minW: number; minH: number }> = {
          store: { title: 'Vesper Store', w: 920, h: 590, minW: 520, minH: 400 },
          finder: { title: 'Files', w: 820, h: 510, minW: 480, minH: 340 },
          terminal: { title: 'Terminal', w: 700, h: 440, minW: 400, minH: 260 },
          settings: { title: 'Settings', w: 760, h: 510, minW: 500, minH: 360 },
          notes: { title: 'Notes', w: 700, h: 470, minW: 440, minH: 320 },
          calculator: { title: 'Calculator', w: 308, h: 458, minW: 280, minH: 430 },
          activity: { title: 'Activity', w: 720, h: 460, minW: 460, minH: 320 },
        };

        const p = presets[appId];
        const width = Math.min(p.w, vw - 28);
        const height = Math.min(p.h, vh - 160);
        const offset = (prev.length % 4) * 24;
        const x = Math.max(14, Math.round((vw - width) / 2) + offset - 20);
        const y = Math.max(60, Math.round((vh - height - 40) / 2) + offset - 14);

        return [
          ...prev,
          {
            id: `sys-${appId}-${Date.now()}`,
            title: p.title,
            kind: { type: 'system', appId },
            x,
            y,
            width,
            height,
            minWidth: Math.min(p.minW, vw - 28),
            minHeight: Math.min(p.minH, vh - 160),
            zIndex: nextZ,
            minimized: false,
            maximized: false,
            payload,
          },
        ];
      });
    },
    []
  );

  const openStoreApp = useCallback((slug: string) => {
    const app = getAppBySlug(slug);
    if (!app) return;
    if (slug === 'chromium') {
      setBrowserBlocked(!openBrowserLink());
      setCopyStatus('Copy link');
      return;
    }
    setWindows((prev) => {
      const existing = prev.find((w) => !w.closing && w.kind.type === 'store-app' && w.kind.slug === slug);
      const nextZ = ++zCounter.current;
      if (existing) {
        return prev.map((w) =>
          w.id === existing.id ? { ...w, minimized: false, minimizing: false, zIndex: nextZ } : w
        );
      }
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      const compact =
        app.layer === 'android' && (app.slug === 'whatsapp' || app.slug === 'instagram' || app.slug === 'duolingo');
      const width = Math.min(compact ? 430 : 700, vw - 28);
      const height = Math.min(compact ? 540 : 480, vh - 160);
      return [
        ...prev,
        {
          id: `app-${slug}-${Date.now()}`,
          title: app.name,
          kind: { type: 'store-app', slug },
          x: Math.max(14, Math.round((vw - width) / 2) + (prev.length % 4) * 22),
          y: Math.max(60, Math.round((vh - height - 40) / 2) + (prev.length % 4) * 16),
          width,
          height,
          minWidth: 320,
          minHeight: 300,
          zIndex: nextZ,
          minimized: false,
          maximized: false,
        },
      ];
    });
  }, []);

  // Smooth animated close
  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, closing: true } : w)));
    window.setTimeout(() => {
      setWindows((prev) => prev.filter((w) => w.id !== id));
    }, 220);
  }, []);

  // Smooth animated minimize
  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimizing: true } : w)));
    window.setTimeout(() => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true, minimizing: false } : w)));
    }, 260);
  }, []);

  // Smooth animated maximize/restore
  const toggleMaximize = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        if (w.maximized) {
          return { ...w, maximized: false, animatingBounds: true, ...(w.prevBounds ?? {}) };
        }
        return {
          ...w,
          maximized: true,
          animatingBounds: true,
          prevBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
        };
      })
    );
    window.setTimeout(() => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, animatingBounds: false } : w)));
    }, 400);
  }, []);

  const moveResizeWindow = useCallback(
    (id: string, rect: Partial<Pick<OSWindow, 'x' | 'y' | 'width' | 'height'>>) => {
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, ...rect, maximized: false, animatingBounds: false } : w))
      );
    },
    []
  );

  // Smooth Windows-style edge snap (left half / right half / full maximize)
  const snapWindow = useCallback((id: string, zone: Exclude<SnapZone, null>) => {
    setSnapPreview(null);
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const top = 58;
    const bottom = 98;
    const gap = 12;
    const usableH = Math.max(300, vh - top - bottom);

    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const prevBounds = w.prevBounds ?? { x: w.x, y: w.y, width: w.width, height: w.height };
        if (zone === 'top') {
          return { ...w, maximized: true, animatingBounds: true, prevBounds };
        }
        const halfW = Math.max(w.minWidth, Math.floor((vw - gap * 3) / 2));
        return {
          ...w,
          maximized: false,
          animatingBounds: true,
          prevBounds,
          x: zone === 'left' ? gap : vw - halfW - gap,
          y: top,
          width: halfW,
          height: usableH,
        };
      })
    );
    window.setTimeout(() => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, animatingBounds: false } : w)));
    }, 420);
  }, []);

  const handleInstallApp = useCallback(
    (app: StoreApp) => {
      setInstalledSlugs((prev) => (prev.includes(app.slug) ? prev : [...prev, app.slug]));
      if (!settings.pinnedStoreSlugs.includes(app.slug)) {
        onUpdateSettings({ pinnedStoreSlugs: [...settings.pinnedStoreSlugs, app.slug] });
      }
      showNotice(`${app.name} installed`, 'Added to taskbar', '#34d399');
    },
    [onUpdateSettings, settings.pinnedStoreSlugs, showNotice]
  );

  const handleUninstallApp = useCallback(
    (app: StoreApp) => {
      setInstalledSlugs((prev) => prev.filter((s) => s !== app.slug));
      onUpdateSettings({
        pinnedStoreSlugs: settings.pinnedStoreSlugs.filter((s) => s !== app.slug),
        desktopItems: settings.desktopItems.filter((k) => k !== `app:${app.slug}`),
      });
      setWindows((prev) => prev.filter((w) => !(w.kind.type === 'store-app' && w.kind.slug === app.slug)));
      showNotice(`${app.name} removed`, undefined, '#fb7185');
    },
    [onUpdateSettings, settings.desktopItems, settings.pinnedStoreSlugs, showNotice]
  );

  const visibleWindows = useMemo(() => windows.filter((w) => !w.minimized && !w.closing), [windows]);

  const activeWindow = useMemo(() => {
    if (visibleWindows.length === 0) return null;
    return visibleWindows.reduce((a, b) => (a.zIndex > b.zIndex ? a : b));
  }, [visibleWindows]);

  // Dynamic user-customizable keyboard shortcuts (Settings → Shortcuts)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (locked) return;
      if (e.key === 'Escape') {
        setContextMenu(null);
        return;
      }
      const combo = eventToShortcut(e);
      if (!combo) return;

      const entries = Object.entries(settings.shortcuts) as Array<[ShortcutAction, string]>;
      const matched = entries.find(([, v]) => v.toLowerCase() === combo.toLowerCase());
      if (!matched) return;

      const action = matched[0];
      // Avoid hijacking single-key typing inside text fields (always require Ctrl/Alt/Meta when focused)
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (inInput && !e.ctrlKey && !e.metaKey && !e.altKey) return;

      e.preventDefault();
      switch (action) {
        case 'spotlight':
          setSpotlightOpen((v) => !v);
          break;
        case 'launchpad':
          setLaunchpadOpen((v) => !v);
          break;
        case 'controlCenter':
          setControlCenterOpen((v) => !v);
          break;
        case 'lockScreen':
          onLockChange(true);
          break;
        case 'toggleTheme':
          onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
          break;
        case 'store':
          openSystemApp('store');
          break;
        case 'finder':
          openSystemApp('finder');
          break;
        case 'terminal':
          openSystemApp('terminal');
          break;
        case 'settings':
          openSystemApp('settings');
          break;
        case 'snapLeft':
          if (activeWindow) snapWindow(activeWindow.id, 'left');
          break;
        case 'snapRight':
          if (activeWindow) snapWindow(activeWindow.id, 'right');
          break;
        case 'snapMax':
          if (activeWindow) toggleMaximize(activeWindow.id);
          break;
        case 'closeWindow':
          if (activeWindow) closeWindow(activeWindow.id);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    locked,
    settings.shortcuts,
    settings.theme,
    activeWindow,
    onLockChange,
    onUpdateSettings,
    openSystemApp,
    snapWindow,
    toggleMaximize,
    closeWindow,
  ]);

  const installedStoreApps = useMemo(
    () => installedSlugs.map((s) => getAppBySlug(s)).filter((a): a is StoreApp => Boolean(a)),
    [installedSlugs]
  );

  const isDark = settings.theme === 'dark';

  const cycleWallpaper = () => {
    const idx = WALLPAPERS.findIndex((w) => w.id === settings.wallpaperId);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    onUpdateSettings({ wallpaperId: next.id, theme: next.suggestedTheme });
    showNotice(`Wallpaper: ${next.name}`);
  };

  const handleWallpaperUrl = (url: string) => {
    const match = WALLPAPERS.find((w) => w.url === url);
    if (match) {
      onUpdateSettings({ wallpaperId: match.id, theme: match.suggestedTheme });
      showNotice(`Wallpaper: ${match.name}`);
    }
  };

  const hasCustomWidgetPos =
    Boolean(settings.widgets.positions) &&
    Object.keys(settings.widgets.positions ?? {}).length > 0;

  return (
    <div
      data-desktop-bg
      onContextMenu={(e) => {
        if (locked) return;
        if ((e.target as HTMLElement).dataset.desktopBg !== undefined) {
          e.preventDefault();
          const menuH = hasCustomWidgetPos ? 330 : 292;
          setContextMenu({
            x: Math.max(12, Math.min(e.clientX, window.innerWidth - 220)),
            y: Math.max(58, Math.min(e.clientY, window.innerHeight - menuH)),
          });
        }
      }}
      onClick={() => contextMenu && setContextMenu(null)}
      className="relative z-10 h-full w-full overflow-hidden select-none"
    >
      {/* Desktop Chrome Layer — cleanly hidden when LockScreen is active so zero UI overlaps */}
      <div
        data-desktop-bg
        aria-hidden={locked}
        className={`relative h-full w-full transition-opacity duration-200 ${
          locked
            ? 'opacity-0 invisible pointer-events-none'
            : 'opacity-100 visible pointer-events-auto'
        }`}
      >
      {browserBlocked && (
        <aside role="alert" aria-label="Browser link blocked" className="fixed top-20 right-4 z-[990] w-[min(360px,calc(100vw-32px))] rounded-2xl bg-slate-900 text-white border border-white/20 shadow-xl p-5 select-text">
          <button aria-label="Dismiss browser warning" className="float-right px-2" onClick={() => setBrowserBlocked(false)}>×</button>
          <h2 className="font-semibold">Your preview blocked the new tab</h2>
          <p className="text-sm text-slate-300 my-3">Allow pop-ups for this preview, or copy this address into your browser. This website cannot launch the Chrome application.</p>
          <input aria-label="Chrome website address" className="w-full p-2 rounded bg-slate-800 text-sm" value={BROWSER_URL} readOnly onFocus={e => e.target.select()} />
          <div className="flex gap-4 mt-3 text-sm">
            <button onClick={() => {
              navigator.clipboard?.writeText(BROWSER_URL).then(() => setCopyStatus('Copied')).catch(() => setCopyStatus('Select the address and copy'));
              if (!navigator.clipboard) setCopyStatus('Select the address and copy');
            }}>{copyStatus}</button>
            <a href={BROWSER_URL} target="_blank" rel="noopener noreferrer" className="text-blue-300 underline">Open link</a>
          </div>
        </aside>
      )}
      {/* Floating Tri-Capsule Top Island */}
      <TopIsland
        activeAppTitle={activeWindow ? activeWindow.title : null}
        settings={settings}
        notice={notice}
        controlCenterOpen={controlCenterOpen}
        onOpenSystemApp={(id, payload) => openSystemApp(id, payload)}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        onToggleControlCenter={() => setControlCenterOpen((v) => !v)}
        onToggleTheme={() => onUpdateSettings({ theme: isDark ? 'light' : 'dark' })}
        onLockScreen={() => onLockChange(true)}
        onOpenDownload={() => setDownloadOpen(true)}
        onReturnToLanding={onReturnToLanding}
      />

      {/* Windows-style Translucent Liquid-Glass Snap Zone Preview Ghost */}
      {snapPreview && (
        <div
          aria-hidden
          style={{
            left: snapPreview === 'right' ? 'calc(50% + 6px)' : 12,
            top: 58,
            width: snapPreview === 'top' ? 'calc(100% - 24px)' : 'calc(50% - 18px)',
            height: 'calc(100% - 156px)',
            borderColor: `${settings.accentHex}aa`,
            backgroundColor: `${settings.accentHex}1c`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 18px 48px ${settings.accentHex}2a`,
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="fixed z-[850] rounded-[24px] border-2 backdrop-blur-xl pointer-events-none transition-all duration-200 anim-fade-in"
        />
      )}

      {/* Ambient Clock, Customizable Home Screen Icons & Floating Glass Widgets */}
      <DesktopWidgets
        settings={settings}
        hasVisibleWindows={visibleWindows.length > 0}
        openWindowCount={visibleWindows.length}
        installedCount={installedSlugs.length}
        bigTime={bigTime}
        onUpdateWidgets={(patch) =>
          onUpdateSettings({ widgets: { ...settings.widgets, ...patch } })
        }
        onRemoveDesktopItem={(key) =>
          onUpdateSettings({ desktopItems: settings.desktopItems.filter((k) => k !== key) })
        }
        onOpenSystemApp={(id) => openSystemApp(id)}
        onOpenStoreApp={openStoreApp}
      />

      {/* Quick Control Panel */}
      <ControlCenter
        open={controlCenterOpen}
        settings={settings}
        onUpdate={onUpdateSettings}
        onClose={() => setControlCenterOpen(false)}
      />

      {/* Smooth Animated Windows */}
      {windows.map((win) => {
        const isActive = activeWindow?.id === win.id;
        return (
          <WindowFrame
            key={win.id}
            win={win}
            isActive={isActive}
            isDark={isDark}
            accentHex={settings.accentHex}
            onFocus={focusWindow}
            onClose={closeWindow}
            onMinimize={minimizeWindow}
            onToggleMaximize={toggleMaximize}
            onSnapWindow={snapWindow}
            onSnapPreview={setSnapPreview}
            onMoveResize={moveResizeWindow}
          >
            {win.kind.type === 'system' && win.kind.appId === 'store' && (
              <VesperStoreApp
                isDark={isDark}
                accentHex={settings.accentHex}
                installedSlugs={installedSlugs}
                initialSlug={win.payload?.slug}
                onInstallApp={handleInstallApp}
                onUninstallApp={handleUninstallApp}
                onOpenStoreApp={openStoreApp}
                onNotifyProgress={showNotice}
              />
            )}

            {win.kind.type === 'system' && win.kind.appId === 'terminal' && (
              <TerminalApp
                username={settings.username}
                hostname={settings.hostname}
                fs={fs}
                onUpdateFs={setFs}
                installedSlugs={installedSlugs}
                wineEnabled={settings.wineBridgeEnabled}
                waydroidEnabled={settings.waydroidEnabled}
                onInstallApp={handleInstallApp}
                onUninstallApp={handleUninstallApp}
                onOpenSystemApp={(id) => openSystemApp(id)}
                onOpenStoreApp={openStoreApp}
              />
            )}

            {win.kind.type === 'system' && win.kind.appId === 'finder' && (
              <FinderApp
                isDark={isDark}
                accentHex={settings.accentHex}
                fs={fs}
                initialPath={win.payload?.path}
                onUpdateFs={setFs}
                onOpenInNotes={(filePath) => openSystemApp('notes', { file: filePath })}
                onApplyWallpaper={handleWallpaperUrl}
              />
            )}

            {win.kind.type === 'system' && win.kind.appId === 'settings' && (
              <SettingsApp
                settings={settings}
                installedStoreApps={installedStoreApps}
                initialSection={win.payload?.section}
                onUpdate={onUpdateSettings}
                onLockNow={() => onLockChange(true)}
                onExitToDownload={() => setDownloadOpen(true)}
              />
            )}

            {win.kind.type === 'system' && win.kind.appId === 'notes' && (
              <NotesApp
                isDark={isDark}
                fs={fs}
                initialFilePath={win.payload?.file}
                onUpdateFs={setFs}
              />
            )}

            {win.kind.type === 'system' && win.kind.appId === 'calculator' && (
              <CalculatorApp isDark={isDark} isActive={isActive} />
            )}

            {win.kind.type === 'system' && win.kind.appId === 'activity' && (
              <ActivityMonitorApp
                isDark={isDark}
                windows={windows.filter((w) => !w.closing)}
                wineEnabled={settings.wineBridgeEnabled}
                waydroidEnabled={settings.waydroidEnabled}
                onKillWindow={closeWindow}
              />
            )}

            {win.kind.type === 'store-app' &&
              (() => {
                const app = getAppBySlug(win.kind.slug);
                if (!app) return null;
                return (
                  <InstalledAppRunner
                    app={app}
                    isDark={isDark}
                    wineEnabled={settings.wineBridgeEnabled}
                    waydroidEnabled={settings.waydroidEnabled}
                    fs={fs}
                    installedSlugs={installedSlugs}
                    onUpdateFs={setFs}
                    onInstallApp={handleInstallApp}
                    onOpenStoreApp={openStoreApp}
                    onOpenSystemApp={openSystemApp}
                    onEnableLayer={(layer) =>
                      onUpdateSettings(
                        layer === 'windows' ? { wineBridgeEnabled: true } : { waydroidEnabled: true }
                      )
                    }
                    onUninstall={handleUninstallApp}
                  />
                );
              })()}
          </WindowFrame>
        );
      })}

      {/* 120fps GPU Floating Dock */}
      <Dock
        settings={settings}
        windows={windows}
        installedStoreApps={installedStoreApps}
        onOpenSystemApp={(id) => openSystemApp(id)}
        onOpenStoreApp={openStoreApp}
        onToggleLaunchpad={() => setLaunchpadOpen((v) => !v)}
      />

      {/* Minimal Right-Click Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          className={`fixed z-[930] w-52 rounded-2xl p-1.5 text-[12px] anim-panel-in ${
            isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'
          }`}
        >
          {[
            { label: 'Next Wallpaper', icon: ImageIcon, fn: cycleWallpaper },
            {
              label: 'Customize Widgets',
              icon: LayoutGrid,
              fn: () => openSystemApp('settings', { section: 'widgets' }),
            },
            ...(hasCustomWidgetPos
              ? [
                  {
                    label: 'Reset Widget Positions',
                    icon: RotateCcw,
                    fn: () => {
                      onUpdateSettings({
                        widgets: { ...settings.widgets, positions: {} },
                      });
                      showNotice('Widget positions reset');
                    },
                  },
                ]
              : []),
            {
              label: settings.showDesktopIcons ? 'Hide Home Icons' : 'Show Home Icons',
              icon: Home,
              fn: () => onUpdateSettings({ showDesktopIcons: !settings.showDesktopIcons }),
            },
            { label: 'Vesper Store', icon: Store, fn: () => openSystemApp('store') },
            { label: 'Terminal', icon: Terminal, fn: () => openSystemApp('terminal') },
            { label: 'Lock Screen', icon: Lock, fn: () => onLockChange(true) },
            { label: 'Settings', icon: Settings, fn: () => openSystemApp('settings') },
          ].map(({ label, icon: Icon, fn }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setContextMenu(null);
                fn();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                isDark ? 'hover:bg-white/12' : 'hover:bg-slate-900/8'
              }`}
            >
              <Icon className="w-3.5 h-3.5 opacity-75" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Search Overlay */}
      <Spotlight
        open={spotlightOpen}
        isDark={isDark}
        fs={fs}
        installedSlugs={installedSlugs}
        onClose={() => setSpotlightOpen(false)}
        onOpenSystemApp={openSystemApp}
        onOpenStoreApp={openStoreApp}
        onOpenStoreDetail={(slug) => openSystemApp('store', { slug })}
      />

      {/* Floating Glass App Drawer */}
      <Launchpad
        open={launchpadOpen}
        isDark={isDark}
        installedStoreApps={installedStoreApps}
        onClose={() => setLaunchpadOpen(false)}
        onOpenSystemApp={(id) => openSystemApp(id)}
        onOpenStoreApp={openStoreApp}
      />

      {/* Minimal Download Sheet */}
      <DownloadModal
        open={downloadOpen}
        isDark={isDark}
        onClose={() => setDownloadOpen(false)}
        onOpenAllDevices={onOpenDownloads}
      />
      </div>

      {/* Frosted Password Lock Screen Overlay */}
      {locked && (
        <LockScreen
          settings={settings}
          onUnlock={() => {
            onLockChange(false);
            showNotice(`Welcome back, ${settings.displayName || settings.username}`);
          }}
          onResetLock={() => {
            onUpdateSettings({ lockEnabled: false, lockPasswordHash: '' });
            onLockChange(false);
            showNotice('Lock password reset', 'Set a new one in Settings', '#f5b06e');
          }}
          onReturnToLanding={onReturnToLanding}
        />
      )}
    </div>
  );
}
