import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileUp,
  Globe,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {
  STORE_CATALOG,
  STORE_CATEGORIES,
  type StoreApp,
  type StoreCategory,
  type StoreLayer,
} from '../../../data/storeCatalog';
import { StoreAppSquircle } from '../../VesperLogo';

type StoreTab = 'all' | 'popular' | 'linux' | 'windows' | 'android' | 'live' | 'installed';

interface LiveHit {
  id: string;
  name: string;
  summary: string;
  source: 'Flathub' | 'F-Droid' | 'WinGet';
  layer: StoreLayer;
  cmd: string;
  url: string;
}

interface InspectedFile {
  name: string;
  sizeLabel: string;
  ext: string;
  runtime: string;
  cmd: string;
  note: string;
}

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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inspectInstaller(file: File): InspectedFile {
  const name = file.name;
  const lower = name.toLowerCase();
  const ext = lower.includes('.') ? '.' + lower.split('.').pop() : 'unknown';
  let runtime = 'Unknown file format';
  let cmd = `vesper-pkg install "./${name}"`;
  let note = 'Supported formats: .apk, .xapk, .exe, .msi, .msix, .deb, .flatpak, .flatpakref, .AppImage.';

  if (lower.endsWith('.apk') || lower.endsWith('.xapk') || lower.endsWith('.apkm')) {
    runtime = 'Android · Waydroid Container';
    note = 'Runs in Waydroid LXC on installed Vesper OS. Strict Play Integrity apps may require certified hardware.';
  } else if (lower.endsWith('.exe') || lower.endsWith('.msi')) {
    runtime = 'Windows · Wine 9 / Bottles (DXVK)';
    note = 'Runs inside isolated Wine/Bottles prefix. Kernel-level anti-cheat games are not supported on Linux.';
  } else if (lower.endsWith('.msix') || lower.endsWith('.appx')) {
    runtime = 'Microsoft Store · MSIX/APPX';
    note = 'Win32-packaged MSIX can be extracted & tested in Bottles; pure UWP WinRT DRM apps require Windows.';
  } else if (lower.endsWith('.deb')) {
    runtime = 'Linux Native · Debian APT';
    note = 'Installs natively with full dependency resolution on Vesper OS 1.0 (Debian 12).';
  } else if (lower.endsWith('.flatpak') || lower.endsWith('.flatpakref')) {
    runtime = 'Linux Native · Flatpak Sandbox';
    note = 'Installs natively in a sandboxed Wayland runtime.';
  } else if (lower.endsWith('.appimage')) {
    runtime = 'Linux Native · FUSE AppImage';
    note = 'Copied to ~/.local/bin with +x executable permission (libfuse2 pre-included).';
  }

  return { name, sizeLabel: formatBytes(file.size), ext, runtime, cmd, note };
}

export function VesperStoreApp({
  isDark,
  accentHex,
  installedSlugs,
  initialSlug,
  onInstallApp,
  onUninstallApp,
  onOpenStoreApp,
  onNotifyProgress,
}: VesperStoreAppProps) {
  const [tab, setTab] = useState<StoreTab>('all');
  const [category, setCategory] = useState<StoreCategory>('All');
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug ?? null);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  // Live upstream search state (Flathub API v2, F-Droid API, WinGet API + Play/MS Store deep links)
  const [liveQuery, setLiveQuery] = useState('');
  const [liveSearched, setLiveSearched] = useState('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveHits, setLiveHits] = useState<LiveHit[]>([]);
  const [liveStatus, setLiveStatus] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [inspected, setInspected] = useState<InspectedFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSlug) setSelectedSlug(initialSlug);
  }, [initialSlug]);

  const counts = useMemo(
    () => ({
      all: STORE_CATALOG.length,
      popular: STORE_CATALOG.filter((a) => a.popular).length,
      linux: STORE_CATALOG.filter((a) => a.layer === 'linux').length,
      windows: STORE_CATALOG.filter((a) => a.layer === 'windows').length,
      android: STORE_CATALOG.filter((a) => a.layer === 'android').length,
      installed: installedSlugs.length,
    }),
    [installedSlugs.length]
  );

  const tabs: Array<{ id: StoreTab; label: string; count?: number | string; dot?: string }> = [
    { id: 'all', label: 'Verified', count: counts.all },
    { id: 'popular', label: 'Top Picks', count: counts.popular },
    { id: 'linux', label: 'Linux', count: counts.linux, dot: '#38bdf8' },
    { id: 'windows', label: 'Microsoft Store', count: counts.windows, dot: '#818cf8' },
    { id: 'android', label: 'Play Store', count: counts.android, dot: '#34d399' },
    { id: 'live', label: 'Live Stores', count: 'All', dot: '#f5b06e' },
    { id: 'installed', label: 'Installed', count: counts.installed },
  ];

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const runLiveSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;
    setLiveSearched(q);
    setLiveLoading(true);
    setLiveHits([]);
    setLiveStatus('Querying Flathub, F-Droid & WinGet public registries…');

    const collected: LiveHit[] = [];
    const failed: string[] = [];

    const tasks = [
      fetch('https://flathub.org/api/v2/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, hits_per_page: 8 }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => {
          for (const h of (data.hits ?? []).slice(0, 8)) {
            if (!h.app_id) continue;
            collected.push({
              id: h.app_id,
              name: h.name || h.app_id,
              summary: h.summary || 'Linux Flatpak application',
              source: 'Flathub',
              layer: 'linux',
              cmd: `vesper-pkg install flatpak:${h.app_id}`,
              url: `https://flathub.org/apps/${encodeURIComponent(h.app_id)}`,
            });
          }
        })
        .catch(() => failed.push('Flathub')),

      fetch(`https://search.f-droid.org/api/search_apps?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => {
          for (const a of (data.apps ?? []).slice(0, 8)) {
            const pkg = String(a.url || '')
              .replace(/\/+$/, '')
              .split('/')
              .pop();
            if (!pkg) continue;
            collected.push({
              id: pkg,
              name: a.name || pkg,
              summary: a.summary || 'Open-source Android APK',
              source: 'F-Droid',
              layer: 'android',
              cmd: `vesper-pkg install fdroid:${pkg}`,
              url: a.url || `https://f-droid.org/packages/${encodeURIComponent(pkg)}/`,
            });
          }
        })
        .catch(() => failed.push('F-Droid')),

      fetch(`https://api.winget.run/v2/packages?query=${encodeURIComponent(q)}&take=8`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => {
          for (const p of (data.Packages ?? []).slice(0, 8)) {
            if (!p.Id) continue;
            collected.push({
              id: p.Id,
              name: p.Latest?.Name || p.Id,
              summary: p.Latest?.Description || 'Windows WinGet package',
              source: 'WinGet',
              layer: 'windows',
              cmd: `vesper-pkg install winget:${p.Id}`,
              url: `https://winget.run/pkg/${p.Id.replace('.', '/')}`,
            });
          }
        })
        .catch(() => failed.push('WinGet')),
    ];

    await Promise.allSettled(tasks);
    setLiveHits(collected);
    setLiveLoading(false);

    if (collected.length > 0 && failed.length === 0) {
      setLiveStatus(`Returned ${collected.length} live upstream packages for “${q}”.`);
    } else if (collected.length > 0) {
      setLiveStatus(
        `Returned ${collected.length} live packages (${failed.join(', ')} blocked by CORS/network in browser; works natively via vesper-pkg on installed OS).`
      );
    } else {
      setLiveStatus(
        `Direct browser CORS calls to ${failed.join(', ')} were unavailable. Use the Google Play / Microsoft Store gateways below or run \`vesper-pkg search "${q}" --source=all\` on installed Vesper OS.`
      );
    }
  };

  const startInstall = (app: StoreApp) => {
    if (progressMap[app.slug] !== undefined) return;
    setProgressMap((prev) => ({ ...prev, [app.slug]: 12 }));
    onNotifyProgress?.(`Installing ${app.name}`, app.sourceLabel, accentHex);
    let pct = 12;
    const timer = window.setInterval(() => {
      pct += Math.floor(Math.random() * 26) + 20;
      if (pct >= 100) {
        window.clearInterval(timer);
        setProgressMap((prev) => {
          const copy = { ...prev };
          delete copy[app.slug];
          return copy;
        });
        onInstallApp(app);
      } else {
        setProgressMap((prev) => ({ ...prev, [app.slug]: pct }));
      }
    }, 130);
  };

  const selectedApp = useMemo(
    () => STORE_CATALOG.find((a) => a.slug === selectedSlug) ?? null,
    [selectedSlug]
  );

  const visibleApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STORE_CATALOG.filter((app) => {
      if (tab === 'popular' && !app.popular) return false;
      if (tab === 'linux' && app.layer !== 'linux') return false;
      if (tab === 'windows' && app.layer !== 'windows') return false;
      if (tab === 'android' && app.layer !== 'android') return false;
      if (tab === 'installed' && !installedSlugs.includes(app.slug)) return false;
      if (category !== 'All' && app.category !== category) return false;
      if (q) {
        return (
          app.name.toLowerCase().includes(q) ||
          app.developer.toLowerCase().includes(q) ||
          app.tagline.toLowerCase().includes(q) ||
          app.category.toLowerCase().includes(q) ||
          app.layer.includes(q) ||
          app.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tab, category, search, installedSlugs]);

  const cardClass = isDark
    ? 'bg-white/[0.045] hover:bg-white/[0.09] border-white/[0.08] hover:border-white/[0.18]'
    : 'bg-white/75 hover:bg-white border-slate-900/[0.07] hover:border-slate-900/[0.15] shadow-sm';

  const renderBtn = (app: StoreApp) => {
    const pct = progressMap[app.slug];
    const installed = installedSlugs.includes(app.slug);

    if (pct !== undefined) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tabular-nums ${
            isDark ? 'bg-white/12 text-white' : 'bg-slate-200 text-slate-900'
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
          {pct}%
        </span>
      );
    }

    if (installed) {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenStoreApp(app.slug);
          }}
          className={`px-3.5 py-1 rounded-full text-[11px] font-semibold transition-all duration-200 active:scale-95 cursor-pointer ${
            isDark
              ? 'bg-white/15 hover:bg-white/24 text-white'
              : 'bg-slate-900/10 hover:bg-slate-900/18 text-slate-900'
          }`}
        >
          Open
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          startInstall(app);
        }}
        style={{ backgroundColor: accentHex }}
        className="px-3.5 py-1 rounded-full text-[11px] font-semibold text-white hover:brightness-110 active:scale-95 transition-all duration-200 cursor-pointer"
      >
        Get
      </button>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Top Store Channel Bar + Search */}
      <div
        className={`shrink-0 px-5 pt-3 pb-2.5 border-b space-y-2.5 select-none ${
          isDark ? 'border-white/[0.07]' : 'border-slate-900/[0.06]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((t) => {
              const active = tab === t.id && !selectedSlug;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setSelectedSlug(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-all duration-300 cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-white text-slate-950 font-semibold shadow-sm'
                        : 'bg-slate-900 text-white font-semibold shadow-sm'
                      : isDark
                      ? 'text-white/65 hover:text-white hover:bg-white/[0.08]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.06]'
                  }`}
                  style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
                >
                  {t.dot && !active && (
                    <span style={{ backgroundColor: t.dot }} className="w-1.5 h-1.5 rounded-full" />
                  )}
                  <span>{t.label}</span>
                  {t.count !== undefined && (
                    <span className={`text-[10px] tabular-nums ${active ? 'opacity-65' : 'opacity-40'}`}>
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {tab !== 'live' && (
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs w-full sm:w-56 transition-colors ${
                isDark
                  ? 'bg-white/[0.05] border-white/[0.1] focus-within:border-white/30'
                  : 'bg-white/85 border-slate-900/[0.1] focus-within:border-slate-900/30'
              }`}
            >
              <Search className="w-3.5 h-3.5 opacity-50 shrink-0" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (selectedSlug) setSelectedSlug(null);
                }}
                placeholder={`Filter ${STORE_CATALOG.length} verified apps…`}
                className="w-full bg-transparent outline-none text-[12px] placeholder:opacity-45"
              />
            </div>
          )}
        </div>

        {/* Sleek horizontal category strip */}
        {!selectedSlug && tab !== 'live' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {STORE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={
                    active
                      ? { backgroundColor: `${accentHex}28`, color: isDark ? '#fff' : accentHex, borderColor: `${accentHex}55` }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-all duration-200 cursor-pointer ${
                    active
                      ? ''
                      : isDark
                      ? 'border-transparent text-white/50 hover:text-white/85 hover:bg-white/[0.06]'
                      : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-900/[0.05]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto mac-scroll p-5">
        {selectedApp ? (
          <div className="max-w-2xl mx-auto space-y-6 anim-panel-in">
            <button
              type="button"
              onClick={() => setSelectedSlug(null)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition cursor-pointer ${
                isDark ? 'bg-white/8 hover:bg-white/14' : 'bg-slate-900/6 hover:bg-slate-900/12'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <StoreAppSquircle app={selectedApp} size={82} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <LayerTag layer={selectedApp.layer} label={selectedApp.sourceLabel} isDark={isDark} />
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold ${
                      isDark ? 'bg-white/10 text-white/75' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {selectedApp.compat}
                  </span>
                </div>
                <h2 className="text-2xl font-semibold tracking-tight mt-1.5">{selectedApp.name}</h2>
                <p className="text-sm opacity-60 mt-0.5">
                  {selectedApp.developer} · {selectedApp.category} · v{selectedApp.version}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {renderBtn(selectedApp)}
                {installedSlugs.includes(selectedApp.slug) && (
                  <button
                    type="button"
                    onClick={() => onUninstallApp(selectedApp)}
                    title="Uninstall"
                    className="p-2 rounded-full hover:bg-rose-500/20 text-rose-400 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div
              className={`grid grid-cols-3 gap-3 rounded-2xl p-4 border text-center ${
                isDark ? 'bg-white/[0.04] border-white/[0.08]' : 'bg-white/75 border-slate-900/[0.07]'
              }`}
            >
              <div>
                <div className="text-[10px] opacity-45 uppercase tracking-wider">Rating</div>
                <div className="text-base font-semibold mt-0.5 flex items-center justify-center gap-1">
                  {selectedApp.rating.toFixed(1)}
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                </div>
                <div className="text-[10px] opacity-45">{selectedApp.reviews}</div>
              </div>
              <div>
                <div className="text-[10px] opacity-45 uppercase tracking-wider">Runtime</div>
                <div className="text-base font-semibold mt-0.5 capitalize">{selectedApp.backend}</div>
                <div className="text-[10px] opacity-45">{selectedApp.compat}</div>
              </div>
              <div>
                <div className="text-[10px] opacity-45 uppercase tracking-wider">Size</div>
                <div className="text-base font-semibold mt-0.5">{selectedApp.size}</div>
                <div className="text-[10px] opacity-45">Curated</div>
              </div>
            </div>

            <p className="text-[13.5px] leading-relaxed opacity-75">{selectedApp.compatNote}</p>

            <div className="flex flex-wrap gap-2">
              {selectedApp.features.map((f) => (
                <span
                  key={f}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border ${
                    isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-900/10'
                  }`}
                >
                  <Check className="w-3 h-3 opacity-60" /> {f}
                </span>
              ))}
            </div>

            <div
              className={`rounded-xl px-4 py-3 font-mono text-xs border flex items-center justify-between gap-2 ${
                isDark ? 'bg-black/35 border-white/10 text-white/75' : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <span className="truncate">$ vesper-pkg install {selectedApp.slug}</span>
              <button
                type="button"
                onClick={() => copyText(selectedApp.slug, `vesper-pkg install ${selectedApp.slug}`)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                title="Copy CLI command"
              >
                {copiedKey === selectedApp.slug ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 opacity-60" />
                )}
              </button>
            </div>
          </div>
        ) : tab === 'live' ? (
          <div className="max-w-3xl mx-auto space-y-5 anim-fade-in">
            {/* Live Ecosystem Access Overview */}
            <div
              className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${
                isDark ? 'bg-white/[0.04] border-white/[0.09]' : 'bg-white/80 border-slate-900/[0.08]'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Globe className="w-4 h-4" style={{ color: accentHex }} />
                <span>Live Upstream Store Bridge</span>
              </div>
              <p className="text-xs opacity-65 leading-relaxed">
                Instead of bundling millions of proprietary binaries, installed <strong>Vesper OS</strong> queries
                real upstream stores directly via <code className="font-mono">vesper-pkg 2.0</code>,{' '}
                <strong>Waydroid + Aurora Store / GApps</strong>, and <strong>Wine / Bottles</strong>.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {[
                  { name: 'Google Play', scale: '1.58M–3.95M', via: 'Aurora / Waydroid', dot: '#34d399' },
                  { name: 'Microsoft Store', scale: '~66,900+', via: 'WinGet / Bottles', dot: '#818cf8' },
                  { name: 'Debian APT', scale: '~64,000+', via: 'Native DEB', dot: '#38bdf8' },
                  { name: 'Flathub + F-Droid', scale: '~6,800+', via: 'Live Open APIs', dot: '#f5b06e' },
                ].map((s) => (
                  <div
                    key={s.name}
                    className={`rounded-xl p-2.5 border ${
                      isDark ? 'bg-black/25 border-white/[0.07]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span style={{ backgroundColor: s.dot }} className="w-1.5 h-1.5 rounded-full" />
                      {s.name}
                    </div>
                    <div className="text-[12px] font-bold mt-0.5 tabular-nums">{s.scale}</div>
                    <div className="text-[10px] opacity-55">{s.via}</div>
                  </div>
                ))}
              </div>

              {/* Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runLiveSearch(liveQuery);
                }}
                className="flex gap-2 pt-1"
              >
                <div
                  className={`flex-1 flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs ${
                    isDark ? 'bg-black/30 border-white/12' : 'bg-white border-slate-300'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 opacity-50 shrink-0" />
                  <input
                    value={liveQuery}
                    onChange={(e) => setLiveQuery(e.target.value)}
                    placeholder="Search ANY app name or package ID (e.g. signal, krita, com.whatsapp)…"
                    className="w-full bg-transparent outline-none text-xs placeholder:opacity-45"
                  />
                </div>
                <button
                  type="submit"
                  disabled={liveLoading || !liveQuery.trim()}
                  style={{ backgroundColor: accentHex }}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-white hover:brightness-110 disabled:opacity-45 cursor-pointer shrink-0"
                >
                  {liveLoading ? 'Searching…' : 'Search Live'}
                </button>
              </form>

              {liveStatus && <p className="text-[11px] opacity-60">{liveStatus}</p>}
            </div>

            {/* Direct Google Play & Microsoft Store Gateways for the typed query */}
            {liveSearched && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    key: 'play-gw',
                    title: `Search “${liveSearched}” on Google Play`,
                    sub: 'Opens inside Waydroid / Aurora Store on Vesper OS',
                    cmd: `vesper-pkg play "${liveSearched}"`,
                    href: `https://play.google.com/store/search?q=${encodeURIComponent(liveSearched)}&c=apps`,
                    layer: 'android' as StoreLayer,
                  },
                  {
                    key: 'ms-gw',
                    title: `Search “${liveSearched}” on Microsoft Store`,
                    sub: 'Use WinGet / official .exe inside Bottles / Wine',
                    cmd: `vesper-pkg msstore "${liveSearched}"`,
                    href: `https://apps.microsoft.com/search?query=${encodeURIComponent(liveSearched)}`,
                    layer: 'windows' as StoreLayer,
                  },
                ].map((gw) => (
                  <div
                    key={gw.key}
                    className={`rounded-2xl p-3.5 border space-y-2 ${
                      isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <LayerTag layer={gw.layer} isDark={isDark} />
                        <div className="text-xs font-semibold mt-1">{gw.title}</div>
                        <div className="text-[10.5px] opacity-55">{gw.sub}</div>
                      </div>
                      <a
                        href={gw.href}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-full hover:bg-white/10 opacity-70 hover:opacity-100"
                        title="Open store page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <div
                      className={`rounded-lg px-2.5 py-1.5 font-mono text-[10.5px] flex items-center justify-between gap-2 ${
                        isDark ? 'bg-black/40 text-white/75' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="truncate">$ {gw.cmd}</span>
                      <button
                        type="button"
                        onClick={() => copyText(gw.key, gw.cmd)}
                        className="cursor-pointer shrink-0"
                      >
                        {copiedKey === gw.key ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Real Live API Hits */}
            {liveHits.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {liveHits.map((h) => (
                  <div
                    key={`${h.source}-${h.id}`}
                    className={`rounded-2xl p-3.5 border space-y-2 ${cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <LayerTag layer={h.layer} label={`${h.source} Live`} isDark={isDark} />
                        <div className="text-[13px] font-semibold truncate mt-1">{h.name}</div>
                        <div className="text-[11px] opacity-55 line-clamp-2">{h.summary}</div>
                      </div>
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-full hover:bg-white/10 opacity-65 hover:opacity-100 shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <div
                      className={`rounded-lg px-2.5 py-1.5 font-mono text-[10px] flex items-center justify-between gap-2 ${
                        isDark ? 'bg-black/40 text-white/75' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="truncate">$ {h.cmd}</span>
                      <button
                        type="button"
                        onClick={() => copyText(h.id, h.cmd)}
                        className="cursor-pointer shrink-0"
                      >
                        {copiedKey === h.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Local Installer Sideload Inspector */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) setInspected(inspectInstaller(file));
              }}
              className={`rounded-2xl p-4 border border-dashed flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isDark ? 'bg-white/[0.02] border-white/15' : 'bg-slate-50 border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileUp className="w-5 h-5 opacity-65 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">Sideload Any Package File</div>
                  <div className="text-[11px] opacity-55">
                    Drop or select <span className="font-mono">.apk .xapk .exe .msi .msix .deb .AppImage .flatpak</span>
                  </div>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".apk,.xapk,.apkm,.exe,.msi,.msix,.appx,.deb,.appimage,.AppImage,.flatpak,.flatpakref"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setInspected(inspectInstaller(file));
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium cursor-pointer shrink-0 ${
                  isDark ? 'bg-white/12 hover:bg-white/20' : 'bg-slate-900/10 hover:bg-slate-900/18'
                }`}
              >
                Inspect File
              </button>
            </div>

            {inspected && (
              <div
                className={`rounded-2xl p-3.5 border text-xs space-y-1.5 anim-panel-in ${
                  isDark ? 'bg-black/35 border-white/12' : 'bg-white border-slate-200'
                }`}
              >
                <div className="font-semibold">
                  {inspected.name}{' '}
                  <span className="opacity-50 font-normal">
                    ({inspected.sizeLabel} · {inspected.runtime})
                  </span>
                </div>
                <div className="text-[11px] opacity-65">{inspected.note}</div>
                <div className="font-mono text-[10.5px] pt-1 flex items-center justify-between gap-2">
                  <span className="truncate">$ {inspected.cmd}</span>
                  <button
                    type="button"
                    onClick={() => copyText('file-cmd', inspected.cmd)}
                    className="cursor-pointer shrink-0"
                  >
                    {copiedKey === 'file-cmd' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 opacity-60" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <p className="text-[10.5px] opacity-45 leading-relaxed">
              Compatibility transparency: No OS outside stock Windows/Android can guarantee 100% of every store app.
              Windows kernel anti-cheat games, UWP WinRT DRM apps, and banking apps requiring certified Play Integrity
              may not run inside Wine or Waydroid. Setup bridges on installed Vesper OS with{' '}
              <code className="font-mono">sudo vesper-pkg setup-stores</code>.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 anim-fade-in">
            {visibleApps.map((app) => (
              <div
                key={app.slug}
                onClick={() => setSelectedSlug(app.slug)}
                className={`rounded-2xl p-3.5 border flex items-center gap-3.5 cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${cardClass}`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <StoreAppSquircle app={app} size={46} showLayerDot />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold truncate">{app.name}</div>
                  <div className="text-[11px] opacity-55 truncate mt-0.5">{app.tagline}</div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[10px]">
                    <LayerTag layer={app.layer} isDark={isDark} />
                    <span className="opacity-45">{app.size}</span>
                    <span className="opacity-45 flex items-center gap-0.5">
                      · {app.rating.toFixed(1)}
                      <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                    </span>
                  </div>
                </div>
                <div className="shrink-0">{renderBtn(app)}</div>
              </div>
            ))}

            {visibleApps.length === 0 && (
              <div className="col-span-full py-14 text-center space-y-3">
                <div className="text-sm opacity-50">
                  No verified entry matches “{search || category}”.
                </div>
                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const q = search.trim();
                      setLiveQuery(q);
                      setTab('live');
                      runLiveSearch(q);
                    }}
                    style={{ backgroundColor: accentHex }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" /> Search “{search.trim()}” across Live Stores
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LayerTag({ layer, label, isDark }: { layer: StoreLayer; label?: string; isDark: boolean }) {
  const cls =
    layer === 'linux'
      ? isDark
        ? 'bg-sky-500/16 text-sky-300'
        : 'bg-sky-500/12 text-sky-700'
      : layer === 'windows'
      ? isDark
        ? 'bg-indigo-500/18 text-indigo-300'
        : 'bg-indigo-500/12 text-indigo-700'
      : isDark
      ? 'bg-emerald-500/16 text-emerald-300'
      : 'bg-emerald-500/12 text-emerald-700';

  const text = label ?? (layer === 'linux' ? 'Linux' : layer === 'windows' ? 'MS Store' : 'Play Store');
  return <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold ${cls}`}>{text}</span>;
}
