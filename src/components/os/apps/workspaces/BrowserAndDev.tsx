import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  Folder,
  FolderPlus,
  Globe,
  HardDrive,
  Home,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  Server,
  Shield,
  Square,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { StoreApp } from '../../../../data/storeCatalog';
import { createDirectory, deleteNode, getNode, setFileContent, type FsNode } from '../../../../data/virtualFs';
import { StoreAppSquircle } from '../../../VesperLogo';

export interface WorkspaceCommonProps {
  app: StoreApp;
  isDark: boolean;
  runtimeBar: React.ReactNode;
}

/* ══════════════════════ 1. REAL MULTI-TAB BROWSER ══════════════════════ */
interface BrowserTab {
  id: number;
  title: string;
  url: string;
  history: string[];
  histIdx: number;
}

const SPEED_DIAL = [
  { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Linux', embed: true, color: '#64748b' },
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html?bbox=77.96%2C27.14%2C78.08%2C27.22&layer=mapnik', embed: true, color: '#22c55e' },
  { name: 'Photopea PSD', url: 'https://www.photopea.com', embed: true, color: '#0d9488' },
  { name: 'Excalidraw', url: 'https://excalidraw.com', embed: true, color: '#6366f1' },
  { name: 'Archive.org', url: 'https://archive.org', embed: true, color: '#d97706' },
  { name: 'JS Paint', url: 'https://jspaint.app', embed: true, color: '#0ea5e9' },
  { name: 'YouTube', url: 'https://www.youtube.com', embed: false, color: '#ef4444' },
  { name: 'GitHub Vesper', url: 'https://github.com/ShivyNimy/Vesper', embed: false, color: '#334155' },
  { name: 'Flathub', url: 'https://flathub.org', embed: false, color: '#3b82f6' },
  { name: 'Play Store', url: 'https://play.google.com/store/apps', embed: false, color: '#10b981' },
];

const HOME_URL = 'vesper://start';

export function BrowserWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    { id: 1, title: 'New Tab', url: HOME_URL, history: [HOME_URL], histIdx: 0 },
  ]);
  const [activeId, setActiveId] = useState(1);
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const [urlBar, setUrlBar] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [bookmarks, setBookmarks] = useState([
    { title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Linux' },
    { title: 'Photopea', url: 'https://www.photopea.com' },
    { title: 'Excalidraw', url: 'https://excalidraw.com' },
    { title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html?bbox=77.96%2C27.14%2C78.08%2C27.22&layer=mapnik' },
  ]);
  const [shieldsCount] = useState(() => 14 + Math.floor(Math.random() * 28));

  useEffect(() => {
    setUrlBar(active.url === HOME_URL ? '' : active.url);
  }, [active.id, active.url]);

  const navigate = (raw: string, openExternalIfKnownBlocked = false) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === HOME_URL) {
      updateTab(active.id, HOME_URL, 'New Tab');
      return;
    }
    const target = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes('.') && !trimmed.includes(' ')
      ? `https://${trimmed}`
      : `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(trimmed)}`;

    if (openExternalIfKnownBlocked) {
      window.open(target, '_blank', 'noopener,noreferrer');
      return;
    }
    let host = target.replace(/^https?:\/\//, '').split('/')[0];
    if (host.startsWith('www.')) host = host.slice(4);
    updateTab(active.id, target, host || 'Page');
  };

  const updateTab = (id: number, url: string, title: string) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextHist = [...t.history.slice(0, t.histIdx + 1), url];
        return { ...t, url, title, history: nextHist, histIdx: nextHist.length - 1 };
      })
    );
  };

  const goBack = () => {
    if (active.histIdx <= 0) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== active.id) return t;
        const ni = t.histIdx - 1;
        const u = t.history[ni];
        return { ...t, histIdx: ni, url: u, title: u === HOME_URL ? 'New Tab' : u.replace(/^https?:\/\//, '').split('/')[0] };
      })
    );
  };

  const goForward = () => {
    if (active.histIdx >= active.history.length - 1) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== active.id) return t;
        const ni = t.histIdx + 1;
        const u = t.history[ni];
        return { ...t, histIdx: ni, url: u, title: u === HOME_URL ? 'New Tab' : u.replace(/^https?:\/\//, '').split('/')[0] };
      })
    );
  };

  const closeTab = (id: number) => {
    if (tabs.length === 1) {
      updateTab(id, HOME_URL, 'New Tab');
      return;
    }
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    if (activeId === id) setActiveId(next[next.length - 1].id);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      {/* Tab strip */}
      <div className={`px-2 pt-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar ${isDark ? 'bg-[#090c14]' : 'bg-slate-200/80'}`}>
        {tabs.map((t) => {
          const isAct = t.id === active.id;
          return (
            <div
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`group flex items-center gap-2 px-3 py-1.5 rounded-t-xl text-[11px] max-w-[170px] cursor-pointer transition ${
                isAct
                  ? isDark
                    ? 'bg-[#131826] text-white font-medium'
                    : 'bg-white text-slate-900 font-medium shadow-sm'
                  : 'opacity-60 hover:opacity-90'
              }`}
            >
              <Globe className="w-3 h-3 shrink-0 opacity-65" />
              <span className="truncate">{t.title}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(t.id);
                }}
                className="opacity-50 hover:opacity-100 ml-auto cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => {
            const id = Date.now();
            setTabs((p) => [...p, { id, title: 'New Tab', url: HOME_URL, history: [HOME_URL], histIdx: 0 }]);
            setActiveId(id);
          }}
          className="w-6 h-6 rounded-full hover:bg-current/10 flex items-center justify-center shrink-0 cursor-pointer"
          title="New Tab"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Navigation bar */}
      <div className={`px-2.5 py-2 border-b flex items-center gap-1.5 ${isDark ? 'bg-[#131826] border-white/10' : 'bg-white border-slate-200'}`}>
        <button type="button" onClick={goBack} disabled={active.histIdx <= 0} className="p-1.5 rounded-full hover:bg-current/10 disabled:opacity-25 cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={goForward} disabled={active.histIdx >= active.history.length - 1} className="p-1.5 rounded-full hover:bg-current/10 disabled:opacity-25 cursor-pointer">
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => setReloadNonce((n) => n + 1)} className="p-1.5 rounded-full hover:bg-current/10 cursor-pointer">
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => navigate(HOME_URL)} className="p-1.5 rounded-full hover:bg-current/10 cursor-pointer">
          <Home className="w-3.5 h-3.5" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(urlBar);
          }}
          className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs ${
            isDark ? 'bg-black/35 border-white/12' : 'bg-slate-100 border-slate-300'
          }`}
        >
          <Search className="w-3.5 h-3.5 opacity-45 shrink-0" />
          <input
            value={urlBar}
            onChange={(e) => setUrlBar(e.target.value)}
            placeholder={`Search Wikipedia or enter any URL in ${app.name}…`}
            className="w-full bg-transparent outline-none text-xs"
          />
        </form>

        {app.slug === 'brave' && (
          <span title="Trackers blocked" className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full bg-orange-500/15 text-orange-400 text-[10px] font-semibold">
            <Shield className="w-3 h-3" /> {shieldsCount}
          </span>
        )}

        {active.url !== HOME_URL && (
          <>
            <button
              type="button"
              onClick={() => {
                if (!bookmarks.some((b) => b.url === active.url)) {
                  setBookmarks((p) => [...p, { title: active.title, url: active.url }]);
                }
              }}
              className="px-2 py-1 rounded-full text-[10.5px] bg-current/10 hover:bg-current/15 cursor-pointer hidden sm:inline"
              title="Bookmark this page"
            >
              ★
            </button>
            <a
              href={active.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500 text-white text-[10.5px] font-semibold shrink-0"
              title="Open in your main browser tab if site blocks embedding"
            >
              Pop Out <ExternalLink className="w-3 h-3" />
            </a>
          </>
        )}
      </div>

      {/* Bookmarks bar */}
      <div className={`px-3 py-1 border-b flex items-center gap-2 overflow-x-auto no-scrollbar text-[10.5px] ${isDark ? 'bg-[#0f1420] border-white/[0.06]' : 'bg-slate-50 border-slate-200'}`}>
        {bookmarks.map((b) => (
          <button
            key={b.url}
            type="button"
            onClick={() => navigate(b.url)}
            className="px-2 py-0.5 rounded-md hover:bg-current/10 whitespace-nowrap opacity-75 hover:opacity-100 cursor-pointer"
          >
            {b.title}
          </button>
        ))}
      </div>

      {/* Page viewport */}
      {active.url === HOME_URL ? (
        <div className="flex-1 min-h-0 overflow-y-auto mac-scroll flex flex-col items-center justify-center p-6 gap-6">
          <div className="flex flex-col items-center gap-2.5">
            <StoreAppSquircle app={app} size={64} />
            <h2 className="text-xl font-semibold tracking-tight">{app.name}</h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (urlBar.trim()) navigate(urlBar);
            }}
            className="w-full max-w-md flex items-center gap-2"
          >
            <div className={`flex-1 flex items-center gap-2.5 px-4 py-2.5 rounded-full border ${isDark ? 'bg-white/[0.06] border-white/14' : 'bg-white border-slate-300 shadow-sm'}`}>
              <Search className="w-4 h-4 opacity-50" />
              <input
                value={urlBar}
                onChange={(e) => setUrlBar(e.target.value)}
                placeholder="Search Wikipedia or go to URL…"
                className="w-full bg-transparent outline-none text-xs"
              />
            </div>
            <a
              href={`https://duckduckgo.com/?q=${encodeURIComponent(urlBar || 'Vesper OS Linux')}`}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2.5 rounded-full text-xs font-semibold bg-sky-500 text-white shrink-0"
            >
              Web ↗
            </a>
          </form>

          <div className="w-full max-w-xl grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {SPEED_DIAL.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => navigate(s.url, !s.embed)}
                className={`group flex flex-col items-center gap-1.5 p-3 rounded-2xl border transition hover:scale-[1.03] cursor-pointer ${
                  isDark ? 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08]' : 'bg-white hover:bg-slate-50 border-slate-200'
                }`}
              >
                <span
                  style={{ backgroundColor: s.color }}
                  className="w-9 h-9 rounded-xl text-white font-bold text-sm flex items-center justify-center shadow"
                >
                  {s.name[0]}
                </span>
                <span className="text-[11px] font-medium truncate w-full text-center flex items-center justify-center gap-0.5">
                  {s.name}
                  {!s.embed && <ArrowUpRight className="w-2.5 h-2.5 opacity-55" />}
                </span>
                <span className="text-[9px] opacity-40">{s.embed ? 'In-window' : 'New tab'}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col relative bg-white">
          <div className="px-3 py-1 bg-[#101420] text-white/75 text-[10px] flex items-center justify-between gap-2 border-b border-white/10">
            <span className="truncate">
              Viewing live page. Blank screen? Many sites block embedded frames (<code className="font-mono">X-Frame-Options</code>).
            </span>
            <a href={active.url} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline whitespace-nowrap font-semibold">
              Open directly ↗
            </a>
          </div>
          <iframe
            key={`${active.id}-${active.url}-${reloadNonce}`}
            src={active.url}
            title={active.title}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
            className="flex-1 w-full h-full border-0 bg-white"
          />
        </div>
      )}
    </div>
  );
}

/* ══════════════════════ 2. FULL CODE IDE (LIVE HTML + JS RUNNER) ══════════════════════ */
const DEFAULT_IDE_FILES: Record<string, string> = {
  'index.html': `<!doctype html>
<html>
<head>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui; background: linear-gradient(135deg,#0f172a,#312e81); color: #fff; }
    .card { padding: 28px 34px; border-radius: 20px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.2); text-align: center; backdrop-filter: blur(12px); }
    button { margin-top: 14px; padding: 8px 18px; border-radius: 999px; border: 0; background: #7c8cff; color: #050814; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Live Preview inside Vesper OS</h2>
    <p id="cnt">Clicks: 0</p>
    <button onclick="window.c=(window.c||0)+1;document.getElementById('cnt').textContent='Clicks: '+window.c">Click Me</button>
  </div>
</body>
</html>`,
  'main.js': `// Edit & press Run (runs real JS with console capture)
const apps = ['VS Code', 'Photoshop', 'Spotify', 'YouTube', 'Minecraft'];
console.log('Total sample apps:', apps.length);
const squares = [1, 2, 3, 4, 5].map((n) => n * n);
console.log('Squares:', squares.join(', '));
return 'Finished cleanly at ' + new Date().toLocaleTimeString();`,
  'data.json': `{
  "os": "Vesper OS 1.0 Twilight",
  "kernel": "Linux 6.1 LTS + VesperKernel 0.1-alpha",
  "storeApps": 102,
  "layers": ["Flatpak/APT", "Wine 9", "Waydroid"]
}`,
  'README.md': `# Vesper Dev Workspace\n\n- Edit **index.html** and toggle **Preview** for live web rendering.\n- Edit **main.js** and press **Run** for instant JS execution.\n- Create new files or open local files from your PC!`,
};

export function CodeIdeWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const storageKey = `vesper_ide_${app.slug}`;
  const [files, setFiles] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return DEFAULT_IDE_FILES;
  });
  const [activeFile, setActiveFile] = useState(() => Object.keys(files)[0] || 'main.js');
  const [output, setOutput] = useState('Ready. Select main.js → Run, or index.html → Preview.');
  const [showPreview, setShowPreview] = useState(false);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [findTerm, setFindTerm] = useState('');
  const [vimMode, setVimMode] = useState<'NORMAL' | 'INSERT'>('INSERT');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(files));
    } catch {
      /* ignore */
    }
  }, [storageKey, files]);

  const code = files[activeFile] ?? '';
  const lineCount = code.split('\n').length;
  const matchCount = useMemo(() => {
    if (!findTerm.trim()) return 0;
    const escaped = findTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (code.match(new RegExp(escaped, 'gi')) || []).length;
  }, [code, findTerm]);

  const runCurrent = () => {
    if (activeFile.endsWith('.html') || activeFile.endsWith('.htm')) {
      setShowPreview(true);
      setOutput(`✓ Rendering live preview of ${activeFile}`);
      return;
    }
    if (activeFile.endsWith('.json')) {
      try {
        const pretty = JSON.stringify(JSON.parse(code), null, 2);
        setFiles((p) => ({ ...p, [activeFile]: pretty }));
        setOutput(`✓ Valid JSON — formatted ${activeFile}`);
      } catch (e) {
        setOutput(`✗ JSON Error: ${e instanceof Error ? e.message : String(e)}`);
      }
      return;
    }
    if (activeFile.endsWith('.js') || activeFile.endsWith('.mjs')) {
      try {
        const logs: string[] = [];
        const fmt = (a: unknown) => (typeof a === 'object' ? JSON.stringify(a) : String(a));
        const mockConsole = {
          log: (...a: unknown[]) => logs.push(a.map(fmt).join(' ')),
          warn: (...a: unknown[]) => logs.push('⚠ ' + a.map(fmt).join(' ')),
          error: (...a: unknown[]) => logs.push('✖ ' + a.map(fmt).join(' ')),
        };
        const ret = new Function('console', code)(mockConsole);
        if (ret !== undefined) logs.push('→ ' + fmt(ret));
        setOutput(logs.join('\n') || '✓ Executed with no output');
      } catch (e) {
        setOutput(`✖ RuntimeError: ${e instanceof Error ? e.message : String(e)}`);
      }
      return;
    }
    setOutput(`✓ Saved ${activeFile} (${code.length} bytes, ${lineCount} lines)`);
  };

  const downloadFile = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = activeFile;
    a.click();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0c0f1a] text-slate-100">
      {runtimeBar}
      {/* IDE Toolbar */}
      <div className="px-3 py-1.5 border-b border-white/10 bg-[#090b13] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                setFiles((p) => ({ ...p, [f.name]: String(reader.result ?? '') }));
                setActiveFile(f.name);
              };
              reader.readAsText(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 cursor-pointer"
          >
            <Upload className="w-3 h-3" /> Open
          </button>
          <button
            type="button"
            onClick={downloadFile}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 cursor-pointer"
          >
            <Download className="w-3 h-3" /> Save
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/40 border border-white/10">
            <Search className="w-3 h-3 opacity-50" />
            <input
              value={findTerm}
              onChange={(e) => setFindTerm(e.target.value)}
              placeholder="Find…"
              className="w-24 bg-transparent outline-none text-[11px]"
            />
            {findTerm && <span className="text-[9.5px] text-sky-400">{matchCount}</span>}
          </div>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer ${
              showPreview ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/10 hover:bg-white/18'
            }`}
          >
            <Eye className="w-3 h-3" /> Preview
          </button>
          <button
            type="button"
            onClick={runCurrent}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-bold hover:brightness-110 cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" /> Run
          </button>
        </div>
      </div>

      {/* Main split */}
      <div className="flex-1 min-h-0 flex">
        {/* File Explorer */}
        <aside className="hidden sm:flex flex-col w-44 border-r border-white/10 bg-[#080a12] p-2 gap-1 shrink-0 overflow-y-auto">
          <div className="text-[9.5px] uppercase tracking-wider text-slate-500 font-semibold px-2 py-1">
            Explorer
          </div>
          {adding && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = newName.trim();
                if (clean && !files[clean]) {
                  setFiles((p) => ({ ...p, [clean]: `// ${clean}\n` }));
                  setActiveFile(clean);
                }
                setNewName('');
                setAdding(false);
              }}
              className="px-1 pb-1"
            >
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={() => setAdding(false)}
                placeholder="script.js"
                className="w-full px-2 py-1 rounded bg-white/10 text-xs font-mono outline-none border border-sky-400"
              />
            </form>
          )}
          {Object.keys(files).map((name) => (
            <div
              key={name}
              onClick={() => setActiveFile(name)}
              className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg text-[11.5px] font-mono cursor-pointer ${
                name === activeFile ? 'bg-white/14 text-sky-300 font-semibold' : 'text-slate-400 hover:bg-white/[0.06]'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <span className="truncate">{name}</span>
              </span>
              {Object.keys(files).length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const copy = { ...files };
                    delete copy[name];
                    setFiles(copy);
                    if (activeFile === name) setActiveFile(Object.keys(copy)[0]);
                  }}
                  className="opacity-0 group-hover:opacity-70 hover:!opacity-100 hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </aside>

        {/* Editor + Optional Live HTML Preview */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile file picker tabs */}
          <div className="sm:hidden flex gap-1 px-2 py-1 border-b border-white/10 overflow-x-auto no-scrollbar bg-[#080a12]">
            {Object.keys(files).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setActiveFile(name)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono shrink-0 ${name === activeFile ? 'bg-white/15 text-sky-300' : 'opacity-60'}`}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 flex">
            {/* Line gutter + textarea */}
            <div className="flex-1 min-w-0 flex overflow-hidden">
              <div className="w-10 py-3 pr-2 text-right font-mono text-[11px] leading-6 text-slate-600 select-none bg-[#0a0d17] border-r border-white/[0.05] overflow-hidden shrink-0">
                {Array.from({ length: Math.min(lineCount, 200) }, (_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                readOnly={app.slug === 'neovim' && vimMode === 'NORMAL'}
                onKeyDown={(e) => {
                  if (app.slug === 'neovim') {
                    if (e.key === 'Escape') {
                      setVimMode('NORMAL');
                      return;
                    }
                    if (vimMode === 'NORMAL' && (e.key === 'i' || e.key === 'a')) {
                      e.preventDefault();
                      setVimMode('INSERT');
                      return;
                    }
                  }
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const s = el.selectionStart;
                    const next = code.slice(0, s) + '  ' + code.slice(el.selectionEnd);
                    setFiles((p) => ({ ...p, [activeFile]: next }));
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = s + 2;
                    });
                  }
                }}
                onChange={(e) => setFiles((p) => ({ ...p, [activeFile]: e.target.value }))}
                spellCheck={false}
                className="flex-1 bg-transparent p-3 font-mono text-[12px] leading-6 outline-none resize-none text-indigo-100 mac-scroll"
              />
            </div>

            {showPreview && (
              <div className="w-1/2 border-l border-white/12 bg-white flex flex-col">
                <div className="px-2.5 py-1 bg-[#0a0d17] text-[10px] text-slate-400 flex items-center justify-between border-b border-white/10">
                  <span>Live Preview ({files['index.html'] && !activeFile.endsWith('.html') ? 'index.html' : activeFile})</span>
                  <button type="button" onClick={() => setShowPreview(false)} className="hover:text-white cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <iframe
                  title="Live HTML preview"
                  sandbox="allow-scripts"
                  srcDoc={activeFile.endsWith('.html') ? code : files['index.html'] ?? `<pre>${code}</pre>`}
                  className="flex-1 w-full border-0"
                />
              </div>
            )}
          </div>

          {/* Integrated Console */}
          <div className="h-28 border-t border-white/10 bg-[#070910] p-2.5 font-mono text-[11px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>CONSOLE · {activeFile} ({lineCount} lines)</span>
              {app.slug === 'neovim' && (
                <button
                  type="button"
                  onClick={() => setVimMode((m) => (m === 'NORMAL' ? 'INSERT' : 'NORMAL'))}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${vimMode === 'INSERT' ? 'bg-emerald-500 text-slate-950' : 'bg-sky-500 text-slate-950'}`}
                >
                  -- {vimMode} --
                </button>
              )}
            </div>
            <pre className="flex-1 overflow-auto mac-scroll text-emerald-300 whitespace-pre-wrap">{output}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 3. POSTMAN HTTP API CLIENT ══════════════════════ */
const PRESET_REQS = [
  { name: 'Vesper Repo Info', method: 'GET' as const, url: 'https://api.github.com/repos/ShivyNimy/Vesper' },
  { name: 'GitHub Zen', method: 'GET' as const, url: 'https://api.github.com/zen' },
  { name: 'NPM React Pkg', method: 'GET' as const, url: 'https://registry.npmjs.org/react/latest' },
  { name: 'JSONPlaceholder', method: 'GET' as const, url: 'https://jsonplaceholder.typicode.com/todos/1' },
];

export function ApiClientWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [url, setUrl] = useState(PRESET_REQS[0].url);
  const [headers, setHeaders] = useState('{\n  "Accept": "application/json"\n}');
  const [body, setBody] = useState('{\n  "title": "Vesper OS",\n  "completed": true\n}');
  const [reqTab, setReqTab] = useState<'body' | 'headers'>('body');
  const [resp, setResp] = useState<{ status: string; ms: number; size: string; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const send = async () => {
    setLoading(true);
    try {
      let parsedHeaders: Record<string, string> = {};
      try {
        parsedHeaders = JSON.parse(headers);
      } catch {
        /* ignore invalid header json */
      }
      const t0 = performance.now();
      const r = await fetch(url, {
        method,
        headers: method !== 'GET' ? { 'Content-Type': 'application/json', ...parsedHeaders } : parsedHeaders,
        body: method !== 'GET' && method !== 'DELETE' ? body : undefined,
      });
      const raw = await r.text();
      const ms = Math.round(performance.now() - t0);
      let pretty = raw;
      try {
        pretty = JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        /* plain text */
      }
      setResp({
        status: `${r.status} ${r.statusText}`,
        ms,
        size: `${(raw.length / 1024).toFixed(1)} KB`,
        text: pretty.slice(0, 12000),
      });
    } catch (e) {
      setResp({
        status: 'NETWORK / CORS ERROR',
        ms: 0,
        size: '0 KB',
        text: `${e instanceof Error ? e.message : String(e)}\n\nTip: Browser security requires the target API to return CORS headers. GitHub API & JSONPlaceholder allow live calls.`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
        <aside className={`hidden sm:block w-48 border-r p-2.5 space-y-1.5 overflow-y-auto ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
          <div className="text-[10px] font-semibold uppercase tracking-wider opacity-50 px-2">Collections</div>
          {PRESET_REQS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setMethod(p.method);
                setUrl(p.url);
              }}
              className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-current/10 text-[11px] cursor-pointer"
            >
              <span className="font-mono font-bold text-emerald-400 mr-1.5">{p.method}</span>
              <span className="truncate">{p.name}</span>
            </button>
          ))}
        </aside>
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="p-3 border-b border-current/10 flex gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as typeof method)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold border outline-none ${isDark ? 'bg-black/40 border-white/15' : 'bg-white border-slate-300'}`}
            >
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>DELETE</option>
            </select>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={`flex-1 px-3 py-1.5 rounded-xl text-xs font-mono border outline-none ${isDark ? 'bg-black/40 border-white/15' : 'bg-white border-slate-300'}`}
            />
            <button
              type="button"
              onClick={send}
              disabled={loading}
              className="px-4 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-bold cursor-pointer"
            >
              {loading ? 'Sending…' : 'Send'}
            </button>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 border-b border-current/10 text-[11px]">
            {(['headers', 'body'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setReqTab(t)}
                className={`px-2.5 py-0.5 rounded-full capitalize cursor-pointer ${reqTab === t ? 'bg-orange-500/20 text-orange-400 font-semibold' : 'opacity-55'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            value={reqTab === 'body' ? body : headers}
            onChange={(e) => (reqTab === 'body' ? setBody(e.target.value) : setHeaders(e.target.value))}
            rows={4}
            spellCheck={false}
            className="p-3 font-mono text-[11.5px] bg-black/20 border-b border-current/10 outline-none resize-none"
          />
          <div className="px-3 py-1.5 border-b border-current/10 flex items-center justify-between text-[11px]">
            <span className="font-semibold opacity-65">Response</span>
            {resp && (
              <div className="flex items-center gap-3 font-mono text-[10.5px]">
                <span className={resp.status.startsWith('2') ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>{resp.status}</span>
                <span className="opacity-65">{resp.ms} ms</span>
                <span className="opacity-65">{resp.size}</span>
              </div>
            )}
          </div>
          <pre className="flex-1 p-3.5 font-mono text-[11px] overflow-auto mac-scroll whitespace-pre-wrap opacity-90">
            {resp ? resp.text : 'Click Send to execute a live HTTP request.'}
          </pre>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 4. DOCKER ENGINE DASHBOARD ══════════════════════ */
interface DockerContainer {
  id: string;
  name: string;
  image: string;
  ports: string;
  status: 'running' | 'exited';
  cpu: string;
  mem: string;
  logs: string[];
}

export function DockerWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [containers, setContainers] = useState<DockerContainer[]>([
    { id: 'c91a4f', name: 'vesper-iso-builder', image: 'debian:bookworm', ports: '—', status: 'running', cpu: '4.2%', mem: '412 MB', logs: ['[build] live-build 20230502 ready', '[build] catalog.json synced (102 apps)'] },
    { id: 'a42e81', name: 'web-nginx', image: 'nginx:alpine', ports: '8080:80', status: 'running', cpu: '0.4%', mem: '18 MB', logs: ['192.168.1.1 - "GET / HTTP/1.1" 200', 'worker process started'] },
    { id: 'f03b19', name: 'postgres-dev', image: 'postgres:16', ports: '5432:5432', status: 'exited', cpu: '0.0%', mem: '0 MB', logs: ['database system is shut down'] },
    { id: 'e77d04', name: 'redis-cache', image: 'redis:7-alpine', ports: '6379:6379', status: 'running', cpu: '0.2%', mem: '11 MB', logs: ['Ready to accept connections tcp'] },
  ]);
  const [newImg, setNewImg] = useState('');
  const [selectedId, setSelectedId] = useState<string>('c91a4f');
  const selected = containers.find((c) => c.id === selectedId);

  const toggleState = (id: string) => {
    setContainers((p) =>
      p.map((c) =>
        c.id === id
          ? {
              ...c,
              status: c.status === 'running' ? 'exited' : 'running',
              cpu: c.status === 'running' ? '0.0%' : `${(Math.random() * 3 + 0.3).toFixed(1)}%`,
              mem: c.status === 'running' ? '0 MB' : `${Math.floor(Math.random() * 140 + 24)} MB`,
              logs: [...c.logs, `[${new Date().toLocaleTimeString()}] Container ${c.status === 'running' ? 'stopped' : 'started'}`],
            }
          : c
      )
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="p-3 border-b border-current/10 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Box className="w-4 h-4 text-sky-400" />
          <span>Containers ({containers.filter((c) => c.status === 'running').length} running / {containers.length} total)</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const img = newImg.trim();
            if (!img) return;
            const id = Math.random().toString(16).slice(2, 8);
            const name = img.split(':')[0].replace(/[^a-z0-9]/gi, '-') + '-' + id.slice(0, 3);
            setContainers((p) => [
              { id, name, image: img.includes(':') ? img : `${img}:latest`, ports: 'auto', status: 'running', cpu: '0.8%', mem: '42 MB', logs: [`Pulled ${img}`, `Started ${name} (${id})`] },
              ...p,
            ]);
            setSelectedId(id);
            setNewImg('');
          }}
          className="flex gap-1.5"
        >
          <input
            value={newImg}
            onChange={(e) => setNewImg(e.target.value)}
            placeholder="Pull & run (e.g. node:22)"
            className={`px-3 py-1 rounded-full text-xs border outline-none ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`}
          />
          <button type="submit" className="px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-semibold cursor-pointer">
            + Run
          </button>
        </form>
      </div>
      <div className="flex-1 min-h-0 overflow-auto mac-scroll p-3 space-y-2">
        {containers.map((c) => (
          <div
            key={c.id}
            onClick={() => setSelectedId(c.id)}
            className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer text-xs ${
              selectedId === c.id ? 'border-sky-400 bg-sky-500/10' : isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-semibold">
                <span className={`w-2 h-2 rounded-full ${c.status === 'running' ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                <span className="truncate">{c.name}</span>
                <span className="font-mono text-[10px] opacity-50">{c.id}</span>
              </div>
              <div className="text-[10.5px] font-mono opacity-55 mt-0.5">
                {c.image} · Ports: {c.ports} · CPU {c.cpu} · RAM {c.mem}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleState(c.id);
                }}
                className={`p-1.5 rounded-lg cursor-pointer ${c.status === 'running' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}`}
                title={c.status === 'running' ? 'Stop' : 'Start'}
              >
                {c.status === 'running' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setContainers((p) => p.filter((x) => x.id !== c.id));
                }}
                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 cursor-pointer"
                title="Remove"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <div className="h-28 border-t border-white/10 bg-[#070a12] text-slate-200 p-3 font-mono text-[11px] flex flex-col">
          <div className="text-[10px] text-sky-400 mb-1 flex items-center gap-1.5">
            <Terminal className="w-3 h-3" /> docker logs {selected.name} (simulated preview daemon)
          </div>
          <div className="overflow-auto flex-1 space-y-0.5 text-emerald-300/90">
            {selected.logs.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════ 5. WINSCP DUAL-PANE SFTP CLIENT ══════════════════════ */
export function WinScpWorkspace({
  isDark,
  runtimeBar,
  fs,
  onUpdateFs,
}: WorkspaceCommonProps & { fs: FsNode; onUpdateFs: (n: FsNode) => void }) {
  const [host, setHost] = useState('sftp://vesper@192.168.1.10:22');
  const [connected, setConnected] = useState(true);
  const [localPath, setLocalPath] = useState('/home/vesper');
  const [remoteFiles, setRemoteFiles] = useState([
    { name: 'index.html', size: '4.2 KB', content: '<h1>Production Server</h1>' },
    { name: 'nginx.conf', size: '1.8 KB', content: 'server { listen 80; }' },
    { name: 'deploy.sh', size: '0.9 KB', content: '#!/bin/bash\necho deployed' },
  ]);
  const [log, setLog] = useState('Connected to simulated SFTP session 192.168.1.10:22');

  const localDir = getNode(fs, localPath);
  const localItems = Object.values(localDir?.children ?? {});

  const uploadToRemote = (node: FsNode) => {
    if (node.type !== 'file') return;
    setRemoteFiles((p) => [
      ...p.filter((r) => r.name !== node.name),
      { name: node.name, size: `${Math.max(0.2, (node.content?.length ?? 64) / 1024).toFixed(1)} KB`, content: node.content ?? '' },
    ]);
    setLog(`↑ Uploaded ${node.name} → /var/www/html/${node.name}`);
  };

  const downloadToLocal = (r: { name: string; content: string }) => {
    const dest = `${localPath}/${r.name}`.replace('//', '/');
    onUpdateFs(setFileContent(fs, dest, r.content));
    setLog(`↓ Downloaded ${r.name} → ${dest}`);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="p-2.5 border-b border-current/10 flex items-center gap-2">
        <Server className="w-4 h-4 text-emerald-400 shrink-0" />
        <input
          value={host}
          onChange={(e) => setHost(e.target.value)}
          className={`flex-1 px-2.5 py-1 rounded-lg font-mono text-[11px] border outline-none ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`}
        />
        <button
          type="button"
          onClick={() => {
            setConnected((v) => !v);
            setLog(connected ? 'Disconnected.' : `Connected to ${host}`);
          }}
          className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${connected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500 text-white'}`}
        >
          {connected ? 'Connected' : 'Connect'}
        </button>
      </div>
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-current/10">
        {/* Local Vesper FS pane */}
        <div className="flex flex-col min-h-0 p-2.5 gap-1.5">
          <div className="flex items-center justify-between font-mono text-[10.5px] opacity-70">
            <span>Local: {localPath}</span>
            <div className="flex gap-1">
              {localPath !== '/' && (
                <button
                  type="button"
                  onClick={() => setLocalPath(localPath.split('/').slice(0, -1).join('/') || '/')}
                  className="px-1.5 rounded bg-current/10 cursor-pointer"
                >
                  ..
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onUpdateFs(createDirectory(fs, `${localPath}/sync-${Date.now().toString().slice(-3)}`));
                  setLog('Created local folder.');
                }}
                className="p-1 rounded bg-current/10 cursor-pointer"
                title="New folder"
              >
                <FolderPlus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto mac-scroll space-y-1">
            {localItems.map((n) => (
              <div key={n.name} className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-current/10">
                <button
                  type="button"
                  onClick={() => n.type === 'dir' && setLocalPath(`${localPath}/${n.name}`.replace('//', '/'))}
                  className="flex items-center gap-2 truncate cursor-pointer text-left flex-1"
                >
                  {n.type === 'dir' ? <Folder className="w-3.5 h-3.5 text-sky-400 shrink-0" /> : <FileCode2 className="w-3.5 h-3.5 opacity-60 shrink-0" />}
                  <span className="truncate">{n.name}</span>
                </button>
                <div className="flex items-center gap-1">
                  {n.type === 'file' && connected && (
                    <button type="button" onClick={() => uploadToRemote(n)} className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400 text-[10px] cursor-pointer">
                      ↑ Push
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const next = deleteNode(fs, `${localPath}/${n.name}`.replace('//', '/'));
                      if (next) onUpdateFs(next);
                    }}
                    className="opacity-40 hover:opacity-100 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Remote pane */}
        <div className="flex flex-col min-h-0 p-2.5 gap-1.5">
          <div className="font-mono text-[10.5px] opacity-70">Remote: /var/www/html</div>
          {!connected ? (
            <div className="flex-1 flex items-center justify-center opacity-45">Click Connect to browse remote host</div>
          ) : (
            <div className="flex-1 overflow-auto mac-scroll space-y-1">
              {remoteFiles.map((r) => (
                <div key={r.name} className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-current/10">
                  <span className="truncate font-mono text-[11px]">{r.name} <span className="opacity-45">({r.size})</span></span>
                  <button type="button" onClick={() => downloadToLocal(r)} className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] cursor-pointer">
                    ↓ Pull
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="px-3 py-1.5 border-t border-current/10 font-mono text-[10.5px] opacity-70 truncate">
        {log}
      </div>
    </div>
  );
}

/* ══════════════════════ 6. VIRTUALBOX VM MANAGER ══════════════════════ */
export function VirtualBoxWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [vms, setVms] = useState([
    { id: 'vm1', name: 'Vesper Bare-Metal x86', os: 'VesperKernel 0.1.0-alpha', ram: 256, cpu: 1, disk: '1.44 MB IMG', running: false },
    { id: 'vm2', name: 'Debian 12 Bookworm', os: 'Linux (64-bit)', ram: 4096, cpu: 4, disk: '32 GB VDI', running: false },
    { id: 'vm3', name: 'Windows 11 LTSC', os: 'Windows (64-bit)', ram: 8192, cpu: 4, disk: '64 GB VDI', running: false },
  ]);
  const [selId, setSelId] = useState('vm1');
  const [consoleLines, setConsoleLines] = useState<string[]>([]);
  const [cmd, setCmd] = useState('');
  const sel = vms.find((v) => v.id === selId) ?? vms[0];

  const bootVm = (id: string) => {
    const vm = vms.find((v) => v.id === id);
    if (!vm) return;
    setVms((p) => p.map((v) => (v.id === id ? { ...v, running: !v.running } : v)));
    if (!vm.running) {
      setConsoleLines([
        `[BIOS] SeaBIOS v1.16 · Memory: ${vm.ram} MB · vCPUs: ${vm.cpu}`,
        `[BOOT] Loading ${vm.name} (${vm.disk})...`,
        vm.id === 'vm1'
          ? 'Vesper Microkernel 0.1.0-alpha (x86-32 freestanding, COM1 115200)'
          : `Welcome to ${vm.os} virtual console preview.`,
        'Type "help", "uname", "mem", "ls", or "halt".',
      ]);
    } else {
      setConsoleLines([]);
    }
  };

  const runVmCmd = (e: React.FormEvent) => {
    e.preventDefault();
    const c = cmd.trim();
    if (!c) return;
    let out = `vesper# ${c}: ok`;
    if (c === 'help') out = 'Commands: help, uname, mem, ls, date, halt';
    else if (c === 'uname') out = `${sel.os} i686/x86_64`;
    else if (c === 'mem') out = `Allocated: ${sel.ram} MB · Free: ${Math.round(sel.ram * 0.84)} MB`;
    else if (c === 'ls') out = 'boot/  vesper.cfg  README.txt  kernel.elf';
    else if (c === 'date') out = new Date().toUTCString();
    else if (c === 'halt') {
      bootVm(sel.id);
      setCmd('');
      return;
    }
    setConsoleLines((p) => [...p, `vesper# ${c}`, out]);
    setCmd('');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row text-xs">
      <div className="flex-1 min-h-0 flex flex-col">
        {runtimeBar}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          <aside className={`sm:w-56 border-b sm:border-b-0 sm:border-r p-2.5 space-y-1.5 ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-[10px] font-semibold uppercase opacity-55">Machines</span>
              <button
                type="button"
                onClick={() => {
                  const id = `vm-${Date.now()}`;
                  setVms((p) => [...p, { id, name: `Alpine VM ${p.length + 1}`, os: 'Linux (64-bit)', ram: 1024, cpu: 2, disk: '8 GB VDI', running: false }]);
                  setSelId(id);
                }}
                className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-semibold cursor-pointer"
              >
                + New
              </button>
            </div>
            {vms.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelId(v.id)}
                className={`w-full text-left p-2.5 rounded-xl border cursor-pointer ${sel.id === v.id ? 'border-sky-400 bg-sky-500/12' : 'border-transparent hover:bg-current/5'}`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${v.running ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                  <span className="truncate">{v.name}</span>
                </div>
                <div className="text-[10px] opacity-55 mt-0.5">{v.running ? 'Running' : 'Powered Off'}</div>
              </button>
            ))}
          </aside>
          <div className="flex-1 p-4 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">{sel.name}</h3>
                <p className="text-[11px] opacity-60">{sel.os}</p>
              </div>
              <button
                type="button"
                onClick={() => bootVm(sel.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${sel.running ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'}`}
              >
                {sel.running ? <><Square className="w-3 h-3 fill-current" /> Power Off</> : <><Play className="w-3 h-3 fill-current" /> Start VM</>}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
                <Cpu className="w-3.5 h-3.5 text-sky-400 mb-1" />
                <div className="opacity-55">vCPUs</div>
                <div className="font-bold">{sel.cpu} cores</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
                <RefreshCw className="w-3.5 h-3.5 text-indigo-400 mb-1" />
                <div className="opacity-55">Memory</div>
                <div className="font-bold">{sel.ram} MB</div>
              </div>
              <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
                <HardDrive className="w-3.5 h-3.5 text-emerald-400 mb-1" />
                <div className="opacity-55">Storage</div>
                <div className="font-bold truncate">{sel.disk}</div>
              </div>
            </div>
            {sel.running ? (
              <div className="flex-1 min-h-[160px] rounded-xl bg-black border border-white/15 p-3 font-mono text-[11px] text-emerald-300 flex flex-col">
                <div className="flex-1 overflow-auto space-y-1">
                  {consoleLines.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
                <form onSubmit={runVmCmd} className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                  <span className="text-sky-400">vesper#</span>
                  <input value={cmd} onChange={(e) => setCmd(e.target.value)} autoFocus className="flex-1 bg-transparent outline-none text-white" />
                </form>
              </div>
            ) : (
              <div className="flex-1 rounded-xl border border-dashed border-current/15 flex items-center justify-center opacity-50 text-center p-4">
                VM powered off. Click Start VM to open console preview. On installed Vesper OS, KVM hardware virtualization boots real full ISOs.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
