import React, { useEffect, useState } from 'react';
import { STORE_CATALOG, STORE_CATEGORIES, type StoreApp } from '../../../data/storeCatalog';
import { StoreAppSquircle } from '../../VesperLogo';

interface VesperStoreAppProps {
  isDark: boolean;
  accentHex: string;
  installedSlugs: string[];
  initialSlug?: string;
  onInstallApp: (app: StoreApp) => void;
  onUninstallApp: (app: StoreApp) => void;
  onOpenStoreApp: (slug: string) => void;
  onNotifyProgress?: (title: string, detail?: string, accent?: string) => void;
}

export function VesperStoreApp({isDark, accentHex, installedSlugs, initialSlug, onOpenStoreApp}: VesperStoreAppProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [copied, setCopied] = useState('');
  useEffect(() => {
    setQuery(STORE_CATALOG.find(a => a.slug === initialSlug)?.name ?? '');
    setCategory('All');
  }, [initialSlug]);
  const apps = STORE_CATALOG.filter(a => (category === 'All' || a.category === category)
    && `${a.name} ${a.tagline} ${a.id}`.toLowerCase().includes(query.toLowerCase()));
  return <div className={`flex-1 min-h-0 overflow-auto p-5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
    <h2 className="text-xl font-semibold">Linux apps for Vesper</h2>
    <p className="text-sm opacity-70 mt-2">{STORE_CATALOG.length} optional apps with Linux Flatpak download pages. Open a page in Chromium or Chrome, download the .flatpakref, then use Install Downloaded App on the real OS.</p>
    <p className="text-xs opacity-60 mt-2">This web preview cannot install native software. Downloads are not a guarantee of compatibility: check your CPU, graphics and app requirements. YouTube and WhatsApp Web are websites, not native app downloads.</p>
    <input aria-label="Search Linux apps" placeholder={`Filter ${STORE_CATALOG.length} Linux apps…`} value={query} onChange={e => setQuery(e.target.value)} className="mt-4 w-full rounded-xl border border-current/20 bg-transparent px-3 py-2 outline-none" />
    <div className="flex flex-wrap gap-2 my-4">
      {STORE_CATEGORIES.filter(c => c === 'All' || STORE_CATALOG.some(a => a.category === c)).map(c => <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className="px-3 py-1 rounded-full text-xs border border-current/20" style={category === c ? {background: accentHex, color: '#fff'} : {}}>{c}</button>)}
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {apps.map(app => <article key={app.slug} className="rounded-2xl border border-current/15 p-4 flex flex-col gap-3">
        <div className="flex gap-3 items-center"><StoreAppSquircle app={app} size={42} /><div><h3 className="font-semibold">{app.name}</h3><p className="text-xs opacity-60">Linux · Flatpak · {app.category}</p></div></div>
        <p className="text-sm opacity-75 flex-1">{app.tagline}</p>
        <div className="flex flex-wrap gap-3 text-xs items-center">
          <a href={app.downloadUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 underline" aria-label={`Download ${app.name} for Linux`}>Linux download ↗</a>
          <button onClick={async () => {
            try { await navigator.clipboard.writeText(app.downloadUrl!); setCopied(app.slug); }
            catch { setCopied('failed:' + app.slug); }
          }}>{copied === app.slug ? 'Link copied' : 'Copy download link'}</button>
          {installedSlugs.includes(app.slug) && <button onClick={() => onOpenStoreApp(app.slug)} className="rounded-full border border-current/20 px-3 py-1">Open</button>}
        </div>
        <input aria-label={`${app.name} download address`} value={app.downloadUrl} readOnly onFocus={e => e.target.select()} className="w-full text-xs bg-transparent opacity-60 select-text" />
        {copied === 'failed:' + app.slug && <p className="text-xs">Select the address above and copy it manually.</p>}
      </article>)}
    </div>
    {!apps.length && <p role="status" className="py-8 text-center opacity-60">No Linux apps match. Try another search or category.</p>}
  </div>;
}
