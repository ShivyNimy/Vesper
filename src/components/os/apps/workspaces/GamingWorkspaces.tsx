import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw } from 'lucide-react';
import { StoreAppSquircle } from '../../../VesperLogo';
import type { WorkspaceCommonProps } from './BrowserAndDev';

type MiniGameId = 'sandbox' | 'shooter' | 'runner' | 'snake' | 'g2048' | 'breakout';

function defaultGameForSlug(slug: string): MiniGameId {
  if (slug === 'minecraft' || slug === 'roblox') return 'sandbox';
  if (slug === 'subway-surfers') return 'runner';
  if (slug === 'clash-of-clans') return 'g2048';
  if (['bgmi', 'free-fire', 'cod-mobile', 'gtav-launcher', 'genshin'].includes(slug)) return 'shooter';
  return 'snake';
}

export function GamingWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const isLauncher = ['steam', 'epic-heroic', 'xbox-cloud', 'lutris'].includes(app.slug);
  const [game, setGame] = useState<MiniGameId>(() => defaultGameForSlug(app.slug));

  const catalog: Array<{ id: MiniGameId; label: string }> = [
    { id: 'shooter', label: 'Aim Arena' },
    { id: 'sandbox', label: 'Block World' },
    { id: 'runner', label: 'Metro Runner' },
    { id: 'snake', label: 'Neon Snake' },
    { id: 'breakout', label: 'Breakout' },
    { id: 'g2048', label: '2048' },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#080b14] text-white text-xs select-none">
      {runtimeBar}
      <div className="px-3 py-2 border-b border-white/10 bg-[#0d111e] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          <StoreAppSquircle app={app} size={24} />
          <span className="font-bold hidden sm:inline">{app.name}</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9.5px] font-mono">
            <Gamepad2 className="w-3 h-3" /> {isLauncher ? 'Library' : 'Playable Preview'}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {catalog.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setGame(c.id)}
              style={game === c.id ? { backgroundColor: app.gradient[1], color: '#060812' } : undefined}
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer ${game === c.id ? '' : 'bg-white/10 hover:bg-white/18'}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-3 overflow-auto">
        {game === 'sandbox' && <BlockSandboxGame />}
        {game === 'shooter' && <AimShooterGame accent={app.gradient[1]} />}
        {game === 'runner' && <MetroRunnerGame accent={app.gradient[1]} />}
        {game === 'snake' && <SnakeGame accent={app.gradient[1]} />}
        {game === 'breakout' && <BreakoutGame accent={app.gradient[1]} />}
        {game === 'g2048' && <Game2048 />}
      </div>
    </div>
  );
}

/* ── 1. Minecraft / Roblox 2D Block World Sandbox ── */
const BLOCKS = [
  { id: 0, name: 'Air (Break)', color: 'transparent' },
  { id: 1, name: 'Grass', color: '#22c55e' },
  { id: 2, name: 'Dirt', color: '#92400e' },
  { id: 3, name: 'Stone', color: '#64748b' },
  { id: 4, name: 'Oak Wood', color: '#b45309' },
  { id: 5, name: 'Water', color: '#0ea5e9' },
  { id: 6, name: 'Diamond', color: '#38bdf8' },
  { id: 7, name: 'Glowstone', color: '#facc15' },
];

function makeWorld() {
  const rows = 12, cols = 22;
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (r === 8) return 1;
      if (r > 8 && r < 11) return 2;
      if (r === 11) return 3;
      if (r >= 5 && r <= 7 && c === 5) return 4;
      if ((r === 4 && c >= 4 && c <= 6) || (r === 3 && c === 5)) return 1;
      return 0;
    })
  );
}

function BlockSandboxGame() {
  const [world, setWorld] = useState<number[][]>(() => makeWorld());
  const [brush, setBrush] = useState(4);
  const [night, setNight] = useState(false);
  const painting = useRef(false);

  const setTile = (r: number, c: number) =>
    setWorld((w) => w.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? brush : v)) : row)));

  return (
    <div className="flex flex-col items-center gap-2.5 w-full max-w-2xl">
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10.5px]">
        {BLOCKS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setBrush(b.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer ${brush === b.id ? 'border-white bg-white/20 font-bold' : 'border-white/15 bg-white/5'}`}
          >
            <span style={{ backgroundColor: b.id === 0 ? '#1e293b' : b.color }} className="w-3 h-3 rounded-sm border border-white/30" />
            {b.name}
          </button>
        ))}
        <button type="button" onClick={() => setNight((v) => !v)} className="px-2.5 py-1 rounded-lg bg-indigo-500/30 cursor-pointer">{night ? '☀ Day' : '🌙 Night'}</button>
        <button type="button" onClick={() => setWorld(makeWorld())} className="px-2 py-1 rounded-lg bg-white/10 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /></button>
      </div>
      <div
        onPointerUp={() => (painting.current = false)}
        onPointerLeave={() => (painting.current = false)}
        style={{
          background: night ? 'linear-gradient(#06081a,#1e1b4b)' : 'linear-gradient(#38bdf8,#bae6fd)',
          gridTemplateColumns: 'repeat(22, minmax(0, 1fr))',
        }}
        className="w-full grid rounded-xl overflow-hidden border-2 border-white/15 shadow-2xl touch-none"
      >
        {world.map((row, r) =>
          row.map((val, c) => (
            <div
              key={`${r}-${c}`}
              onPointerDown={() => { painting.current = true; setTile(r, c); }}
              onPointerEnter={() => painting.current && setTile(r, c)}
              style={{
                backgroundColor: val === 0 ? 'transparent' : BLOCKS[val]?.color,
                boxShadow: val === 7 ? '0 0 12px #facc15' : val ? 'inset 0 0 0 1px rgba(0,0,0,0.2)' : 'inset 0 0 0 0.5px rgba(255,255,255,0.06)',
              }}
              className="aspect-square cursor-crosshair"
            />
          ))
        )}
      </div>
      <span className="text-[10.5px] opacity-55">Click or drag to place &amp; break blocks in real time.</span>
    </div>
  );
}

/* ── 2. Aim Arena Shooter (BGMI / COD / Free Fire / GTA / Genshin) ── */
function AimShooterGame({ accent }: { accent: string }) {
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('vesper_aim_best') || 0));
  const [timeLeft, setTimeLeft] = useState(30);
  const [running, setRunning] = useState(false);
  const [target, setTarget] = useState({ x: 50, y: 50, r: 24 });

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      setBest((b) => {
        const nb = Math.max(b, score);
        localStorage.setItem('vesper_aim_best', String(nb));
        return nb;
      });
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, timeLeft, score]);

  const hit = () => {
    setScore((s) => s + 10);
    setTarget({ x: 10 + Math.random() * 80, y: 14 + Math.random() * 72, r: Math.max(15, 25 - Math.floor(score / 60)) });
  };

  return (
    <div className="w-full max-w-xl flex flex-col gap-2.5 items-center">
      <div className="w-full flex justify-between font-mono text-xs px-1">
        <span>Score: <b className="text-emerald-400">{score}</b></span>
        <span>Time: <b className="text-amber-400">{timeLeft}s</b></span>
        <span>Best: <b className="text-sky-400">{best}</b></span>
      </div>
      <div className="relative w-full h-[270px] rounded-2xl bg-[#0c1122] border border-white/15 overflow-hidden cursor-crosshair">
        {running ? (
          <button
            type="button"
            onPointerDown={hit}
            style={{ left: `${target.x}%`, top: `${target.y}%`, width: target.r * 2, height: target.r * 2, backgroundColor: accent, transform: 'translate(-50%,-50%)' }}
            className="absolute rounded-full border-2 border-white shadow-[0_0_20px_rgba(255,255,255,0.5)] active:scale-75 transition-transform cursor-crosshair"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="text-base font-bold">{timeLeft === 0 ? `Round Complete! Score: ${score}` : '30s Reflex Aim Trainer'}</div>
            <button type="button" onClick={() => { setScore(0); setTimeLeft(30); setRunning(true); }} style={{ backgroundColor: accent }} className="px-6 py-2 rounded-full text-slate-950 font-bold cursor-pointer">
              {timeLeft === 0 ? 'Play Again' : '▶ Start Round'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 3. 3-Lane Endless Metro Runner (Subway Surfers) ── */
function MetroRunnerGame({ accent }: { accent: string }) {
  const cRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const laneRef = useRef(1);

  useEffect(() => {
    if (over) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        if (e.key === 'ArrowLeft') e.preventDefault();
        laneRef.current = Math.max(0, laneRef.current - 1);
      }
      if (e.key === 'ArrowRight' || e.key === 'd') {
        if (e.key === 'ArrowRight') e.preventDefault();
        laneRef.current = Math.min(2, laneRef.current + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    const c = cRef.current!;
    const ctx = c.getContext('2d')!;
    let obs: Array<{ lane: number; y: number; coin: boolean }> = [];
    let tick = 0, pts = 0, alive = true, raf = 0;

    const loop = () => {
      if (!alive) return;
      tick++;
      const spd = 4 + Math.min(6, tick / 260);
      if (tick % 32 === 0) obs.push({ lane: Math.floor(Math.random() * 3), y: -30, coin: Math.random() > 0.55 });
      obs.forEach((o) => (o.y += spd));
      obs = obs.filter((o) => o.y < c.height + 40);

      for (const o of obs) {
        if (o.lane === laneRef.current && Math.abs(o.y - (c.height - 46)) < 26) {
          if (o.coin) { pts += 25; o.y = 999; setScore(pts); }
          else { alive = false; setOver(true); return; }
        }
      }
      if (tick % 10 === 0) { pts++; setScore(pts); }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, c.width, c.height);
      const lw = c.width / 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.moveTo(lw, 0); ctx.lineTo(lw, c.height); ctx.moveTo(lw * 2, 0); ctx.lineTo(lw * 2, c.height); ctx.stroke();

      for (const o of obs) {
        const cx = o.lane * lw + lw / 2;
        if (o.coin) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(cx, o.y, 10, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(cx - 26, o.y - 18, 52, 36);
        }
      }
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.roundRect(laneRef.current * lw + lw / 2 - 20, c.height - 62, 40, 32, 8); ctx.fill();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('keydown', onKey); cancelAnimationFrame(raf); };
  }, [over, accent]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="font-mono">Score: <b className="text-amber-400">{score}</b></div>
      <div className="relative">
        <canvas ref={cRef} width={300} height={270} className="rounded-2xl border border-white/15" />
        {over && (
          <div className="absolute inset-0 bg-black/70 rounded-2xl flex flex-col items-center justify-center gap-2">
            <div className="font-bold text-base">Crashed! Score {score}</div>
            <button type="button" onClick={() => { laneRef.current = 1; setScore(0); setOver(false); }} className="px-4 py-1.5 rounded-full bg-amber-400 text-black font-bold cursor-pointer">Retry</button>
          </div>
        )}
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={() => (laneRef.current = Math.max(0, laneRef.current - 1))} className="px-5 py-1.5 rounded-full bg-white/15 font-bold cursor-pointer">◀ Left</button>
        <button type="button" onClick={() => (laneRef.current = Math.min(2, laneRef.current + 1))} className="px-5 py-1.5 rounded-full bg-white/15 font-bold cursor-pointer">Right ▶</button>
      </div>
    </div>
  );
}

/* ── 4. Neon Snake ── */
function SnakeGame({ accent }: { accent: string }) {
  const cRef = useRef<HTMLCanvasElement>(null);
  const dirRef = useRef<[number, number]>([1, 0]);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);

  useEffect(() => {
    if (dead) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const [dx, dy] = dirRef.current;
      if (e.key === 'ArrowUp' && dy !== 1) { e.preventDefault(); dirRef.current = [0, -1]; }
      if (e.key === 'ArrowDown' && dy !== -1) { e.preventDefault(); dirRef.current = [0, 1]; }
      if (e.key === 'ArrowLeft' && dx !== 1) { e.preventDefault(); dirRef.current = [-1, 0]; }
      if (e.key === 'ArrowRight' && dx !== -1) { e.preventDefault(); dirRef.current = [1, 0]; }
    };
    window.addEventListener('keydown', onKey);
    const sz = 16, cols = 20, rows = 15;
    let snake: Array<[number, number]> = [[8, 7], [7, 7], [6, 7]];
    let food: [number, number] = [14, 7];
    const ctx = cRef.current!.getContext('2d')!;
    const id = window.setInterval(() => {
      const [dx, dy] = dirRef.current;
      const head: [number, number] = [(snake[0][0] + dx + cols) % cols, (snake[0][1] + dy + rows) % rows];
      if (snake.some(([x, y]) => x === head[0] && y === head[1])) { setDead(true); return; }
      snake = [head, ...snake];
      if (head[0] === food[0] && head[1] === food[1]) {
        setScore((s) => s + 10);
        food = [Math.floor(Math.random() * cols), Math.floor(Math.random() * rows)];
      } else snake.pop();

      ctx.fillStyle = '#070a14'; ctx.fillRect(0, 0, cols * sz, rows * sz);
      ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(food[0] * sz + sz / 2, food[1] * sz + sz / 2, 6, 0, Math.PI * 2); ctx.fill();
      snake.forEach(([x, y], i) => {
        ctx.fillStyle = i === 0 ? '#ffffff' : accent;
        ctx.fillRect(x * sz + 1, y * sz + 1, sz - 2, sz - 2);
      });
    }, 115);
    return () => { window.removeEventListener('keydown', onKey); window.clearInterval(id); };
  }, [dead, accent]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="font-mono">Score: <b className="text-emerald-400">{score}</b></div>
      <div className="relative">
        <canvas ref={cRef} width={320} height={240} className="rounded-xl border border-white/15" />
        {dead && (
          <div className="absolute inset-0 bg-black/75 rounded-xl flex flex-col items-center justify-center gap-2">
            <div className="font-bold">Game Over · {score}</div>
            <button type="button" onClick={() => { dirRef.current = [1, 0]; setScore(0); setDead(false); }} className="px-4 py-1.5 rounded-full bg-emerald-400 text-black font-bold cursor-pointer">Play Again</button>
          </div>
        )}
      </div>
      <span className="text-[10px] opacity-55">Use Arrow Keys to steer</span>
    </div>
  );
}

/* ── 5. Breakout ── */
function BreakoutGame({ accent }: { accent: string }) {
  const cRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const c = cRef.current!;
    const ctx = c.getContext('2d')!;
    let px = 170, bx = 200, by = 180, vx = 3.2, vy = -3.2, pts = 0, raf = 0;
    const bricks: Array<{ x: number; y: number; alive: boolean; col: string }> = [];
    const cols = ['#38bdf8', '#7c8cff', '#34d399', '#facc15'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) bricks.push({ x: 14 + k * 47, y: 18 + r * 20, alive: true, col: cols[r] });

    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      px = Math.max(36, Math.min(c.width - 36, ((e.clientX - r.left) / r.width) * c.width));
    };
    c.addEventListener('pointermove', onMove);
    const loop = () => {
      bx += vx; by += vy;
      if (bx < 7 || bx > c.width - 7) vx *= -1;
      if (by < 7) vy *= -1;
      if (by > c.height - 26 && Math.abs(bx - px) < 42 && vy > 0) { vy *= -1; vx += (bx - px) * 0.04; }
      if (by > c.height + 12) { bx = 200; by = 180; vy = -3.2; }
      for (const b of bricks) {
        if (b.alive && bx > b.x && bx < b.x + 42 && by > b.y && by < b.y + 14) {
          b.alive = false; vy *= -1; pts += 10; setScore(pts);
        }
      }
      ctx.fillStyle = '#070a14'; ctx.fillRect(0, 0, c.width, c.height);
      bricks.forEach((b) => { if (b.alive) { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, 42, 13); } });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent; ctx.fillRect(px - 36, c.height - 20, 72, 9);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointermove', onMove); };
  }, [accent, runId]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-4 font-mono">
        <span>Score: <b className="text-sky-400">{score}</b></span>
        <button type="button" onClick={() => { setScore(0); setRunId((n) => n + 1); }} className="text-[10.5px] px-2.5 py-0.5 rounded-full bg-white/10 cursor-pointer">Reset</button>
      </div>
      <canvas ref={cRef} width={400} height={250} className="rounded-xl border border-white/15 max-w-full touch-none" />
      <span className="text-[10px] opacity-55">Move mouse / drag finger to bounce paddle</span>
    </div>
  );
}

/* ── 6. Classic 2048 ── */
function addTile(b: number[][]): number[][] {
  const empty: Array<[number, number]> = [];
  b.forEach((r, ri) => r.forEach((v, ci) => v === 0 && empty.push([ri, ci])));
  if (!empty.length) return b;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const copy = b.map((x) => [...x]);
  copy[r][c] = Math.random() < 0.9 ? 2 : 4;
  return copy;
}

function slideRow(row: number[]): [number[], number] {
  const nz = row.filter(Boolean);
  let gain = 0;
  for (let i = 0; i < nz.length - 1; i++) {
    if (nz[i] === nz[i + 1]) { nz[i] *= 2; gain += nz[i]; nz[i + 1] = 0; i++; }
  }
  const res = nz.filter(Boolean);
  while (res.length < 4) res.push(0);
  return [res, gain];
}

function Game2048() {
  const init = () => addTile(addTile(Array.from({ length: 4 }, () => [0, 0, 0, 0])));
  const [board, setBoard] = useState<number[][]>(init);
  const [score, setScore] = useState(0);

  const move = (dir: 'L' | 'R' | 'U' | 'D') => {
    let gain = 0;
    let next = board.map((r) => [...r]);
    if (dir === 'L') next = next.map((r) => { const [nr, g] = slideRow(r); gain += g; return nr; });
    if (dir === 'R') next = next.map((r) => { const [nr, g] = slideRow([...r].reverse()); gain += g; return nr.reverse(); });
    if (dir === 'U' || dir === 'D') {
      for (let c = 0; c < 4; c++) {
        const col = [next[0][c], next[1][c], next[2][c], next[3][c]];
        const [nc, g] = slideRow(dir === 'D' ? [...col].reverse() : col);
        gain += g;
        const fin = dir === 'D' ? nc.reverse() : nc;
        for (let r = 0; r < 4; r++) next[r][c] = fin[r];
      }
    }
    if (JSON.stringify(next) !== JSON.stringify(board)) {
      setBoard(addTile(next));
      setScore((s) => s + gain);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); move('L'); }
      if (e.key === 'ArrowRight') { e.preventDefault(); move('R'); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move('U'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); move('D'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const tileColor = (v: number) =>
    v === 0 ? 'bg-white/[0.06] text-transparent' : v <= 4 ? 'bg-indigo-500/35' : v <= 16 ? 'bg-sky-500/60' : v <= 64 ? 'bg-emerald-500/70' : v <= 256 ? 'bg-amber-500/80 text-black' : 'bg-rose-500 text-white';

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-4 font-mono">
        <span>Score: <b className="text-amber-400">{score}</b></span>
        <button type="button" onClick={() => { setBoard(init()); setScore(0); }} className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10.5px] cursor-pointer">New</button>
      </div>
      <div className="grid grid-cols-4 gap-2 p-2.5 rounded-2xl bg-white/[0.05] border border-white/10">
        {board.flat().map((v, i) => (
          <div key={i} className={`w-13 h-13 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center font-extrabold text-sm sm:text-base transition ${tileColor(v)}`}>
            {v || '.'}
          </div>
        ))}
      </div>
      <div className="flex gap-1.5 text-[11px]">
        {(['L', 'U', 'D', 'R'] as const).map((d) => (
          <button key={d} type="button" onClick={() => move(d)} className="px-3 py-1 rounded-lg bg-white/12 cursor-pointer">
            {d === 'L' ? '◀' : d === 'R' ? '▶' : d === 'U' ? '▲' : '▼'}
          </button>
        ))}
      </div>
    </div>
  );
}
