import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudSun,
  Cpu,
  Droplets,
  Music2,
  Pause,
  Play,
  SkipForward,
  StickyNote,
  Store,
  Wind,
  X,
} from 'lucide-react';
import { getAppBySlug } from '../../data/storeCatalog';
import {
  SYSTEM_APP_META,
  StoreAppSquircle,
  SystemAppIcon,
  type SystemAppId,
} from '../VesperLogo';
import type { DesktopSettings, DesktopWidgetConfig } from './types';

interface DesktopWidgetsProps {
  settings: DesktopSettings;
  hasVisibleWindows: boolean;
  openWindowCount: number;
  installedCount: number;
  bigTime: string;
  onUpdateWidgets: (patch: Partial<DesktopWidgetConfig>) => void;
  onRemoveDesktopItem: (key: string) => void;
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>) => void;
  onOpenStoreApp: (slug: string) => void;
}

const AMBIENT_TRACKS = [
  { title: 'Eclipse Drift', sub: 'Vesper Synth · 432 Hz', freqs: [220, 261.63, 329.63] },
  { title: 'Midnight Wayland', sub: 'Ambient Glass', freqs: [196, 246.94, 293.66] },
  { title: 'Horizon Warmth', sub: 'Evening Chord', freqs: [174.61, 220, 261.63] },
];

export function DesktopWidgets({
  settings,
  hasVisibleWindows,
  openWindowCount,
  installedCount,
  bigTime,
  onUpdateWidgets,
  onRemoveDesktopItem,
  onOpenSystemApp,
  onOpenStoreApp,
}: DesktopWidgetsProps) {
  const isDark = settings.theme === 'dark';
  const w = settings.widgets;
  const anySideWidget = w.weather || w.calendar || w.system || w.notes || w.music || w.quicklaunch;

  // Live gentle CPU/RAM readout for telemetry widget
  const [cpuPct, setCpuPct] = useState(14);
  const [ramPct, setRamPct] = useState(32);
  useEffect(() => {
    if (!w.system) return;
    const id = window.setInterval(() => {
      setCpuPct(Math.max(4, Math.min(82, 11 + openWindowCount * 5 + Math.floor(Math.random() * 7))));
      setRamPct(Math.max(22, Math.min(88, 28 + openWindowCount * 4 + (settings.waydroidEnabled ? 8 : 0))));
    }, 2200);
    return () => window.clearInterval(id);
  }, [w.system, openWindowCount, settings.waydroidEnabled]);

  // Mini Web Audio API ambient chord player
  const [playing, setPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      try {
        audioRef.current.gain.gain.exponentialRampToValueAtTime(0.0001, audioRef.current.ctx.currentTime + 0.18);
        const oldCtx = audioRef.current.ctx;
        window.setTimeout(() => oldCtx.close().catch(() => {}), 220);
      } catch {
        /* ignore */
      }
      audioRef.current = null;
    }
  };

  useEffect(() => {
    if (!playing) {
      stopAudio();
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const gain = ctx.createGain();
      gain.gain.value = (settings.volume / 100) * 0.04;
      gain.connect(ctx.destination);
      for (const f of AMBIENT_TRACKS[trackIdx].freqs) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(gain);
        osc.start();
      }
      audioRef.current = { ctx, gain };
    } catch {
      setPlaying(false);
    }
    return () => stopAudio();
  }, [playing, trackIdx, settings.volume]);

  const calendarInfo = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const label = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return { label, today, firstDay, totalDays };
  }, []);

  const glass = isDark
    ? 'bg-[#0b0f1c]/54 backdrop-blur-2xl border border-white/[0.13] text-white shadow-[0_16px_42px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.2)]'
    : 'bg-white/62 backdrop-blur-2xl border border-white/85 text-slate-900 shadow-[0_14px_34px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]';

  const desktopEntries = useMemo(() => {
    if (!settings.showDesktopIcons) return [];
    return settings.desktopItems
      .map((key) => {
        if (key.startsWith('sys:')) {
          const id = key.slice(4) as Exclude<SystemAppId, 'launchpad'>;
          const meta = SYSTEM_APP_META[id];
          if (!meta) return null;
          return { key, kind: 'sys' as const, id, label: meta.label };
        }
        if (key.startsWith('app:')) {
          const slug = key.slice(4);
          const app = getAppBySlug(slug);
          if (!app) return null;
          return { key, kind: 'app' as const, app, label: app.name };
        }
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [settings.showDesktopIcons, settings.desktopItems]);

  return (
    <>
      {/* 1. Home Screen App Icons (left column, optional, customizable in Settings) */}
      {desktopEntries.length > 0 && (
        <div
          data-desktop-bg
          className={`fixed top-[66px] left-3 sm:left-5 bottom-[104px] z-[5] grid grid-flow-col auto-cols-[78px] grid-rows-[repeat(auto-fill,88px)] gap-2 content-start pointer-events-none transition-opacity duration-300 ${
            hasVisibleWindows ? 'opacity-55' : 'opacity-100'
          }`}
        >
          {desktopEntries.map((item) => (
            <div
              key={item.key}
              className="group relative flex flex-col items-center justify-start p-1.5 rounded-2xl pointer-events-auto transition-all duration-200 hover:bg-white/[0.11] active:scale-95 cursor-pointer"
              onClick={() => {
                // Single tap on touch devices, click-select on desktop; allow double-click or direct click on mobile
                if (window.innerWidth < 768) {
                  if (item.kind === 'sys') onOpenSystemApp(item.id);
                  else onOpenStoreApp(item.app.slug);
                }
              }}
              onDoubleClick={() => {
                if (item.kind === 'sys') onOpenSystemApp(item.id);
                else onOpenStoreApp(item.app.slug);
              }}
              title={`Open ${item.label} (double-click)`}
            >
              <button
                type="button"
                aria-label={`Remove ${item.label} from home screen`}
                title="Remove from Home Screen"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveDesktopItem(item.key);
                }}
                className="opacity-0 group-hover:opacity-100 absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-black/70 text-white/90 hover:bg-rose-500 flex items-center justify-center transition cursor-pointer z-10"
              >
                <X className="w-2.5 h-2.5" />
              </button>
              {item.kind === 'sys' ? (
                <SystemAppIcon appId={item.id} size={46} />
              ) : (
                <StoreAppSquircle app={item.app} size={46} showLayerDot />
              )}
              <span
                className={`mt-1.5 text-[10.5px] font-medium text-center leading-tight line-clamp-2 max-w-[70px] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] ${
                  isDark ? 'text-white/95' : 'text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]'
                }`}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 2. Serene Ambient Center Clock (on by default, softly fades out when any window is open) */}
      {w.clock && (
        <div
          data-desktop-bg
          className={`pointer-events-none fixed inset-x-0 ${
            anySideWidget ? 'top-[9vh]' : 'top-[13vh]'
          } flex flex-col items-center text-center transition-all duration-500 z-[4] ${
            !hasVisibleWindows ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-4 scale-95'
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          <div
            className={`text-6xl sm:text-[86px] font-extralight tracking-[-0.04em] leading-none tabular-nums ${
              isDark ? 'text-white/92 drop-shadow-[0_12px_38px_rgba(0,0,0,0.48)]' : 'text-slate-900/85'
            }`}
          >
            {bigTime}
          </div>
          <button
            type="button"
            onClick={() => onOpenSystemApp('store')}
            className={`mt-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 hover:scale-[1.04] cursor-pointer vesper-brand-pill ${
              !hasVisibleWindows ? 'pointer-events-auto' : 'pointer-events-none'
            } ${isDark ? 'vesper-pill-dark text-white/90' : 'vesper-pill-light text-slate-800'}`}
          >
            <Store className="w-3.5 h-3.5" /> Open Vesper Store
          </button>
        </div>
      )}

      {/* 3. Optional Floating Smoked-Glass Desktop Widgets Stack (responsive right/bottom grid) */}
      {anySideWidget && (
        <div
          data-desktop-bg
          className={`fixed top-[66px] right-3 sm:right-5 bottom-[106px] z-[6] w-[244px] sm:w-[260px] overflow-y-auto no-scrollbar space-y-3 pointer-events-none transition-all duration-400 ${
            hasVisibleWindows ? 'opacity-20 pointer-events-none sm:opacity-35' : 'opacity-100'
          }`}
        >
          {/* Weather Widget */}
          {w.weather && (
            <div className={`rounded-[22px] p-4 pointer-events-auto anim-widget-in ${glass}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-medium opacity-65 truncate max-w-[140px]">
                    {w.weatherCity || 'Agra, IN'}
                  </div>
                  <div className="text-3xl font-light tracking-tight mt-0.5 tabular-nums">23°</div>
                  <div className="text-[11px] opacity-65">Clear Twilight</div>
                </div>
                <CloudSun className="w-9 h-9 text-amber-300 drop-shadow-[0_4px_12px_rgba(251,191,36,0.45)]" />
              </div>
              <div className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-between text-[10px] opacity-60">
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3 h-3" /> 42%
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wind className="w-3 h-3" /> 8 km/h
                </span>
                <span>Sample forecast</span>
              </div>
            </div>
          )}

          {/* System Telemetry Widget */}
          {w.system && (
            <div className={`rounded-[22px] p-4 pointer-events-auto anim-widget-in space-y-3 ${glass}`}>
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" style={{ color: settings.accentHex }} /> System Pulse
                </span>
                <span className="text-[10px] opacity-55 font-normal">{installedCount} apps</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <RingMeter label="CPU" pct={cpuPct} color={settings.accentHex} />
                <RingMeter label="RAM" pct={ramPct} color="#34d399" />
              </div>
              <div className="flex items-center justify-between text-[10px] opacity-70 pt-1">
                <span>Wine: {settings.wineBridgeEnabled ? 'Active' : 'Paused'}</span>
                <span>Waydroid: {settings.waydroidEnabled ? 'Active' : 'Off'}</span>
              </div>
            </div>
          )}

          {/* Mini Ambient Synth Player Widget */}
          {w.music && (
            <div className={`rounded-[22px] p-3.5 pointer-events-auto anim-widget-in ${glass}`}>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ background: `linear-gradient(135deg, ${settings.accentHex}, #2dd4bf)` }}
                >
                  <Music2 className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{AMBIENT_TRACKS[trackIdx].title}</div>
                  <div className="text-[10px] opacity-55 truncate">{AMBIENT_TRACKS[trackIdx].sub}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  style={{ backgroundColor: settings.accentHex }}
                  aria-label={playing ? 'Pause ambient sound' : 'Play ambient sound'}
                  className="w-8 h-8 rounded-full text-white flex items-center justify-center hover:brightness-110 active:scale-95 transition cursor-pointer shrink-0"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setTrackIdx((i) => (i + 1) % AMBIENT_TRACKS.length)}
                  aria-label="Next chord"
                  className="opacity-65 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Minimal Calendar Widget */}
          {w.calendar && (
            <div className={`rounded-[22px] p-4 pointer-events-auto anim-widget-in ${glass}`}>
              <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80 mb-2">
                {calendarInfo.label}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[9.5px] opacity-45 mb-1">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] tabular-nums">
                {Array.from({ length: calendarInfo.firstDay }).map((_, i) => (
                  <span key={`e-${i}`} />
                ))}
                {Array.from({ length: calendarInfo.totalDays }).map((_, i) => {
                  const day = i + 1;
                  const isToday = day === calendarInfo.today;
                  return (
                    <span
                      key={day}
                      style={isToday ? { backgroundColor: settings.accentHex } : undefined}
                      className={`h-6 rounded-full flex items-center justify-center ${
                        isToday ? 'text-white font-bold shadow-sm' : 'opacity-75'
                      }`}
                    >
                      {day}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sticky Note Widget */}
          {w.notes && (
            <div className={`rounded-[22px] p-3.5 pointer-events-auto anim-widget-in ${glass}`}>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-75 mb-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-400" /> Quick Note
              </div>
              <textarea
                value={w.stickyNote}
                onChange={(e) => onUpdateWidgets({ stickyNote: e.target.value })}
                rows={4}
                placeholder="Jot down a thought…"
                className="w-full bg-transparent text-[11px] leading-relaxed outline-none resize-none opacity-85 placeholder:opacity-40"
              />
            </div>
          )}

          {/* Quick Launch Widget */}
          {w.quicklaunch && (
            <div className={`rounded-[22px] p-3.5 pointer-events-auto anim-widget-in ${glass}`}>
              <div className="text-[10.5px] font-semibold opacity-60 uppercase tracking-wider mb-2.5">
                Quick Launch
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['store', 'finder', 'terminal', 'settings'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onOpenSystemApp(id)}
                    title={SYSTEM_APP_META[id].label}
                    className="flex flex-col items-center gap-1 hover:scale-110 active:scale-95 transition cursor-pointer"
                  >
                    <SystemAppIcon appId={id} size={38} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function RingMeter({ label, pct, color }: { label: string; pct: number; color: string }) {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return (
    <div className="flex items-center gap-2.5">
      <svg width={48} height={48} viewBox="0 0 48 48" className="-rotate-90 shrink-0">
        <circle cx={24} cy={24} r={r} stroke="currentColor" strokeOpacity={0.12} strokeWidth={4.5} fill="none" />
        <circle
          cx={24}
          cy={24}
          r={r}
          stroke={color}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          fill="none"
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div>
        <div className="text-sm font-semibold tabular-nums leading-none">{pct}%</div>
        <div className="text-[10px] opacity-55 mt-0.5">{label}</div>
      </div>
    </div>
  );
}
