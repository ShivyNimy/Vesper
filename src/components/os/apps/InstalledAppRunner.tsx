import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  Gamepad2,
  Globe,
  Heart,
  KeyRound,
  Layers,
  Mail,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  SkipBack,
  SkipForward,
  Sliders,
  Smartphone,
  Star,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import { STORE_CATALOG, type StoreApp } from '../../../data/storeCatalog';
import { StoreAppSquircle } from '../../VesperLogo';

interface InstalledAppRunnerProps {
  app: StoreApp;
  isDark: boolean;
  wineEnabled: boolean;
  waydroidEnabled: boolean;
  onEnableLayer: (layer: 'windows' | 'android') => void;
  onUninstall: (app: StoreApp) => void;
}

const TRACKS = [
  { title: 'Eclipse Horizon', artist: 'Vesper Ambient Lab', duration: '3:42', freqs: [220, 277.18, 329.63] },
  { title: 'Midnight Wayland', artist: 'Nordic Synth Co.', duration: '4:18', freqs: [196, 246.94, 293.66] },
  { title: 'Alpine Glass (Lo-Fi)', artist: 'Blue Hour Sessions', duration: '2:56', freqs: [174.61, 220, 261.63] },
  { title: 'Twilight Drift', artist: 'Open Sound Collective', duration: '5:04', freqs: [164.81, 196, 246.94] },
];

const BRUSH_COLORS = ['#ffffff', '#7c8cff', '#38bdf8', '#34d399', '#f5b06e', '#fb7185', '#facc15', '#0f172a'];

function evalSpreadsheetCell(raw: string, grid: string[][], depth = 0): string {
  if (!raw.startsWith('=') || depth > 5) return raw;
  const expr = raw.slice(1).trim().toUpperCase();
  const sumMatch = expr.match(/^(SUM|AVG)\(([A-D])([1-6]):([A-D])([1-6])\)$/);
  if (sumMatch) {
    const [, fn, c1, r1, c2, r2] = sumMatch;
    const x1 = c1.charCodeAt(0) - 65;
    const x2 = c2.charCodeAt(0) - 65;
    const y1 = Number(r1) - 1;
    const y2 = Number(r2) - 1;
    const nums: number[] = [];
    for (let r = Math.min(y1, y2); r <= Math.max(y1, y2); r++) {
      for (let c = Math.min(x1, x2); c <= Math.max(x1, x2); c++) {
        const v = parseFloat(evalSpreadsheetCell(grid[r]?.[c] ?? '', grid, depth + 1));
        if (!Number.isNaN(v)) nums.push(v);
      }
    }
    const total = nums.reduce((a, b) => a + b, 0);
    if (fn === 'AVG') return nums.length ? (total / nums.length).toFixed(2) : '0';
    return String(Number(total.toFixed(4)));
  }
  const resolved = expr.replace(/\b([A-D])([1-6])\b/g, (_m, col, row) => {
    const v = parseFloat(evalSpreadsheetCell(grid[Number(row) - 1]?.[col.charCodeAt(0) - 65] ?? '0', grid, depth + 1));
    return Number.isNaN(v) ? '0' : String(v);
  });
  if (/^[0-9+\-*/().\s]+$/.test(resolved)) {
    try {
      const val = Function(`"use strict"; return (${resolved});`)();
      if (typeof val === 'number' && Number.isFinite(val)) return String(Number(val.toFixed(4)));
    } catch {
      return '#ERR';
    }
  }
  return '#ERR';
}

export function InstalledAppRunner({
  app,
  isDark,
  wineEnabled,
  waydroidEnabled,
  onEnableLayer,
  onUninstall,
}: InstalledAppRunnerProps) {
  // Compatibility bridge pause gates
  if (app.layer === 'windows' && app.backend !== 'flatpak' && !wineEnabled) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
        <Layers className="w-10 h-10 text-indigo-400" />
        <div>
          <h3 className="text-base font-semibold">Wine 9 Bridge is Paused</h3>
          <p className="text-xs opacity-60 mt-1 max-w-sm">
            Enable the Windows compatibility layer to launch {app.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEnableLayer('windows')}
          className="px-5 py-2 rounded-full bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
        >
          Enable Wine 9
        </button>
      </div>
    );
  }

  if (app.layer === 'android' && !waydroidEnabled) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
        <Smartphone className="w-10 h-10 text-emerald-400" />
        <div>
          <h3 className="text-base font-semibold">Waydroid Container is Stopped</h3>
          <p className="text-xs opacity-60 mt-1 max-w-sm">
            Start Waydroid to launch Play Store app {app.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEnableLayer('android')}
          className="px-5 py-2 rounded-full bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          Start Waydroid
        </button>
      </div>
    );
  }

  const runtimeBar = (
    <div
      className={`h-8 shrink-0 px-3.5 border-b flex items-center justify-between text-[10.5px] ${
        isDark ? 'bg-black/25 border-white/[0.07]' : 'bg-slate-100/85 border-slate-200'
      }`}
    >
      <div className="flex items-center gap-2 truncate">
        {app.layer === 'linux' ? (
          <Terminal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        ) : app.layer === 'windows' ? (
          <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        )}
        <span className="font-medium truncate">{app.sourceLabel}</span>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
          <CheckCircle2 className="w-3 h-3" /> {app.compat}
        </span>
        <button
          type="button"
          onClick={() => onUninstall(app)}
          title={`Uninstall ${app.name}`}
          className="opacity-45 hover:opacity-100 hover:text-rose-400 transition cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );

  // Route EVERY single app in the 102-app catalog to a rich interactive workspace!
  if (app.category === 'Browsers') {
    return <BrowserWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (app.slug === 'postman') {
    return <ApiClientWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (app.category === 'Developer') {
    return <CodeIdeWorkspace app={app} runtimeBar={runtimeBar} />;
  }
  if (
    ['photoshop', 'paintnet', 'gimp', 'inkscape', 'krita', 'affinity', 'figma-linux', 'canva', 'lightroom', 'blender'].includes(
      app.slug
    )
  ) {
    return <CanvasStudioWorkspace app={app} runtimeBar={runtimeBar} />;
  }
  if (['spotify', 'apple-music', 'yt-music', 'amazon-music', 'foobar2000', 'fl-studio', 'audacity', 'shazam'].includes(app.slug)) {
    return <MusicSynthWorkspace app={app} runtimeBar={runtimeBar} />;
  }
  if (
    ['youtube', 'netflix', 'prime-video', 'hotstar', 'tiktok', 'vlc', 'obs', 'davinci', 'premiere', 'aftereffects', 'kdenlive', 'capcut', 'handbrake'].includes(
      app.slug
    )
  ) {
    return <VideoStudioWorkspace app={app} runtimeBar={runtimeBar} />;
  }
  if (app.slug === 'ms-excel' || app.slug === 'power-bi') {
    return <SpreadsheetWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (app.slug === 'ms-powerpoint') {
    return <SlidesWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (app.slug === 'ms-outlook' || app.slug === 'thunderbird') {
    return <MailWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (app.slug === 'bitwarden') {
    return <VaultWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (['ms-word', 'libreoffice', 'notion', 'obsidian', 'google-docs', 'ms-onenote', 'acrobat-reader'].includes(app.slug)) {
    return <DocEditorWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (['whatsapp', 'whatsapp-win', 'telegram', 'discord', 'slack', 'ms-teams', 'zoom', 'snapchat', 'chatgpt', 'gemini'].includes(app.slug)) {
    return <MessengerWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (['instagram', 'x-twitter', 'reddit', 'pinterest'].includes(app.slug)) {
    return <SocialFeedWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  if (app.category === 'Gaming') {
    return <GamingArcadeWorkspace app={app} runtimeBar={runtimeBar} />;
  }
  if (app.slug === 'duolingo') {
    return <QuizWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
  }
  return <SmartUtilityWorkspace app={app} isDark={isDark} runtimeBar={runtimeBar} />;
}

/* ──────────────── 1. Multi-tab Interactive Browser ──────────────── */
function BrowserWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [urlInput, setUrlInput] = useState('https://vesper-os.local/start');
  const [activeUrl, setActiveUrl] = useState('https://vesper-os.local/start');
  const [tabs, setTabs] = useState([{ id: 1, title: `${app.name} Start`, url: 'https://vesper-os.local/start' }]);
  const [activeTab, setActiveTab] = useState(1);

  const bookmarks = [
    { name: 'GitHub', url: 'https://github.com/ShivyNimy/Vesper' },
    { name: 'Flathub', url: 'https://flathub.org' },
    { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Linux' },
    { name: 'Play Store', url: 'https://play.google.com/store/apps' },
    { name: 'Microsoft Store', url: 'https://apps.microsoft.com' },
  ];

  const navigate = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const next = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes('.') && !trimmed.includes(' ')
      ? `https://${trimmed}`
      : `https://duckduckgo.com/?q=${encodeURIComponent(trimmed)}`;
    setUrlInput(next);
    setActiveUrl(next);
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab ? { ...t, url: next, title: next.replace(/^https?:\/\//, '').slice(0, 18) } : t))
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className={`px-3 pt-2 pb-1.5 border-b space-y-2 ${isDark ? 'border-white/10 bg-black/20' : 'border-slate-200 bg-slate-100'}`}>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setUrlInput(t.url);
                setActiveUrl(t.url);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-medium truncate max-w-[140px] cursor-pointer ${
                t.id === activeTab ? (isDark ? 'bg-white/16 text-white' : 'bg-white text-slate-900 shadow-sm') : 'opacity-55 hover:opacity-90'
              }`}
            >
              {t.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const id = Date.now();
              setTabs((p) => [...p, { id, title: 'New Tab', url: 'https://vesper-os.local/start' }]);
              setActiveTab(id);
              setUrlInput('https://vesper-os.local/start');
              setActiveUrl('https://vesper-os.local/start');
            }}
            className="w-6 h-6 rounded-full hover:bg-current/10 flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(urlInput);
          }}
          className="flex items-center gap-2"
        >
          <div className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs ${isDark ? 'bg-black/35 border-white/12' : 'bg-white border-slate-300'}`}>
            <Globe className="w-3.5 h-3.5 opacity-50 shrink-0" />
            <input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="w-full bg-transparent outline-none text-xs"
              placeholder="Search or enter website URL…"
            />
          </div>
          {!activeUrl.startsWith('https://vesper-os.local') && (
            <a
              href={activeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-sky-500 text-white shrink-0"
            >
              Open Live <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </form>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-6 text-center overflow-y-auto mac-scroll gap-5">
        <StoreAppSquircle app={app} size={64} />
        <div>
          <h3 className="text-lg font-semibold">{app.name}</h3>
          <p className="text-xs opacity-60 mt-1 max-w-md">
            {activeUrl.startsWith('https://vesper-os.local')
              ? 'Type any URL or search term above, or launch a bookmark below.'
              : `Ready to open ${activeUrl}. External websites block embedding inside nested browser windows via X-Frame-Options — click "Open Live" to load it directly.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-lg">
          {bookmarks.map((b) => (
            <a
              key={b.name}
              href={b.url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition hover:scale-[1.03] ${
                isDark ? 'bg-white/[0.06] border-white/10 hover:bg-white/12' : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              {b.name} <ExternalLink className="w-3 h-3 opacity-55" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 2. Code IDE with real JS sandbox runner ──────────────── */
function CodeIdeWorkspace({ app, runtimeBar }: { app: StoreApp; runtimeBar: React.ReactNode }) {
  const [files, setFiles] = useState<Record<string, string>>({
    'main.js': `// ${app.name} — Live JS Sandbox on Vesper OS\nconst layers = ['Linux Native', 'Windows (Wine)', 'Android (Waydroid)'];\nconst summary = layers.map((l, i) => \`\${i + 1}. \${l}\`).join(' | ');\nreturn 'Running smoothly: ' + summary;`,
    'vesper.conf': `[vesper]\nversion = 1.0\ncodename = Twilight\ncompositor = kwin_wayland\nstore = vesper-pkg-2.0`,
    'README.md': `# Workspace\nPress **Run** to execute JavaScript in \`main.js\` live!`,
  });
  const [activeFile, setActiveFile] = useState('main.js');
  const [output, setOutput] = useState('Press Run to execute main.js');

  const runCode = () => {
    if (!activeFile.endsWith('.js')) {
      setOutput(`Saved ${activeFile} (${files[activeFile].length} bytes). Switch to main.js to run.`);
      return;
    }
    try {
      const logs: string[] = [];
      const fn = new Function('console', files[activeFile]);
      const ret = fn({ log: (...a: unknown[]) => logs.push(a.map(String).join(' ')) });
      setOutput([...logs, ret !== undefined ? String(ret) : ''].filter(Boolean).join('\n') || '✓ Finished (no output)');
    } catch (err) {
      setOutput(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0c0f1a] text-slate-100">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex">
        <div className="w-36 sm:w-44 border-r border-white/10 p-2.5 text-[11px] font-mono space-y-1 bg-[#080a12] shrink-0">
          <div className="text-[9.5px] uppercase tracking-wider text-slate-500 font-sans font-semibold px-2 pb-1">
            Files
          </div>
          {Object.keys(files).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setActiveFile(name)}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg truncate cursor-pointer ${
                name === activeFile ? 'bg-white/14 text-sky-300 font-semibold' : 'text-slate-400 hover:bg-white/[0.06]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <textarea
            value={files[activeFile]}
            onChange={(e) => setFiles((p) => ({ ...p, [activeFile]: e.target.value }))}
            spellCheck={false}
            className="flex-1 bg-transparent p-4 font-mono text-xs leading-6 outline-none resize-none text-indigo-100 mac-scroll"
          />
          <div className="h-28 border-t border-white/10 bg-[#070910] p-3 font-mono text-[11px] flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">OUTPUT · {activeFile}</span>
              <button
                type="button"
                onClick={runCode}
                className="px-3 py-0.5 rounded-full bg-[#7c8cff] text-slate-950 text-[10.5px] font-sans font-semibold hover:brightness-110 cursor-pointer"
              >
                ▶ Run
              </button>
            </div>
            <pre className="text-emerald-300 whitespace-pre-wrap overflow-y-auto flex-1 mac-scroll">{output}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 3. Postman Real HTTP API Tester ──────────────── */
function ApiClientWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [method, setMethod] = useState<'GET' | 'POST'>('GET');
  const [url, setUrl] = useState('https://api.github.com/repos/ShivyNimy/Vesper');
  const [body, setBody] = useState('{\n  "query": "spotify"\n}');
  const [resp, setResp] = useState(`Click Send to test a live HTTP request in ${app.name}.`);
  const [loading, setLoading] = useState(false);

  const sendReq = async () => {
    setLoading(true);
    try {
      const t0 = performance.now();
      const r = await fetch(url, {
        method,
        headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
        body: method === 'POST' ? body : undefined,
      });
      const txt = await r.text();
      const ms = Math.round(performance.now() - t0);
      setResp(`HTTP ${r.status} ${r.statusText} · ${ms} ms\n\n${txt.slice(0, 3500)}`);
    } catch (e) {
      setResp(`Request failed (CORS or offline): ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="p-3 border-b border-current/10 flex gap-2">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as 'GET' | 'POST')}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold border outline-none ${isDark ? 'bg-black/40 border-white/15' : 'bg-white border-slate-300'}`}
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
        </select>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className={`flex-1 px-3 py-1.5 rounded-xl text-xs font-mono border outline-none ${isDark ? 'bg-black/40 border-white/15' : 'bg-white border-slate-300'}`}
        />
        <button
          type="button"
          onClick={sendReq}
          disabled={loading}
          className="px-4 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-semibold cursor-pointer"
        >
          {loading ? '…' : 'Send'}
        </button>
      </div>
      {method === 'POST' && (
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          className="p-3 font-mono text-xs bg-black/25 border-b border-white/10 outline-none resize-none"
        />
      )}
      <pre className="flex-1 p-4 font-mono text-[11px] overflow-auto mac-scroll whitespace-pre-wrap opacity-85">
        {resp}
      </pre>
    </div>
  );
}

/* ──────────────── 4. HTML5 Canvas Creative Studio + Real PNG Export ──────────────── */
function CanvasStudioWorkspace({ app, runtimeBar }: { app: StoreApp; runtimeBar: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [brushColor, setBrushColor] = useState('#7c8cff');
  const [brushSize, setBrushSize] = useState(7);
  const [eraser, setEraser] = useState(false);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const exportPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${app.slug}-artwork.png`;
    a.click();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#10131e] text-white">
      {runtimeBar}
      <div className="px-3.5 py-2 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {BRUSH_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setEraser(false);
                setBrushColor(c);
              }}
              style={{ backgroundColor: c }}
              className={`w-5 h-5 rounded-full border border-white/30 transition cursor-pointer ${
                !eraser && brushColor === c ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={2}
            max={32}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-16 sm:w-20 accent-[#7c8cff]"
          />
          <button
            type="button"
            onClick={() => setEraser((v) => !v)}
            className={`px-2.5 py-1 rounded-full text-[11px] cursor-pointer ${eraser ? 'bg-[#7c8cff] text-slate-950 font-semibold' : 'bg-white/10'}`}
          >
            <Eraser className="w-3 h-3 inline mr-1" />
            Erase
          </button>
          <button
            type="button"
            onClick={() => canvasRef.current?.getContext('2d')?.clearRect(0, 0, 960, 560)}
            className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950 font-semibold text-[11px] cursor-pointer"
          >
            <Download className="w-3 h-3" /> PNG
          </button>
        </div>
      </div>
      <div className="flex-1 p-3 flex items-center justify-center bg-[#090b12]">
        <canvas
          ref={canvasRef}
          width={960}
          height={560}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drawingRef.current = false)}
          onPointerLeave={() => (drawingRef.current = false)}
          className="w-full h-full rounded-xl bg-[#151a2a] border border-white/10 cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
}

/* ──────────────── 5. Music Player with REAL Web Audio Synth + Local MP3 ──────────────── */
function MusicSynthWorkspace({ app, runtimeBar }: { app: StoreApp; runtimeBar: React.ReactNode }) {
  const [playing, setPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localTitle, setLocalTitle] = useState('');
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!playing || localAudioUrl) {
      if (audioRef.current) {
        audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      gain.connect(ctx.destination);
      for (const f of TRACKS[trackIdx].freqs) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = f;
        osc.connect(gain);
        osc.start();
      }
      audioRef.current = { ctx, gain };
    } catch {
      setPlaying(false);
    }
    return () => {
      audioRef.current?.ctx.close().catch(() => {});
      audioRef.current = null;
    };
  }, [playing, trackIdx, localAudioUrl]);

  const track = TRACKS[trackIdx];

  return (
    <div
      className="flex-1 min-h-0 flex flex-col text-white"
      style={{ background: `linear-gradient(180deg, ${app.gradient[0]}55 0%, #090c14 65%)` }}
    >
      {runtimeBar}
      <div className="flex-1 p-5 overflow-y-auto mac-scroll space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-4">
            <StoreAppSquircle app={app} size={60} />
            <div>
              <div className="text-[10px] uppercase tracking-widest opacity-70 font-semibold">
                Live Web Audio Synth
              </div>
              <h2 className="text-xl font-semibold">{app.name}</h2>
              <div className="flex items-end gap-1 h-4 mt-1">
                {[0, 140, 280, 90, 210, 320].map((delay, i) => (
                  <span
                    key={i}
                    style={{
                      backgroundColor: app.gradient[1],
                      animationDelay: `${delay}ms`,
                      animationPlayState: playing ? 'running' : 'paused',
                    }}
                    className="w-1 h-full rounded-full anim-eq-bar"
                  />
                ))}
              </div>
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setLocalAudioUrl(URL.createObjectURL(f));
                setLocalTitle(f.name);
                setPlaying(false);
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/22 text-[11px] font-medium cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Play Local MP3/WAV
          </button>
        </div>

        {localAudioUrl && (
          <div className="rounded-xl p-3 bg-black/40 border border-white/10 space-y-1.5">
            <div className="text-xs font-semibold truncate">{localTitle}</div>
            <audio src={localAudioUrl} controls autoPlay className="w-full h-8" />
          </div>
        )}

        <div className="space-y-1">
          {TRACKS.map((t, i) => (
            <button
              key={t.title}
              type="button"
              onClick={() => {
                setLocalAudioUrl(null);
                setTrackIdx(i);
                setPlaying(true);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs transition cursor-pointer ${
                !localAudioUrl && i === trackIdx ? 'bg-white/16 text-white font-semibold' : 'hover:bg-white/[0.07] text-white/75'
              }`}
            >
              <div>
                <div>{t.title}</div>
                <div className="text-[10.5px] opacity-55 font-normal">{t.artist}</div>
              </div>
              <span className="font-mono text-[11px] opacity-55">{t.duration}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="h-16 border-t border-white/10 bg-black/45 px-5 flex items-center justify-between">
        <div className="text-xs min-w-0">
          <div className="font-semibold truncate">{track.title}</div>
          <div className="text-[10.5px] opacity-55 truncate">{playing ? 'Playing chord synth' : 'Tap play to listen'}</div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTrackIdx((i) => (i - 1 + TRACKS.length) % TRACKS.length)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setLocalAudioUrl(null);
              setPlaying((p) => !p);
            }}
            style={{ backgroundColor: app.gradient[1] }}
            className="w-9 h-9 rounded-full text-slate-950 flex items-center justify-center hover:scale-105 transition cursor-pointer"
          >
            {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => setTrackIdx((i) => (i + 1) % TRACKS.length)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 6. Video Player / Local MP4 Studio ──────────────── */
function VideoStudioWorkspace({ app, runtimeBar }: { app: StoreApp; runtimeBar: React.ReactNode }) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [speed, setSpeed] = useState(1);
  const vidRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (vidRef.current) vidRef.current.playbackRate = speed;
  }, [speed]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#080a12] text-white">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 gap-3">
        {videoUrl ? (
          <video ref={vidRef} src={videoUrl} controls autoPlay className="w-full max-h-[340px] rounded-xl bg-black" />
        ) : (
          <div
            className="w-full flex-1 rounded-2xl border border-white/10 flex flex-col items-center justify-center gap-3 p-6 text-center"
            style={{ background: `radial-gradient(circle at top, ${app.gradient[0]}45, #090c14 70%)` }}
          >
            <StoreAppSquircle app={app} size={66} />
            <h3 className="text-lg font-semibold">{app.name}</h3>
            <p className="text-xs opacity-65 max-w-sm">
              Open any local <span className="font-mono">.mp4 / .webm / .mkv</span> file to play with hardware decode and variable speed right inside Vesper OS.
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              style={{ backgroundColor: app.gradient[1] }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-slate-950 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Open Video File
            </button>
          </div>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setVideoUrl(URL.createObjectURL(f));
            setFileName(f.name);
          }
        }}
      />
      <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="opacity-65 truncate">{fileName || 'No video loaded'}</span>
        <div className="flex items-center gap-1.5">
          {[0.5, 1, 1.5, 2].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`px-2 py-0.5 rounded-full cursor-pointer ${speed === s ? 'bg-white text-slate-950 font-semibold' : 'bg-white/10'}`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 7. Real Formula Spreadsheet (Excel / Power BI) ──────────────── */
function SpreadsheetWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [grid, setGrid] = useState<string[][]>([
    ['Item', 'Qty', 'Price', 'Total'],
    ['NVMe SSD', '2', '85', '=B2*C2'],
    ['32GB RAM', '1', '110', '=B3*C3'],
    ['USB 3.2', '3', '14', '=B4*C4'],
    ['Subtotal', '=SUM(B2:B4)', '', '=SUM(D2:D4)'],
    ['Average', '', '', '=AVG(D2:D4)'],
  ]);
  const [sel, setSel] = useState<[number, number]>([1, 3]);

  const setCell = (r: number, c: number, val: string) => {
    setGrid((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row)));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className={`px-3 py-2 border-b flex items-center gap-2 text-xs ${isDark ? 'border-white/10 bg-black/25' : 'border-slate-200 bg-slate-100'}`}>
        <span className="font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
          {String.fromCharCode(65 + sel[1])}
          {sel[0] + 1}
        </span>
        <input
          value={grid[sel[0]][sel[1]]}
          onChange={(e) => setCell(sel[0], sel[1], e.target.value)}
          placeholder="Value or formula (=SUM(D2:D4), =B2*C2)"
          className="flex-1 bg-transparent font-mono outline-none"
        />
      </div>
      <div className="flex-1 overflow-auto mac-scroll p-3">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="w-8 p-1.5 opacity-45 font-mono">#</th>
              {['A', 'B', 'C', 'D'].map((col) => (
                <th key={col} className={`p-1.5 font-mono border ${isDark ? 'border-white/10 bg-white/[0.04]' : 'border-slate-200 bg-slate-100'}`}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, ri) => (
              <tr key={ri}>
                <td className="p-1.5 text-center font-mono opacity-45">{ri + 1}</td>
                {row.map((raw, ci) => {
                  const active = sel[0] === ri && sel[1] === ci;
                  return (
                    <td
                      key={ci}
                      onClick={() => setSel([ri, ci])}
                      className={`p-0 border ${
                        active ? 'ring-2 ring-emerald-400 border-emerald-400' : isDark ? 'border-white/10' : 'border-slate-200'
                      }`}
                    >
                      <input
                        value={active ? raw : evalSpreadsheetCell(raw, grid)}
                        onFocus={() => setSel([ri, ci])}
                        onChange={(e) => setCell(ri, ci, e.target.value)}
                        className="w-full px-2.5 py-2 bg-transparent outline-none tabular-nums"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[10.5px] opacity-45 mt-3">
          {app.name} supports live <span className="font-mono">=SUM()</span>, <span className="font-mono">=AVG()</span>, and cell math (<span className="font-mono">=B2*C2</span>).
        </p>
      </div>
    </div>
  );
}

/* ──────────────── 8. Multi-slide Presentation Deck (PowerPoint) ──────────────── */
function SlidesWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [slides, setSlides] = useState([
    { title: 'Vesper OS 1.0 Twilight', body: 'Fluid desktop uniting Linux, Windows & Android.' },
    { title: 'Vesper Store 2.0', body: '102 curated apps + live Flathub, APT, F-Droid, WinGet & Aurora gateways.' },
  ]);
  const [idx, setIdx] = useState(0);
  const cur = slides[idx];

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex">
        <div className={`w-32 sm:w-40 border-r p-2.5 space-y-2 overflow-y-auto ${isDark ? 'border-white/10 bg-black/25' : 'border-slate-200 bg-slate-100'}`}>
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
              className={`w-full aspect-[16/10] rounded-lg p-2 text-left text-[9px] border cursor-pointer ${
                i === idx ? 'border-orange-400 bg-orange-500/15' : 'border-current/10 opacity-65'
              }`}
            >
              <div className="font-bold truncate">{i + 1}. {s.title}</div>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSlides((p) => [...p, { title: `Slide ${p.length + 1}`, body: 'Add your points here…' }]);
              setIdx(slides.length);
            }}
            className="w-full py-1.5 rounded-lg bg-orange-500/20 text-orange-300 text-[11px] font-semibold cursor-pointer"
          >
            + Add Slide
          </button>
        </div>
        <div className="flex-1 p-5 flex items-center justify-center">
          <div
            className="w-full max-w-lg aspect-[16/10] rounded-2xl p-6 sm:p-8 flex flex-col justify-center gap-3 text-white shadow-2xl"
            style={{ background: `linear-gradient(135deg, ${app.gradient[0]}, #0f172a)` }}
          >
            <input
              value={cur.title}
              onChange={(e) => setSlides((p) => p.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)))}
              className="text-xl sm:text-2xl font-bold bg-transparent outline-none"
            />
            <textarea
              value={cur.body}
              onChange={(e) => setSlides((p) => p.map((s, i) => (i === idx ? { ...s, body: e.target.value } : s)))}
              rows={3}
              className="text-xs sm:text-sm opacity-85 bg-transparent outline-none resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 9. Rich Persistent Document Editor + .md Download ──────────────── */
function DocEditorWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const key = `vesper_doc_${app.slug}`;
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key) || `# ${app.name} Document\n\nStart writing here — saved automatically in Vesper OS.\n`;
    } catch {
      return `# ${app.name} Document\n`;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, text);
    } catch {
      /* ignore */
    }
  }, [key, text]);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const downloadDoc = () => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${app.slug}-document.md`;
    a.click();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className={`px-4 py-1.5 border-b flex items-center justify-between text-[11px] ${isDark ? 'border-white/10 bg-black/20' : 'border-slate-200 bg-slate-100'}`}>
        <span className="opacity-60 tabular-nums">{words} words · {text.length} chars · Auto-saved</span>
        <button
          type="button"
          onClick={downloadDoc}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/22 cursor-pointer"
        >
          <Download className="w-3 h-3" /> Export .md
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="flex-1 w-full bg-transparent p-5 text-sm leading-relaxed outline-none resize-none mac-scroll"
      />
    </div>
  );
}

/* ──────────────── 10. Mail Client (Outlook / Thunderbird) ──────────────── */
function MailWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [inbox, setInbox] = useState([
    { id: 1, from: 'Vesper Team', subject: 'Welcome to Vesper OS 1.0 Twilight', body: `Your ${app.name} preview inbox is ready. Connect IMAP/Exchange when running on installed Vesper OS.`, starred: true },
    { id: 2, from: 'Vesper Store', subject: '102 curated apps + Live Store Bridges', body: 'Search Flathub, APT, F-Droid, WinGet, Google Play & Microsoft Store inside Vesper Store 2.0.', starred: false },
  ]);
  const [sel, setSel] = useState(1);
  const cur = inbox.find((m) => m.id === sel) ?? inbox[0];

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
        <div className={`sm:w-56 border-b sm:border-b-0 sm:border-r p-2 space-y-1 ${isDark ? 'border-white/10 bg-black/20' : 'border-slate-200 bg-slate-50'}`}>
          {inbox.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSel(m.id)}
              className={`w-full text-left p-2.5 rounded-xl text-xs cursor-pointer ${m.id === sel ? 'bg-sky-500/20' : 'hover:bg-current/5'}`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span className="truncate">{m.from}</span>
                <Star
                  onClick={(e) => {
                    e.stopPropagation();
                    setInbox((p) => p.map((x) => (x.id === m.id ? { ...x, starred: !x.starred } : x)));
                  }}
                  className={`w-3 h-3 shrink-0 ${m.starred ? 'fill-amber-400 text-amber-400' : 'opacity-30'}`}
                />
              </div>
              <div className="text-[11px] opacity-65 truncate mt-0.5">{m.subject}</div>
            </button>
          ))}
        </div>
        <div className="flex-1 p-5 space-y-3 overflow-y-auto">
          <div className="flex items-center gap-2 text-xs opacity-60">
            <Mail className="w-3.5 h-3.5" /> From: {cur.from}
          </div>
          <h3 className="text-base font-semibold">{cur.subject}</h3>
          <p className="text-xs leading-relaxed opacity-80">{cur.body}</p>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 11. Bitwarden Real CSPRNG Password Generator ──────────────── */
function VaultWorkspace({ isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [len, setLen] = useState(18);
  const [copied, setCopied] = useState(false);
  const gen = (n: number) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-+=';
    const arr = new Uint32Array(n);
    crypto.getRandomValues(arr);
    return Array.from(arr, (v) => chars[v % chars.length]).join('');
  };
  const [pw, setPw] = useState(() => gen(18));

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 p-6 flex flex-col items-center justify-center gap-5 max-w-md mx-auto w-full text-center">
        <KeyRound className="w-10 h-10 text-sky-400" />
        <div>
          <h3 className="text-lg font-semibold">Cryptographic Password Generator</h3>
          <p className="text-xs opacity-60 mt-1">Uses real Web Crypto CSPRNG (`crypto.getRandomValues`).</p>
        </div>
        <div className={`w-full rounded-2xl p-4 font-mono text-sm break-all border flex items-center justify-between gap-2 ${isDark ? 'bg-black/40 border-white/12' : 'bg-slate-100 border-slate-200'}`}>
          <span>{pw}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(pw).catch(() => {});
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            }}
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
        <div className="w-full space-y-2 text-xs">
          <div className="flex justify-between">
            <span>Length</span>
            <span className="font-mono">{len}</span>
          </div>
          <input
            type="range"
            min={8}
            max={40}
            value={len}
            onChange={(e) => {
              const n = Number(e.target.value);
              setLen(n);
              setPw(gen(n));
            }}
            className="w-full accent-sky-400"
          />
        </div>
        <button
          type="button"
          onClick={() => setPw(gen(len))}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-sky-500 text-white text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Generate New
        </button>
      </div>
    </div>
  );
}

/* ──────────────── 12. Messengers & Local AI Helper ──────────────── */
function MessengerWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const isAi = app.slug === 'chatgpt' || app.slug === 'gemini';
  const [msgs, setMsgs] = useState(() =>
    isAi
      ? [{ from: app.name, text: `Hi! Local interactive ${app.name} preview. Try asking for the time, simple math (e.g. 24 * 17), or Vesper OS commands!`, time: 'Now' }]
      : [
          { from: 'Alex', text: `Hey! ${app.name} feels super smooth inside Vesper OS.`, time: '09:38' },
          { from: 'You', text: 'Liquid spring dock + custom shortcuts + lock screen!', time: '09:39' },
        ]
  );
  const [input, setInput] = useState('');

  const replyFor = (q: string) => {
    const low = q.toLowerCase();
    if (low.includes('time') || low.includes('date')) return `Current system clock: ${new Date().toLocaleString()}`;
    if (low.includes('install') || low.includes('store')) return 'Run `vesper-pkg search <app> --source=all` or open Vesper Store → Live Stores.';
    if (/^[0-9+\-*/().\s]+$/.test(q.trim())) {
      try {
        return `Result: ${Function(`"use strict"; return (${q.trim()});`)()}`;
      } catch {
        /* ignore */
      }
    }
    return `Local preview received: "${q}". For live cloud AI responses, sign in inside the native ${app.name} app on installed Vesper OS.`;
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMsgs((p) => [...p, { from: 'You', text, time: now }]);
    setInput('');
    if (isAi) {
      window.setTimeout(() => {
        setMsgs((p) => [...p, { from: app.name, text: replyFor(text), time: now }]);
      }, 280);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 overflow-y-auto mac-scroll p-4 space-y-2.5">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'You' ? 'justify-end' : 'justify-start'}`}>
            <div
              style={m.from === 'You' ? { backgroundColor: app.gradient[0] } : undefined}
              className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                m.from === 'You'
                  ? 'text-white rounded-br-sm'
                  : isDark
                  ? 'bg-white/10 text-white rounded-bl-sm'
                  : 'bg-slate-200 text-slate-900 rounded-bl-sm'
              }`}
            >
              <div>{m.text}</div>
              <div className="text-[9px] opacity-55 text-right mt-0.5">{m.time}</div>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="p-3 border-t border-current/10 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isAi ? `Ask ${app.name}…` : `Message in ${app.name}…`}
          className={`flex-1 px-3.5 py-2 rounded-full text-xs outline-none ${isDark ? 'bg-white/10 text-white' : 'bg-slate-200 text-slate-900'}`}
        />
        <button
          type="submit"
          style={{ backgroundColor: app.gradient[1] }}
          className="w-8 h-8 rounded-full text-slate-950 flex items-center justify-center cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}

/* ──────────────── 13. Social Feed (Instagram / X / Reddit / Pinterest) ──────────────── */
function SocialFeedWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [posts, setPosts] = useState([
    { id: 1, author: '@vesper_os', text: 'Eclipse wallpaper + smoked glass window snapping looks unreal on 120Hz displays.', likes: 128, liked: false, saved: false },
    { id: 2, author: '@linux_builds', text: 'Running Flatpaks, Wine/Bottles & Waydroid side by side with zero bloat.', likes: 84, liked: false, saved: false },
  ]);
  const [draft, setDraft] = useState('');

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          setPosts((p) => [{ id: Date.now(), author: '@you', text: draft.trim(), likes: 1, liked: true, saved: false }, ...p]);
          setDraft('');
        }}
        className="p-3 border-b border-current/10 flex gap-2"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Share an update on ${app.name}…`}
          className={`flex-1 px-3.5 py-2 rounded-full text-xs outline-none ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}
        />
        <button
          type="submit"
          style={{ backgroundColor: app.gradient[0] }}
          className="px-4 py-1.5 rounded-full text-xs font-semibold text-white cursor-pointer"
        >
          Post
        </button>
      </form>
      <div className="flex-1 overflow-y-auto mac-scroll p-4 space-y-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className={`rounded-2xl p-4 border space-y-2.5 text-xs ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}
          >
            <div className="font-semibold opacity-90">{post.author}</div>
            <p className="leading-relaxed opacity-80">{post.text}</p>
            <div className="flex items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() =>
                  setPosts((p) =>
                    p.map((x) => (x.id === post.id ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 } : x))
                  )
                }
                className={`inline-flex items-center gap-1 cursor-pointer ${post.liked ? 'text-rose-400 font-semibold' : 'opacity-60'}`}
              >
                <Heart className={`w-3.5 h-3.5 ${post.liked ? 'fill-current' : ''}`} /> {post.likes}
              </button>
              <button
                type="button"
                onClick={() => setPosts((p) => p.map((x) => (x.id === post.id ? { ...x, saved: !x.saved } : x)))}
                className={`inline-flex items-center gap-1 cursor-pointer ${post.saved ? 'text-sky-400' : 'opacity-60'}`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${post.saved ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────── 14. Playable 60fps Mini-Arcade inside Gaming Apps ──────────────── */
function GamingArcadeWorkspace({ app, runtimeBar }: { app: StoreApp; runtimeBar: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;

    let playerX = 240;
    let orbX = 120;
    let orbY = 0;
    let pts = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      playerX = Math.max(28, Math.min(c.width - 28, ((e.clientX - r.left) / r.width) * c.width));
    };
    c.addEventListener('pointermove', onMove);

    const loop = () => {
      ctx.fillStyle = '#070914';
      ctx.fillRect(0, 0, c.width, c.height);

      orbY += 3.8 + Math.min(5, pts * 0.18);
      if (orbY > c.height - 34 && Math.abs(orbX - playerX) < 38) {
        pts++;
        setScore(pts);
        orbY = 0;
        orbX = 30 + Math.random() * (c.width - 60);
      } else if (orbY > c.height) {
        orbY = 0;
        orbX = 30 + Math.random() * (c.width - 60);
      }

      // Glowing target orb
      ctx.beginPath();
      ctx.arc(orbX, orbY, 10, 0, Math.PI * 2);
      ctx.fillStyle = app.gradient[1];
      ctx.fill();

      // Player paddle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(playerX - 34, c.height - 26, 68, 10, 5);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener('pointermove', onMove);
    };
  }, [playing, app.gradient]);

  return (
    <div
      className="flex-1 min-h-0 flex flex-col text-white"
      style={{ background: `linear-gradient(145deg, ${app.gradient[0]}77, #070914 70%)` }}
    >
      {runtimeBar}
      <div className="flex-1 p-4 flex flex-col items-center justify-center text-center gap-4">
        {playing ? (
          <>
            <div className="flex items-center justify-between w-full max-w-lg text-xs">
              <span className="font-semibold">{app.name} · Built-in Arcade Preview</span>
              <span className="font-mono text-emerald-300">Score: {score}</span>
            </div>
            <canvas
              ref={canvasRef}
              width={480}
              height={260}
              className="w-full max-w-lg rounded-2xl border border-white/15 touch-none cursor-none"
            />
            <button
              type="button"
              onClick={() => setPlaying(false)}
              className="px-4 py-1.5 rounded-full bg-white/15 text-xs cursor-pointer"
            >
              Stop Preview
            </button>
          </>
        ) : (
          <>
            <StoreAppSquircle app={app} size={74} />
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-semibold mb-2">
                <Gamepad2 className="w-3 h-3" /> Vulkan 1.3 · {app.compat}
              </div>
              <h2 className="text-xl font-semibold">{app.name}</h2>
              <p className="text-xs text-white/65 mt-1 max-w-sm">{app.compatNote}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setScore(0);
                setPlaying(true);
              }}
              style={{ backgroundColor: app.gradient[1] }}
              className="px-6 py-2.5 rounded-full text-xs font-bold text-slate-950 hover:scale-105 transition cursor-pointer"
            >
              ▶ Launch Mini-Arcade (Catch Orbs)
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ──────────────── 15. Duolingo Language Quiz ──────────────── */
function QuizWorkspace({ isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const qs = [
    { prompt: 'Spanish for "Hello"', opts: ['Hola', 'Gracias', 'Noche'], ans: 'Hola' },
    { prompt: 'Japanese for "Thank you"', opts: ['Konnichiwa', 'Arigatou', 'Sayonara'], ans: 'Arigatou' },
    { prompt: 'French for "Evening star"', opts: ['Étoile du soir', 'Bonjour', 'Soleil'], ans: 'Étoile du soir' },
  ];
  const [i, setI] = useState(0);
  const [streak, setStreak] = useState(0);
  const q = qs[i % qs.length];

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 p-6 flex flex-col items-center justify-center gap-4 text-center">
        <div className="text-xs font-bold text-emerald-400">Streak: {streak} 🔥</div>
        <h3 className="text-lg font-semibold">{q.prompt}</h3>
        <div className="grid gap-2 w-full max-w-xs">
          {q.opts.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => {
                setStreak((s) => (o === q.ans ? s + 1 : 0));
                setI((x) => x + 1);
              }}
              className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${isDark ? 'bg-white/[0.06] hover:bg-emerald-500/20 border-white/12' : 'bg-white border-slate-200 hover:bg-emerald-50'}`}
            >
              {o}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 16. Interactive Utility / Bridge Suite (Remaining Apps) ──────────────── */
function SmartUtilityWorkspace({ app, isDark, runtimeBar }: { app: StoreApp; isDark: boolean; runtimeBar: React.ReactNode }) {
  const [q, setQ] = useState('');
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(app.features.map((f) => [f, true]))
  );
  const [copied, setCopied] = useState(false);

  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return STORE_CATALOG.slice(0, 6);
    return STORE_CATALOG.filter((a) => a.name.toLowerCase().includes(t) || a.id.toLowerCase().includes(t)).slice(0, 8);
  }, [q]);

  const cliCmd =
    app.backend === 'flatpak' || app.backend === 'proton'
      ? `flatpak run ${app.installRef}`
      : app.backend === 'waydroid'
      ? `vesper-pkg play ${app.installRef}`
      : app.backend === 'apt'
      ? `vesper-pkg install ${app.slug}`
      : `vesper-pkg install ${app.slug}`;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {runtimeBar}
      <div className="flex-1 overflow-y-auto mac-scroll p-5 space-y-4 max-w-xl mx-auto w-full">
        <div className="flex items-center gap-4">
          <StoreAppSquircle app={app} size={62} />
          <div>
            <h2 className="text-lg font-semibold">{app.name}</h2>
            <p className="text-xs opacity-60">{app.tagline}</p>
          </div>
        </div>

        <div className={`rounded-2xl p-3.5 border space-y-2.5 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="text-[11px] font-semibold flex items-center gap-1.5 opacity-75">
            <Sliders className="w-3.5 h-3.5" /> Interactive Feature Controls
          </div>
          {app.features.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setToggles((p) => ({ ...p, [f]: !p[f] }))}
              className="w-full flex items-center justify-between text-xs py-1 cursor-pointer"
            >
              <span>{f}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  toggles[f] ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 opacity-50'
                }`}
              >
                {toggles[f] ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </div>

        <div className={`rounded-2xl p-3.5 border space-y-2 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 text-xs">
            <Search className="w-3.5 h-3.5 opacity-50" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Quick lookup in ${app.name}…`}
              className="w-full bg-transparent outline-none"
            />
          </div>
          <div className="divide-y divide-current/5 text-[11px]">
            {hits.map((h) => (
              <div key={h.slug} className="py-1.5 flex items-center justify-between opacity-80">
                <span className="font-medium truncate">{h.name}</span>
                <span className="font-mono text-[10px] opacity-50">{h.size}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`rounded-xl px-3.5 py-2.5 font-mono text-[11px] border flex items-center justify-between gap-2 ${isDark ? 'bg-black/40 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
          <span className="truncate">$ {cliCmd}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(cliCmd).catch(() => {});
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            }}
            className="cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 opacity-60" />}
          </button>
        </div>
      </div>
    </div>
  );
}
