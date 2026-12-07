import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, FileText, Folder, Search } from 'lucide-react';
import { STORE_CATALOG, type StoreApp } from '../../data/storeCatalog';
import { searchFs, type FsNode } from '../../data/virtualFs';
import { StoreAppSquircle, SystemAppIcon, type SystemAppId } from '../VesperLogo';

interface SpotlightProps {
  open: boolean;
  isDark: boolean;
  fs: FsNode;
  installedSlugs: string[];
  onClose: () => void;
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>, payload?: Record<string, string>) => void;
  onOpenStoreApp: (slug: string) => void;
  onOpenStoreDetail: (slug: string) => void;
}

const SYSTEM_ENTRIES: Array<{ id: Exclude<SystemAppId, 'launchpad'>; name: string; subtitle: string }> = [
  { id: 'store', name: 'Vesper Store', subtitle: 'Linux · Microsoft Store · Play Store' },
  { id: 'finder', name: 'Files', subtitle: 'Browse /home/vesper' },
  { id: 'terminal', name: 'Terminal', subtitle: 'zsh · vesper-pkg' },
  { id: 'settings', name: 'Settings', subtitle: 'Wallpaper, theme, Wine & Waydroid' },
  { id: 'notes', name: 'Notes', subtitle: 'Markdown & text editor' },
  { id: 'calculator', name: 'Calculator', subtitle: 'Quick math' },
  { id: 'activity', name: 'Activity', subtitle: 'CPU, memory & windows' },
];

function safeEvalMath(expr: string): string | null {
  const cleaned = expr.trim();
  if (!cleaned || !/^[0-9+\-*/().\s%^]+$/.test(cleaned) || !/[+\-*/%^]/.test(cleaned)) return null;
  try {
    const normalized = cleaned.replace(/\^/g, '**');
    const val = Function(`"use strict"; return (${normalized});`)();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Number.isInteger(val) ? val.toLocaleString() : val.toFixed(6).replace(/\.?0+$/, '');
    }
  } catch {
    return null;
  }
  return null;
}

export function Spotlight({
  open,
  isDark,
  fs,
  installedSlugs,
  onClose,
  onOpenSystemApp,
  onOpenStoreApp,
  onOpenStoreDetail,
}: SpotlightProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const mathResult = useMemo(() => safeEvalMath(query), [query]);

  const systemMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SYSTEM_ENTRIES.slice(0, 4);
    return SYSTEM_ENTRIES.filter((e) => e.name.toLowerCase().includes(q) || e.subtitle.toLowerCase().includes(q));
  }, [query]);

  const storeMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STORE_CATALOG.slice(0, 4);
    return STORE_CATALOG.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.tagline.toLowerCase().includes(q) ||
        a.layer.includes(q)
    ).slice(0, 5);
  }, [query]);

  const fileMatches = useMemo(() => {
    const q = query.trim();
    if (q.length < 2) return [];
    return searchFs(fs, q).slice(0, 4);
  }, [fs, query]);

  if (!open) return null;

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter') {
      if (systemMatches[0]) {
        onOpenSystemApp(systemMatches[0].id);
        onClose();
      } else if (storeMatches[0]) {
        const app = storeMatches[0];
        if (installedSlugs.includes(app.slug)) onOpenStoreApp(app.slug);
        else onOpenStoreDetail(app.slug);
        onClose();
      }
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[950] flex items-start justify-center pt-[14vh] px-4 bg-black/30 backdrop-blur-sm anim-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[540px] rounded-[24px] overflow-hidden anim-panel-in ${
          isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'
        }`}
      >
        <div
          className={`flex items-center gap-3 px-4 py-3.5 border-b ${
            isDark ? 'border-white/10' : 'border-slate-900/8'
          }`}
        >
          <Search className="w-4 h-4 opacity-50 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Search apps, Vesper Store, files, or math..."
            className="w-full bg-transparent text-[15px] outline-none placeholder:opacity-45"
          />
          <kbd
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              isDark ? 'bg-white/10 text-white/55' : 'bg-slate-200 text-slate-600'
            }`}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto mac-scroll p-2 space-y-2.5">
          {mathResult && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#7c8cff]/18 border border-[#7c8cff]/30 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm opacity-80">
                <Calculator className="w-4 h-4" />
                <span>{query} =</span>
              </div>
              <span className="text-lg font-semibold tabular-nums">{mathResult}</span>
            </div>
          )}

          {systemMatches.length > 0 && (
            <div>
              {systemMatches.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    onOpenSystemApp(entry.id);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-left transition cursor-pointer ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-slate-900/6'
                  }`}
                >
                  <SystemAppIcon appId={entry.id} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium leading-tight">{entry.name}</div>
                    <div className="text-[11px] opacity-50 truncate">{entry.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {storeMatches.length > 0 && (
            <div>
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest opacity-40">
                Vesper Store
              </div>
              {storeMatches.map((app: StoreApp) => {
                const installed = installedSlugs.includes(app.slug);
                return (
                  <button
                    key={app.slug}
                    type="button"
                    onClick={() => {
                      if (installed) onOpenStoreApp(app.slug);
                      else onOpenStoreDetail(app.slug);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-left transition cursor-pointer ${
                      isDark ? 'hover:bg-white/10' : 'hover:bg-slate-900/6'
                    }`}
                  >
                    <StoreAppSquircle app={app} size={28} showLayerDot />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium leading-tight">{app.name}</div>
                      <div className="text-[11px] opacity-50 truncate">{app.sourceLabel}</div>
                    </div>
                    <span className="text-[11px] font-semibold opacity-70">{installed ? 'Open' : 'Get'}</span>
                  </button>
                );
              })}
            </div>
          )}

          {fileMatches.length > 0 && (
            <div>
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest opacity-40">Files</div>
              {fileMatches.map(({ path, node }) => (
                <button
                  key={path}
                  type="button"
                  onClick={() => {
                    const folderPath = node.type === 'dir' ? path : path.slice(0, path.lastIndexOf('/')) || '/';
                    onOpenSystemApp('finder', { path: folderPath });
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-left transition cursor-pointer ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-slate-900/6'
                  }`}
                >
                  {node.type === 'dir' ? (
                    <Folder className="w-4 h-4 text-sky-400 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 opacity-65 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium truncate">{node.name}</div>
                    <div className="text-[10.5px] opacity-45 font-mono truncate">{path}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
