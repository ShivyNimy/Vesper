import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import type { StoreApp } from '../../data/storeCatalog';
import { StoreAppSquircle, SystemAppIcon, type SystemAppId } from '../VesperLogo';

interface LaunchpadProps {
  open: boolean;
  isDark?: boolean;
  installedStoreApps: StoreApp[];
  onClose: () => void;
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>) => void;
  onOpenStoreApp: (slug: string) => void;
}

const SYSTEM_APPS: Array<{ id: Exclude<SystemAppId, 'launchpad'>; label: string }> = [
  { id: 'store', label: 'Vesper Store' },
  { id: 'finder', label: 'Files' },
  { id: 'terminal', label: 'Terminal' },
  { id: 'notes', label: 'Notes' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'activity', label: 'Activity' },
  { id: 'settings', label: 'Settings' },
];

export function Launchpad({
  open,
  isDark = true,
  installedStoreApps,
  onClose,
  onOpenSystemApp,
  onOpenStoreApp,
}: LaunchpadProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const sys = SYSTEM_APPS.filter((a) => !q || a.label.toLowerCase().includes(q));
  const extra = installedStoreApps.filter(
    (a) => !q || a.name.toLowerCase().includes(q) || a.layer.includes(q)
  );

  return (
    <div
      role="dialog"
      aria-label="Apps"
      aria-modal="true"
      onClick={onClose}
      className={`fixed inset-0 z-[940] backdrop-blur-3xl flex flex-col items-center justify-center p-4 sm:p-6 anim-fade-in ${
        isDark ? 'bg-[#04060d]/55' : 'bg-slate-200/45'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[82dvh] overflow-y-auto mac-scroll rounded-[32px] p-6 sm:p-8 anim-win-in ${
          isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'
        }`}
      >
        <div
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full border mb-7 max-w-sm mx-auto ${
            isDark
              ? 'bg-white/[0.08] border-white/12'
              : 'bg-white/80 border-slate-900/12'
          }`}
        >
          <Search className="w-4 h-4 opacity-55" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
            placeholder="Find an app..."
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-45"
          />
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-y-6 gap-x-4 justify-items-center max-h-[55vh] overflow-y-auto mac-scroll py-1">
          {sys.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                onOpenSystemApp(app.id);
                onClose();
              }}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className="transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-1"
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <SystemAppIcon appId={app.id} size={56} />
              </div>
              <span className="text-[11.5px] font-medium opacity-90 text-center">{app.label}</span>
            </button>
          ))}

          {extra.map((app) => {
            const Shortcut = app.slug === 'chromium' ? 'a' : 'button';
            return (
            <Shortcut
              key={app.slug}
              aria-label={app.name}
              type={app.slug === 'chromium' ? undefined : 'button'}
              href={app.slug === 'chromium' ? 'https://www.google.com/chrome/' : undefined}
              target={app.slug === 'chromium' ? '_blank' : undefined}
              rel={app.slug === 'chromium' ? 'noopener noreferrer' : undefined}
              onClick={(event: React.MouseEvent) => {
                if (app.slug === 'chromium') {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                }
                onOpenStoreApp(app.slug);
                onClose();
              }}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div
                className="transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-1"
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <StoreAppSquircle app={app} size={56} showLayerDot />
              </div>
              <span className="text-[11.5px] font-medium opacity-90 text-center leading-tight">
                {app.name}
              </span>
            </Shortcut>
          ); })}
        </div>
      </div>
    </div>
  );
}
