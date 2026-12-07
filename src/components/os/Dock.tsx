import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SYSTEM_APP_META,
  StoreAppSquircle,
  SystemAppIcon,
  type SystemAppId,
} from '../VesperLogo';
import type { StoreApp } from '../../data/storeCatalog';
import type { DesktopSettings, OSWindow } from './types';

interface DockProps {
  settings: DesktopSettings;
  windows: OSWindow[];
  installedStoreApps: StoreApp[];
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>) => void;
  onOpenStoreApp: (slug: string) => void;
  onToggleLaunchpad: () => void;
}

interface SpringState {
  scale: number;
  vScale: number;
  lift: number;
  vLift: number;
  shiftX: number;
  vShiftX: number;
  tilt: number;
  vTilt: number;
  glow: number;
}

/**
 * 120fps Liquid-Glass Spring Physics Taskbar / Dock.
 * Runs a real damped harmonic oscillator inside requestAnimationFrame updating DOM refs
 * directly — ZERO React re-renders while gliding your cursor across the dock!
 *
 * Features:
 *  • Continuous Gaussian magnification (up to 1.48x)
 *  • Neighbor horizontal parting (translateX) so enlarged icons never collide
 *  • Pointer-velocity micro-tilt (rotateZ) for weightless glass momentum
 *  • Cursor-tracking iridescent liquid sheen along the dock surface & top rim
 *  • Per-app colored ambient bloom halo underneath hovered icons
 *  • Elastic bounce + expanding ripple ring on launch click
 *  • Live status tooltip ("Running" / "Minimized") with spring pop
 */
export function Dock({
  settings,
  windows,
  installedStoreApps,
  onOpenSystemApp,
  onOpenStoreApp,
  onToggleLaunchpad,
}: DockProps) {
  const dockRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const rimGlowRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const btnRefs = useRef<Array<HTMLButtonElement | HTMLAnchorElement | null>>([]);
  const haloRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const restCentersRef = useRef<number[]>([]);
  const springsRef = useRef<SpringState[]>([]);

  const pointerRef = useRef<{
    inside: boolean;
    x: number;
    prevX: number;
    velX: number;
    localX: number;
    localY: number;
  }>({ inside: false, x: 0, prevX: 0, velX: 0, localX: 0, localY: 0 });

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [rippleKey, setRippleKey] = useState<string | null>(null);
  const [autoHideReveal, setAutoHideReveal] = useState(false);
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  const isDark = settings.theme === 'dark';

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Build visible pinned system apps + any currently open unpinned system app
  const pinnedSystem = useMemo(() => {
    const base: SystemAppId[] =
      settings.pinnedSystemApps.length > 0 ? [...settings.pinnedSystemApps] : ['launchpad', 'store', 'settings'];
    for (const w of windows) {
      if (!w.closing && w.kind.type === 'system' && !base.includes(w.kind.appId)) {
        base.push(w.kind.appId);
      }
    }
    return base
      .filter((id) => Boolean(SYSTEM_APP_META[id]))
      .map((id) => ({ id, ...SYSTEM_APP_META[id] }));
  }, [settings.pinnedSystemApps, windows]);

  // Build visible pinned store apps + any currently open store app
  const dockStoreApps = useMemo(() => {
    const bySlug = new Map(installedStoreApps.map((a) => [a.slug, a]));
    const ordered: StoreApp[] = [];
    for (const slug of settings.pinnedStoreSlugs) {
      const app = bySlug.get(slug);
      if (app) ordered.push(app);
    }
    for (const w of windows) {
      if (!w.closing && w.kind.type === 'store-app') {
        const app = bySlug.get(w.kind.slug);
        if (app && !ordered.some((o) => o.slug === app.slug)) ordered.push(app);
      }
    }
    const maxStore = vw < 520 ? 2 : vw < 768 ? 4 : vw < 1024 ? 6 : 10;
    return ordered.slice(0, maxStore);
  }, [installedStoreApps, settings.pinnedStoreSlugs, windows, vw]);

  const totalCount = Math.max(1, pinnedSystem.length + dockStoreApps.length);
  const maxForWidth = Math.floor((vw - (vw < 640 ? 44 : 96) - totalCount * (vw < 640 ? 8 : 12)) / totalCount);
  const iconSize = Math.max(28, Math.min(settings.dockSize, maxForWidth));

  const hasOpenWindow = windows.some((w) => !w.closing && !w.minimized);
  const dockHidden = settings.dockAutoHide && hasOpenWindow && !autoHideReveal && vw >= 640;

  // Measure un-transformed rest slot centers whenever count or viewport changes
  const measureCenters = () => {
    restCentersRef.current = slotRefs.current.slice(0, totalCount).map((el) => {
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2;
    });
  };

  useEffect(() => {
    while (springsRef.current.length < totalCount) {
      springsRef.current.push({
        scale: 1,
        vScale: 0,
        lift: 0,
        vLift: 0,
        shiftX: 0,
        vShiftX: 0,
        tilt: 0,
        vTilt: 0,
        glow: 0,
      });
    }
    springsRef.current.length = totalCount;
    const raf = requestAnimationFrame(measureCenters);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalCount, iconSize, vw]);

  // Real spring-physics loop (runs only while pointer is active or springs are settling!)
  const rafIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const magnificationRef = useRef(settings.dockMagnification);
  magnificationRef.current = settings.dockMagnification;

  const ensureLoop = () => {
    if (rafIdRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const ptr = pointerRef.current;
      // Decay horizontal pointer velocity smoothly
      ptr.velX *= Math.pow(0.0008, dt);

      const stiffness = 360;
      const damping = 26;
      const tiltStiff = 240;
      const tiltDamp = 20;
      const sigma = Math.max(66, iconSize * 1.9);
      const maxScaleBoost = magnificationRef.current ? 0.46 : 0.14;
      const maxLift = magnificationRef.current ? 19 : 7;
      const maxSpread = magnificationRef.current ? iconSize * 0.34 : 4;

      let settled = !ptr.inside;

      // Update specular liquid glass sheen across the tray
      if (sheenRef.current && rimGlowRef.current) {
        if (ptr.inside) {
          sheenRef.current.style.opacity = '1';
          sheenRef.current.style.background = `radial-gradient(190px circle at ${ptr.localX.toFixed(1)}px ${ptr.localY.toFixed(1)}px, rgba(255,255,255,0.16), rgba(124,140,255,0.08) 45%, transparent 72%)`;
          rimGlowRef.current.style.opacity = '1';
          rimGlowRef.current.style.background = `radial-gradient(140px 2px at ${ptr.localX.toFixed(1)}px 0px, rgba(255,255,255,0.85), rgba(168,199,255,0.35) 55%, transparent 100%)`;
        } else {
          sheenRef.current.style.opacity = '0';
          rimGlowRef.current.style.opacity = '0';
        }
      }

      const centers = restCentersRef.current;
      for (let i = 0; i < totalCount; i++) {
        const s = springsRef.current[i];
        const btn = btnRefs.current[i];
        if (!s || !btn) continue;

        let tScale = 1;
        let tLift = 0;
        let tShiftX = 0;
        let tTilt = 0;
        let tGlow = 0;

        if (ptr.inside && centers[i]) {
          const dx = centers[i] - ptr.x;
          const absD = Math.abs(dx);
          const w = Math.exp(-(absD * absD) / (2 * sigma * sigma));
          tScale = 1 + w * maxScaleBoost;
          tLift = w * maxLift;
          tGlow = w;

          // Smooth derivative-shaped neighbor spread so magnified icons glide apart cleanly
          const spreadFactor = Math.exp(-(absD * absD) / (2 * (sigma * 1.15) * (sigma * 1.15)));
          const sign = dx === 0 ? 0 : dx / Math.max(26, absD);
          tShiftX = sign * Math.min(1, absD / (sigma * 0.55)) * spreadFactor * maxSpread;

          // Gentle velocity tilt leaning into swipe momentum
          const clampedVel = Math.max(-12, Math.min(12, ptr.velX * 0.22));
          tTilt = clampedVel * w;
        }

        // Semi-implicit Euler spring integration
        const aScale = (tScale - s.scale) * stiffness - s.vScale * damping;
        s.vScale += aScale * dt;
        s.scale += s.vScale * dt;

        const aLift = (tLift - s.lift) * stiffness - s.vLift * damping;
        s.vLift += aLift * dt;
        s.lift += s.vLift * dt;

        const aShift = (tShiftX - s.shiftX) * stiffness - s.vShiftX * damping;
        s.vShiftX += aShift * dt;
        s.shiftX += s.vShiftX * dt;

        const aTilt = (tTilt - s.tilt) * tiltStiff - s.vTilt * tiltDamp;
        s.vTilt += aTilt * dt;
        s.tilt += s.vTilt * dt;

        s.glow += (tGlow - s.glow) * Math.min(1, dt * 16);

        if (
          Math.abs(tScale - s.scale) > 0.001 ||
          Math.abs(s.vScale) > 0.004 ||
          Math.abs(tLift - s.lift) > 0.05 ||
          Math.abs(tShiftX - s.shiftX) > 0.05 ||
          Math.abs(tTilt - s.tilt) > 0.05 ||
          s.glow > 0.01
        ) {
          settled = false;
        }

        btn.style.transform = `translate3d(${s.shiftX.toFixed(2)}px, ${(-s.lift).toFixed(2)}px, 0) scale(${s.scale.toFixed(4)}) rotate(${s.tilt.toFixed(2)}deg)`;

        const halo = haloRefs.current[i];
        if (halo) {
          halo.style.opacity = (s.glow * 0.85).toFixed(3);
          halo.style.transform = `translate3d(${s.shiftX.toFixed(2)}px, 0, 0) scale(${(0.75 + s.glow * 0.65).toFixed(3)})`;
        }
      }

      if (settled) {
        rafIdRef.current = null;
        return;
      }
      rafIdRef.current = requestAnimationFrame(step);
    };

    rafIdRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    setAutoHideReveal(true);
    if (e.pointerType === 'touch' || settings.reduceMotion) return;
    measureCenters();
    const r = dockRef.current?.getBoundingClientRect();
    pointerRef.current.inside = true;
    pointerRef.current.x = e.clientX;
    pointerRef.current.prevX = e.clientX;
    pointerRef.current.velX = 0;
    if (r) {
      pointerRef.current.localX = e.clientX - r.left;
      pointerRef.current.localY = e.clientY - r.top;
    }
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || settings.reduceMotion) return;
    const ptr = pointerRef.current;
    if (!ptr.inside) {
      measureCenters();
      ptr.inside = true;
    }
    const r = dockRef.current?.getBoundingClientRect();
    const dx = e.clientX - ptr.prevX;
    ptr.velX = ptr.velX * 0.55 + dx * 0.45;
    ptr.prevX = e.clientX;
    ptr.x = e.clientX;
    if (r) {
      pointerRef.current.localX = e.clientX - r.left;
      pointerRef.current.localY = e.clientY - r.top;
    }
    ensureLoop();
  };

  const handlePointerLeave = () => {
    pointerRef.current.inside = false;
    pointerRef.current.velX = 0;
    setHoveredKey(null);
    setAutoHideReveal(false);
    ensureLoop();
  };

  const kickBounce = (index: number, key: string) => {
    const s = springsRef.current[index];
    if (s) {
      // Inject an energetic upward + scale spring impulse!
      s.vLift += 260;
      s.vScale += 3.2;
      ensureLoop();
    }
    setRippleKey(key);
    window.setTimeout(() => setRippleKey((prev) => (prev === key ? null : prev)), 520);
  };

  const getWindowState = (kind: 'system' | 'store', idOrSlug: string) => {
    const w = windows.find((win) =>
      kind === 'system'
        ? !win.closing && win.kind.type === 'system' && win.kind.appId === idOrSlug
        : !win.closing && win.kind.type === 'store-app' && win.kind.slug === idOrSlug
    );
    if (!w) return 'closed' as const;
    return w.minimized ? ('minimized' as const) : ('open' as const);
  };

  const pillClass = isDark ? 'vesper-dock-dark' : 'vesper-dock-light';

  return (
    <>
      {/* Invisible bottom-edge hotzone to reveal dock when Auto-Hide is active */}
      {settings.dockAutoHide && (
        <div
          onPointerEnter={() => setAutoHideReveal(true)}
          className="fixed bottom-0 inset-x-0 h-3.5 z-[845]"
        />
      )}
      <div
        className={`fixed bottom-2.5 sm:bottom-3.5 inset-x-0 z-[850] flex justify-center pointer-events-none px-2 sm:px-4 anim-dock-in transition-all duration-300 ${
          dockHidden ? 'translate-y-[115%] opacity-0' : 'translate-y-0 opacity-100'
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        <div
          ref={dockRef}
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className={`relative pointer-events-auto flex items-end gap-1.5 sm:gap-3 px-3 sm:px-5 pt-2 sm:pt-2.5 pb-1.5 sm:pb-2 rounded-[24px] sm:rounded-[28px] overflow-visible transition-shadow duration-500 ${pillClass}`}
        >
          {/* Clipped inner layer for liquid spotlight sheen + top specular rim highlight */}
          <div className="pointer-events-none absolute inset-0 rounded-[24px] sm:rounded-[28px] overflow-hidden">
            <div
              ref={sheenRef}
              className="absolute inset-0 opacity-0 transition-opacity duration-300"
            />
            <div
              ref={rimGlowRef}
              className="absolute top-0 inset-x-0 h-[2px] opacity-0 transition-opacity duration-300"
            />
          </div>

          {/* Pinned System Apps */}
          {pinnedSystem.map((item, idx) => {
          const state = getWindowState('system', item.id);
          const key = `sys-${item.id}`;
          const hovered = hoveredKey === key;
          return (
            <div
              key={item.id}
              ref={(el) => {
                slotRefs.current[idx] = el;
              }}
              onPointerEnter={() => setHoveredKey(key)}
              className="relative flex flex-col items-center z-10"
            >
              {/* Floating Spring Glass Preview Tooltip */}
              <div
                className={`pointer-events-none absolute -top-16 flex flex-col items-center transition-all duration-300 ${
                  hovered ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2.5 scale-90'
                }`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <div
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                    isDark ? 'vesper-pill-dark text-white' : 'vesper-pill-light text-slate-900'
                  }`}
                >
                  {state !== 'closed' && (
                    <span
                      style={{ backgroundColor: state === 'open' ? settings.accentHex : '#94a3b8' }}
                      className="w-1.5 h-1.5 rounded-full"
                    />
                  )}
                  <span>{item.label}</span>
                  {state === 'minimized' && <span className="text-[9.5px] opacity-55 font-normal">· hidden</span>}
                </div>
              </div>

              {/* Per-App Ambient Colored Bloom Halo */}
              <span
                ref={(el) => {
                  haloRefs.current[idx] = el;
                }}
                style={{ background: `radial-gradient(circle, ${item.glow} 0%, transparent 70%)` }}
                className="pointer-events-none absolute -bottom-1.5 w-14 h-7 rounded-full blur-md opacity-0 will-change-transform"
              />

              <button
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                aria-label={item.label}
                onClick={() => {
                  kickBounce(idx, key);
                  if (item.id === 'launchpad') onToggleLaunchpad();
                  else onOpenSystemApp(item.id);
                }}
                style={{ width: iconSize, height: iconSize }}
                className="relative flex items-center justify-center origin-bottom will-change-transform cursor-pointer focus:outline-none"
              >
                {rippleKey === key && (
                  <span
                    style={{ borderColor: settings.accentHex }}
                    className="pointer-events-none absolute -inset-1 rounded-[32%] border-2 anim-dock-ripple"
                  />
                )}
                <SystemAppIcon appId={item.id} size={iconSize} />
              </button>

              {/* Vesper Luminous Glow Bar Indicator */}
              <span
                style={{
                  backgroundColor:
                    state === 'open'
                      ? settings.accentHex
                      : state === 'minimized'
                      ? isDark
                        ? 'rgba(255,255,255,0.45)'
                        : 'rgba(15,23,42,0.38)'
                      : 'transparent',
                  boxShadow: state === 'open' ? `0 0 12px 1px ${settings.accentHex}` : 'none',
                }}
                className={`mt-1.5 h-[3.5px] rounded-full transition-all duration-300 ${
                  state === 'open'
                    ? hovered
                      ? 'w-6 opacity-100'
                      : 'w-4 opacity-100'
                    : state === 'minimized'
                    ? 'w-2 opacity-75'
                    : hovered
                    ? isDark
                      ? 'w-1.5 opacity-45 !bg-white/60'
                      : 'w-1.5 opacity-45 !bg-slate-900/50'
                    : 'w-0 opacity-0'
                }`}
              />
            </div>
          );
        })}

        {/* Vertical Soft Glass Divider */}
        {dockStoreApps.length > 0 && (
          <div
            className={`relative z-10 w-px h-8 mx-1 self-center rounded-full ${
              isDark
                ? 'bg-gradient-to-b from-transparent via-white/25 to-transparent'
                : 'bg-gradient-to-b from-transparent via-slate-900/20 to-transparent'
            }`}
          />
        )}

        {/* Installed Linux / Windows / Android Store Apps */}
        {dockStoreApps.map((app, i) => {
          const idx = pinnedSystem.length + i;
          const state = getWindowState('store', app.slug);
          const key = `app-${app.slug}`;
          const hovered = hoveredKey === key;
          const glow = `${app.gradient[1]}99`;
          const Shortcut = app.slug === 'chromium' ? 'a' : 'button';
          return (
            <div
              key={app.slug}
              ref={(el) => {
                slotRefs.current[idx] = el;
              }}
              onPointerEnter={() => setHoveredKey(key)}
              className="relative flex flex-col items-center z-10"
            >
              <div
                className={`pointer-events-none absolute -top-16 flex flex-col items-center transition-all duration-300 ${
                  hovered ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2.5 scale-90'
                }`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <div
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                    isDark ? 'vesper-pill-dark text-white' : 'vesper-pill-light text-slate-900'
                  }`}
                >
                  {state !== 'closed' && (
                    <span
                      style={{ backgroundColor: state === 'open' ? app.gradient[1] : '#94a3b8' }}
                      className="w-1.5 h-1.5 rounded-full"
                    />
                  )}
                  <span>{app.name}</span>
                  <span className="text-[9px] uppercase tracking-wider opacity-50 font-medium">
                    {app.layer === 'windows' ? 'Win' : app.layer === 'android' ? 'Play' : 'Linux'}
                  </span>
                </div>
              </div>

              <span
                ref={(el) => {
                  haloRefs.current[idx] = el;
                }}
                style={{ background: `radial-gradient(circle, ${glow} 0%, transparent 70%)` }}
                className="pointer-events-none absolute -bottom-1.5 w-14 h-7 rounded-full blur-md opacity-0 will-change-transform"
              />

              <Shortcut
                ref={(el: HTMLButtonElement | HTMLAnchorElement | null) => {
                  btnRefs.current[idx] = el;
                }}
                type={app.slug === 'chromium' ? undefined : 'button'}
                href={app.slug === 'chromium' ? 'https://www.google.com/chrome/' : undefined}
                target={app.slug === 'chromium' ? '_blank' : undefined}
                rel={app.slug === 'chromium' ? 'noopener noreferrer' : undefined}
                title={app.slug === 'chromium' ? 'Open Chrome website in a new tab' : app.name}
                aria-label={app.name}
                onClick={(event: React.MouseEvent) => {
                  if (app.slug === 'chromium') {
                    // Preserve native modified clicks / context-menu link behavior.
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                  }
                  kickBounce(idx, key);
                  onOpenStoreApp(app.slug);
                }}
                style={{ width: iconSize, height: iconSize }}
                className="relative flex items-center justify-center origin-bottom will-change-transform cursor-pointer focus:outline-none"
              >
                {rippleKey === key && (
                  <span
                    style={{ borderColor: app.gradient[1] }}
                    className="pointer-events-none absolute -inset-1 rounded-[32%] border-2 anim-dock-ripple"
                  />
                )}
                <StoreAppSquircle app={app} size={iconSize} showLayerDot />
              </Shortcut>

              <span
                style={{
                  backgroundColor:
                    state === 'open'
                      ? app.gradient[1]
                      : state === 'minimized'
                      ? 'rgba(255,255,255,0.45)'
                      : 'transparent',
                  boxShadow: state === 'open' ? `0 0 12px 1px ${app.gradient[1]}` : 'none',
                }}
                className={`mt-1.5 h-[3.5px] rounded-full transition-all duration-400 ${
                  state === 'open'
                    ? hovered
                      ? 'w-6 opacity-100'
                      : 'w-4 opacity-100'
                    : state === 'minimized'
                    ? 'w-2 opacity-75'
                    : hovered
                    ? isDark
                      ? 'w-1.5 opacity-45 !bg-white/60'
                      : 'w-1.5 opacity-45 !bg-slate-900/50'
                    : 'w-0 opacity-0'
                }`}
              />
            </div>
          );
        })}
        </div>
      </div>
    </>
  );
}
