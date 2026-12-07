import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Camera,
  Circle,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Film,
  Layers,
  Minus,
  Monitor,
  PaintBucket,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  Sliders,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
} from 'lucide-react';
import type { WorkspaceCommonProps } from './BrowserAndDev';

/* ══════════════════════ 1. PRO PHOTO & DESIGN STUDIO ══════════════════════ */
type ToolId = 'brush' | 'line' | 'rect' | 'circle' | 'text' | 'fill' | 'eraser';

interface LayerItem {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
}

const PALETTE = ['#ffffff', '#0f172a', '#7c8cff', '#38bdf8', '#34d399', '#facc15', '#fb923c', '#fb7185', '#a855f7'];

export function ProPhotoStudioWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const isLightroom = app.slug === 'lightroom';
  const supportsPhotopea = ['photoshop', 'gimp', 'affinity', 'figma-linux', 'canva', 'krita'].includes(app.slug);
  const [photopeaMode, setPhotopeaMode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const snapRef = useRef<ImageData | null>(null);
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [tool, setTool] = useState<ToolId>('brush');
  const [color, setColor] = useState('#7c8cff');
  const [size, setSize] = useState(6);
  const [textDraft, setTextDraft] = useState('Vesper OS');
  const [showFilters, setShowFilters] = useState(isLightroom);
  const [filters, setFilters] = useState({ brightness: 100, contrast: 100, saturate: 100, blur: 0, hue: 0, grayscale: 0 });
  const [layers, setLayers] = useState<LayerItem[]>([
    { id: 'bg', name: 'Background Canvas', visible: true, opacity: 100 },
    { id: 'l1', name: 'Artwork Layer', visible: true, opacity: 100 },
  ]);

  const filterCss = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) blur(${filters.blur}px) hue-rotate(${filters.hue}deg) grayscale(${filters.grayscale}%)`;

  const saveUndo = () => {
    const c = canvasRef.current;
    if (!c) return;
    undoStack.current = [...undoStack.current.slice(-19), c.toDataURL()];
    redoStack.current = [];
  };

  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    if (isLightroom) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        saveUndo();
      };
      img.src = '/wallpapers/alpine-dusk.jpg';
    } else {
      ctx.fillStyle = '#141928';
      ctx.fillRect(0, 0, c.width, c.height);
      if (app.slug === 'canva' || app.slug === 'figma-linux') {
        const g = ctx.createLinearGradient(0, 0, c.width, c.height);
        g.addColorStop(0, '#1e1b4b');
        g.addColorStop(1, '#0f172a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = 'bold 48px system-ui';
        ctx.fillText(`${app.name} Artboard`, 80, 140);
        ctx.fillStyle = 'rgba(124,140,255,0.9)';
        ctx.font = '24px system-ui';
        ctx.fillText('Draw shapes, place text, upload photos, or export PNG/JPG', 80, 190);
      }
      saveUndo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.slug]);

  const restoreDataUrl = (url: string) => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const undo = () => {
    if (undoStack.current.length <= 1) return;
    const cur = undoStack.current.pop()!;
    redoStack.current.push(cur);
    restoreDataUrl(undoStack.current[undoStack.current.length - 1]);
  };

  const redo = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(next);
    restoreDataUrl(next);
  };

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const p = getPt(e);
    startRef.current = p;

    if (tool === 'fill') {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, c.width, c.height);
      saveUndo();
      startRef.current = null;
      return;
    }
    if (tool === 'text') {
      ctx.fillStyle = color;
      ctx.font = `bold ${Math.max(18, size * 4)}px system-ui`;
      ctx.fillText(textDraft || 'Text', p.x, p.y);
      saveUndo();
      startRef.current = null;
      return;
    }
    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      snapRef.current = ctx.getImageData(0, 0, c.width, c.height);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.strokeStyle = tool === 'eraser' ? '#141928' : color;
    ctx.lineWidth = tool === 'eraser' ? size * 2.5 : size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    const st = startRef.current;
    if (!c || !ctx || !st) return;
    const p = getPt(e);
    if (tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else if (snapRef.current) {
      ctx.putImageData(snapRef.current, 0, 0);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(p.x, p.y);
      } else if (tool === 'rect') {
        ctx.rect(st.x, st.y, p.x - st.x, p.y - st.y);
      } else if (tool === 'circle') {
        const rad = Math.hypot(p.x - st.x, p.y - st.y);
        ctx.arc(st.x, st.y, rad, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  };

  const onUp = () => {
    if (!startRef.current) return;
    startRef.current = null;
    snapRef.current = null;
    saveUndo();
  };

  const importImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = canvasRef.current;
        const ctx = c?.getContext('2d');
        if (!c || !ctx) return;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        saveUndo();
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const exportImg = (fmt: 'png' | 'jpeg') => {
    const c = canvasRef.current;
    if (!c) return;
    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height;
    const octx = out.getContext('2d')!;
    octx.filter = filterCss;
    octx.drawImage(c, 0, 0);
    const a = document.createElement('a');
    a.href = out.toDataURL(`image/${fmt}`, 0.92);
    a.download = `${app.slug}-export.${fmt === 'jpeg' ? 'jpg' : 'png'}`;
    a.click();
  };

  if (photopeaMode) {
    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[#1b1b1b] text-white">
        {runtimeBar}
        <div className="px-3 py-1 bg-[#121212] border-b border-white/10 flex items-center justify-between text-[11px]">
          <span className="opacity-75">Live Photopea PSD / XCF / FIG / Sketch Engine</span>
          <button type="button" onClick={() => setPhotopeaMode(false)} className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer">
            ← Built-in Offline Studio
          </button>
        </div>
        <iframe src="https://www.photopea.com" title="Photopea Live Editor" className="flex-1 w-full border-0" />
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#12151f] text-white select-none">
      {runtimeBar}
      {/* Top Options Bar */}
      <div className="px-3 py-1.5 border-b border-white/10 bg-[#0d1018] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{ backgroundColor: c }}
              className={`w-4.5 h-4.5 rounded-full border border-white/30 cursor-pointer ${color === c ? 'ring-2 ring-white scale-110' : 'opacity-80'}`}
            />
          ))}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" title="Custom color" />
          <input type="range" min={1} max={42} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-16 accent-[#7c8cff]" title={`Size: ${size}px`} />
          {tool === 'text' && (
            <input
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              placeholder="Text to stamp…"
              className="px-2 py-0.5 rounded bg-white/10 text-xs outline-none w-28"
            />
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button type="button" onClick={undo} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer" title="Undo"><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={redo} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer" title="Redo"><Redo2 className="w-3.5 h-3.5" /></button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && importImage(e.target.files[0])} />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">
            <Upload className="w-3 h-3" /> Photo
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg cursor-pointer ${showFilters ? 'bg-[#7c8cff] text-slate-950 font-semibold' : 'bg-white/10'}`}
          >
            <Sliders className="w-3 h-3" /> Filters
          </button>
          {supportsPhotopea && (
            <button type="button" onClick={() => setPhotopeaMode(true)} className="px-2 py-1 rounded-lg bg-teal-500/25 text-teal-300 hover:bg-teal-500/35 font-semibold cursor-pointer">
              Photopea PSD
            </button>
          )}
          <button type="button" onClick={() => exportImg('png')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer">
            <Download className="w-3 h-3" /> PNG
          </button>
          <button type="button" onClick={() => exportImg('jpeg')} className="px-2 py-1 rounded-lg bg-white/12 hover:bg-white/20 cursor-pointer">
            JPG
          </button>
        </div>
      </div>

      {/* Tools + Canvas + Right Panel */}
      <div className="flex-1 min-h-0 flex">
        <div className="w-11 border-r border-white/10 bg-[#0d1018] py-2 flex flex-col items-center gap-1.5 shrink-0">
          {(
            [
              ['brush', Pencil, 'Brush'],
              ['line', Minus, 'Line'],
              ['rect', Square, 'Rectangle'],
              ['circle', Circle, 'Circle'],
              ['text', Type, 'Stamp Text'],
              ['fill', PaintBucket, 'Fill Canvas'],
              ['eraser', Eraser, 'Eraser'],
            ] as const
          ).map(([id, Icon, tip]) => (
            <button
              key={id}
              type="button"
              title={tip}
              onClick={() => setTool(id)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition ${
                tool === id ? 'bg-[#7c8cff] text-slate-950' : 'text-white/70 hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>

        <div className="flex-1 min-w-0 p-3 flex items-center justify-center bg-[#080a10] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1024}
            height={600}
            style={{ filter: filterCss, opacity: (layers[1]?.visible ?? true) ? (layers[1]?.opacity ?? 100) / 100 : 0.15 }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={onUp}
            className="max-w-full max-h-full rounded-lg border border-white/15 shadow-2xl cursor-crosshair touch-none"
          />
        </div>

        {/* Right Panel: Filters / Layers */}
        <aside className="hidden md:flex flex-col w-48 border-l border-white/10 bg-[#0d1018] p-2.5 gap-3 overflow-y-auto text-[11px] shrink-0">
          {showFilters ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between font-semibold">
                <span>Adjustments</span>
                <button
                  type="button"
                  onClick={() => setFilters({ brightness: 100, contrast: 100, saturate: 100, blur: 0, hue: 0, grayscale: 0 })}
                  className="text-[10px] text-sky-400 cursor-pointer"
                >
                  Reset
                </button>
              </div>
              {(
                [
                  ['brightness', 'Brightness', 30, 180],
                  ['contrast', 'Contrast', 40, 200],
                  ['saturate', 'Saturation', 0, 220],
                  ['hue', 'Hue Shift', 0, 360],
                  ['blur', 'Blur', 0, 12],
                  ['grayscale', 'B&W', 0, 100],
                ] as const
              ).map(([k, label, min, max]) => (
                <div key={k}>
                  <div className="flex justify-between text-[10px] opacity-65">
                    <span>{label}</span>
                    <span>{filters[k]}</span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={filters[k]}
                    onChange={(e) => setFilters((p) => ({ ...p, [k]: Number(e.target.value) }))}
                    className="w-full accent-[#7c8cff]"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Layers</span>
                <button
                  type="button"
                  onClick={() => setLayers((p) => [...p, { id: `l${Date.now()}`, name: `Layer ${p.length}`, visible: true, opacity: 100 }])}
                  className="p-0.5 rounded bg-white/10 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              {layers.map((l) => (
                <div key={l.id} className="p-2 rounded-lg bg-white/[0.05] border border-white/10 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[10.5px]">{l.name}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setLayers((p) => p.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x)))}
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        {l.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      {layers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setLayers((p) => p.filter((x) => x.id !== l.id))}
                          className="opacity-50 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={l.opacity}
                    onChange={(e) => setLayers((p) => p.map((x) => (x.id === l.id ? { ...x, opacity: Number(e.target.value) } : x)))}
                    className="w-full accent-[#7c8cff]"
                  />
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ══════════════════════ 2. BLENDER 3D VIEWPORT STUDIO ══════════════════════ */
type MeshKind = 'cube' | 'pyramid' | 'octahedron';

export function Blender3dWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mesh, setMesh] = useState<MeshKind>('cube');
  const [wireframe, setWireframe] = useState(false);
  const [spin, setSpin] = useState(true);
  const [color, setColor] = useState('#7c8cff');
  const [scale, setScale] = useState(1.1);
  const rotRef = useRef({ x: 0.55, y: 0.7 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;

    let raf = 0;
    const project = (v: [number, number, number]) => {
      const { x: rx, y: ry } = rotRef.current;
      let [x, y, z] = [v[0] * scale, v[1] * scale, v[2] * scale];
      // Rotate Y
      const x1 = x * Math.cos(ry) - z * Math.sin(ry);
      const z1 = x * Math.sin(ry) + z * Math.cos(ry);
      // Rotate X
      const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
      const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
      const f = 320 / (z2 + 4.4);
      return { x: c.width / 2 + x1 * f, y: c.height / 2 - y2 * f, z: z2 };
    };

    const getGeom = (): { verts: [number, number, number][]; faces: number[][] } => {
      if (mesh === 'pyramid') {
        return {
          verts: [[-1, -0.8, -1], [1, -0.8, -1], [1, -0.8, 1], [-1, -0.8, 1], [0, 1.2, 0]],
          faces: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
        };
      }
      if (mesh === 'octahedron') {
        return {
          verts: [[0, 1.3, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1.3, 0]],
          faces: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]],
        };
      }
      return {
        verts: [
          [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
          [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
        ],
        faces: [
          [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
          [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5],
        ],
      };
    };

    const draw = () => {
      if (spin && !dragRef.current) rotRef.current.y += 0.012;
      ctx.fillStyle = '#1b1e28';
      ctx.fillRect(0, 0, c.width, c.height);

      // Perspective floor grid
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let g = -3; g <= 3; g++) {
        const a = project([g, -1.25, -3]);
        const b = project([g, -1.25, 3]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        const d = project([-3, -1.25, g]);
        const e = project([3, -1.25, g]);
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      }

      const { verts, faces } = getGeom();
      const pv = verts.map(project);
      const sorted = faces
        .map((f, idx) => ({ f, idx, avgZ: f.reduce((s, i) => s + pv[i].z, 0) / f.length }))
        .sort((a, b) => b.avgZ - a.avgZ);

      for (const { f, idx } of sorted) {
        ctx.beginPath();
        f.forEach((vi, i) => (i === 0 ? ctx.moveTo(pv[vi].x, pv[vi].y) : ctx.lineTo(pv[vi].x, pv[vi].y)));
        ctx.closePath();
        if (!wireframe) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.55 + ((idx % 4) * 0.11);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = wireframe ? color : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = wireframe ? 2 : 1.2;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mesh, wireframe, spin, color, scale]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#1b1e28] text-white text-xs select-none">
      {runtimeBar}
      <div className="px-3 py-1.5 border-b border-white/10 bg-[#13151d] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          {(['cube', 'pyramid', 'octahedron'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMesh(m)}
              className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${mesh === m ? 'bg-orange-500 text-slate-950 font-bold' : 'bg-white/10'}`}
            >
              <Box className="w-3 h-3 inline mr-1" />{m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
          <input type="range" min={0.5} max={1.8} step={0.05} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-16 accent-orange-500" />
          <button type="button" onClick={() => setWireframe((v) => !v)} className={`px-2 py-1 rounded-lg cursor-pointer ${wireframe ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/10'}`}>Wire</button>
          <button type="button" onClick={() => setSpin((v) => !v)} className={`px-2 py-1 rounded-lg cursor-pointer ${spin ? 'bg-emerald-500 text-slate-950 font-semibold' : 'bg-white/10'}`}>Orbit</button>
          <button
            type="button"
            onClick={() => {
              const a = document.createElement('a');
              a.href = canvasRef.current!.toDataURL('image/png');
              a.download = `blender-${mesh}-render.png`;
              a.click();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <Download className="w-3 h-3" /> Render
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 relative">
        <canvas
          ref={canvasRef}
          width={860}
          height={480}
          onPointerDown={(e) => (dragRef.current = { x: e.clientX, y: e.clientY })}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            rotRef.current.y += (e.clientX - dragRef.current.x) * 0.012;
            rotRef.current.x += (e.clientY - dragRef.current.y) * 0.012;
            dragRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (dragRef.current = null)}
          onPointerLeave={() => (dragRef.current = null)}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        />
        <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/50 text-[10px] opacity-75">
          Drag to orbit 3D viewport · Switch mesh, shading &amp; render PNG
        </span>
      </div>
    </div>
  );
}

/* ══════════════════════ 3. OBS STUDIO (REAL SCREEN & WEBCAM RECORDER) ══════════════════════ */
export function ObsRecorderWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [source, setSource] = useState<'none' | 'screen' | 'camera'>('none');
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setSource('none');
  };

  const startCapture = async (kind: 'screen' | 'camera') => {
    setErr('');
    stopStream();
    try {
      const stream =
        kind === 'screen'
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setSource(kind);
    } catch (e) {
      setErr(`Permission denied or unavailable: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const toggleRecord = () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!streamRef.current) {
      setErr('Choose Screen Capture or Webcam source first.');
      return;
    }
    chunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current);
    rec.ondataavailable = (ev) => ev.data.size > 0 && chunksRef.current.push(ev.data);
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setSavedUrl(URL.createObjectURL(blob));
    };
    rec.start();
    recRef.current = rec;
    setElapsed(0);
    setSavedUrl(null);
    setRecording(true);
  };

  const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#14161e] text-white text-xs">
      {runtimeBar}
      <div className="flex-1 min-h-0 p-3 flex flex-col items-center justify-center bg-[#0a0c12] relative">
        <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full max-h-[340px] object-contain rounded-xl bg-black ${source === 'none' ? 'hidden' : ''}`} />
        {source === 'none' && (
          <div className="text-center space-y-3 p-6">
            <Video className="w-10 h-10 mx-auto opacity-45" />
            <div className="font-semibold text-sm">Real Browser Screen &amp; Webcam Recorder</div>
            <p className="text-[11px] opacity-60 max-w-sm">
              Uses real <code className="font-mono">MediaRecorder</code> API to capture your display or webcam directly into a downloadable <code className="font-mono">.webm</code> video.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button type="button" onClick={() => startCapture('screen')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-indigo-500 font-semibold cursor-pointer">
                <Monitor className="w-3.5 h-3.5" /> Screen Capture
              </button>
              <button type="button" onClick={() => startCapture('camera')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 font-semibold cursor-pointer">
                <Camera className="w-3.5 h-3.5" /> Webcam
              </button>
            </div>
          </div>
        )}
        {recording && (
          <span className="absolute top-5 right-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-[11px] font-mono font-bold animate-pulse">
            ● REC {fmtTime(elapsed)}
          </span>
        )}
      </div>
      {err && <div className="px-3 py-1.5 bg-rose-500/20 text-rose-300 text-[11px]">{err}</div>}
      <div className="p-3 border-t border-white/10 bg-[#101219] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => startCapture('screen')} className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${source === 'screen' ? 'bg-indigo-500 font-semibold' : 'bg-white/10'}`}>Display</button>
          <button type="button" onClick={() => startCapture('camera')} className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${source === 'camera' ? 'bg-indigo-500 font-semibold' : 'bg-white/10'}`}>Camera</button>
          {source !== 'none' && <button type="button" onClick={stopStream} className="px-2.5 py-1.5 rounded-lg bg-white/10 cursor-pointer">Stop Source</button>}
        </div>
        <div className="flex items-center gap-2">
          {savedUrl && (
            <a href={savedUrl} download={`vesper-recording-${Date.now()}.webm`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold">
              <Download className="w-3.5 h-3.5" /> Save .webm
            </a>
          )}
          <button
            type="button"
            onClick={toggleRecord}
            className={`px-4 py-1.5 rounded-lg font-bold cursor-pointer ${recording ? 'bg-rose-600 text-white' : 'bg-white text-slate-950'}`}
          >
            {recording ? 'Stop Recording' : 'Start Recording'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 4. NON-LINEAR VIDEO EDITOR (PREMIERE / DAVINCI / CAPCUT) ══════════════════════ */
const LUTS: Record<string, string> = {
  Natural: 'none',
  Cinematic: 'contrast(1.18) saturate(0.88) brightness(0.95)',
  Vivid: 'contrast(1.12) saturate(1.45)',
  Noir: 'grayscale(1) contrast(1.35)',
  Warm: 'sepia(0.32) saturate(1.25)',
};

export function VideoEditorWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const vidRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [clipName, setClipName] = useState('');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [lut, setLut] = useState<string>('Natural');
  const [titleText, setTitleText] = useState('');
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(10);

  useEffect(() => {
    if (vidRef.current) vidRef.current.playbackRate = speed;
  }, [speed]);

  const snapshotFrame = () => {
    const v = vidRef.current;
    if (!v || !url) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 1280;
    c.height = v.videoHeight || 720;
    const ctx = c.getContext('2d')!;
    ctx.filter = LUTS[lut] ?? 'none';
    ctx.drawImage(v, 0, 0, c.width, c.height);
    if (titleText) {
      ctx.filter = 'none';
      ctx.fillStyle = 'white';
      ctx.font = 'bold 52px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(titleText, c.width / 2, c.height - 60);
    }
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${app.slug}-frame.png`;
    a.click();
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#101219] text-white text-xs">
      {runtimeBar}
      <div className="flex-1 min-h-0 p-3 flex flex-col items-center justify-center bg-[#07090f] relative overflow-hidden">
        {url ? (
          <div className="relative max-h-full max-w-full">
            <video
              ref={vidRef}
              src={url}
              style={{ filter: LUTS[lut] }}
              onTimeUpdate={() => setCur(vidRef.current?.currentTime ?? 0)}
              onLoadedMetadata={() => setDur(vidRef.current?.duration || 10)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              className="max-h-[260px] rounded-xl bg-black"
            />
            {titleText && (
              <div className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-lg font-bold drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                {titleText}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center space-y-3 p-4">
            <Film className="w-10 h-10 mx-auto text-indigo-400" />
            <div className="font-semibold text-sm">{app.name} Timeline Studio</div>
            <p className="text-[11px] opacity-60 max-w-sm">
              Import any local <code className="font-mono">.mp4 / .webm / .mov</code> clip to apply color LUTs, overlay titles, adjust speed, scrub timeline, and export graded PNG frames.
            </p>
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-indigo-500 font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import Video Clip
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
            setUrl(URL.createObjectURL(f));
            setClipName(f.name);
          }
        }}
      />

      {/* Grading + Title bar */}
      <div className="px-3 py-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {Object.keys(LUTS).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setLut(name)}
              className={`px-2 py-0.5 rounded-full cursor-pointer ${lut === name ? 'bg-indigo-500 font-semibold' : 'bg-white/10'}`}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            value={titleText}
            onChange={(e) => setTitleText(e.target.value)}
            placeholder="Title overlay…"
            className="px-2.5 py-1 rounded-lg bg-white/10 outline-none w-32 text-[11px]"
          />
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="px-2 py-1 rounded-lg bg-white/10 outline-none">
            {[0.5, 1, 1.5, 2, 3].map((s) => <option key={s} value={s} className="bg-slate-900">{s}×</option>)}
          </select>
          <button type="button" onClick={() => fileRef.current?.click()} className="px-2 py-1 rounded-lg bg-white/10 cursor-pointer">+ Clip</button>
          {url && (
            <button type="button" onClick={snapshotFrame} className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer">
              Export Frame
            </button>
          )}
        </div>
      </div>

      {/* Multi-track timeline */}
      <div className="p-3 border-t border-white/10 bg-[#0b0d14] space-y-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!url}
            onClick={() => (playing ? vidRef.current?.pause() : vidRef.current?.play())}
            className="w-7 h-7 rounded-full bg-white text-slate-950 flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={dur}
            step={0.05}
            value={cur}
            disabled={!url}
            onChange={(e) => {
              const t = Number(e.target.value);
              setCur(t);
              if (vidRef.current) vidRef.current.currentTime = t;
            }}
            className="flex-1 accent-indigo-400"
          />
          <span className="font-mono text-[10.5px] opacity-65 tabular-nums">
            {cur.toFixed(1)}s / {dur.toFixed(1)}s
          </span>
        </div>
        <div className="space-y-1 text-[10px] font-mono">
          <div className="h-6 rounded bg-indigo-500/30 border border-indigo-400/40 px-2 flex items-center truncate">
            V1 · {clipName || 'Drop / import video clip'} ({lut})
          </div>
          {titleText && (
            <div className="h-5 rounded bg-amber-500/25 border border-amber-400/40 px-2 flex items-center truncate">
              T1 · Title: &ldquo;{titleText}&rdquo;
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
