import React, { useEffect, useRef } from 'react';
import { WALLPAPERS } from '../data/wallpapers';

interface WallpaperCanvasProps {
  wallpaperId: string;
  customWallpaperUrl?: string | null;
  brightness?: number;
  parallax?: boolean;
  dimmed?: boolean;
  blurred?: boolean;
  reduceMotion?: boolean;
}

/** Smooth crossfading multi-layer wallpaper engine supporting custom user images + GPU parallax */
export function WallpaperCanvas({
  wallpaperId,
  customWallpaperUrl,
  brightness = 100,
  parallax = false,
  dimmed = false,
  blurred = false,
  reduceMotion = false,
}: WallpaperCanvasProps) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!parallax || reduceMotion) {
      if (layerRef.current) {
        layerRef.current.style.transform = blurred
          ? 'translate3d(0px, 0px, 0px) scale(1.06)'
          : 'translate3d(0px, 0px, 0px) scale(1.01)';
      }
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetX = -nx * 20;
      targetY = -ny * 14;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      if (layerRef.current) {
        const s = blurred ? 1.14 : 1.045;
        layerRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0px) scale(${s})`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [parallax, blurred, reduceMotion]);

  const useCustom = wallpaperId === 'custom' && Boolean(customWallpaperUrl);

  return (
    <div
      data-desktop-bg
      className="fixed inset-0 z-0 overflow-hidden bg-[#04060c] pointer-events-none select-none"
      style={{
        filter: `brightness(${brightness / 100})`,
        transition: reduceMotion
          ? 'none'
          : 'filter 320ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        ref={layerRef}
        className="absolute inset-0 will-change-transform"
        style={{
          filter: blurred ? 'blur(20px)' : 'none',
          transform: blurred
            ? 'translate3d(0,0,0) scale(1.14)'
            : parallax
            ? 'translate3d(0,0,0) scale(1.045)'
            : 'translate3d(0,0,0) scale(1.01)',
          transition: reduceMotion
            ? 'none'
            : parallax
            ? 'filter 420ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 700ms cubic-bezier(0.16, 1, 0.3, 1), filter 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {WALLPAPERS.map((wp) => {
          const active = !useCustom && wp.id === wallpaperId;
          return (
            <img
              key={wp.id}
              src={wp.url}
              alt=""
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover will-change-[opacity,transform]"
              style={{
                opacity: active ? 1 : 0,
                transform: active ? 'scale(1)' : 'scale(1.03)',
                transition: reduceMotion
                  ? 'opacity 120ms linear'
                  : 'opacity 750ms cubic-bezier(0.22, 1, 0.36, 1), transform 950ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          );
        })}

        {customWallpaperUrl && (
          <img
            src={customWallpaperUrl}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover will-change-[opacity,transform]"
            style={{
              opacity: useCustom ? 1 : 0,
              transform: useCustom ? 'scale(1)' : 'scale(1.03)',
              transition: reduceMotion
                ? 'opacity 120ms linear'
                : 'opacity 750ms cubic-bezier(0.22, 1, 0.36, 1), transform 950ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        )}
      </div>

      {/* Gentle atmospheric vignette for effortless typography legibility */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: dimmed ? 1 : 0.45,
          background:
            'radial-gradient(ellipse at center, rgba(4,6,12,0.06) 0%, rgba(4,6,12,0.36) 100%), linear-gradient(180deg, rgba(4,6,12,0.3) 0%, transparent 26%, transparent 72%, rgba(4,6,12,0.44) 100%)',
        }}
      />
    </div>
  );
}
