import React, { useId } from 'react';
import type { StoreApp } from '../data/storeCatalog';

/**
 * Architectural split-prism Vesper "V" mark (replaces any sparkle/star symbol).
 * Kept also exported as VesperStarGlyph for backwards-safe imports across components.
 */
export function VesperMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3.2 5.2H7.6L12.1 17.1L10.0 20.5L3.2 5.2Z" fill="currentColor" />
      <path d="M20.8 5.2H16.4L12.3 15.9L14.0 20.5L20.8 5.2Z" fill="currentColor" fillOpacity="0.62" />
      <rect x="9.1" y="3.8" width="5.8" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.9" />
    </svg>
  );
}

export const VesperStarGlyph = VesperMark;

export function VesperLogoBadge({ size = 36, className = '' }: { size?: number; className?: string }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 drop-shadow-[0_10px_26px_rgba(124,140,255,0.42)] ${className}`}
      aria-label="Vesper OS"
    >
      <defs>
        <linearGradient id={`vb-${uid}`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0E1326" />
          <stop offset="52%" stopColor="#35429E" />
          <stop offset="100%" stopColor="#E8A97C" />
        </linearGradient>
        <linearGradient id={`vbl-${uid}`} x1="16" y1="18" x2="33" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <linearGradient id={`vbr-${uid}`} x1="48" y1="18" x2="32" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE6CC" />
          <stop offset="100%" stopColor="#93A3FF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#vb-${uid})`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="white" strokeOpacity="0.34" strokeWidth="1.5" />
      <path d="M15.5 18.5H24.2L32.8 41.2L28.6 48.5L15.5 18.5Z" fill={`url(#vbl-${uid})`} />
      <path d="M48.5 18.5H39.8L31.4 40.6L34.9 48.5L48.5 18.5Z" fill={`url(#vbr-${uid})`} />
      <rect x="25.5" y="15.2" width="13" height="2.6" rx="1.3" fill="white" fillOpacity="0.88" />
    </svg>
  );
}

export type SystemAppId =
  | 'store'
  | 'finder'
  | 'terminal'
  | 'notes'
  | 'calculator'
  | 'activity'
  | 'settings'
  | 'launchpad';

export const SYSTEM_APP_META: Record<SystemAppId, { label: string; glow: string }> = {
  launchpad: { label: 'Apps', glow: 'rgba(165, 180, 252, 0.58)' },
  store: { label: 'Vesper Store', glow: 'rgba(59, 130, 246, 0.68)' },
  finder: { label: 'Files', glow: 'rgba(56, 189, 248, 0.62)' },
  terminal: { label: 'Terminal', glow: 'rgba(165, 180, 252, 0.54)' },
  notes: { label: 'Notes', glow: 'rgba(245, 158, 11, 0.62)' },
  calculator: { label: 'Calculator', glow: 'rgba(245, 176, 110, 0.56)' },
  activity: { label: 'Activity', glow: 'rgba(52, 211, 153, 0.62)' },
  settings: { label: 'Settings', glow: 'rgba(148, 163, 184, 0.52)' },
};

/** Original Vesper OS icon language — sculpted rounded-[29%] smoked-jewel geometry */
export function SystemAppIcon({ appId, size = 46 }: { appId: SystemAppId; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const common =
    'rounded-[29%] shrink-0 select-none overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.4)]';

  switch (appId) {
    case 'store':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vs-${uid}`} x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6378FF" />
              <stop offset="55%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#2DD4BF" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vs-${uid})`} />
          <rect width="64" height="32" fill="white" fillOpacity="0.09" />
          <path d="M16 19H24.5L32.7 41.2L28.7 47.5L16 19Z" fill="white" />
          <path d="M48 19H39.5L31.4 40.5L35 47.5L48 19Z" fill="#CCFBF1" fillOpacity="0.9" />
          <rect x="26" y="14.5" width="12" height="2.8" rx="1.4" fill="#FFE8CE" />
        </svg>
      );

    case 'finder':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vf-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E2942" />
              <stop offset="100%" stopColor="#0D1426" />
            </linearGradient>
            <linearGradient id={`vft-${uid}`} x1="12" y1="18" x2="52" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vf-${uid})`} />
          <path d="M13 20C13 17.2 15.2 15 18 15H27L31 19H46C48.8 19 51 21.2 51 24V27H13V20Z" fill="#38BDF8" fillOpacity="0.55" />
          <rect x="13" y="23" width="38" height="26" rx="7" fill={`url(#vft-${uid})`} />
          <rect x="23" y="34.5" width="18" height="2.8" rx="1.4" fill="#082F49" fillOpacity="0.45" />
        </svg>
      );

    case 'terminal':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vt-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E2538" />
              <stop offset="100%" stopColor="#080B12" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vt-${uid})`} />
          <rect x="10" y="10" width="44" height="44" rx="11" stroke="white" strokeOpacity="0.1" strokeWidth="1.2" fill="none" />
          <path d="M17 23L28.5 32L17 41" stroke="#A5B4FC" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <line x1="33" y1="41" x2="47" y2="41" stroke="#F5B06E" strokeWidth="4.2" strokeLinecap="round" />
        </svg>
      );

    case 'notes':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vn-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vn-${uid})`} />
          <rect x="14" y="14" width="36" height="36" rx="9" fill="#FFFBEB" fillOpacity="0.42" />
          <line x1="21" y1="24.5" x2="43" y2="24.5" stroke="#451A03" strokeOpacity="0.78" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="21" y1="32.5" x2="39" y2="32.5" stroke="#451A03" strokeOpacity="0.62" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="21" y1="40.5" x2="33" y2="40.5" stroke="#451A03" strokeOpacity="0.48" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'calculator':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vc-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2A2C40" />
              <stop offset="100%" stopColor="#10121B" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vc-${uid})`} />
          <line x1="16" y1="22" x2="26" y2="22" stroke="white" strokeWidth="3.1" strokeLinecap="round" />
          <line x1="21" y1="17" x2="21" y2="27" stroke="white" strokeWidth="3.1" strokeLinecap="round" />
          <line x1="38" y1="22" x2="48" y2="22" stroke="white" strokeOpacity="0.75" strokeWidth="3.1" strokeLinecap="round" />
          <path d="M17 38L25 46M25 38L17 46" stroke="white" strokeOpacity="0.75" strokeWidth="3.1" strokeLinecap="round" />
          <rect x="35" y="34" width="16" height="16" rx="5.5" fill="#E89C54" />
          <line x1="39.5" y1="40" x2="46.5" y2="40" stroke="#10121B" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="39.5" y1="44.5" x2="46.5" y2="44.5" stroke="#10121B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'activity':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`va-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F2C2D" />
              <stop offset="100%" stopColor="#061217" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#va-${uid})`} />
          <path
            d="M8 36H19L25 21L32 45L39 18L45 36H56"
            stroke="#34D399"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="39" cy="18" r="3" fill="#A7F3D0" />
        </svg>
      );

    case 'settings':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vg-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4F5A78" />
              <stop offset="100%" stopColor="#1D2234" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vg-${uid})`} />
          <rect x="13" y="20" width="38" height="7" rx="3.5" fill="white" fillOpacity="0.28" />
          <circle cx="25" cy="23.5" r="6.2" fill="white" />
          <rect x="13" y="37" width="38" height="7" rx="3.5" fill="white" fillOpacity="0.28" />
          <circle cx="40" cy="40.5" r="6.2" fill="#A5B4FC" />
        </svg>
      );

    case 'launchpad':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={common}>
          <defs>
            <linearGradient id={`vl-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2B3252" />
              <stop offset="100%" stopColor="#0E1222" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#vl-${uid})`} />
          {[
            [18, 18, '#A5B4FC'],
            [32, 18, '#7DD3FC'],
            [46, 18, '#F5B06E'],
            [18, 32, '#34D399'],
            [32, 32, '#FFFFFF'],
            [46, 32, '#C4B5FD'],
            [18, 46, '#FB7185'],
            [32, 46, '#60A5FA'],
            [46, 46, '#FDE68A'],
          ].map(([cx, cy, fill], i) => (
            <rect
              key={i}
              x={(cx as number) - 4.2}
              y={(cy as number) - 4.2}
              width="8.4"
              height="8.4"
              rx="2.8"
              fill={fill as string}
            />
          ))}
        </svg>
      );
  }
}

/** Crisp brand-inspired custom vector glyphs for flagship Store apps */
function BrandGlyph({ slug, category }: { slug: string; category: StoreApp['category'] }) {
  switch (slug) {
    case 'spotify':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <path d="M6.5 11.8C12.5 9.8 20.4 10.3 25.5 13.1" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M8.3 16.9C13.2 15.3 19.3 15.7 23.6 18" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M9.9 21.6C13.8 20.5 18.4 20.8 21.8 22.6" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'youtube':
    case 'yt-music':
    case 'prime-video':
    case 'hotstar':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          {slug === 'yt-music' ? (
            <>
              <circle cx="16" cy="16" r="10" stroke="white" strokeWidth="2" strokeOpacity="0.85" />
              <path d="M13.5 11.5L21 16L13.5 20.5V11.5Z" fill="white" />
            </>
          ) : (
            <>
              <rect x="4" y="8" width="24" height="16" rx="5" fill="white" fillOpacity="0.22" stroke="white" strokeWidth="1.6" />
              <path d="M13.2 12L21 16L13.2 20V12Z" fill="white" />
            </>
          )}
        </svg>
      );
    case 'netflix':
      return (
        <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none">
          <path d="M9 6H13.2L19.1 21.6V6H23V26H18.8L12.9 10.4V26H9V6Z" fill="white" />
        </svg>
      );
    case 'whatsapp':
    case 'whatsapp-win':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <path d="M16 5.5C10.2 5.5 5.5 10.1 5.5 15.8C5.5 17.8 6.1 19.7 7.1 21.3L5.6 26.5L11 25C12.5 25.8 14.2 26.2 16 26.2C21.8 26.2 26.5 21.6 26.5 15.8C26.5 10.1 21.8 5.5 16 5.5Z" stroke="white" strokeWidth="2.2" fill="white" fillOpacity="0.16" />
          <path d="M12.2 11.8C12 12.6 12.3 14.9 14.7 17.3C17.1 19.7 19.4 20 20.2 19.8L21.3 18.6C21.5 18.3 21.4 17.9 21 17.7L19.2 16.9C18.9 16.7 18.5 16.8 18.3 17.1L17.6 17.8C16.7 17.4 14.6 15.3 14.2 14.4L14.9 13.7C15.2 13.5 15.3 13.1 15.1 12.8L14.3 11C14.1 10.6 13.7 10.5 13.4 10.7L12.2 11.8Z" fill="white" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <path d="M25.5 7.5L5.5 15.3L12.5 17.7L22.2 11.2L14.8 19.1L14.6 24.5L18.4 20.8L22.8 23.9L25.5 7.5Z" fill="white" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 32 32" className="w-[64%] h-[64%]" fill="none">
          <path d="M22.8 9.2C21.2 8.4 19.5 7.9 17.7 7.6L17.1 8.9C16.4 8.8 15.6 8.8 14.9 8.9L14.3 7.6C12.5 7.9 10.8 8.4 9.2 9.2C6 14 5.1 18.6 5.5 23.2C7.6 24.7 9.6 25.6 11.6 26.2L12.9 24.1C13.9 24.4 14.9 24.5 16 24.5C17.1 24.5 18.1 24.4 19.1 24.1L20.4 26.2C22.4 25.6 24.4 24.7 26.5 23.2C27 17.9 25.6 13.3 22.8 9.2Z" fill="white" />
          <circle cx="12.3" cy="17.2" r="2" fill="#4F46E5" />
          <circle cx="19.7" cy="17.2" r="2" fill="#4F46E5" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <rect x="6" y="6" width="20" height="20" rx="6" stroke="white" strokeWidth="2.4" />
          <circle cx="16" cy="16" r="4.6" stroke="white" strokeWidth="2.4" />
          <circle cx="21.8" cy="10.2" r="1.4" fill="white" />
        </svg>
      );
    case 'x-twitter':
      return (
        <svg viewBox="0 0 32 32" className="w-[54%] h-[54%]" fill="none">
          <path d="M7 7H11.5L17.2 14.6L23.5 7H25.8L18.4 15.9L26 25.5H21.5L15.4 17.4L8.6 25.5H6.3L14.2 16L7 7Z" fill="white" />
        </svg>
      );
    case 'tiktok':
    case 'apple-music':
    case 'amazon-music':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <path d="M13 21.5V9.5L23.5 7.5V19.5" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="10.2" cy="22" r="3.2" fill="white" />
          <circle cx="20.7" cy="20" r="3.2" fill="white" />
        </svg>
      );
    case 'chromium':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <circle cx="16" cy="16" r="10.2" stroke="white" strokeWidth="2.3" />
          <circle cx="16" cy="16" r="4.2" fill="white" />
          <line x1="16" y1="11.8" x2="25.5" y2="11.8" stroke="white" strokeWidth="2.1" />
          <line x1="12.4" y1="18.1" x2="7.8" y2="9.9" stroke="white" strokeWidth="2.1" />
          <line x1="19.6" y1="18.1" x2="14.9" y2="26.1" stroke="white" strokeWidth="2.1" />
        </svg>
      );
    case 'firefox':
    case 'ms-edge':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <circle cx="16" cy="16" r="9.8" stroke="white" strokeWidth="2.4" />
          <path d="M9.5 18.5C11 11 19 8.5 24 13.5C20 12.5 15 15.5 16.5 21C13 21.5 10.5 20.5 9.5 18.5Z" fill="white" />
        </svg>
      );
    case 'brave':
    case 'bitwarden':
    case 'flatseal':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <path d="M16 5L25 8.8V16.2C25 21.8 21.1 25.5 16 27.5C10.9 25.5 7 21.8 7 16.2V8.8L16 5Z" stroke="white" strokeWidth="2.3" fill="white" fillOpacity="0.2" />
          <path d="M16 8.5V24" stroke="white" strokeWidth="1.8" strokeOpacity="0.8" />
        </svg>
      );
    case 'vscode':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <path d="M22.5 6L26 7.8V24.2L22.5 26L11.5 16L22.5 6Z" fill="white" />
          <path d="M6.2 12L9.2 10.3L22.5 21.8V25.5L6.2 12Z" fill="white" fillOpacity="0.82" />
          <path d="M6.2 20L9.2 21.7L22.5 10.2V6.5L6.2 20Z" fill="white" fillOpacity="0.82" />
        </svg>
      );
    case 'google-play-store':
    case 'aurora-store':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <path d="M8.5 6.8L24.5 16L8.5 25.2V6.8Z" fill="white" fillOpacity="0.92" />
          <path d="M8.5 6.8L19 17.5M8.5 25.2L19 14.5" stroke="#0f172a" strokeOpacity="0.28" strokeWidth="1.6" />
        </svg>
      );
    case 'f-droid':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <rect x="8" y="10" width="16" height="14" rx="3.5" fill="white" />
          <line x1="11" y1="6.5" x2="13" y2="10" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="21" y1="6.5" x2="19" y2="10" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="13" cy="14.5" r="1.4" fill="#0f766e" />
          <circle cx="19" cy="14.5" r="1.4" fill="#0f766e" />
        </svg>
      );
    case 'figma-linux':
      return (
        <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none">
          <rect x="9.5" y="5.5" width="6.5" height="6.5" rx="3.2" fill="white" />
          <rect x="16" y="5.5" width="6.5" height="6.5" rx="3.2" fill="white" fillOpacity="0.8" />
          <rect x="9.5" y="12.2" width="6.5" height="6.5" rx="3.2" fill="white" fillOpacity="0.88" />
          <circle cx="19.2" cy="15.5" r="3.2" fill="white" />
          <path d="M9.5 22.2C9.5 20.4 11 19 12.8 19H16V22.2C16 24 14.5 25.5 12.8 25.5C11 25.5 9.5 24 9.5 22.2Z" fill="white" fillOpacity="0.92" />
        </svg>
      );
    case 'blender':
    case 'minecraft':
    case 'virtualbox':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <path d="M16 5.5L25.5 11V21L16 26.5L6.5 21V11L16 5.5Z" stroke="white" strokeWidth="2.2" fill="white" fillOpacity="0.16" />
          <path d="M16 16V26.5M16 16L25.5 11M16 16L6.5 11" stroke="white" strokeWidth="1.9" />
        </svg>
      );
    case 'steam':
    case 'epic-heroic':
    case 'lutris':
    case 'xbox-cloud':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <path d="M8.5 12H23.5C25.5 12 27 13.7 26.7 15.8L25.7 21.8C25.4 23.4 23.6 24.1 22.3 23.1L19.5 20.8H12.5L9.7 23.1C8.4 24.1 6.6 23.4 6.3 21.8L5.3 15.8C5 13.7 6.5 12 8.5 12Z" fill="white" />
          <path d="M11 14.5V18.5M9 16.5H13" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="20.2" cy="15.7" r="1.1" fill="#0f172a" />
          <circle cx="22.4" cy="17.5" r="1.1" fill="#0f172a" />
        </svg>
      );
    case 'vlc':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <path d="M13.2 7H18.8L23 23H9L13.2 7Z" fill="white" />
          <path d="M11.6 13H20.4M10.2 18.2H21.8" stroke="#ea580c" strokeWidth="2.4" />
          <rect x="6.5" y="23" width="19" height="3" rx="1.5" fill="white" />
        </svg>
      );
    case 'slack':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <line x1="12.5" y1="6.5" x2="12.5" y2="25.5" stroke="white" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="19.5" y1="6.5" x2="19.5" y2="25.5" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.8" />
          <line x1="6.5" y1="12.5" x2="25.5" y2="12.5" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.9" />
          <line x1="6.5" y1="19.5" x2="25.5" y2="19.5" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.72" />
        </svg>
      );
    case 'zoom':
    case 'obs':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <rect x="5" y="10" width="15" height="12" rx="3.5" fill="white" />
          <path d="M21 14L27 10.5V21.5L21 18V14Z" fill="white" fillOpacity="0.86" />
        </svg>
      );
    case 'chatgpt':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <circle cx="16" cy="16" r="4.5" stroke="white" strokeWidth="2" />
          <circle cx="16" cy="9.5" r="3.8" stroke="white" strokeWidth="1.9" />
          <circle cx="16" cy="22.5" r="3.8" stroke="white" strokeWidth="1.9" />
          <circle cx="10.2" cy="13" r="3.8" stroke="white" strokeWidth="1.9" />
          <circle cx="21.8" cy="19" r="3.8" stroke="white" strokeWidth="1.9" />
        </svg>
      );
    case 'gemini':
      return (
        <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none">
          <polygon points="16,5 27,16 16,27 5,16" stroke="white" strokeWidth="2.3" fill="white" fillOpacity="0.22" />
          <polygon points="16,10 22,16 16,22 10,16" fill="white" />
        </svg>
      );
    case 'google-maps':
    case 'uber':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <path d="M16 5.5C11.4 5.5 7.8 9.1 7.8 13.7C7.8 19.6 16 26.8 16 26.8C16 26.8 24.2 19.6 24.2 13.7C24.2 9.1 20.6 5.5 16 5.5Z" fill="white" />
          <circle cx="16" cy="13.5" r="3.2" fill="#0f766e" />
        </svg>
      );
    case 'google-drive':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <path d="M12.5 7H19.5L26.5 19.5H19.5L12.5 7Z" fill="white" />
          <path d="M5.5 19.5L12.5 7L16 13.2L9 25H5.5L5.5 19.5Z" fill="white" fillOpacity="0.78" />
          <path d="M9 25L12.5 19.5H26.5L23 25H9Z" fill="white" fillOpacity="0.9" />
        </svg>
      );
    case 'docker':
      return (
        <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
          <rect x="8" y="13" width="3.8" height="3.4" rx="0.6" fill="white" />
          <rect x="12.6" y="13" width="3.8" height="3.4" rx="0.6" fill="white" />
          <rect x="17.2" y="13" width="3.8" height="3.4" rx="0.6" fill="white" />
          <rect x="12.6" y="8.8" width="3.8" height="3.4" rx="0.6" fill="white" />
          <rect x="17.2" y="8.8" width="3.8" height="3.4" rx="0.6" fill="white" />
          <path d="M5.5 18H24.5C24 22.8 19.6 25.2 14.2 25.2C9 25.2 5.8 22.4 5.5 18Z" fill="white" fillOpacity="0.92" />
        </svg>
      );
    case 'ms-excel':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <rect x="6" y="7" width="20" height="18" rx="3" stroke="white" strokeWidth="2" fill="white" fillOpacity="0.16" />
          <line x1="6" y1="13" x2="26" y2="13" stroke="white" strokeWidth="1.6" />
          <line x1="6" y1="19" x2="26" y2="19" stroke="white" strokeWidth="1.6" />
          <line x1="13" y1="7" x2="13" y2="25" stroke="white" strokeWidth="1.6" />
          <line x1="19.5" y1="7" x2="19.5" y2="25" stroke="white" strokeWidth="1.6" />
        </svg>
      );
    case 'ms-word':
    case 'google-docs':
    case 'libreoffice':
    case 'notion':
      return (
        <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none">
          <rect x="7.5" y="5.5" width="17" height="21" rx="3" stroke="white" strokeWidth="2.1" fill="white" fillOpacity="0.16" />
          <line x1="11" y1="11.5" x2="21" y2="11.5" stroke="white" strokeWidth="2.1" strokeLinecap="round" />
          <line x1="11" y1="16" x2="21" y2="16" stroke="white" strokeWidth="2.1" strokeLinecap="round" />
          <line x1="11" y1="20.5" x2="17" y2="20.5" stroke="white" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'ms-outlook':
    case 'thunderbird':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <rect x="5" y="8" width="22" height="16" rx="3.5" stroke="white" strokeWidth="2.1" fill="white" fillOpacity="0.18" />
          <path d="M6 10L16 17.5L26 10" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bottles':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <path d="M13 6H19V9.5L22.5 14V24.5C22.5 25.6 21.6 26.5 20.5 26.5H11.5C10.4 26.5 9.5 25.6 9.5 24.5V14L13 9.5V6Z" stroke="white" strokeWidth="2.1" fill="white" fillOpacity="0.22" />
          <line x1="10" y1="18" x2="22" y2="18" stroke="white" strokeWidth="2" />
        </svg>
      );
    case 'obsidian':
      return (
        <svg viewBox="0 0 32 32" className="w-[58%] h-[58%]" fill="none">
          <path d="M17.5 5.5L24.5 13.5L21 25.5L11.5 24L7.5 15.5L17.5 5.5Z" fill="white" fillOpacity="0.9" />
          <path d="M17.5 5.5L15 16L21 25.5" stroke="#4c1d95" strokeOpacity="0.45" strokeWidth="1.6" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <ellipse cx="16" cy="18.5" rx="9" ry="6.2" fill="white" />
          <path d="M16 12.3L18.2 7.5L22.5 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="23.5" cy="8.8" r="1.7" fill="white" />
          <circle cx="12.7" cy="17.8" r="1.4" fill="#ea580c" />
          <circle cx="19.3" cy="17.8" r="1.4" fill="#ea580c" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <path d="M16 6.5C12.2 6.5 10 9.2 10 13V16.5C8.5 17 7.5 18 7.5 18.8C7.5 19.6 9.5 20.2 9.8 21C9.5 22.5 7 23.2 7 23.8C9.8 24.4 12.2 25.5 16 25.5C19.8 25.5 22.2 24.4 25 23.8C25 23.2 22.5 22.5 22.2 21C22.5 20.2 24.5 19.6 24.5 18.8C24.5 18 23.5 17 22 16.5V13C22 9.2 19.8 6.5 16 6.5Z" fill="white" stroke="#1e293b" strokeWidth="1.1" />
        </svg>
      );
    case 'shazam':
      return (
        <svg viewBox="0 0 32 32" className="w-[60%] h-[60%]" fill="none">
          <path d="M19 10.5C16.5 8 12.5 8 10.5 10.5C8.5 13 9 16.2 12 17.5" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M13 21.5C15.5 24 19.5 24 21.5 21.5C23.5 19 23 15.8 20 14.5" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'powertoys':
    case 'everything-search':
    case 'qbittorrent':
    case 'fdm':
      return category === 'Utilities' && (slug === 'qbittorrent' || slug === 'fdm') ? (
        <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none">
          <path d="M16 7V21M16 21L10.5 15.5M16 21L21.5 15.5" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="8" y1="25" x2="24" y2="25" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 32 32" className="w-[56%] h-[56%]" fill="none">
          <path d="M18 5.5L8.5 17.5H15.5L14 26.5L23.5 14.5H16.5L18 5.5Z" fill="white" />
        </svg>
      );
    default:
      return null;
  }
}

export function StoreAppSquircle({
  app,
  size = 46,
  showLayerDot = false,
}: {
  app: StoreApp;
  size?: number;
  showLayerDot?: boolean;
}) {
  const layerDotColor =
    app.layer === 'linux' ? '#38bdf8' : app.layer === 'windows' ? '#818cf8' : '#34d399';
  const fontSize = Math.max(11, Math.round(size * 0.34));
  const vectorGlyph = BrandGlyph({ slug: app.slug, category: app.category });

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, ${app.gradient[0]}, ${app.gradient[1]})`,
      }}
      className="relative shrink-0 rounded-[29%] flex items-center justify-center font-bold text-white tracking-tight select-none shadow-[0_8px_22px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.44)]"
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-[29%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 48%, rgba(0,0,0,0.16) 100%)',
        }}
      />
      {vectorGlyph ? (
        <div className="relative z-10 w-full h-full flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]">
          {vectorGlyph}
        </div>
      ) : (
        <span style={{ fontSize }} className="relative z-10 drop-shadow-[0_1px_3px_rgba(0,0,0,0.38)]">
          {app.glyph}
        </span>
      )}
      {showLayerDot && (
        <span
          title={app.sourceLabel}
          style={{ backgroundColor: layerDotColor }}
          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#0c101c]"
        />
      )}
    </div>
  );
}
