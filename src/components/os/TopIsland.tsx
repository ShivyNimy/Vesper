import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  LayoutGrid,
  Lock,
  LogOut,
  Moon,
  Search,
  Settings,
  SlidersHorizontal,
  Store,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { DesktopSettings, IslandNotice } from './types';

interface TopIslandProps {
  activeAppTitle: string | null;
  settings: DesktopSettings;
  notice: IslandNotice | null;
  controlCenterOpen: boolean;
  onOpenSystemApp: (
    id: 'store' | 'finder' | 'terminal' | 'settings' | 'notes' | 'calculator' | 'activity',
    payload?: Record<string, string>
  ) => void;
  onOpenSpotlight: () => void;
  onToggleControlCenter: () => void;
  onToggleTheme: () => void;
  onOpenDownload: () => void;
  onLockScreen: () => void;
  onReturnToLanding: () => void;
}

/**
 * Signature Vesper OS floating tri-capsule top island bar.
 * Sparkle sign completely removed — replaced with a sleek, minimal prismatic typography pill
 * with a living accent horizon bar indicator.
 */
export function TopIsland({
  activeAppTitle,
  settings,
  notice,
  controlCenterOpen,
  onOpenSystemApp,
  onOpenSpotlight,
  onToggleControlCenter,
  onToggleTheme,
  onOpenDownload,
  onLockScreen,
  onReturnToLanding,
}: TopIslandProps) {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isDark = settings.theme === 'dark';

  useEffect(() => {
    const sync = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: !settings.clock24h,
        })
      );
      setDateStr(now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [settings.clock24h]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const pill = isDark ? 'vesper-pill-dark text-white' : 'vesper-pill-light text-slate-900';

  return (
    <header className="fixed top-2.5 sm:top-3 inset-x-2.5 sm:inset-x-4 z-[900] flex items-center justify-between gap-1.5 sm:gap-2 pointer-events-none select-none anim-island-in">
      {/* Left Capsule: Pure minimal Vesper pill (sparkle/star sign removed!) with subtle luminous horizon bar */}
      <div className="relative pointer-events-auto" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={`vesper-brand-pill group h-9 px-4 rounded-full flex items-center gap-2.5 text-[12.5px] font-semibold tracking-[-0.015em] transition-all duration-300 hover:scale-[1.03] active:scale-[0.97] cursor-pointer ${pill}`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          <span
            className="h-3.5 w-[3px] rounded-full transition-all duration-300 group-hover:h-4 group-hover:w-[4px]"
            style={{
              background: `linear-gradient(180deg, ${settings.accentHex}, #e8a97c)`,
              boxShadow: `0 0 10px ${settings.accentHex}aa`,
            }}
          />
          <span className="truncate max-w-[120px] sm:max-w-[160px]">
            {activeAppTitle || 'Vesper'}
          </span>
        </button>

        {menuOpen && (
          <div
            className={`absolute left-0 top-11 w-60 rounded-2xl p-1.5 text-[12.5px] anim-panel-in ${
              isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'
            }`}
          >
            <div className="px-3 py-2 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[12px] font-semibold truncate">
                  {settings.displayName || settings.username}
                </div>
                <div className="text-[10px] opacity-45 truncate">
                  {settings.username}@{settings.hostname}
                </div>
              </div>
              <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded-full bg-current/10 opacity-65">
                1.0
              </span>
            </div>
            <div className={`my-1 h-px ${isDark ? 'bg-white/10' : 'bg-slate-900/10'}`} />
            {[
              { icon: Store, label: 'Vesper Store', hint: settings.shortcuts.store, fn: () => onOpenSystemApp('store') },
              {
                icon: LayoutGrid,
                label: 'Customize Widgets',
                hint: '',
                fn: () => onOpenSystemApp('settings', { section: 'widgets' }),
              },
              { icon: Settings, label: 'Settings', hint: settings.shortcuts.settings, fn: () => onOpenSystemApp('settings') },
              { icon: Download, label: 'Download OS', hint: '', fn: onOpenDownload },
            ].map(({ icon: Icon, label, hint, fn }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  fn();
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-white/12' : 'hover:bg-slate-900/8'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-3.5 h-3.5 opacity-75" />
                  <span className="font-medium">{label}</span>
                </span>
                {hint && <span className="text-[9.5px] font-mono opacity-40">{hint}</span>}
              </button>
            ))}
            <div className={`my-1 h-px ${isDark ? 'bg-white/10' : 'bg-slate-900/10'}`} />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLockScreen();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                isDark ? 'hover:bg-white/12' : 'hover:bg-slate-900/8'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Lock className="w-3.5 h-3.5 opacity-75" />
                <span className="font-medium">Lock Screen</span>
              </span>
              <span className="text-[9.5px] font-mono opacity-40">{settings.shortcuts.lockScreen}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onReturnToLanding();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                isDark ? 'hover:bg-white/12 text-white/75' : 'hover:bg-slate-900/8 text-slate-700'
              }`}
            >
              <LogOut className="w-3.5 h-3.5 opacity-75" />
              <span>Return to Home</span>
            </button>
          </div>
        )}
      </div>

      {/* Center Dynamic Horizon Pill: morphs smoothly between clock & live notifications */}
      <button
        type="button"
        onClick={onOpenSpotlight}
        title={`Quick Search (${settings.shortcuts.spotlight})`}
        className={`vesper-brand-pill pointer-events-auto h-9 rounded-full flex items-center justify-center gap-2 px-3.5 sm:px-4 text-[12px] font-medium transition-all duration-500 hover:scale-[1.03] active:scale-[0.98] cursor-pointer max-w-[48vw] ${pill} ${
          notice ? 'px-4 sm:px-5 ring-1 ring-white/25' : ''
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        {notice ? (
          <span className="flex items-center gap-2 truncate anim-fade-in">
            <span
              className="w-2 h-2 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: notice.accent || settings.accentHex }}
            />
            <span className="font-semibold truncate">{notice.title}</span>
            {notice.detail && <span className="opacity-60 hidden sm:inline truncate">· {notice.detail}</span>}
          </span>
        ) : (
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="font-semibold tabular-nums">{timeStr}</span>
            <span className="opacity-40 hidden sm:inline">·</span>
            <span className="opacity-70 hidden sm:inline">{dateStr}</span>
            <Search className="w-3 h-3 opacity-45 ml-0.5" />
          </span>
        )}
      </button>

      {/* Right Capsule: Quiet controls */}
      <div className={`pointer-events-auto h-9 px-1.5 sm:px-2 rounded-full flex items-center gap-0.5 ${pill}`}>
        <button
          type="button"
          onClick={onOpenDownload}
          title="Download Vesper OS"
          aria-label="Download Vesper OS"
          className={`h-7 px-2 sm:px-2.5 rounded-full flex items-center gap-1.5 text-[11.5px] font-medium transition cursor-pointer ${
            isDark ? 'hover:bg-white/12' : 'hover:bg-slate-900/8'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Get OS</span>
        </button>

        <button
          type="button"
          onClick={onLockScreen}
          title={`Lock Screen (${settings.shortcuts.lockScreen})`}
          aria-label="Lock Screen"
          className={`hidden sm:flex w-7 h-7 rounded-full items-center justify-center transition cursor-pointer ${
            isDark ? 'hover:bg-white/12' : 'hover:bg-slate-900/8'
          }`}
        >
          <Lock className="w-3.5 h-3.5 opacity-80" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? 'Switch to Light Glass' : 'Switch to Dark Glass'}
          aria-label="Toggle theme"
          className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
            isDark ? 'hover:bg-white/12' : 'hover:bg-slate-900/8'
          }`}
        >
          {isDark ? <Moon className="w-3.5 h-3.5 opacity-80" /> : <Sun className="w-3.5 h-3.5 opacity-80" />}
        </button>

        <button
          type="button"
          onClick={onToggleControlCenter}
          title="Quick Panel"
          aria-label="Toggle Quick Panel"
          className={`h-7 px-2 rounded-full flex items-center gap-1.5 transition cursor-pointer ${
            controlCenterOpen
              ? isDark
                ? 'bg-white/20'
                : 'bg-slate-900/12'
              : isDark
              ? 'hover:bg-white/12'
              : 'hover:bg-slate-900/8'
          }`}
        >
          {settings.wifiEnabled ? (
            <Wifi className="w-3.5 h-3.5 opacity-85" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 opacity-45" />
          )}
          <SlidersHorizontal className="w-3.5 h-3.5 opacity-85" />
        </button>
      </div>
    </header>
  );
}
