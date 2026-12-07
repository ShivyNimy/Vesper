import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CloudSun,
  Cpu,
  Droplets,
  GripHorizontal,
  Music2,
  Pause,
  Play,
  RotateCcw,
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
import type {
  DesktopSettings,
  DesktopWidgetConfig,
  WidgetId,
  WidgetPosition,
} from './types';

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

type SideWidgetId = Exclude<WidgetId, 'clock'>;

const SIDE_WIDGET_ORDER: SideWidgetId[] = [
  'weather',
  'system',
  'music',
  'calendar',
  'notes',
  'quicklaunch',
];

const ESTIMATED_HEIGHT: Record<SideWidgetId, number> = {
  weather: 122,
  system: 112,
  music: 108,
  calendar: 214,
  notes: 132,
  quicklaunch: 98,
};

const TOP_SAFE = 60;
const BOTTOM_SAFE = 104;
const EDGE_PAD = 14;

function clampPos(
  x: number,
  y: number,
  w: number,
  h: number,
  vw: number,
  vh: number
): WidgetPosition {
  const maxX = Math.max(EDGE_PAD, vw - w - EDGE_PAD);
  const maxY = Math.max(TOP_SAFE, vh - h - BOTTOM_SAFE);
  return {
    x: Math.round(Math.max(EDGE_PAD, Math.min(maxX, x))),
    y: Math.round(Math.max(TOP_SAFE, Math.min(maxY, y))),
  };
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest('button, input, textarea, select, a, [data-no-widget-drag]')
  );
}

interface DraggableWidgetProps {
  id: WidgetId;
  x: number;
  y: number;
  width: number;
  zIndex: number;
  vw: number;
  vh: number;
  isCustomPos: boolean;
  isDark: boolean;
  dimmed: boolean;
  className?: string;
  label: string;
  onBringToFront: (id: WidgetId) => void;
  onCommitPos: (id: WidgetId, pos: WidgetPosition) => void;
  onResetPos: (id: WidgetId) => void;
  onHide?: () => void;
  children: React.ReactNode;
}

function DraggableWidget({
  id,
  x,
  y,
  width,
  zIndex,
  vw,
  vh,
  isCustomPos,
  isDark,
  dimmed,
  className = '',
  label,
  onBringToFront,
  onCommitPos,
  onResetPos,
  onHide,
  children,
}: DraggableWidgetProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const clamped = useMemo(() => {
    const measuredH =
      cardRef.current?.offsetHeight ||
      (id === 'clock' ? 190 : ESTIMATED_HEIGHT[id]);
    const measuredW = cardRef.current?.offsetWidth || width;
    return clampPos(x, y, measuredW, measuredH, vw, vh);
  }, [x, y, width, vw, vh, id]);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isInteractiveTarget(e.target)) return;
    e.stopPropagation();
    const el = cardRef.current;
    if (!el) return;

    onBringToFront(id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = clamped.x;
    const origY = clamped.y;
    const rect = el.getBoundingClientRect();
    const cardW = rect.width || width;
    const cardH = rect.height || 120;
    const pointerId = e.pointerId;

    let moved = false;
    let lastX = origX;
    let lastY = origY;
    let raf = 0;

    try {
      el.setPointerCapture(pointerId);
    } catch {
      /* ignore if synthetic event */
    }
    document.body.classList.add('vesper-dragging');

    const applyTransform = () => {
      raf = 0;
      if (cardRef.current) {
        const dx = lastX - origX;
        const dy = lastY - origY;
        cardRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.02)`;
      }
    };

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        setDragging(true);
      }
      const next = clampPos(
        origX + dx,
        origY + dy,
        cardW,
        cardH,
        window.innerWidth,
        window.innerHeight
      );
      lastX = next.x;
      lastY = next.y;
      if (!raf) raf = requestAnimationFrame(applyTransform);
    };

    const finish = () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      document.body.classList.remove('vesper-dragging');
      try {
        if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      } catch {
        /* ignore */
      }
      if (cardRef.current) {
        cardRef.current.style.transform = '';
      }
      setDragging(false);
      if (moved) {
        onCommitPos(id, { x: lastX, y: lastY });
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  return (
    <div
      ref={cardRef}
      role="region"
      aria-label={`${label} widget — drag to move`}
      onPointerDown={startDrag}
      onDoubleClick={(e) => {
        if (isInteractiveTarget(e.target)) return;
        if (isCustomPos) onResetPos(id);
      }}
      style={{
        left: clamped.x,
        top: clamped.y,
        width: id === 'clock' ? undefined : width,
        minWidth: id === 'clock' ? undefined : width,
        zIndex: dragging ? 19 : zIndex,
        transition: dragging
          ? 'box-shadow 180ms ease'
          : 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1), left 260ms cubic-bezier(0.16, 1, 0.3, 1), top 260ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`group/widget fixed select-none touch-none will-change-transform ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${dimmed ? 'opacity-15 pointer-events-none' : 'opacity-100 pointer-events-auto'} ${
        dragging
          ? isDark
            ? 'ring-1 ring-white/30'
            : 'ring-1 ring-slate-900/20'
          : ''
      } ${className}`}
    >
      {/* Subtle floating move/reset/close pill shown on hover */}
      <div
        className={`absolute -top-2.5 right-2.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] transition-opacity duration-200 z-10 ${
          dragging
            ? 'opacity-100'
            : 'opacity-0 group-hover/widget:opacity-100 focus-within:opacity-100'
        } ${
          isDark
            ? 'bg-[#0e1320]/90 text-white/75 border border-white/15 shadow-md'
            : 'bg-white/95 text-slate-700 border border-slate-900/12 shadow-md'
        }`}
      >
        <span
          title="Drag widget to move"
          className="inline-flex items-center px-0.5 opacity-70 pointer-events-none"
        >
          <GripHorizontal className="w-3 h-3" />
        </span>
        {isCustomPos && (
          <button
            type="button"
            title="Reset position"
            aria-label={`Reset ${label} position`}
            onClick={(e) => {
              e.stopPropagation();
              onResetPos(id);
            }}
            className="p-0.5 rounded-full hover:bg-current/15 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        )}
        {onHide && (
          <button
            type="button"
            title={`Hide ${label}`}
            aria-label={`Hide ${label}`}
            onClick={(e) => {
              e.stopPropagation();
              onHide();
            }}
            className="p-0.5 rounded-full hover:text-rose-400 hover:bg-current/15 cursor-pointer"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      {children}
    </div>
  );
}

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
  const customPositions = w.positions ?? {};

  // Live viewport dimensions for non-overlapping default placement & resize clamping
  const [vp, setVp] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1280,
    vh: typeof window !== 'undefined' ? window.innerHeight : 760,
  }));

  useEffect(() => {
    const onResize = () =>
      setVp({ vw: window.innerWidth, vh: window.innerHeight });
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Per-widget stacking order (always strictly 6..18, below OS windows >= 20)
  const [stackOrder, setStackOrder] = useState<WidgetId[]>([
    'clock',
    'weather',
    'system',
    'music',
    'calendar',
    'notes',
    'quicklaunch',
  ]);

  const bringToFront = useCallback((id: WidgetId) => {
    setStackOrder((prev) => [...prev.filter((x) => x !== id), id]);
  }, []);

  const enabledSideWidgets = useMemo(
    () => SIDE_WIDGET_ORDER.filter((id) => w[id]),
    [w.weather, w.system, w.music, w.calendar, w.notes, w.quicklaunch]
  );
  const anySideWidget = enabledSideWidgets.length > 0;
  const isWideLayout = vp.vw >= 1000;
  const compactClock = anySideWidget && !isWideLayout;

  // Compute collision-free default coordinates across wide, tablet & mobile viewports
  const { defaults, widgetWidth } = useMemo(() => {
    const gap = 12;
    const out: Record<WidgetId, WidgetPosition> = {
      clock: { x: 0, y: 80 },
      weather: { x: 0, y: 66 },
      system: { x: 0, y: 66 },
      music: { x: 0, y: 66 },
      calendar: { x: 0, y: 66 },
      notes: { x: 0, y: 66 },
      quicklaunch: { x: 0, y: 66 },
    };

    const usableH = Math.max(240, vp.vh - TOP_SAFE - BOTTOM_SAFE);

    if (!anySideWidget) {
      const estClockW = vp.vw < 640 ? 250 : 340;
      const clockY = Math.round(Math.max(72, Math.min(140, vp.vh * 0.14)));
      out.clock = {
        x: Math.round((vp.vw - estClockW) / 2),
        y: clockY,
      };
      return { defaults: out, widgetWidth: 256 };
    }

    if (isWideLayout) {
      // Right-anchored vertical column(s); spills leftward cleanly if many widgets enabled
      const wWidth = 256;
      const rightMargin = 20;
      let col = 0;
      let cursorY = TOP_SAFE + 6;
      for (const id of enabledSideWidgets) {
        const estH = ESTIMATED_HEIGHT[id];
        if (cursorY + estH > vp.vh - BOTTOM_SAFE && cursorY > TOP_SAFE + 6) {
          col += 1;
          cursorY = TOP_SAFE + 6;
        }
        const x = vp.vw - rightMargin - wWidth - col * (wWidth + gap);
        out[id] = { x: Math.max(EDGE_PAD, x), y: cursorY };
        cursorY += estH + gap;
      }

      // Center ambient clock strictly inside the open space LEFT of the widget columns
      const leftSafe = settings.showDesktopIcons ? 112 : 24;
      const rightSafe = vp.vw - rightMargin - (col + 1) * (wWidth + gap) - 16;
      const estClockW = 340;
      const openW = Math.max(estClockW, rightSafe - leftSafe);
      const clockX = Math.max(
        leftSafe,
        Math.round(leftSafe + (openW - estClockW) / 2)
      );
      const clockY = Math.round(Math.max(78, Math.min(148, vp.vh * 0.16)));
      out.clock = { x: clockX, y: clockY };
      return { defaults: out, widgetWidth: wWidth };
    }

    // Medium / compact viewports (< 1000px): stack widgets cleanly BELOW the clock — zero overlap!
    const estClockW = vp.vw < 640 ? 240 : 290;
    const estClockH = vp.vw < 640 ? 148 : 162;
    const clockY = TOP_SAFE + 8;
    out.clock = {
      x: Math.round((vp.vw - estClockW) / 2),
      y: clockY,
    };

    const startY = w.clock ? clockY + estClockH + 16 : TOP_SAFE + 10;
    const availSideW = vp.vw - EDGE_PAD * 2;
    const cols = availSideW >= 500 && enabledSideWidgets.length > 1 ? 2 : 1;
    const wWidth =
      cols === 2
        ? Math.min(258, Math.floor((availSideW - gap) / 2))
        : Math.min(276, availSideW);

    const gridTotalW = cols * wWidth + (cols - 1) * gap;
    const gridStartX = Math.round((vp.vw - gridTotalW) / 2);
    const colHeights = Array.from({ length: cols }, () => startY);

    for (const id of enabledSideWidgets) {
      // Shortest-column masonry placement
      let bestCol = 0;
      for (let c = 1; c < cols; c++) {
        if (colHeights[c] < colHeights[bestCol]) bestCol = c;
      }
      const x = gridStartX + bestCol * (wWidth + gap);
      const y = Math.min(
        colHeights[bestCol],
        TOP_SAFE + Math.max(0, usableH - ESTIMATED_HEIGHT[id])
      );
      out[id] = { x, y };
      colHeights[bestCol] += ESTIMATED_HEIGHT[id] + gap;
    }

    return { defaults: out, widgetWidth: wWidth };
  }, [vp.vw, vp.vh, anySideWidget, isWideLayout, enabledSideWidgets, settings.showDesktopIcons, w.clock]);

  const commitPos = useCallback(
    (id: WidgetId, pos: WidgetPosition) => {
      onUpdateWidgets({
        positions: {
          ...(w.positions ?? {}),
          [id]: pos,
        },
      });
    },
    [onUpdateWidgets, w.positions]
  );

  const resetPos = useCallback(
    (id: WidgetId) => {
      if (!w.positions || !(id in w.positions)) return;
      const next = { ...w.positions };
      delete next[id];
      onUpdateWidgets({ positions: next });
    },
    [onUpdateWidgets, w.positions]
  );

  // Live gentle CPU/RAM readout for telemetry widget
  const [cpuPct, setCpuPct] = useState(14);
  const [ramPct, setRamPct] = useState(32);
  useEffect(() => {
    if (!w.system) return;
    const id = window.setInterval(() => {
      setCpuPct(
        Math.max(4, Math.min(82, 11 + openWindowCount * 5 + Math.floor(Math.random() * 7)))
      );
      setRamPct(
        Math.max(22, Math.min(88, 28 + openWindowCount * 4 + (settings.waydroidEnabled ? 8 : 0)))
      );
    }, 2200);
    return () => window.clearInterval(id);
  }, [w.system, openWindowCount, settings.waydroidEnabled]);

  // Mini Web Audio API ambient chord player (safe at volume=0, auto-stops when hidden)
  const [playing, setPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);

  const stopAudio = useCallback(() => {
    const active = audioRef.current;
    if (!active) return;
    audioRef.current = null;
    try {
      const now = active.ctx.currentTime;
      const safeVal = Math.max(0.0001, active.gain.gain.value);
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(safeVal, now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    } catch {
      /* ignore */
    } finally {
      window.setTimeout(() => {
        active.ctx.close().catch(() => {});
      }, 210);
    }
  }, []);

  useEffect(() => {
    if (!w.music && playing) {
      setPlaying(false);
    }
  }, [w.music, playing]);

  useEffect(() => {
    if (!playing || !w.music) {
      stopAudio();
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const gain = ctx.createGain();
      gain.gain.value = Math.max(0.0001, (settings.volume / 100) * 0.04);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, trackIdx, w.music]);

  useEffect(() => {
    if (audioRef.current) {
      try {
        audioRef.current.gain.gain.value = Math.max(
          0.0001,
          (settings.volume / 100) * 0.04
        );
      } catch {
        /* ignore */
      }
    }
  }, [settings.volume]);

  // Subtle single-day calendar grid
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const todayDate = today.getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const glassCard = isDark
    ? 'vesper-glass-dark text-white rounded-[22px]'
    : 'vesper-glass-light text-slate-900 rounded-[22px]';

  // Deterministic pleasant weather estimate based on city label
  const citySeed = (w.weatherCity || 'Agra').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const tempC = 19 + (citySeed % 12);
  const humidity = 38 + (citySeed % 34);
  const windKmh = 6 + (citySeed % 14);
  const conditions = ['Clear Twilight', 'Partly Cloudy', 'Crisp Breeze', 'Soft Mist'];
  const condition = conditions[citySeed % conditions.length];

  const getZ = (id: WidgetId) => 6 + Math.max(0, stackOrder.indexOf(id));
  const getPos = (id: WidgetId) => customPositions[id] ?? defaults[id];

  const clockWidth = compactClock
    ? vp.vw < 640
      ? 240
      : 290
    : vp.vw < 640
    ? 250
    : 340;

  return (
    <>
      {/* ── Customizable Home Screen App Icons (left column grid) ── */}
      {settings.showDesktopIcons && settings.desktopItems.length > 0 && (
        <div
          className={`fixed top-[66px] left-3 sm:left-5 bottom-[104px] z-[5] grid grid-flow-col auto-cols-[78px] grid-rows-[repeat(auto-fill,88px)] gap-2 content-start pointer-events-none transition-opacity duration-300 ${
            hasVisibleWindows ? 'opacity-30' : 'opacity-100'
          }`}
        >
          {settings.desktopItems.map((key) => {
            const isSys = key.startsWith('sys:');
            const id = key.slice(key.indexOf(':') + 1);
            const storeApp = !isSys ? getAppBySlug(id) : undefined;
            const sysId = isSys ? (id as Exclude<SystemAppId, 'launchpad'>) : null;
            const label = isSys && sysId ? SYSTEM_APP_META[sysId]?.label ?? id : storeApp?.name;
            if (!label) return null;

            const launch = () => {
              if (sysId) onOpenSystemApp(sysId);
              else if (storeApp) onOpenStoreApp(storeApp.slug);
            };

            return (
              <div
                key={key}
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    launch();
                  }
                }}
                onDoubleClick={() => {
                  if (storeApp?.slug !== 'chromium' && window.innerWidth >= 768) launch();
                }}
                onClick={() => {
                  if (storeApp?.slug === 'chromium' || window.innerWidth < 768) launch();
                }}
                title={`${label} (${storeApp?.slug === 'chromium' ? 'click' : 'double-click'} to open)`}
                className="group relative pointer-events-auto flex flex-col items-center justify-start gap-1.5 p-1.5 rounded-2xl hover:bg-white/12 active:scale-95 transition cursor-pointer select-none"
              >
                <button
                  type="button"
                  title="Remove from home screen"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveDesktopItem(key);
                  }}
                  className="opacity-0 group-hover:opacity-100 absolute -top-1 -right-1 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-500 transition cursor-pointer z-10"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
                <div className="drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:scale-105">
                  {sysId ? (
                    <SystemAppIcon appId={sysId} size={48} />
                  ) : storeApp ? (
                    <StoreAppSquircle app={storeApp} size={48} />
                  ) : null}
                </div>
                <span
                  className={`text-[10.5px] font-medium leading-tight text-center line-clamp-1 max-w-[74px] px-1.5 py-0.5 rounded-md ${
                    isDark
                      ? 'text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]'
                      : 'text-slate-900 bg-white/45 backdrop-blur-sm'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Ambient Wallpaper Clock (also freely draggable!) ── */}
      {w.clock && (
        <DraggableWidget
          id="clock"
          label="Ambient Clock"
          x={getPos('clock').x}
          y={getPos('clock').y}
          width={clockWidth}
          zIndex={getZ('clock')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.clock)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => onUpdateWidgets({ clock: false })}
          className="rounded-[28px] px-5 py-3 flex flex-col items-center text-center"
        >
          <div className="flex flex-col items-center text-center whitespace-nowrap">
            <div
              className={`font-extralight tracking-[-0.045em] leading-none tabular-nums ${
                compactClock
                  ? settings.clock24h
                    ? 'text-[56px] sm:text-[72px]'
                    : 'text-[44px] sm:text-[60px]'
                  : settings.clock24h
                  ? 'text-6xl sm:text-[104px]'
                  : 'text-5xl sm:text-[84px]'
              } ${
                isDark
                  ? 'text-white/95 drop-shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
                  : 'text-slate-900/90 drop-shadow-[0_6px_22px_rgba(255,255,255,0.72)]'
              }`}
            >
              {bigTime}
            </div>
            <div
              className={`mt-2 text-[10.5px] sm:text-xs font-medium tracking-[0.2em] uppercase whitespace-nowrap ${
                isDark ? 'text-white/55' : 'text-slate-900/60'
              }`}
            >
              {today.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </div>
            <button
              type="button"
              onClick={() => onOpenSystemApp('store')}
              className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all duration-300 hover:scale-[1.05] active:scale-[0.97] cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'vesper-pill-dark text-white/90 hover:text-white'
                  : 'vesper-pill-light text-slate-900'
              }`}
              style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
            >
              <Store className="w-3.5 h-3.5" style={{ color: settings.accentHex }} />
              Open Vesper Store
            </button>
          </div>
        </DraggableWidget>
      )}

      {/* ── Weather Widget (individually floating — zero clipped shadow box!) ── */}
      {w.weather && (
        <DraggableWidget
          id="weather"
          label="Weather"
          x={getPos('weather').x}
          y={getPos('weather').y}
          width={widgetWidth}
          zIndex={getZ('weather')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.weather)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => onUpdateWidgets({ weather: false })}
          className={`p-4 ${glassCard}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] uppercase tracking-[0.16em] opacity-55 truncate">
                {w.weatherCity || 'Agra, IN'}
              </div>
              <div className="text-3xl font-light tracking-tight mt-0.5 tabular-nums">
                {tempC}°
              </div>
              <div className="text-[11px] opacity-70 mt-0.5">{condition}</div>
            </div>
            <CloudSun
              className={`w-9 h-9 shrink-0 ${
                isDark ? 'text-amber-300' : 'text-amber-500'
              }`}
              style={{
                filter: isDark
                  ? 'drop-shadow(0 4px 12px rgba(251,191,36,0.35))'
                  : 'drop-shadow(0 3px 8px rgba(245,158,11,0.28))',
              }}
            />
          </div>
          <div
            className={`mt-3 pt-2.5 border-t flex items-center justify-between text-[10.5px] opacity-65 ${
              isDark ? 'border-white/10' : 'border-slate-900/10'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Droplets className="w-3 h-3 text-sky-400" /> {humidity}%
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="w-3 h-3 text-indigo-400" /> {windKmh} km/h
            </span>
          </div>
        </DraggableWidget>
      )}

      {/* ── System Telemetry Widget ── */}
      {w.system && (
        <DraggableWidget
          id="system"
          label="System Pulse"
          x={getPos('system').x}
          y={getPos('system').y}
          width={widgetWidth}
          zIndex={getZ('system')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.system)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => onUpdateWidgets({ system: false })}
          className={`p-4 ${glassCard}`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10.5px] uppercase tracking-[0.16em] opacity-55 inline-flex items-center gap-1.5">
              <Cpu className="w-3 h-3" style={{ color: settings.accentHex }} />
              System Pulse
            </span>
            <span className="text-[10px] font-mono opacity-45">{installedCount} apps</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'CPU', pct: cpuPct, color: settings.accentHex },
              { label: 'RAM', pct: ramPct, color: '#38bdf8' },
            ].map((m) => (
              <div key={m.label} className="flex items-center gap-2.5">
                <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90 shrink-0">
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={isDark ? 0.12 : 0.14}
                    strokeWidth="3.2"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke={m.color}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray={`${(m.pct / 100) * 87.96} 87.96`}
                    style={{ transition: 'stroke-dasharray 700ms ease' }}
                  />
                </svg>
                <div>
                  <div className="text-sm font-semibold tabular-nums leading-none">
                    {m.pct}%
                  </div>
                  <div className="text-[10px] opacity-50 mt-0.5">{m.label}</div>
                </div>
              </div>
            ))}
          </div>
        </DraggableWidget>
      )}

      {/* ── Ambient Music Widget ── */}
      {w.music && (
        <DraggableWidget
          id="music"
          label="Ambient Audio"
          x={getPos('music').x}
          y={getPos('music').y}
          width={widgetWidth}
          zIndex={getZ('music')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.music)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => {
            setPlaying(false);
            onUpdateWidgets({ music: false });
          }}
          className={`p-3.5 ${glassCard}`}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${settings.accentHex}, #e8a97c)`,
              }}
            >
              {playing ? (
                <div className="flex items-end gap-[2.5px] h-4">
                  <span className="w-[3px] h-full bg-white rounded-full anim-eq-bar" />
                  <span
                    className="w-[3px] h-full bg-white rounded-full anim-eq-bar"
                    style={{ animationDelay: '180ms' }}
                  />
                  <span
                    className="w-[3px] h-full bg-white rounded-full anim-eq-bar"
                    style={{ animationDelay: '340ms' }}
                  />
                </div>
              ) : (
                <Music2 className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold truncate">
                {AMBIENT_TRACKS[trackIdx].title}
              </div>
              <div className="text-[10.5px] opacity-55 truncate">
                {AMBIENT_TRACKS[trackIdx].sub}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label={playing ? 'Pause ambient audio' : 'Play ambient audio'}
                onClick={() => setPlaying((p) => !p)}
                style={{ backgroundColor: settings.accentHex }}
                className="w-8 h-8 rounded-full text-white flex items-center justify-center hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                {playing ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 ml-0.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="Next ambient chord"
                onClick={() => setTrackIdx((i) => (i + 1) % AMBIENT_TRACKS.length)}
                className="w-7 h-7 rounded-full hover:bg-current/10 flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-[9.5px] opacity-40 mt-2">
            Web Audio synth · adjusts with Quick Panel volume
          </p>
        </DraggableWidget>
      )}

      {/* ── Mini Calendar Widget ── */}
      {w.calendar && (
        <DraggableWidget
          id="calendar"
          label="Calendar"
          x={getPos('calendar').x}
          y={getPos('calendar').y}
          width={widgetWidth}
          zIndex={getZ('calendar')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.calendar)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => onUpdateWidgets({ calendar: false })}
          className={`p-3.5 ${glassCard}`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-2">
            <CalendarIcon
              className="w-3.5 h-3.5"
              style={{ color: settings.accentHex }}
            />
            <span>{monthLabel}</span>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[9.5px] opacity-45 mb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[10.5px] tabular-nums">
            {Array.from({ length: firstDay }).map((_, i) => (
              <span key={`e-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const isToday = day === todayDate;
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
        </DraggableWidget>
      )}

      {/* ── Quick Sticky Note Widget ── */}
      {w.notes && (
        <DraggableWidget
          id="notes"
          label="Quick Note"
          x={getPos('notes').x}
          y={getPos('notes').y}
          width={widgetWidth}
          zIndex={getZ('notes')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.notes)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => onUpdateWidgets({ notes: false })}
          className={`p-3.5 ${glassCard}`}
        >
          <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.16em] opacity-55 mb-1.5">
            <span className="inline-flex items-center gap-1.5">
              <StickyNote
                className={`w-3 h-3 ${isDark ? 'text-amber-300' : 'text-amber-500'}`}
              />
              Quick Note
            </span>
          </div>
          <textarea
            value={w.stickyNote}
            onChange={(e) => onUpdateWidgets({ stickyNote: e.target.value })}
            rows={4}
            placeholder="Jot down a thought..."
            className="w-full bg-transparent outline-none resize-none text-[11.5px] leading-relaxed opacity-85 placeholder:opacity-35 select-text cursor-text"
          />
        </DraggableWidget>
      )}

      {/* ── Quick Launch Pad Widget ── */}
      {w.quicklaunch && (
        <DraggableWidget
          id="quicklaunch"
          label="Quick Launch"
          x={getPos('quicklaunch').x}
          y={getPos('quicklaunch').y}
          width={widgetWidth}
          zIndex={getZ('quicklaunch')}
          vw={vp.vw}
          vh={vp.vh}
          isCustomPos={Boolean(customPositions.quicklaunch)}
          isDark={isDark}
          dimmed={hasVisibleWindows}
          onBringToFront={bringToFront}
          onCommitPos={commitPos}
          onResetPos={resetPos}
          onHide={() => onUpdateWidgets({ quicklaunch: false })}
          className={`p-3 ${glassCard}`}
        >
          <div className="text-[10px] uppercase tracking-[0.16em] opacity-50 px-1 mb-2">
            Quick Launch
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['store', 'finder', 'terminal', 'settings'] as const).map((id) => (
              <button
                key={id}
                type="button"
                title={SYSTEM_APP_META[id].label}
                onClick={() => onOpenSystemApp(id)}
                className="flex flex-col items-center gap-1 p-1 rounded-xl hover:bg-current/10 active:scale-95 transition cursor-pointer"
              >
                <SystemAppIcon appId={id} size={36} />
              </button>
            ))}
          </div>
        </DraggableWidget>
      )}
    </>
  );
}
