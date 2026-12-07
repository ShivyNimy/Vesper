import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  HardDrive,
  Home,
  Image as ImageIcon,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  Lock,
  Moon,
  Palette,
  PanelBottom,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Wifi,
} from 'lucide-react';
import type { StoreApp } from '../../../data/storeCatalog';
import { ACCENT_COLORS, WALLPAPERS } from '../../../data/wallpapers';
import {
  SYSTEM_APP_META,
  StoreAppSquircle,
  SystemAppIcon,
  VesperLogoBadge,
  type SystemAppId,
} from '../../VesperLogo';
import {
  DEFAULT_PINNED_SYSTEM,
  DEFAULT_SHORTCUTS,
  SHORTCUT_LABELS,
  eventToShortcut,
  hashLockSecret,
  type DesktopSettings,
  type DesktopWidgetConfig,
  type ShortcutAction,
} from '../types';

export type SettingsSection =
  | 'appearance'
  | 'wallpaper'
  | 'dock'
  | 'homescreen'
  | 'widgets'
  | 'security'
  | 'shortcuts'
  | 'windows'
  | 'android'
  | 'network'
  | 'storage'
  | 'about';

interface SettingsAppProps {
  settings: DesktopSettings;
  installedStoreApps: StoreApp[];
  initialSection?: string;
  onUpdate: (patch: Partial<DesktopSettings>) => void;
  onLockNow: () => void;
  onExitToDownload: () => void;
}

const ALL_SYSTEM_IDS: SystemAppId[] = [
  'launchpad',
  'store',
  'finder',
  'terminal',
  'notes',
  'calculator',
  'activity',
  'settings',
];

const HOME_SYSTEM_IDS: Array<Exclude<SystemAppId, 'launchpad'>> = [
  'store',
  'finder',
  'terminal',
  'notes',
  'calculator',
  'activity',
  'settings',
];

export function SettingsApp({
  settings,
  installedStoreApps,
  initialSection,
  onUpdate,
  onLockNow,
  onExitToDownload,
}: SettingsAppProps) {
  const [section, setSection] = useState<SettingsSection>(
    (initialSection as SettingsSection) || 'appearance'
  );
  const [recordingAction, setRecordingAction] = useState<ShortcutAction | null>(null);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const wpFileRef = useRef<HTMLInputElement>(null);

  const isDark = settings.theme === 'dark';

  useEffect(() => {
    if (initialSection) setSection(initialSection as SettingsSection);
  }, [initialSection]);

  // Live key combination recorder for custom keyboard shortcuts
  useEffect(() => {
    if (!recordingAction) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setRecordingAction(null);
        return;
      }
      const combo = eventToShortcut(e);
      if (!combo) return;
      onUpdate({
        shortcuts: { ...settings.shortcuts, [recordingAction]: combo },
      });
      setRecordingAction(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recordingAction, settings.shortcuts, onUpdate]);

  const updateWidgets = (patch: Partial<DesktopWidgetConfig>) => {
    onUpdate({ widgets: { ...settings.widgets, ...patch } });
  };

  const toggleSystemInDock = (id: SystemAppId) => {
    const exists = settings.pinnedSystemApps.includes(id);
    if (exists && settings.pinnedSystemApps.length <= 2) return;
    const next = exists
      ? settings.pinnedSystemApps.filter((x) => x !== id)
      : [...settings.pinnedSystemApps, id];
    onUpdate({ pinnedSystemApps: next });
  };

  const moveSystemInDock = (id: SystemAppId, dir: -1 | 1) => {
    const arr = [...settings.pinnedSystemApps];
    const i = arr.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    onUpdate({ pinnedSystemApps: arr });
  };

  const toggleStoreInDock = (slug: string) => {
    const exists = settings.pinnedStoreSlugs.includes(slug);
    const next = exists
      ? settings.pinnedStoreSlugs.filter((x) => x !== slug)
      : [...settings.pinnedStoreSlugs, slug];
    onUpdate({ pinnedStoreSlugs: next });
  };

  const toggleDesktopItem = (key: string) => {
    const exists = settings.desktopItems.includes(key);
    const next = exists
      ? settings.desktopItems.filter((x) => x !== key)
      : [...settings.desktopItems, key];
    onUpdate({ desktopItems: next, showDesktopIcons: true });
  };

  const handleWallpaperUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawUrl = reader.result;
      // Downscale large images to max 1920px JPEG so custom wallpapers fit reliably in localStorage
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1920;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const compressed = canvas.toDataURL('image/jpeg', 0.84);
            onUpdate({ customWallpaperUrl: compressed, wallpaperId: 'custom' });
            return;
          }
        } catch {
          /* fallback to raw data URL */
        }
        onUpdate({ customWallpaperUrl: rawUrl, wallpaperId: 'custom' });
      };
      img.onerror = () => {
        onUpdate({ customWallpaperUrl: rawUrl, wallpaperId: 'custom' });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 3) {
      setPwMsg({ ok: false, text: 'Use at least 3 characters or digits.' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ ok: false, text: 'Passwords do not match.' });
      return;
    }
    onUpdate({ lockEnabled: true, lockPasswordHash: hashLockSecret(newPw) });
    setNewPw('');
    setConfirmPw('');
    setPwMsg({ ok: true, text: 'Lock screen password saved & enabled.' });
  };

  const nav: Array<{ id: SettingsSection; label: string; icon: React.ReactNode }> = [
    { id: 'appearance', label: 'Appearance', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'wallpaper', label: 'Wallpaper', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { id: 'dock', label: 'Taskbar & Dock', icon: <PanelBottom className="w-3.5 h-3.5" /> },
    { id: 'homescreen', label: 'Home Screen', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'widgets', label: 'Widgets', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'security', label: 'Password & Lock', icon: <Lock className="w-3.5 h-3.5" /> },
    { id: 'shortcuts', label: 'Shortcuts', icon: <Keyboard className="w-3.5 h-3.5" /> },
    { id: 'windows', label: 'Windows (Wine)', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'android', label: 'Android (Play)', icon: <Smartphone className="w-3.5 h-3.5" /> },
    { id: 'network', label: 'Network', icon: <Wifi className="w-3.5 h-3.5" /> },
    { id: 'storage', label: 'Storage', icon: <HardDrive className="w-3.5 h-3.5" /> },
    { id: 'about', label: 'About Vesper', icon: <Info className="w-3.5 h-3.5" /> },
  ];

  const card = `rounded-2xl p-4 border ${
    isDark ? 'bg-white/[0.04] border-white/[0.08]' : 'bg-white/80 border-slate-900/[0.08]'
  }`;

  const inputCls = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition ${
    isDark
      ? 'bg-black/30 border-white/12 text-white focus:border-white/35'
      : 'bg-white border-slate-300 text-slate-900 focus:border-slate-500'
  }`;

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
      {/* Sidebar on desktop, sleek horizontal pill strip on mobile */}
      <aside
        className={`shrink-0 border-b sm:border-b-0 sm:border-r sm:w-52 p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar ${
          isDark ? 'bg-black/20 border-white/[0.07]' : 'bg-slate-100/70 border-slate-900/[0.07]'
        }`}
      >
        {nav.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              style={
                active
                  ? {
                      backgroundColor: `${settings.accentHex}26`,
                      color: isDark ? '#ffffff' : settings.accentHex,
                    }
                  : undefined
              }
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-medium whitespace-nowrap transition cursor-pointer shrink-0 ${
                active
                  ? 'font-semibold shadow-sm'
                  : isDark
                  ? 'text-white/65 hover:text-white hover:bg-white/[0.07]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.06]'
              }`}
            >
              <span style={active ? { color: settings.accentHex } : undefined} className="opacity-85">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Scrollable Settings Pane */}
      <div className="flex-1 min-h-0 overflow-y-auto mac-scroll p-4 sm:p-6 space-y-5">
        {/* ── APPEARANCE ── */}
        {section === 'appearance' && (
          <>
            <h2 className="text-lg font-bold tracking-tight">Appearance &amp; Display</h2>
            <div className={`${card} space-y-4`}>
              <div className="text-xs font-semibold">Glass Theme</div>
              <div className="grid grid-cols-2 gap-3">
                {(['dark', 'light'] as const).map((t) => {
                  const active = settings.theme === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onUpdate({ theme: t })}
                      style={active ? { borderColor: settings.accentHex } : undefined}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? ''
                          : isDark
                          ? 'border-white/10 hover:border-white/25'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {t === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                      {t === 'dark' ? 'Dark Glass' : 'Light Glass'}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
                  <span>Accent Color</span>
                  <span className="font-mono text-[10.5px] opacity-60">{settings.accentHex}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {ACCENT_COLORS.map((c) => {
                    const active = settings.accentHex.toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => onUpdate({ accentHex: c.hex })}
                        style={{ backgroundColor: c.hex }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition hover:scale-110 cursor-pointer ${
                          active
                            ? isDark
                              ? 'ring-2 ring-offset-2 ring-white ring-offset-[#0c101b] scale-110'
                              : 'ring-2 ring-offset-2 ring-slate-900 ring-offset-white scale-110'
                            : ''
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                      </button>
                    );
                  })}
                  <label
                    title="Pick any custom accent color"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer ${
                      isDark ? 'border-white/15 bg-white/[0.06]' : 'border-slate-300 bg-white'
                    }`}
                  >
                    <input
                      type="color"
                      value={settings.accentHex}
                      onChange={(e) => onUpdate({ accentHex: e.target.value })}
                      className="w-4 h-4 rounded-full bg-transparent border-0 cursor-pointer"
                    />
                    Custom
                  </label>
                </div>
              </div>
            </div>

            <div className={`${card} space-y-4`}>
              <div>
                <div className="text-xs font-semibold mb-2">Glass Blur Intensity</div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(['low', 'medium', 'ultra'] as const).map((lvl) => {
                    const active = settings.glassBlur === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onUpdate({ glassBlur: lvl })}
                        style={active ? { backgroundColor: settings.accentHex, color: '#fff' } : undefined}
                        className={`py-2 rounded-xl font-medium capitalize transition cursor-pointer ${
                          active ? '' : isDark ? 'bg-white/[0.06] hover:bg-white/12' : 'bg-slate-200/70'
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold mb-2">Display Scale (Device Fit)</div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { val: 0.9, label: 'Compact (90%)' },
                    { val: 1, label: 'Default (100%)' },
                    { val: 1.08, label: 'Large (108%)' },
                  ].map((s) => {
                    const active = settings.uiScale === s.val;
                    return (
                      <button
                        key={s.val}
                        type="button"
                        onClick={() => onUpdate({ uiScale: s.val })}
                        style={active ? { backgroundColor: settings.accentHex, color: '#fff' } : undefined}
                        className={`py-2 rounded-xl font-medium transition cursor-pointer ${
                          active ? '' : isDark ? 'bg-white/[0.06] hover:bg-white/12' : 'bg-slate-200/70'
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ToggleRow
                label="24-Hour Clock"
                description="Switch top island, lock screen, and ambient clock between 24h and 12h."
                checked={settings.clock24h}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ clock24h: v })}
              />

              <ToggleRow
                label="Reduce Motion"
                description="Disable parallax, spring bounces, and heavy transitions for battery/accessibility."
                checked={settings.reduceMotion}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ reduceMotion: v })}
              />
            </div>

            <div className={`${card} space-y-3`}>
              <div className="text-xs font-semibold">Profile &amp; Device Name</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10.5px] opacity-55 block mb-1">Display Name</label>
                  <input
                    value={settings.displayName}
                    onChange={(e) => onUpdate({ displayName: e.target.value })}
                    className={inputCls}
                    placeholder="Vesper User"
                  />
                </div>
                <div>
                  <label className="text-[10.5px] opacity-55 block mb-1">Username</label>
                  <input
                    value={settings.username}
                    onChange={(e) => onUpdate({ username: e.target.value.replace(/\s+/g, '') })}
                    className={inputCls}
                    placeholder="vesper"
                  />
                </div>
                <div>
                  <label className="text-[10.5px] opacity-55 block mb-1">Hostname</label>
                  <input
                    value={settings.hostname}
                    onChange={(e) => onUpdate({ hostname: e.target.value.replace(/\s+/g, '-') })}
                    className={inputCls}
                    placeholder="twilight"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── WALLPAPER ── */}
        {section === 'wallpaper' && (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold tracking-tight">Wallpaper</h2>
              <input
                ref={wpFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleWallpaperUpload(f);
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => wpFileRef.current?.click()}
                style={{ backgroundColor: settings.accentHex }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Photo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {WALLPAPERS.map((wp) => {
                const active = settings.wallpaperId === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onUpdate({ wallpaperId: wp.id, theme: wp.suggestedTheme })}
                    style={active ? { borderColor: settings.accentHex } : undefined}
                    className={`group relative rounded-2xl overflow-hidden border-2 aspect-[16/10] text-left transition cursor-pointer ${
                      active ? 'scale-[1.01] shadow-xl' : 'border-transparent opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={wp.url}
                      alt={wp.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent text-white flex items-center justify-between">
                      <span className="text-xs font-semibold">{wp.name}</span>
                      {active && <Check className="w-4 h-4" />}
                    </div>
                  </button>
                );
              })}

              {settings.customWallpaperUrl && (
                <div
                  onClick={() => onUpdate({ wallpaperId: 'custom' })}
                  style={settings.wallpaperId === 'custom' ? { borderColor: settings.accentHex } : undefined}
                  className={`relative rounded-2xl overflow-hidden border-2 aspect-[16/10] cursor-pointer ${
                    settings.wallpaperId === 'custom' ? 'shadow-xl' : 'border-transparent opacity-85'
                  }`}
                >
                  <img src={settings.customWallpaperUrl} alt="Custom wallpaper" className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent text-white flex items-center justify-between">
                    <span className="text-xs font-semibold">Custom Photo</span>
                    <button
                      type="button"
                      title="Remove custom wallpaper"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdate({ customWallpaperUrl: null, wallpaperId: 'obsidian-bloom' });
                      }}
                      className="p-1 rounded-full bg-black/50 hover:bg-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ── TASKBAR & DOCK CUSTOMIZATION ── */}
        {section === 'dock' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight">Taskbar &amp; Dock</h2>
              <button
                type="button"
                onClick={() => onUpdate({ pinnedSystemApps: [...DEFAULT_PINNED_SYSTEM] })}
                className="inline-flex items-center gap-1 text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset order
              </button>
            </div>

            <div className={`${card} space-y-4`}>
              <div>
                <div className="flex justify-between text-xs font-medium mb-2">
                  <span>Taskbar Icon Size</span>
                  <span className="tabular-nums opacity-65">{settings.dockSize} px</span>
                </div>
                <input
                  type="range"
                  min={34}
                  max={58}
                  value={settings.dockSize}
                  onChange={(e) => onUpdate({ dockSize: Number(e.target.value) })}
                  style={{ accentColor: settings.accentHex }}
                  className="w-full cursor-pointer"
                />
              </div>
              <ToggleRow
                label="Spring Hover Magnification"
                description="120fps harmonic spring zoom, neighbor parting & velocity micro-tilt."
                checked={settings.dockMagnification}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ dockMagnification: v })}
              />
              <ToggleRow
                label="Auto-Hide Taskbar"
                description="Automatically glide taskbar out when windows are open (hover bottom edge to reveal)."
                checked={settings.dockAutoHide}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ dockAutoHide: v })}
              />
            </div>

            {/* Pin / Unpin / Reorder System Apps */}
            <div className={`${card} space-y-2.5`}>
              <div className="text-xs font-semibold">System Apps in Taskbar</div>
              <p className="text-[11px] opacity-55">
                Add, remove, or reorder pinned apps. Running apps remain visible while open.
              </p>
              <div className="space-y-1.5 pt-1">
                {[
                  ...settings.pinnedSystemApps,
                  ...ALL_SYSTEM_IDS.filter((id) => !settings.pinnedSystemApps.includes(id)),
                ].map((id) => {
                  const pinned = settings.pinnedSystemApps.includes(id);
                  const pos = settings.pinnedSystemApps.indexOf(id);
                  return (
                    <div
                      key={id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                        isDark ? 'bg-black/20 border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <SystemAppIcon appId={id} size={28} />
                        <span className="text-xs font-medium">{SYSTEM_APP_META[id].label}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {pinned && (
                          <>
                            <button
                              type="button"
                              disabled={pos === 0}
                              onClick={() => moveSystemInDock(id, -1)}
                              className="p-1 rounded-lg hover:bg-current/10 disabled:opacity-25 cursor-pointer"
                              title="Move left"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={pos === settings.pinnedSystemApps.length - 1}
                              onClick={() => moveSystemInDock(id, 1)}
                              className="p-1 rounded-lg hover:bg-current/10 disabled:opacity-25 cursor-pointer"
                              title="Move right"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleSystemInDock(id)}
                          style={pinned ? { backgroundColor: `${settings.accentHex}28`, color: isDark ? '#fff' : settings.accentHex } : undefined}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer ${
                            pinned ? '' : isDark ? 'bg-white/10 text-white/70' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {pinned ? 'Pinned' : '+ Add'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pin / Unpin Installed Store Apps */}
            <div className={`${card} space-y-2.5`}>
              <div className="text-xs font-semibold">
                Installed Store Apps in Taskbar ({settings.pinnedStoreSlugs.length} pinned)
              </div>
              {installedStoreApps.length === 0 ? (
                <p className="text-[11px] opacity-50">Install apps in Vesper Store to pin them here.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {installedStoreApps.map((app) => {
                    const pinned = settings.pinnedStoreSlugs.includes(app.slug);
                    return (
                      <div
                        key={app.slug}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                          isDark ? 'bg-black/20 border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <StoreAppSquircle app={app} size={28} />
                          <span className="text-xs font-medium truncate">{app.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleStoreInDock(app.slug)}
                          style={pinned ? { backgroundColor: settings.accentHex, color: '#fff' } : undefined}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 cursor-pointer ${
                            pinned ? '' : isDark ? 'bg-white/10' : 'bg-slate-200'
                          }`}
                        >
                          {pinned ? 'Remove' : '+ Pin'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ── HOME SCREEN ICONS ── */}
        {section === 'homescreen' && (
          <>
            <h2 className="text-lg font-bold tracking-tight">Home Screen Apps</h2>
            <div className={card}>
              <ToggleRow
                label="Show App Icons on Home Screen"
                description="Turn off for a completely pure wallpaper canvas; turn on to display your selected shortcuts."
                checked={settings.showDesktopIcons}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ showDesktopIcons: v })}
              />
            </div>

            <div className={`${card} space-y-3`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">System Apps</span>
                {settings.desktopItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdate({ desktopItems: [] })}
                    className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {HOME_SYSTEM_IDS.map((id) => {
                  const key = `sys:${id}`;
                  const onHome = settings.desktopItems.includes(key);
                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                        isDark ? 'bg-black/20 border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <SystemAppIcon appId={id} size={28} />
                        <span className="text-xs font-medium">{SYSTEM_APP_META[id].label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleDesktopItem(key)}
                        style={onHome ? { backgroundColor: settings.accentHex, color: '#fff' } : undefined}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer ${
                          onHome ? '' : isDark ? 'bg-white/10' : 'bg-slate-200'
                        }`}
                      >
                        {onHome ? 'Remove' : '+ Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`${card} space-y-3`}>
              <span className="text-xs font-semibold block">Installed Store Apps</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {installedStoreApps.map((app) => {
                  const key = `app:${app.slug}`;
                  const onHome = settings.desktopItems.includes(key);
                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                        isDark ? 'bg-black/20 border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StoreAppSquircle app={app} size={28} />
                        <span className="text-xs font-medium truncate">{app.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleDesktopItem(key)}
                        style={onHome ? { backgroundColor: settings.accentHex, color: '#fff' } : undefined}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 cursor-pointer ${
                          onHome ? '' : isDark ? 'bg-white/10' : 'bg-slate-200'
                        }`}
                      >
                        {onHome ? 'Remove' : '+ Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ── WIDGETS ── */}
        {section === 'widgets' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold tracking-tight">Desktop Widgets</h2>
                <p className="text-[11px] opacity-55 mt-0.5">
                  Drag any widget (including the clock) anywhere on the desktop. Double-click a widget to snap it back.
                </p>
              </div>
              {Object.keys(settings.widgets.positions ?? {}).length > 0 && (
                <button
                  type="button"
                  onClick={() => updateWidgets({ positions: {} })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/18 border-white/15'
                      : 'bg-slate-100 hover:bg-slate-200 border-slate-300'
                  }`}
                >
                  <RotateCcw className="w-3 h-3" /> Reset Positions
                </button>
              )}
            </div>
            <div className={`${card} space-y-4`}>
              <ToggleRow
                label="Ambient Center Clock"
                description="Large serene wallpaper clock with quick Vesper Store pill."
                checked={settings.widgets.clock}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ clock: v })}
              />
              <ToggleRow
                label="Weather & Atmosphere"
                description="Frosted weather card showing temperature, humidity & wind."
                checked={settings.widgets.weather}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ weather: v })}
              />
              {settings.widgets.weather && (
                <div className="pl-2">
                  <label className="text-[10.5px] opacity-55 block mb-1">City Label</label>
                  <input
                    value={settings.widgets.weatherCity}
                    onChange={(e) => updateWidgets({ weatherCity: e.target.value })}
                    className={inputCls}
                    placeholder="Agra, IN"
                  />
                </div>
              )}
              <ToggleRow
                label="System Pulse Telemetry"
                description="Animated CPU & RAM ring gauges plus Wine/Waydroid bridge badges."
                checked={settings.widgets.system}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ system: v })}
              />
              <ToggleRow
                label="Mini Ambient Player"
                description="Play soothing Web Audio twilight chords straight from your desktop."
                checked={settings.widgets.music}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ music: v })}
              />
              <ToggleRow
                label="Month Calendar"
                description="Minimal frosted month calendar highlighting today."
                checked={settings.widgets.calendar}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ calendar: v })}
              />
              <ToggleRow
                label="Quick Sticky Note"
                description="Live editable glass scratchpad saved automatically."
                checked={settings.widgets.notes}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ notes: v })}
              />
              <ToggleRow
                label="Quick Launch Bar"
                description="Compact 4-icon jump pad for Store, Files, Terminal & Settings."
                checked={settings.widgets.quicklaunch}
                accentHex={settings.accentHex}
                onChange={(v) => updateWidgets({ quicklaunch: v })}
              />
            </div>
          </>
        )}

        {/* ── PASSWORD & LOCK SCREEN ── */}
        {section === 'security' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight">Password &amp; Lock Screen</h2>
              <button
                type="button"
                onClick={onLockNow}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  isDark ? 'bg-white/10 hover:bg-white/18 border-white/15' : 'bg-slate-100 hover:bg-slate-200 border-slate-300'
                }`}
              >
                <Lock className="w-3.5 h-3.5" /> Lock Now
              </button>
            </div>

            <div className={`${card} space-y-4`}>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>
                  {settings.lockEnabled && settings.lockPasswordHash
                    ? 'Password protection is active'
                    : 'No unlock password set yet'}
                </span>
              </div>

              <form onSubmit={handleSavePassword} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10.5px] opacity-55 block mb-1">
                      {settings.lockPasswordHash ? 'New Password / PIN' : 'Set Password / PIN'}
                    </label>
                    <input
                      type="password"
                      value={newPw}
                      onChange={(e) => {
                        setNewPw(e.target.value);
                        setPwMsg(null);
                      }}
                      placeholder="Min 3 characters"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] opacity-55 block mb-1">Confirm Password / PIN</label>
                    <input
                      type="password"
                      value={confirmPw}
                      onChange={(e) => {
                        setConfirmPw(e.target.value);
                        setPwMsg(null);
                      }}
                      placeholder="Re-enter password"
                      className={inputCls}
                    />
                  </div>
                </div>

                {pwMsg && (
                  <p className={`text-[11px] font-medium ${pwMsg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {pwMsg.text}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    style={{ backgroundColor: settings.accentHex }}
                    className="px-4 py-2 rounded-full text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                  >
                    {settings.lockPasswordHash ? 'Update Password' : 'Enable Password Lock'}
                  </button>

                  {settings.lockPasswordHash && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({ lockEnabled: false, lockPasswordHash: '' });
                        setPwMsg({ ok: true, text: 'Lock screen password removed.' });
                      }}
                      className="px-4 py-2 rounded-full text-xs font-medium text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                    >
                      Remove Password
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className={`${card} space-y-4`}>
              <div>
                <label className="text-xs font-semibold block mb-1.5">Lock Screen Greeting</label>
                <input
                  value={settings.lockGreeting}
                  onChange={(e) => onUpdate({ lockGreeting: e.target.value })}
                  placeholder="Welcome back to Twilight"
                  className={inputCls}
                />
              </div>

              <div>
                <div className="text-xs font-semibold mb-2">Auto-Lock After Inactivity</div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  {([0, 1, 5, 15] as const).map((m) => {
                    const active = settings.autoLockMinutes === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdate({ autoLockMinutes: m })}
                        style={active ? { backgroundColor: settings.accentHex, color: '#fff' } : undefined}
                        className={`py-2 rounded-xl font-medium transition cursor-pointer ${
                          active ? '' : isDark ? 'bg-white/[0.06] hover:bg-white/12' : 'bg-slate-200/70'
                        }`}
                      >
                        {m === 0 ? 'Never' : `${m} min`}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[10.5px] opacity-45">
                Stored as a local salted hash in your browser (demo session lock). On installed Vesper OS, full PAM/LUKS system encryption secures your account.
              </p>
            </div>
          </>
        )}

        {/* ── CUSTOM KEYBOARD SHORTCUTS ── */}
        {section === 'shortcuts' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight">Keyboard Shortcuts</h2>
              <button
                type="button"
                onClick={() => {
                  setRecordingAction(null);
                  onUpdate({ shortcuts: { ...DEFAULT_SHORTCUTS } });
                }}
                className="inline-flex items-center gap-1 text-[11px] opacity-65 hover:opacity-100 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset defaults
              </button>
            </div>
            <p className="text-xs opacity-60">
              Click any shortcut badge and press a new key combination (e.g. <span className="font-mono">Alt+G</span> or{' '}
              <span className="font-mono">Ctrl+Shift+X</span>). Press <span className="font-mono">Esc</span> to cancel.
            </p>

            {['System', 'Apps', 'Windows'].map((group) => (
              <div key={group} className={`${card} space-y-2`}>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-50 mb-1">
                  {group}
                </div>
                {(Object.keys(SHORTCUT_LABELS) as ShortcutAction[])
                  .filter((k) => SHORTCUT_LABELS[k].group === group)
                  .map((action) => {
                    const isRec = recordingAction === action;
                    return (
                      <div
                        key={action}
                        className="flex items-center justify-between gap-3 py-1.5 border-b border-current/[0.06] last:border-0"
                      >
                        <span className="text-xs font-medium">{SHORTCUT_LABELS[action].label}</span>
                        <button
                          type="button"
                          onClick={() => setRecordingAction(isRec ? null : action)}
                          style={
                            isRec
                              ? { borderColor: settings.accentHex, backgroundColor: `${settings.accentHex}28` }
                              : undefined
                          }
                          className={`px-3 py-1 rounded-lg border font-mono text-[11px] transition cursor-pointer ${
                            isRec
                              ? 'animate-pulse font-semibold'
                              : isDark
                              ? 'bg-black/35 border-white/15 hover:border-white/40 text-white/85'
                              : 'bg-slate-100 border-slate-300 hover:border-slate-500 text-slate-800'
                          }`}
                        >
                          {isRec ? 'Press keys…' : settings.shortcuts[action]}
                        </button>
                      </div>
                    );
                  })}
              </div>
            ))}
          </>
        )}

        {/* ── WINDOWS (WINE) ── */}
        {section === 'windows' && (
          <>
            <h2 className="text-lg font-bold tracking-tight">Windows Compatibility Bridge</h2>
            <div className={`${card} space-y-4`}>
              <ToggleRow
                label="Enable Wine 9.18 + DXVK Runtime"
                description="Execute Windows .exe, .msi, and Microsoft Store/WinGet apps inside isolated Bottles prefixes."
                checked={settings.wineBridgeEnabled}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ wineBridgeEnabled: v })}
              />
              <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                <SpecTile isDark={isDark} label="Wine Runner" value="wine-9.18-staging (wow64)" />
                <SpecTile isDark={isDark} label="DirectX → Vulkan" value="DXVK 2.5.1 / VKD3D 2.13" />
                <SpecTile isDark={isDark} label="Gaming Layer" value="Proton 9 · Lutris · Heroic" />
                <SpecTile isDark={isDark} label="Prefix Manager" value="Bottles (/opt/wine)" />
              </div>
            </div>
          </>
        )}

        {/* ── ANDROID (WAYDROID) ── */}
        {section === 'android' && (
          <>
            <h2 className="text-lg font-bold tracking-tight">Android Container (Waydroid)</h2>
            <div className={`${card} space-y-4`}>
              <ToggleRow
                label="Enable Waydroid LXC Session"
                description="Run Google Play Store (via Aurora Store / GAPPS), F-Droid & APK apps natively on Wayland."
                checked={settings.waydroidEnabled}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ waydroidEnabled: v })}
              />
              <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                <SpecTile isDark={isDark} label="Android Version" value="Android 13 (LineageOS 20)" />
                <SpecTile isDark={isDark} label="Live Play Gateway" value="Aurora Store / GAPPS" />
                <SpecTile isDark={isDark} label="Kernel Binder" value="/dev/binderfs (Active)" />
                <SpecTile isDark={isDark} label="Window Mode" value="Multi-Window Freeform" />
              </div>
            </div>
          </>
        )}

        {/* ── NETWORK ── */}
        {section === 'network' && (
          <>
            <h2 className="text-lg font-bold tracking-tight">Network &amp; Bluetooth</h2>
            <div className={`${card} space-y-4`}>
              <ToggleRow
                label="Wi-Fi (Vesper-5GHz)"
                description="Connected · WPA3 · 866 Mbps · IPv4 192.168.1.42"
                checked={settings.wifiEnabled}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ wifiEnabled: v })}
              />
              <ToggleRow
                label="Bluetooth (BlueZ 5.77)"
                description={`Discoverable as ${settings.hostname}`}
                checked={settings.bluetoothEnabled}
                accentHex={settings.accentHex}
                onChange={(v) => onUpdate({ bluetoothEnabled: v })}
              />
            </div>
          </>
        )}

        {/* ── STORAGE ── */}
        {section === 'storage' && (
          <>
            <h2 className="text-lg font-bold tracking-tight">Storage — Vesper HD</h2>
            <div className={`${card} space-y-4`}>
              <div className="flex justify-between text-xs font-medium">
                <span>24.2 GB used of 256 GB NVMe</span>
                <span className="opacity-60">231.8 GB available</span>
              </div>
              <div className="h-4 rounded-full overflow-hidden flex bg-current/10">
                <div className="bg-sky-500 h-full" style={{ width: '16%' }} />
                <div className="bg-indigo-500 h-full" style={{ width: '9%' }} />
                <div className="bg-emerald-500 h-full" style={{ width: '6%' }} />
                <div className="bg-amber-400 h-full" style={{ width: '4%' }} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] opacity-80">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> System · 11.2 GB
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" /> Linux · 6.4 GB
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Waydroid · 3.8 GB
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Wine · 2.8 GB
                </span>
              </div>
            </div>
          </>
        )}

        {/* ── ABOUT ── */}
        {section === 'about' && (
          <div className="flex flex-col items-center text-center py-4 space-y-4">
            <VesperLogoBadge size={78} />
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Vesper OS</h2>
              <p className="text-xs opacity-60 mt-0.5">Version 1.0 “Twilight” · Build 2026.12</p>
            </div>
            <div className={`${card} w-full max-w-md text-left text-xs space-y-2.5`}>
              {[
                ['User / Host', `${settings.username}@${settings.hostname}`],
                ['Desktop Distro', 'Debian 12 LTS + Calamares Installer'],
                ['Bare-Metal Kernel', 'VesperKernel 0.1.0-alpha (x86 MBR/MB2)'],
                ['Compositor', 'KWin Wayland · Smoked Obsidian Glass'],
                ['Audio', 'PipeWire + WirePlumber'],
                ['Live Stores', 'Flathub · APT · WinGet/Wine · Aurora/Play'],
                ['Installed Apps', `${installedStoreApps.length} Vesper Store packages`],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-current/[0.07] last:border-0 pb-1.5 last:pb-0"
                >
                  <span className="opacity-55">{k}</span>
                  <span className="font-medium text-right">{v}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={onExitToDownload}
              style={{ backgroundColor: settings.accentHex }}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-white hover:brightness-110 transition cursor-pointer"
            >
              Download OS &amp; Bare-Metal Kernel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  accentHex,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  accentHex: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-xs font-semibold">{label}</div>
        <div className="text-[11px] opacity-55 mt-0.5 leading-snug">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        style={{ backgroundColor: checked ? accentHex : undefined }}
        className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
          checked ? '' : 'bg-current/22'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow transition-transform duration-300 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </button>
    </div>
  );
}

function SpecTile({ isDark, label, value }: { isDark: boolean; label: string; value: string }) {
  return (
    <div
      className={`rounded-xl p-3 border ${
        isDark ? 'bg-black/25 border-white/[0.07]' : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="text-[10px] opacity-50 uppercase tracking-wider">{label}</div>
      <div className="font-semibold text-[11.5px] mt-0.5 truncate">{value}</div>
    </div>
  );
}
