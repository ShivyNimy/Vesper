import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Folder,
  FolderPlus,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Network,
  Plus,
  Printer,
  Send,
  Star,
  Trash2,
  Underline,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { WorkspaceCommonProps } from './BrowserAndDev';

/* ══════════════════════ 1. RICH WYSIWYG WORD PROCESSOR ══════════════════════ */
export function WordProcessorWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const key = `vesper_docs_v2_${app.slug}`;
  const [docs, setDocs] = useState<Array<{ id: string; title: string; html: string }>>(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) return JSON.parse(s);
    } catch {
      /* ignore */
    }
    return [
      {
        id: 'd1',
        title: `${app.name} Document`,
        html: `<h1>${app.name} — Ready to Write</h1><p>Format text with <b>bold</b>, <i>italic</i>, <u>underline</u>, headings, lists, and colors. Export as <b>.doc</b>, <b>.html</b>, or print straight to PDF.</p><ul><li>Auto-saved locally in Vesper OS</li><li>Create multiple documents from the sidebar</li></ul>`,
      },
    ];
  });
  const [activeId, setActiveId] = useState(docs[0]?.id ?? 'd1');
  const active = docs.find((d) => d.id === activeId) ?? docs[0];
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(docs));
    } catch {
      /* ignore */
    }
  }, [key, docs]);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== active.html) {
      editorRef.current.innerHTML = active.html;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.id]);

  const exec = (cmd: string, val?: string) => {
    document.execCommand(cmd, false, val);
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setDocs((p) => p.map((d) => (d.id === active.id ? { ...d, html } : d)));
    }
  };

  const plainText = active.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = plainText ? plainText.split(' ').length : 0;

  const exportDoc = (ext: 'doc' | 'html' | 'txt') => {
    const content =
      ext === 'txt'
        ? plainText
        : `<!doctype html><html><head><meta charset="utf-8"><title>${active.title}</title></head><body style="font-family:system-ui;max-width:760px;margin:40px auto;line-height:1.6">${active.html}</body></html>`;
    const blob = new Blob([content], { type: ext === 'doc' ? 'application/msword' : 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${active.title.replace(/\s+/g, '_')}.${ext}`;
    a.click();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      {/* Formatting Ribbon */}
      <div className={`px-3 py-1.5 border-b flex flex-wrap items-center gap-1 ${isDark ? 'bg-black/30 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
        <button type="button" onClick={() => exec('bold')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('italic')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('underline')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer" title="Underline"><Underline className="w-3.5 h-3.5" /></button>
        <span className="w-px h-4 bg-current/15 mx-0.5" />
        <button type="button" onClick={() => exec('formatBlock', 'H1')} className="px-1.5 py-1 rounded hover:bg-current/12 font-bold cursor-pointer">H1</button>
        <button type="button" onClick={() => exec('formatBlock', 'H2')} className="px-1.5 py-1 rounded hover:bg-current/12 font-bold cursor-pointer">H2</button>
        <button type="button" onClick={() => exec('formatBlock', 'P')} className="px-1.5 py-1 rounded hover:bg-current/12 cursor-pointer">P</button>
        <span className="w-px h-4 bg-current/15 mx-0.5" />
        <button type="button" onClick={() => exec('justifyLeft')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer"><AlignLeft className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('justifyCenter')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer"><AlignCenter className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('justifyRight')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer"><AlignRight className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('insertUnorderedList')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer"><List className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('insertOrderedList')} className="p-1.5 rounded hover:bg-current/12 cursor-pointer"><ListOrdered className="w-3.5 h-3.5" /></button>
        <input type="color" onChange={(e) => exec('foreColor', e.target.value)} className="w-5 h-5 bg-transparent border-0 cursor-pointer ml-1" title="Text color" />
        <div className="ml-auto flex items-center gap-1">
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.html,.htm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                const id = `d-${Date.now()}`;
                const raw = String(r.result ?? '');
                const html = f.name.endsWith('.html') ? raw : `<p>${raw.replace(/\n/g, '<br/>')}</p>`;
                setDocs((p) => [...p, { id, title: f.name, html }]);
                setActiveId(id);
              };
              r.readAsText(f);
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="px-2 py-1 rounded bg-current/10 hover:bg-current/18 cursor-pointer">Open</button>
          <button type="button" onClick={() => exportDoc('doc')} className="px-2 py-1 rounded bg-sky-500 text-white font-semibold cursor-pointer">.doc</button>
          <button type="button" onClick={() => exportDoc('html')} className="px-2 py-1 rounded bg-current/10 cursor-pointer">.html</button>
          <button type="button" onClick={() => window.print()} className="p-1.5 rounded bg-current/10 cursor-pointer" title="Print / PDF"><Printer className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex">
        <aside className={`hidden sm:flex flex-col w-44 border-r p-2 gap-1 shrink-0 ${isDark ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
          <button
            type="button"
            onClick={() => {
              const id = `d-${Date.now()}`;
              setDocs((p) => [...p, { id, title: `Untitled ${p.length + 1}`, html: '<h1>Untitled Document</h1><p>Start typing…</p>' }]);
              setActiveId(id);
            }}
            className="w-full py-1.5 rounded-lg bg-sky-500/20 text-sky-400 font-semibold flex items-center justify-center gap-1 cursor-pointer mb-1"
          >
            <Plus className="w-3.5 h-3.5" /> New Doc
          </button>
          {docs.map((d) => (
            <div
              key={d.id}
              onClick={() => setActiveId(d.id)}
              className={`flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer ${d.id === active.id ? 'bg-sky-500/20 font-semibold' : 'hover:bg-current/8 opacity-75'}`}
            >
              <span className="truncate">{d.title}</span>
              {docs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const rest = docs.filter((x) => x.id !== d.id);
                    setDocs(rest);
                    if (activeId === d.id) setActiveId(rest[0].id);
                  }}
                  className="opacity-45 hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </aside>

        <div className="flex-1 min-h-0 overflow-y-auto mac-scroll p-4 sm:p-6 flex flex-col items-center">
          <input
            value={active.title}
            onChange={(e) => setDocs((p) => p.map((d) => (d.id === active.id ? { ...d, title: e.target.value } : d)))}
            className="w-full max-w-2xl mb-3 text-sm font-semibold bg-transparent outline-none opacity-75"
          />
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => {
              const html = e.currentTarget.innerHTML;
              setDocs((p) => p.map((d) => (d.id === active.id ? { ...d, html } : d)));
            }}
            className={`w-full max-w-2xl min-h-[340px] rounded-xl p-6 sm:p-8 shadow-xl outline-none text-sm leading-relaxed space-y-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 ${
              isDark ? 'bg-[#141926] text-white border border-white/10' : 'bg-white text-slate-900 border border-slate-200'
            }`}
          />
        </div>
      </div>
      <div className="px-4 py-1 border-t border-current/10 text-[10.5px] opacity-55 flex justify-between">
        <span>{words} words · {plainText.length} characters</span>
        <span>Auto-saved</span>
      </div>
    </div>
  );
}

/* ══════════════════════ 2. NOTION / OBSIDIAN KNOWLEDGE BASE + GRAPH ══════════════════════ */
export function KnowledgeBaseWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const key = `vesper_kb_${app.slug}`;
  const [pages, setPages] = useState<Array<{ id: string; title: string; body: string; links: string[] }>>(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) return JSON.parse(s);
    } catch {
      /* ignore */
    }
    return [
      { id: 'home', title: 'Home Hub', body: '# Welcome to ' + app.name + '\n- [x] Install Vesper OS\n- [ ] Organize [[Projects]]\n- [ ] Review [[Roadmap]]\n\nWrite markdown & link pages with [[Page Name]].', links: ['Projects', 'Roadmap'] },
      { id: 'proj', title: 'Projects', body: '# Active Projects\n- [x] Vesper Kernel 0.1-alpha\n- [ ] Build custom theme\n\nBack to [[Home Hub]].', links: ['Home Hub'] },
      { id: 'road', title: 'Roadmap', body: '# 2026 Roadmap\n- [x] 102 Store Apps\n- [x] Interactive Lock Screen & Widgets\n\nSee [[Projects]].', links: ['Projects'] },
    ];
  });
  const [activeId, setActiveId] = useState(pages[0].id);
  const [view, setView] = useState<'edit' | 'preview' | 'graph'>('edit');
  const active = pages.find((p) => p.id === activeId) ?? pages[0];

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(pages));
    } catch {
      /* ignore */
    }
  }, [key, pages]);

  const updateBody = (body: string) => {
    const links = [...body.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]);
    setPages((p) => p.map((pg) => (pg.id === active.id ? { ...pg, body, links } : pg)));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex">
        <aside className={`w-40 sm:w-48 border-r p-2.5 space-y-1 shrink-0 ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
          <button
            type="button"
            onClick={() => {
              const id = `pg-${Date.now()}`;
              setPages((p) => [...p, { id, title: `Note ${p.length + 1}`, body: `# Note ${p.length + 1}\n- [ ] First task\n`, links: [] }]);
              setActiveId(id);
              setView('edit');
            }}
            className="w-full py-1.5 rounded-lg bg-purple-500/20 text-purple-300 font-semibold mb-1.5 cursor-pointer"
          >
            + New Page
          </button>
          {pages.map((pg) => (
            <button
              key={pg.id}
              type="button"
              onClick={() => { setActiveId(pg.id); if (view === 'graph') setView('edit'); }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg truncate cursor-pointer ${pg.id === active.id ? 'bg-purple-500/20 font-semibold' : 'hover:bg-current/8 opacity-75'}`}
            >
              📄 {pg.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setView(view === 'graph' ? 'edit' : 'graph')}
            className={`w-full mt-3 py-1.5 rounded-lg border flex items-center justify-center gap-1.5 cursor-pointer ${view === 'graph' ? 'border-purple-400 bg-purple-500/25 text-purple-200 font-semibold' : 'border-current/15 opacity-75'}`}
          >
            <Network className="w-3.5 h-3.5" /> Graph View
          </button>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="px-4 py-2 border-b border-current/10 flex items-center justify-between gap-2">
            <input
              value={active.title}
              onChange={(e) => setPages((p) => p.map((pg) => (pg.id === active.id ? { ...pg, title: e.target.value } : pg)))}
              className="font-bold text-sm bg-transparent outline-none flex-1"
            />
            <div className="flex gap-1">
              {(['edit', 'preview', 'graph'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setView(m)} className={`px-2.5 py-1 rounded-full capitalize text-[11px] cursor-pointer ${view === m ? 'bg-purple-500 text-white font-semibold' : 'bg-current/10'}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          {view === 'graph' ? (
            <div className="flex-1 flex items-center justify-center p-4">
              <svg viewBox="0 0 420 260" className="w-full h-full max-w-lg">
                {pages.map((pg, i) => {
                  const angle = (i / pages.length) * Math.PI * 2 - Math.PI / 2;
                  const x = 210 + Math.cos(angle) * 92;
                  const y = 130 + Math.sin(angle) * 75;
                  return pg.links.map((lk) => {
                    const ti = pages.findIndex((p) => p.title.toLowerCase() === lk.toLowerCase());
                    if (ti < 0) return null;
                    const a2 = (ti / pages.length) * Math.PI * 2 - Math.PI / 2;
                    return <line key={`${pg.id}-${ti}`} x1={x} y1={y} x2={210 + Math.cos(a2) * 92} y2={130 + Math.sin(a2) * 75} stroke="#a855f7" strokeOpacity="0.5" strokeWidth="1.5" />;
                  });
                })}
                {pages.map((pg, i) => {
                  const angle = (i / pages.length) * Math.PI * 2 - Math.PI / 2;
                  const x = 210 + Math.cos(angle) * 92;
                  const y = 130 + Math.sin(angle) * 75;
                  return (
                    <g key={pg.id} onClick={() => { setActiveId(pg.id); setView('edit'); }} className="cursor-pointer">
                      <circle cx={x} cy={y} r={pg.id === active.id ? 14 : 10} fill={pg.id === active.id ? '#a855f7' : '#6366f1'} />
                      <text x={x} y={y + 25} textAnchor="middle" fill="currentColor" fontSize="11">{pg.title}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : view === 'edit' ? (
            <textarea value={active.body} onChange={(e) => updateBody(e.target.value)} className="flex-1 p-5 bg-transparent font-mono text-xs leading-6 outline-none resize-none mac-scroll" />
          ) : (
            <div className="flex-1 p-5 overflow-auto mac-scroll space-y-2 text-sm">
              {active.body.split('\n').map((line, li) => {
                if (line.startsWith('# ')) return <h1 key={li} className="text-xl font-bold pt-1">{line.slice(2)}</h1>;
                if (line.startsWith('## ')) return <h2 key={li} className="text-base font-bold pt-1">{line.slice(3)}</h2>;
                if (line.startsWith('- [ ] ') || line.startsWith('- [x] ')) {
                  const done = line.startsWith('- [x] ');
                  return (
                    <label key={li} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => {
                          const lines = active.body.split('\n');
                          lines[li] = (done ? '- [ ] ' : '- [x] ') + line.slice(6);
                          updateBody(lines.join('\n'));
                        }}
                        className="accent-purple-500"
                      />
                      <span className={done ? 'line-through opacity-50' : ''}>{line.slice(6)}</span>
                    </label>
                  );
                }
                return <p key={li} className="opacity-85 leading-relaxed">{line || '\u00A0'}</p>;
              })}
              {active.links.length > 0 && (
                <div className="pt-4 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="opacity-50">Links:</span>
                  {active.links.map((lk) => (
                    <button
                      key={lk}
                      type="button"
                      onClick={() => {
                        const hit = pages.find((p) => p.title.toLowerCase() === lk.toLowerCase());
                        if (hit) setActiveId(hit.id);
                      }}
                      className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 cursor-pointer"
                    >
                      [[{lk}]]
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 3. EXCEL (12×6 FORMULAS + CHART + CSV) & POWER BI ══════════════════════ */
const COLS = ['A', 'B', 'C', 'D', 'E', 'F'];

function evalFormula(raw: string, grid: string[][], depth = 0): string {
  if (!raw.startsWith('=') || depth > 5) return raw;
  const expr = raw.slice(1).trim().toUpperCase();
  const fnMatch = expr.match(/^(SUM|AVG|MIN|MAX|COUNT)\(([A-F])(\d+):([A-F])(\d+)\)$/);
  if (fnMatch) {
    const [, fn, c1, r1, c2, r2] = fnMatch;
    const x1 = c1.charCodeAt(0) - 65, x2 = c2.charCodeAt(0) - 65;
    const y1 = Number(r1) - 1, y2 = Number(r2) - 1;
    const nums: number[] = [];
    for (let r = Math.min(y1, y2); r <= Math.max(y1, y2); r++) {
      for (let c = Math.min(x1, x2); c <= Math.max(x1, x2); c++) {
        const v = parseFloat(evalFormula(grid[r]?.[c] ?? '', grid, depth + 1));
        if (!Number.isNaN(v)) nums.push(v);
      }
    }
    if (!nums.length) return '0';
    if (fn === 'COUNT') return String(nums.length);
    if (fn === 'MIN') return String(Math.min(...nums));
    if (fn === 'MAX') return String(Math.max(...nums));
    const sum = nums.reduce((a, b) => a + b, 0);
    return fn === 'AVG' ? (sum / nums.length).toFixed(2) : String(Number(sum.toFixed(4)));
  }
  const resolved = expr.replace(/\b([A-F])(\d+)\b/g, (_m, col, row) => {
    const v = parseFloat(evalFormula(grid[Number(row) - 1]?.[col.charCodeAt(0) - 65] ?? '0', grid, depth + 1));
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

export function SpreadsheetWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const isBi = app.slug === 'power-bi';
  const [grid, setGrid] = useState<string[][]>([
    ['Category', 'Q1', 'Q2', 'Q3', 'Q4', 'Total'],
    ['Linux Apps', '33', '42', '58', '74', '=SUM(B2:E2)'],
    ['Windows Wine', '30', '39', '51', '68', '=SUM(B3:E3)'],
    ['Android Play', '39', '54', '71', '95', '=SUM(B4:E4)'],
    ['Cloud Tools', '18', '24', '33', '45', '=SUM(B5:E5)'],
    ['Grand Total', '=SUM(B2:B5)', '=SUM(C2:C5)', '=SUM(D2:D5)', '=SUM(E2:E5)', '=SUM(F2:F5)'],
    ['Average', '=AVG(B2:B5)', '=AVG(C2:C5)', '=AVG(D2:D5)', '=AVG(E2:E5)', '=AVG(F2:F5)'],
    ['Max', '=MAX(B2:B5)', '=MAX(C2:C5)', '=MAX(D2:D5)', '=MAX(E2:E5)', '=MAX(F2:F5)'],
  ]);
  const [sel, setSel] = useState<[number, number]>([1, 5]);
  const [showChart, setShowChart] = useState(isBi);
  const fileRef = useRef<HTMLInputElement>(null);

  const setCell = (r: number, c: number, val: string) =>
    setGrid((p) => p.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? val : v)) : row)));

  const chartBars = useMemo(() => {
    return grid.slice(1, 5).map((r) => ({
      label: r[0] || 'Row',
      value: Math.max(0, parseFloat(evalFormula(r[5] ?? '0', grid)) || 0),
    }));
  }, [grid]);
  const maxBar = Math.max(1, ...chartBars.map((b) => b.value));

  const exportCsv = () => {
    const csv = grid.map((r) => r.map((c) => `"${evalFormula(c, grid).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${app.slug}-sheet.csv`;
    a.click();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className={`px-3 py-1.5 border-b flex items-center gap-2 flex-wrap ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
        <span className="font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
          {COLS[sel[1]]}{sel[0] + 1}
        </span>
        <input
          value={grid[sel[0]]?.[sel[1]] ?? ''}
          onChange={(e) => setCell(sel[0], sel[1], e.target.value)}
          placeholder="Value or =SUM(B2:E2), =AVG(), =MIN(), =MAX()"
          className="flex-1 min-w-[140px] bg-transparent font-mono outline-none"
        />
        <button type="button" onClick={() => setGrid((p) => [...p, Array(COLS.length).fill('')])} className="px-2 py-1 rounded bg-current/10 cursor-pointer">+ Row</button>
        <button type="button" onClick={() => setShowChart((v) => !v)} className={`px-2 py-1 rounded cursor-pointer ${showChart ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-current/10'}`}>Chart</button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              const rows = String(r.result ?? '').trim().split(/\r?\n/).slice(0, 20).map((line) => {
                const parts = line.split(',').map((x) => x.replace(/^"|"$/g, '').trim());
                return Array.from({ length: COLS.length }, (_, i) => parts[i] ?? '');
              });
              if (rows.length) setGrid(rows);
            };
            r.readAsText(f);
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} className="px-2 py-1 rounded bg-current/10 cursor-pointer">Import CSV</button>
        <button type="button" onClick={exportCsv} className="px-2 py-1 rounded bg-emerald-500 text-slate-950 font-bold cursor-pointer">Export CSV</button>
      </div>

      <div className="flex-1 overflow-auto mac-scroll p-3 space-y-4">
        {showChart && (
          <div className={`p-4 rounded-2xl border space-y-2.5 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="font-semibold text-[11px] uppercase tracking-wider opacity-65">Live Chart (Column F Totals)</div>
            <div className="space-y-2">
              {chartBars.map((b, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-24 truncate text-[11px]">{b.label}</span>
                  <div className="flex-1 h-5 rounded-full bg-current/10 overflow-hidden">
                    <div
                      style={{ width: `${(b.value / maxBar) * 100}%`, backgroundColor: ['#38bdf8', '#7c8cff', '#34d399', '#f5b06e'][i % 4] }}
                      className="h-full rounded-full transition-all duration-300"
                    />
                  </div>
                  <span className="w-12 text-right font-mono font-bold tabular-nums">{b.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <table className="w-full border-collapse min-w-[480px]">
          <thead>
            <tr>
              <th className="w-8 p-1.5 opacity-45 font-mono">#</th>
              {COLS.map((c) => <th key={c} className={`p-1.5 font-mono border ${isDark ? 'border-white/10 bg-white/[0.04]' : 'border-slate-200 bg-slate-100'}`}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, ri) => (
              <tr key={ri}>
                <td className="p-1 text-center font-mono opacity-45">{ri + 1}</td>
                {row.map((raw, ci) => {
                  const active = sel[0] === ri && sel[1] === ci;
                  return (
                    <td key={ci} onClick={() => setSel([ri, ci])} className={`p-0 border ${active ? 'ring-2 ring-emerald-400 border-emerald-400' : isDark ? 'border-white/10' : 'border-slate-200'}`}>
                      <input
                        value={active ? raw : evalFormula(raw, grid)}
                        onFocus={() => setSel([ri, ci])}
                        onChange={(e) => setCell(ri, ci, e.target.value)}
                        className={`w-full px-2 py-1.5 bg-transparent outline-none tabular-nums ${ri === 0 || ci === 5 ? 'font-semibold' : ''}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ══════════════════════ 4. POWERPOINT DECK + PRESENT MODE ══════════════════════ */
const THEMES = [
  'linear-gradient(135deg,#1e1b4b,#0f172a)',
  'linear-gradient(135deg,#7c2d12,#1c1917)',
  'linear-gradient(135deg,#064e3b,#090d16)',
  'linear-gradient(135deg,#0c4a6e,#1e1b4b)',
];

export function SlidesWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [slides, setSlides] = useState([
    { title: 'Vesper OS 1.0 Twilight', body: 'Fluid desktop uniting Linux, Microsoft Store & Play Store apps.', theme: 0 },
    { title: '102 Interactive Apps', body: '• Live HTML/JS IDE & Photopea\n• Formula spreadsheets & PDF viewer\n• Web Audio beat maker & YouTube player', theme: 3 },
    { title: 'Standalone Installer', body: 'Debian 12 LTS ISO builder + freestanding x86 bare-metal microkernel.', theme: 2 },
  ]);
  const [idx, setIdx] = useState(0);
  const [presenting, setPresenting] = useState(false);
  const cur = slides[idx] ?? slides[0];

  if (presenting) {
    return (
      <div
        onClick={() => setIdx((i) => (i + 1) % slides.length)}
        style={{ background: THEMES[cur.theme] }}
        className="flex-1 min-h-0 flex flex-col items-center justify-center p-10 text-white text-center relative cursor-pointer select-none"
      >
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-2xl">{cur.title}</h1>
        <p className="mt-5 text-sm sm:text-lg opacity-85 whitespace-pre-line max-w-xl leading-relaxed">{cur.body}</p>
        <div className="absolute bottom-4 inset-x-6 flex items-center justify-between text-xs opacity-75" onClick={(e) => e.stopPropagation()}>
          <div className="flex gap-2">
            <button type="button" onClick={() => setIdx((i) => Math.max(0, i - 1))} className="p-1.5 rounded-full bg-white/15 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
            <button type="button" onClick={() => setIdx((i) => Math.min(slides.length - 1, i + 1))} className="p-1.5 rounded-full bg-white/15 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
          </div>
          <span>Slide {idx + 1} / {slides.length}</span>
          <button type="button" onClick={() => setPresenting(false)} className="px-3 py-1 rounded-full bg-white/20 font-semibold cursor-pointer">Exit Present</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 ${isDark ? 'border-white/10 bg-black/25' : 'border-slate-200 bg-slate-100'}`}>
        <div className="flex items-center gap-1.5">
          {THEMES.map((g, ti) => (
            <button key={ti} type="button" onClick={() => setSlides((p) => p.map((s, i) => (i === idx ? { ...s, theme: ti } : s)))} style={{ background: g }} className={`w-6 h-4 rounded border cursor-pointer ${cur.theme === ti ? 'border-white ring-1 ring-white' : 'border-white/25'}`} />
          ))}
        </div>
        <button type="button" onClick={() => setPresenting(true)} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-orange-500 text-white font-semibold cursor-pointer">
          <Maximize2 className="w-3 h-3" /> Present
        </button>
      </div>
      <div className="flex-1 min-h-0 flex">
        <aside className={`w-32 sm:w-40 border-r p-2 space-y-2 overflow-y-auto shrink-0 ${isDark ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
          {slides.map((s, i) => (
            <button key={i} type="button" onClick={() => setIdx(i)} style={{ background: THEMES[s.theme] }} className={`w-full aspect-[16/10] rounded-lg p-2 text-left text-white text-[9px] border-2 cursor-pointer ${i === idx ? 'border-orange-400' : 'border-transparent opacity-70'}`}>
              <div className="font-bold truncate">{i + 1}. {s.title}</div>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSlides((p) => [...p, { title: `Slide ${p.length + 1}`, body: 'Add bullet points…', theme: p.length % THEMES.length }]);
              setIdx(slides.length);
            }}
            className="w-full py-1.5 rounded-lg bg-orange-500/20 text-orange-400 font-semibold cursor-pointer"
          >
            + Add Slide
          </button>
        </aside>
        <div className="flex-1 p-5 flex items-center justify-center">
          <div style={{ background: THEMES[cur.theme] }} className="w-full max-w-xl aspect-[16/10] rounded-2xl p-6 sm:p-10 text-white flex flex-col justify-center gap-3 shadow-2xl">
            <input value={cur.title} onChange={(e) => setSlides((p) => p.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)))} className="text-xl sm:text-3xl font-bold bg-transparent outline-none" />
            <textarea value={cur.body} onChange={(e) => setSlides((p) => p.map((s, i) => (i === idx ? { ...s, body: e.target.value } : s)))} rows={4} className="text-xs sm:text-sm opacity-90 bg-transparent outline-none resize-none leading-relaxed" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 5. MAIL CLIENT (OUTLOOK / THUNDERBIRD) ══════════════════════ */
export function MailWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const [folder, setFolder] = useState<'inbox' | 'sent' | 'starred'>('inbox');
  const [msgs, setMsgs] = useState([
    { id: 1, folder: 'inbox', from: 'Vesper OS Team', to: 'you@vesper.local', subject: 'Welcome to Vesper OS 1.0 Twilight', body: `Your ${app.name} desktop workspace is active. Compose drafts, reply, star important mail, and connect IMAP/Exchange on installed Vesper OS.`, starred: true, time: '09:15' },
    { id: 2, folder: 'inbox', from: 'Vesper Store', to: 'you@vesper.local', subject: 'All 102 apps ready across Linux, Windows & Android', body: 'Open Vesper Store anytime to search Flathub, APT, F-Droid, WinGet, Google Play & Microsoft Store.', starred: false, time: 'Yesterday' },
  ]);
  const [selId, setSelId] = useState<number>(1);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState({ to: '', subject: '', body: '' });

  const shown = msgs.filter((m) => (folder === 'starred' ? m.starred : m.folder === folder));
  const cur = shown.find((m) => m.id === selId) ?? shown[0];

  const sendMail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.to.trim() || !draft.subject.trim()) return;
    const id = Date.now();
    setMsgs((p) => [{ id, folder: 'sent', from: 'You', to: draft.to, subject: draft.subject, body: draft.body, starred: false, time: 'Just now' }, ...p]);
    setDraft({ to: '', subject: '', body: '' });
    setComposing(false);
    setFolder('sent');
    setSelId(id);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
        <aside className={`sm:w-36 border-b sm:border-b-0 sm:border-r p-2 flex sm:flex-col gap-1 shrink-0 ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
          <button type="button" onClick={() => setComposing(true)} className="px-3 py-1.5 rounded-lg bg-sky-500 text-white font-semibold cursor-pointer">+ Compose</button>
          {(['inbox', 'starred', 'sent'] as const).map((f) => (
            <button key={f} type="button" onClick={() => { setFolder(f); setComposing(false); }} className={`px-3 py-1.5 rounded-lg capitalize text-left cursor-pointer ${folder === f && !composing ? 'bg-sky-500/20 font-semibold' : 'opacity-70 hover:bg-current/8'}`}>
              {f}
            </button>
          ))}
        </aside>
        <div className={`sm:w-52 border-b sm:border-b-0 sm:border-r p-2 space-y-1 overflow-y-auto shrink-0 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          {shown.map((m) => (
            <div key={m.id} onClick={() => { setSelId(m.id); setComposing(false); }} className={`p-2 rounded-xl cursor-pointer ${cur?.id === m.id && !composing ? 'bg-sky-500/18' : 'hover:bg-current/5'}`}>
              <div className="flex items-center justify-between font-semibold">
                <span className="truncate">{m.from}</span>
                <Star onClick={(e) => { e.stopPropagation(); setMsgs((p) => p.map((x) => (x.id === m.id ? { ...x, starred: !x.starred } : x))); }} className={`w-3 h-3 ${m.starred ? 'fill-amber-400 text-amber-400' : 'opacity-30'}`} />
              </div>
              <div className="text-[11px] opacity-70 truncate">{m.subject}</div>
            </div>
          ))}
          {shown.length === 0 && <div className="p-4 text-center opacity-45">Empty folder</div>}
        </div>
        <div className="flex-1 p-4 overflow-auto">
          {composing ? (
            <form onSubmit={sendMail} className="space-y-2.5 max-w-lg">
              <h3 className="font-bold text-sm">New Message</h3>
              <input value={draft.to} onChange={(e) => setDraft((p) => ({ ...p, to: e.target.value }))} placeholder="To: email@example.com" className="w-full px-3 py-1.5 rounded-lg bg-current/8 outline-none" />
              <input value={draft.subject} onChange={(e) => setDraft((p) => ({ ...p, subject: e.target.value }))} placeholder="Subject" className="w-full px-3 py-1.5 rounded-lg bg-current/8 outline-none" />
              <textarea value={draft.body} onChange={(e) => setDraft((p) => ({ ...p, body: e.target.value }))} rows={6} placeholder="Write message…" className="w-full p-3 rounded-lg bg-current/8 outline-none resize-none" />
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-sky-500 text-white font-semibold cursor-pointer">
                <Send className="w-3 h-3" /> Send (Local Preview)
              </button>
            </form>
          ) : cur ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] opacity-60">{cur.from} → {cur.to} · {cur.time}</span>
                <button type="button" onClick={() => setMsgs((p) => p.filter((x) => x.id !== cur.id))} className="opacity-50 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <h2 className="text-base font-bold">{cur.subject}</h2>
              <p className="leading-relaxed opacity-85 whitespace-pre-line">{cur.body}</p>
              <button
                type="button"
                onClick={() => { setDraft({ to: cur.from, subject: `Re: ${cur.subject}`, body: '' }); setComposing(true); }}
                className="px-3.5 py-1.5 rounded-full bg-current/10 hover:bg-current/18 font-semibold cursor-pointer"
              >
                Reply
              </button>
            </div>
          ) : (
            <div className="opacity-45">Select a message</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 6. ACROBAT REAL LOCAL PDF VIEWER ══════════════════════ */
export function PdfReaderWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [name, setName] = useState('Vesper_OS_1.0_Manual.pdf');
  const [zoom, setZoom] = useState(100);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 ${isDark ? 'bg-black/30 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
        <span className="font-mono text-[11px] truncate">{name}</span>
        <div className="flex items-center gap-1.5">
          {!pdfUrl && (
            <>
              <button type="button" onClick={() => setZoom((z) => Math.max(70, z - 10))} className="px-2 py-0.5 rounded bg-current/10 cursor-pointer">-</button>
              <span className="font-mono text-[10.5px] w-10 text-center">{zoom}%</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(150, z + 10))} className="px-2 py-0.5 rounded bg-current/10 cursor-pointer">+</button>
            </>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setPdfUrl(URL.createObjectURL(f));
                setName(f.name);
              }
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-600 text-white font-semibold cursor-pointer">
            <Upload className="w-3 h-3" /> Open PDF
          </button>
        </div>
      </div>
      {pdfUrl ? (
        <iframe src={pdfUrl} title={name} className="flex-1 w-full border-0 bg-neutral-900" />
      ) : (
        <div className="flex-1 overflow-auto mac-scroll p-6 bg-[#1a1d26] flex justify-center">
          <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }} className="w-full max-w-xl bg-white text-slate-900 rounded-md shadow-2xl p-8 sm:p-10 space-y-4 h-fit">
            <div className="text-[10px] uppercase tracking-widest text-indigo-600 font-bold">Vesper OS Official Guide</div>
            <h1 className="text-2xl font-extrabold">Vesper OS 1.0 &ldquo;Twilight&rdquo;</h1>
            <p className="text-xs leading-relaxed text-slate-600">
              Drop or open any real <b>.pdf</b> file using the red <b>Open PDF</b> button above to render it directly using your browser&apos;s native PDF engine.
            </p>
            <hr />
            <h2 className="text-sm font-bold">Quick Keyboard Shortcuts</h2>
            <ul className="text-xs text-slate-700 space-y-1 list-disc pl-5">
              <li><b>Ctrl + K</b> — Quick Search across apps, files &amp; math</li>
              <li><b>Alt + S / T / F</b> — Open Store, Terminal, or Files</li>
              <li><b>Alt + ArrowLeft / Right / Up</b> — Snap &amp; maximize windows</li>
              <li><b>Alt + L</b> — Lock Screen (customize password in Settings)</li>
            </ul>
            <h2 className="text-sm font-bold pt-2">Installing on Real Hardware</h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Download the Debian 12 ISO builder kit or the standalone compiled x86 bare-metal microkernel image (<code className="bg-slate-100 px-1 rounded">vesper-baremetal-0.1-x86.img</code>) from the Vesper menu.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════ 7. GOOGLE DRIVE (LOCAL SANDBOX DRIVE) ══════════════════════ */
export function CloudDriveWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [items, setItems] = useState<Array<{ id: string; name: string; kind: 'folder' | 'file'; size: string; url?: string; starred: boolean }>>([
    { id: 'f1', name: 'Wallpapers', kind: 'folder', size: '—', starred: true },
    { id: 'f2', name: 'Projects', kind: 'folder', size: '—', starred: false },
    { id: 'f3', name: 'obsidian-bloom.jpg', kind: 'file', size: '36 KB', url: '/wallpapers/obsidian-bloom.jpg', starred: true },
    { id: 'f4', name: 'SHA256SUMS.txt', kind: 'file', size: '0.5 KB', url: '/downloads/SHA256SUMS.txt', starred: false },
  ]);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="px-4 py-2 border-b border-current/10 flex items-center justify-between gap-2 flex-wrap">
        <span className="font-semibold">My Drive <span className="text-[10px] opacity-50 font-normal">(local browser storage)</span></span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setItems((p) => [{ id: `fld-${Date.now()}`, name: `New Folder ${p.length}`, kind: 'folder', size: '—', starred: false }, ...p])}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-current/10 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Folder
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              files.forEach((f) =>
                setItems((p) => [
                  { id: `up-${Date.now()}-${f.name}`, name: f.name, kind: 'file', size: `${(f.size / 1024).toFixed(1)} KB`, url: URL.createObjectURL(f), starred: false },
                  ...p,
                ])
              );
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500 text-white font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Upload Files
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto mac-scroll p-3 space-y-1.5">
        {items.map((it) => (
          <div key={it.id} className={`flex items-center justify-between px-3 py-2.5 rounded-xl border ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              {it.kind === 'folder' ? <Folder className="w-4 h-4 text-amber-400 shrink-0" /> : <FileText className="w-4 h-4 text-sky-400 shrink-0" />}
              <span className="truncate font-medium">{it.name}</span>
              <span className="text-[10px] opacity-45 shrink-0">{it.size}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, starred: !x.starred } : x)))} className="cursor-pointer">
                <Star className={`w-3.5 h-3.5 ${it.starred ? 'fill-amber-400 text-amber-400' : 'opacity-30'}`} />
              </button>
              {it.url && (
                <a href={it.url} download={it.name} className="opacity-65 hover:opacity-100">
                  <Download className="w-3.5 h-3.5" />
                </a>
              )}
              <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="opacity-45 hover:text-rose-400 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════ 8. DUOLINGO MULTI-LANGUAGE QUIZ + SPEECH ══════════════════════ */
const DUO_BANK: Record<string, Array<{ q: string; opts: string[]; ans: string; lang: string }>> = {
  Spanish: [
    { q: 'Good morning', opts: ['Buenos días', 'Buenas noches', 'Hasta luego'], ans: 'Buenos días', lang: 'es-ES' },
    { q: 'Thank you very much', opts: ['Por favor', 'Muchas gracias', 'Lo siento'], ans: 'Muchas gracias', lang: 'es-ES' },
    { q: 'Water', opts: ['Fuego', 'Agua', 'Libro'], ans: 'Agua', lang: 'es-ES' },
  ],
  Japanese: [
    { q: 'Hello', opts: ['Konnichiwa', 'Sayonara', 'Sumimasen'], ans: 'Konnichiwa', lang: 'ja-JP' },
    { q: 'Thank you', opts: ['Ohayou', 'Arigatou', 'Hai'], ans: 'Arigatou', lang: 'ja-JP' },
    { q: 'Friend', opts: ['Tomodachi', 'Sakura', 'Sora'], ans: 'Tomodachi', lang: 'ja-JP' },
  ],
  French: [
    { q: 'Evening star', opts: ['Étoile du soir', 'Soleil', 'Nuage'], ans: 'Étoile du soir', lang: 'fr-FR' },
    { q: 'Welcome', opts: ['Merci', 'Bienvenue', 'Au revoir'], ans: 'Bienvenue', lang: 'fr-FR' },
    { q: 'Please', opts: ['S’il vous plaît', 'Bonjour', 'Pardon'], ans: 'S’il vous plaît', lang: 'fr-FR' },
  ],
};

export function DuolingoWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [course, setCourse] = useState<'Spanish' | 'Japanese' | 'French'>('Spanish');
  const [i, setI] = useState(0);
  const [xp, setXp] = useState(20);
  const [streak, setStreak] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const items = DUO_BANK[course];
  const cur = items[i % items.length];

  const speak = (txt: string, lang: string) => {
    try {
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = lang;
      window.speechSynthesis?.speak(u);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="px-4 py-2 border-b border-current/10 flex items-center justify-between">
        <div className="flex gap-1">
          {(['Spanish', 'Japanese', 'French'] as const).map((c) => (
            <button key={c} type="button" onClick={() => { setCourse(c); setI(0); setFeedback(null); }} className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${course === c ? 'bg-emerald-500 text-slate-950' : 'bg-current/10'}`}>
              {c}
            </button>
          ))}
        </div>
        <span className="font-bold text-amber-400">🔥 {streak} · ⚡ {xp} XP</span>
      </div>
      <div className="flex-1 p-6 flex flex-col items-center justify-center gap-4 text-center">
        <div className="text-[11px] uppercase tracking-wider opacity-55">Translate to {course}</div>
        <h2 className="text-2xl font-bold">{cur.q}</h2>
        <div className="grid gap-2.5 w-full max-w-xs">
          {cur.opts.map((o) => (
            <div key={o} className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (o === cur.ans) {
                    setXp((x) => x + 15);
                    setStreak((s) => s + 1);
                    setFeedback('✓ Correct! +15 XP');
                    speak(o, cur.lang);
                  } else {
                    setStreak(0);
                    setFeedback(`✗ Answer: ${cur.ans}`);
                  }
                  window.setTimeout(() => { setI((n) => n + 1); setFeedback(null); }, 900);
                }}
                className={`flex-1 py-2.5 px-4 rounded-xl border font-semibold cursor-pointer transition ${isDark ? 'bg-white/[0.06] hover:bg-emerald-500/20 border-white/15' : 'bg-white hover:bg-emerald-50 border-slate-200'}`}
              >
                {o}
              </button>
              <button type="button" onClick={() => speak(o, cur.lang)} className="px-2.5 rounded-xl bg-current/10 hover:bg-current/20 cursor-pointer" title="Listen">
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        {feedback && <div className={`font-bold text-sm ${feedback.startsWith('✓') ? 'text-emerald-400' : 'text-rose-400'}`}>{feedback}</div>}
      </div>
    </div>
  );
}
