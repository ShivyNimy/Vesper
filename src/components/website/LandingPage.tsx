import React, { useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { WALLPAPERS } from '../../data/wallpapers';

interface LandingPageProps {
  wallpaperId: string;
  accentHex: string;
  isDark: boolean;
  onSelectWallpaper: (id: string, theme: 'dark' | 'light') => void;
  onEnterDesktop: () => void;
  onOpenDownloads: () => void;
}

export function LandingPage({
  wallpaperId,
  accentHex,
  isDark,
  onSelectWallpaper,
  onEnterDesktop,
  onOpenDownloads,
}: LandingPageProps) {
  const [exiting, setExiting] = useState(false);

  const handleEnter = () => {
    setExiting(true);
    window.setTimeout(onEnterDesktop, 280);
  };

  const textMain = isDark ? 'text-white' : 'text-slate-900';
  const textSub = isDark ? 'text-white/68' : 'text-slate-700/80';
  const pillClass = isDark ? 'vesper-pill-dark text-white' : 'vesper-pill-light text-slate-900';

  return (
    <div
      className={`relative z-10 h-full w-full flex flex-col justify-between p-4 sm:p-8 select-none transition-all duration-300 ${
        exiting ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
      }`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
    >
      {/* Ultra-minimal top floating header (sparkle sign removed, enhanced luminous bar pill) */}
      <header className="flex items-center justify-between anim-island-in">
        <div
          className={`vesper-brand-pill inline-flex items-center gap-2.5 px-4 py-2 rounded-full ${pillClass}`}
        >
          <span
            className="h-3.5 w-[3px] rounded-full"
            style={{
              background: `linear-gradient(180deg, ${accentHex}, #e8a97c)`,
              boxShadow: `0 0 10px ${accentHex}aa`,
            }}
          />
          <span className="text-[13px] font-semibold tracking-[-0.015em]">Vesper</span>
          <span className="text-[10.5px] opacity-45 font-medium tabular-nums">1.0</span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/download"
            onClick={(e) => {
              e.preventDefault();
              onOpenDownloads();
            }}
            className={`vesper-brand-pill px-4 py-2 rounded-full text-[12px] font-medium opacity-85 hover:opacity-100 transition-all duration-300 hover:scale-[1.03] ${pillClass}`}
          >
            All Downloads
          </a>
          <a
            href="https://github.com/ShivyNimy/Vesper"
            target="_blank"
            rel="noreferrer"
            className={`vesper-brand-pill px-4 py-2 rounded-full text-[12px] font-medium opacity-80 hover:opacity-100 transition-all duration-300 hover:scale-[1.03] ${pillClass}`}
          >
            GitHub
          </a>
        </div>
      </header>

      {/* Clean serene hero floating over the wallpaper */}
      <main className="flex flex-col items-center text-center px-3 -mt-8 sm:-mt-12">
        <p
          className={`text-[10.5px] sm:text-xs font-medium tracking-[0.28em] uppercase mb-4 anim-fade-up ${textSub}`}
          style={{ animationDelay: '40ms' }}
        >
          Linux · Windows · Android
        </p>

        <h1
          className={`text-5xl sm:text-7xl md:text-[88px] font-semibold tracking-[-0.048em] leading-[0.96] anim-fade-up ${
            isDark
              ? 'drop-shadow-[0_14px_44px_rgba(0,0,0,0.42)]'
              : 'drop-shadow-[0_8px_24px_rgba(255,255,255,0.65)]'
          } ${textMain}`}
          style={{ animationDelay: '110ms' }}
        >
          Vesper OS
        </h1>

        <p
          className={`mt-4 text-sm sm:text-[17px] font-normal max-w-md leading-relaxed anim-fade-up ${textSub}`}
          style={{ animationDelay: '180ms' }}
        >
          Calm, fluid desktop. Every ecosystem inside Vesper Store.
        </p>

        <div
          className="mt-9 flex flex-wrap items-center justify-center gap-3 anim-fade-up"
          style={{ animationDelay: '250ms' }}
        >
          <button
            type="button"
            onClick={handleEnter}
            className={`vesper-brand-pill group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full text-[14px] font-semibold transition-all duration-300 hover:scale-[1.04] active:scale-[0.97] cursor-pointer ${
              isDark
                ? 'bg-white text-[#070912] shadow-[0_16px_48px_rgba(0,0,0,0.48)]'
                : 'bg-slate-900 text-white shadow-[0_16px_40px_rgba(15,23,42,0.22)]'
            }`}
            style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            Enter Desktop
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>

          <a
            href="/download"
            onClick={(e) => {
              e.preventDefault();
              onOpenDownloads();
            }}
            className={`vesper-brand-pill inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-[14px] font-medium transition-all duration-300 hover:scale-[1.04] active:scale-[0.97] cursor-pointer ${pillClass}`}
            style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <Download className="w-4 h-4 opacity-85" />
            Download OS
          </a>
        </div>
      </main>

      {/* Quiet bottom floating wallpaper switcher */}
      <footer className="flex items-center justify-center anim-dock-in">
        <div className={`inline-flex items-center gap-2 px-2.5 py-2 rounded-full ${pillClass}`}>
          {WALLPAPERS.map((wp) => {
            const active = wp.id === wallpaperId;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => onSelectWallpaper(wp.id, wp.suggestedTheme)}
                className={`group flex items-center gap-2 rounded-full transition-all duration-500 cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-white/16 pr-3 p-0.5'
                      : 'bg-slate-900/12 pr-3 p-0.5'
                    : 'p-0.5 opacity-65 hover:opacity-100'
                }`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <img
                  src={wp.url}
                  alt={wp.name}
                  className={`w-6 h-6 rounded-full object-cover transition-transform duration-300 ${
                    active ? 'ring-2 ring-white/80 scale-100' : 'group-hover:scale-110'
                  }`}
                />
                {active && <span className="text-[11px] font-medium whitespace-nowrap">{wp.name}</span>}
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
