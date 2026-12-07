import React, { useState } from 'react';
import { Search } from 'lucide-react';
import type { StoreApp } from '../../data/storeCatalog';
import { StoreAppSquircle, SystemAppIcon, type SystemAppId } from '../VesperLogo';

interface LaunchpadProps {
  open: boolean;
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
  installedStoreApps,
  onClose,
  onOpenSystemApp,
  onOpenStoreApp,
}: LaunchpadProps) {
  const [query, setQuery] = useState('');
  if (!open) return null;

  const q = query.trim().toLowerCase();
  const sys = SYSTEM_APPS.filter((a) => !q || a.label.toLowerCase().includes(q));
  const extra = installedStoreApps.filter(
    (a) => !q || a.name.toLowerCase().includes(q) || a.layer.includes(q)
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[940] bg-[#04060d]/55 backdrop-blur-3xl flex flex-col items-center justify-center p-6 anim-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-[32px] vesper-glass-dark p-6 sm:p-8 text-white anim-win-in"
      >
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/[0.08] border border-white/12 mb-7 max-w-sm mx-auto">
          <Search className="w-4 h-4 text-white/55" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
            placeholder="Find an app..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-white/45"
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
              <span className="text-[11.5px] font-medium text-white/90 text-center">{app.label}</span>
            </button>
          ))}

          {extra.map((app) => (
            <button
              key={app.slug}
              type="button"
              onClick={() => {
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
              <span className="text-[11.5px] font-medium text-white/90 text-center leading-tight">
                {app.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
