import React, { useEffect, useRef, useState } from 'react';
import type { OSWindow } from './types';

export type SnapZone = 'left' | 'right' | 'top' | null;

interface WindowFrameProps {
  win: OSWindow;
  isActive: boolean;
  isDark: boolean;
  accentHex: string;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onSnapWindow: (id: string, zone: Exclude<SnapZone, null>) => void;
  onSnapPreview: (zone: SnapZone) => void;
  onMoveResize: (id: string, rect: Partial<Pick<OSWindow, 'x' | 'y' | 'width' | 'height'>>) => void;
  children: React.ReactNode;
}

const TOP_SAFE = 58;
const BOTTOM_SAFE = 98;

/**
 * Signature Vesper Window Frame:
 *  • Direct 120fps DOM-level dragging via transform during pointermove (zero layout lag!)
 *  • Windows-style Aero/Glass edge snap (drag to left, right, or top edge → ghost preview → smooth spring snap!)
 *  • Right-side Vesper Jewel Capsule Controls (NOT Apple's left round traffic lights)
 */
export function WindowFrame({
  win,
  isActive,
  isDark,
  accentHex,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapWindow,
  onSnapPreview,
  onMoveResize,
  children,
}: WindowFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [isCompactViewport, setIsCompactViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (win.minimized && !win.minimizing) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select, textarea, a, [data-no-drag]')) return;
    if (e.button !== 0 || isCompactViewport) return;
    e.preventDefault();
    onFocus(win.id);
    document.body.classList.add('vesper-dragging');

    const startX = e.clientX;
    const startY = e.clientY;
    const restoredW = win.prevBounds?.width ?? Math.min(760, window.innerWidth - 28);
    const restoredH = win.prevBounds?.height ?? Math.min(500, window.innerHeight - 160);
    const activeW = win.maximized ? restoredW : win.width;
    const origX = win.maximized
      ? Math.max(14, Math.min(window.innerWidth - restoredW - 14, Math.round(e.clientX - restoredW / 2)))
      : win.x;
    const origY = win.maximized ? TOP_SAFE : win.y;
    let restoredFromMax = false;
    let lastDx = 0;
    let lastDy = 0;
    let activeSnap: SnapZone = null;
    let raf = 0;

    const applyTransform = () => {
      raf = 0;
      if (frameRef.current) {
        frameRef.current.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)`;
      }
    };

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      // Dragging out of a maximized window restores it right under the cursor & keeps dragging smoothly
      if (win.maximized && !restoredFromMax) {
        if (Math.hypot(dx, dy) <= 10) return;
        restoredFromMax = true;
        onMoveResize(win.id, { x: origX, y: origY, width: restoredW, height: restoredH });
      }

      const clampedY = Math.max(TOP_SAFE - origY, Math.min(window.innerHeight - 64 - origY, dy));
      const clampedX = Math.max(-activeW + 140 - origX, Math.min(window.innerWidth - 140 - origX, dx));
      lastDx = clampedX;
      lastDy = clampedY;

      if (!raf) raf = requestAnimationFrame(applyTransform);

      // Detect screen-edge snap zone
      let zone: SnapZone = null;
      if (ev.clientX <= 16) zone = 'left';
      else if (ev.clientX >= window.innerWidth - 16) zone = 'right';
      else if (ev.clientY <= TOP_SAFE - 8) zone = 'top';

      if (zone !== activeSnap) {
        activeSnap = zone;
        onSnapPreview(zone);
      }
    };

    const onUp = () => {
      if (raf) cancelAnimationFrame(raf);
      if (frameRef.current) frameRef.current.style.transform = '';
      document.body.classList.remove('vesper-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);

      onSnapPreview(null);
      if (activeSnap) {
        onSnapWindow(win.id, activeSnap);
      } else if ((!win.maximized || restoredFromMax) && (lastDx !== 0 || lastDy !== 0)) {
        onMoveResize(win.id, { x: Math.round(origX + lastDx), y: Math.round(origY + lastDy) });
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startResize = (dir: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (win.maximized || isCompactViewport) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus(win.id);
    document.body.classList.add('vesper-dragging');

    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: win.x, y: win.y, w: win.width, h: win.height };
    let pending: { x: number; y: number; width: number; height: number } | null = null;
    let raf = 0;

    const flush = () => {
      raf = 0;
      if (pending) {
        onMoveResize(win.id, pending);
        pending = null;
      }
    };

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let { x, y, w, h } = orig;

      if (dir.includes('e')) w = Math.max(win.minWidth, orig.w + dx);
      if (dir.includes('s')) h = Math.max(win.minHeight, orig.h + dy);
      if (dir.includes('w')) {
        const nextW = Math.max(win.minWidth, orig.w - dx);
        x = orig.x + (orig.w - nextW);
        w = nextW;
      }
      if (dir.includes('n')) {
        const nextH = Math.max(win.minHeight, orig.h - dy);
        const nextY = Math.max(TOP_SAFE, orig.y + (orig.h - nextH));
        h = orig.y + orig.h - nextY;
        y = nextY;
      }
      pending = { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
      if (!raf) raf = requestAnimationFrame(flush);
    };

    const onUp = () => {
      if (raf) cancelAnimationFrame(raf);
      if (pending) onMoveResize(win.id, pending);
      document.body.classList.remove('vesper-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const fillViewport = win.maximized || isCompactViewport;

  const boundsTransition = win.animatingBounds
    ? 'left 380ms cubic-bezier(0.16, 1, 0.3, 1), top 380ms cubic-bezier(0.16, 1, 0.3, 1), width 380ms cubic-bezier(0.16, 1, 0.3, 1), height 380ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 260ms ease, border-color 260ms ease'
    : 'box-shadow 260ms ease, border-color 260ms ease';

  const style: React.CSSProperties = fillViewport
    ? {
        left: isCompactViewport ? 6 : 12,
        top: TOP_SAFE - (isCompactViewport ? 4 : 0),
        width: isCompactViewport ? 'calc(100vw - 12px)' : 'calc(100vw - 24px)',
        height: `calc(100dvh - ${(isCompactViewport ? TOP_SAFE + 82 : TOP_SAFE + BOTTOM_SAFE)}px)`,
        zIndex: win.zIndex,
        transition: boundsTransition,
      }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
        transition: boundsTransition,
      };

  const animClass = win.closing
    ? 'anim-win-out'
    : win.minimizing
    ? 'anim-win-min'
    : 'anim-win-in';

  const shellClass = isDark
    ? isActive
      ? 'vesper-glass-dark text-white ring-1 ring-white/[0.1]'
      : 'bg-[#0c101b]/74 backdrop-blur-2xl border border-white/[0.08] shadow-[0_18px_50px_rgba(0,0,0,0.42)] text-white/80'
    : isActive
    ? 'vesper-glass-light text-slate-900'
    : 'bg-[#f4f7fc]/76 backdrop-blur-2xl border border-white/60 shadow-[0_14px_38px_rgba(15,23,42,0.12)] text-slate-700';

  return (
    <div
      ref={frameRef}
      style={style}
      onPointerDown={() => !isActive && onFocus(win.id)}
      className={`fixed flex flex-col rounded-[22px] overflow-hidden will-change-transform ${animClass} ${shellClass}`}
    >
      {/* Signature Vesper Title Bar */}
      <div
        onPointerDown={startDrag}
        onDoubleClick={() => onToggleMaximize(win.id)}
        className={`relative z-30 h-[44px] shrink-0 flex items-center justify-between px-4 select-none touch-none cursor-grab active:cursor-grabbing border-b ${
          isDark ? 'border-white/[0.07]' : 'border-slate-900/[0.06]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            style={
              isActive
                ? { backgroundColor: accentHex, boxShadow: `0 0 10px ${accentHex}` }
                : undefined
            }
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              isActive ? 'opacity-100 scale-100' : 'opacity-20 scale-75 bg-current'
            }`}
          />
          <span
            className={`text-[13px] font-semibold tracking-[-0.015em] truncate transition-opacity ${
              isActive ? 'opacity-95' : 'opacity-45'
            }`}
          >
            {win.title}
          </span>
        </div>

        {/* Unique Vesper Capsule Window Controls */}
        <div className="group/caps flex items-center gap-2 pl-4" data-no-drag>
          <button
            type="button"
            title="Minimize"
            aria-label={`Minimize ${win.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onMinimize(win.id);
            }}
            className="h-6 flex items-center px-0.5 cursor-pointer"
          >
            <span
              className={`block h-[7px] w-[14px] group-hover/caps:w-[20px] group-hover/caps:h-[8.5px] rounded-full transition-all duration-300 ${
                isDark
                  ? 'bg-white/22 hover:!bg-sky-400 hover:shadow-[0_0_12px_rgba(56,189,248,0.75)]'
                  : 'bg-slate-900/20 hover:!bg-sky-500'
              }`}
              style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </button>

          <div className="relative group/snap">
            <button
              type="button"
              title={win.maximized ? 'Restore (hover for Snap Layouts)' : 'Expand (hover for Snap Layouts)'}
              aria-label={`Expand ${win.title}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMaximize(win.id);
              }}
              className="h-6 flex items-center px-0.5 cursor-pointer"
            >
              <span
                className={`block h-[7px] w-[14px] group-hover/caps:w-[20px] group-hover/caps:h-[8.5px] rounded-full transition-all duration-300 ${
                  isDark
                    ? 'bg-white/22 hover:!bg-violet-400 hover:shadow-[0_0_12px_rgba(167,139,250,0.75)]'
                    : 'bg-slate-900/20 hover:!bg-violet-500'
                }`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </button>

            {/* Windows 11-style hover Snap Layouts flyout */}
            <div
              className={`hidden sm:flex opacity-0 pointer-events-none group-hover/snap:opacity-100 group-hover/snap:pointer-events-auto absolute right-0 top-6 pt-1.5 z-50 transition-all duration-200 translate-y-1 group-hover/snap:translate-y-0`}
            >
              <div
                className={`flex items-center gap-1.5 p-1.5 rounded-xl ${
                  isDark ? 'vesper-glass-dark' : 'vesper-glass-light'
                }`}
              >
                <button
                  type="button"
                  title="Snap Left Half"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSnapWindow(win.id, 'left');
                  }}
                  className="w-7 h-5 rounded-md border border-current/25 p-0.5 flex hover:border-sky-400 transition cursor-pointer"
                >
                  <span className="w-1/2 h-full rounded-[2px] bg-current opacity-65" />
                </button>
                <button
                  type="button"
                  title="Snap Right Half"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSnapWindow(win.id, 'right');
                  }}
                  className="w-7 h-5 rounded-md border border-current/25 p-0.5 flex justify-end hover:border-sky-400 transition cursor-pointer"
                >
                  <span className="w-1/2 h-full rounded-[2px] bg-current opacity-65" />
                </button>
                <button
                  type="button"
                  title="Maximize"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSnapWindow(win.id, 'top');
                  }}
                  className="w-7 h-5 rounded-md border border-current/25 p-0.5 flex hover:border-violet-400 transition cursor-pointer"
                >
                  <span className="w-full h-full rounded-[2px] bg-current opacity-65" />
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            title="Close"
            aria-label={`Close ${win.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onClose(win.id);
            }}
            className="h-6 flex items-center px-0.5 cursor-pointer"
          >
            <span
              className={`block h-[7px] w-[14px] group-hover/caps:w-[23px] group-hover/caps:h-[8.5px] rounded-full transition-all duration-300 ${
                isActive
                  ? 'bg-rose-400/80 hover:!bg-rose-400 hover:shadow-[0_0_14px_rgba(251,113,133,0.85)]'
                  : isDark
                  ? 'bg-white/22 hover:!bg-rose-400'
                  : 'bg-slate-900/20 hover:!bg-rose-500'
              }`}
              style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </button>
        </div>
      </div>

      {/* App Content */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">{children}</div>

      {/* 8-edge Resize Handles */}
      {!fillViewport && (
        <>
          <div onPointerDown={startResize('n')} className="absolute top-0 inset-x-3 h-1.5 cursor-ns-resize z-20" />
          <div onPointerDown={startResize('s')} className="absolute bottom-0 inset-x-3 h-2 cursor-ns-resize z-20" />
          <div onPointerDown={startResize('w')} className="absolute left-0 inset-y-3 w-2 cursor-ew-resize z-20" />
          <div onPointerDown={startResize('e')} className="absolute right-0 inset-y-3 w-2 cursor-ew-resize z-20" />
          <div onPointerDown={startResize('nw')} className="absolute top-0 left-0 w-3.5 h-3.5 cursor-nwse-resize z-30" />
          <div onPointerDown={startResize('ne')} className="absolute top-0 right-0 w-3.5 h-3.5 cursor-nesw-resize z-30" />
          <div onPointerDown={startResize('sw')} className="absolute bottom-0 left-0 w-3.5 h-3.5 cursor-nesw-resize z-30" />
          <div onPointerDown={startResize('se')} className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-nwse-resize z-30" />
        </>
      )}
    </div>
  );
}
