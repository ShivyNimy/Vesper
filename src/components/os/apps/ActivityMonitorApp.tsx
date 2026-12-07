import React, { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import type { OSWindow } from '../types';

interface ActivityMonitorAppProps {
  isDark: boolean;
  windows: OSWindow[];
  wineEnabled: boolean;
  waydroidEnabled: boolean;
  onKillWindow: (id: string) => void;
}

export function ActivityMonitorApp({
  isDark,
  windows,
  wineEnabled,
  waydroidEnabled,
  onKillWindow,
}: ActivityMonitorAppProps) {
  const [cpuSeries, setCpuSeries] = useState<number[]>(() =>
    Array.from({ length: 28 }, (_, i) => 12 + Math.round(Math.sin(i * 0.6) * 5 + Math.random() * 6))
  );
  const [memPct, setMemPct] = useState(22);

  useEffect(() => {
    const id = window.setInterval(() => {
      const base = 8 + windows.length * 3.2 + (wineEnabled ? 3 : 0) + (waydroidEnabled ? 4 : 0);
      const next = Math.min(86, Math.max(6, Math.round(base + (Math.random() - 0.4) * 10)));
      setCpuSeries((prev) => [...prev.slice(1), next]);
      setMemPct(Math.min(78, Math.round(16 + windows.length * 2.4 + (waydroidEnabled ? 6 : 0) + (wineEnabled ? 3 : 0))));
    }, 1200);
    return () => window.clearInterval(id);
  }, [windows.length, wineEnabled, waydroidEnabled]);

  const latestCpu = cpuSeries[cpuSeries.length - 1] ?? 14;
  const points = cpuSeries
    .map((v, i) => `${(i / (cpuSeries.length - 1)) * 100},${100 - v}`)
    .join(' ');

  const card = isDark
    ? 'bg-white/[0.045] border border-white/[0.09] rounded-xl p-3.5'
    : 'bg-white/80 border border-slate-200 rounded-xl p-3.5 shadow-sm';

  const systemProcs = [
    { pid: 1, name: 'systemd (init)', layer: 'Kernel', cpu: '0.2%', mem: '18 MB', killable: false },
    { pid: 412, name: 'kwin_wayland (Glass Blur)', layer: 'Linux', cpu: '3.4%', mem: '248 MB', killable: false },
    { pid: 520, name: 'pipewire-pulse', layer: 'Audio', cpu: '0.8%', mem: '42 MB', killable: false },
    ...(wineEnabled
      ? [{ pid: 718, name: 'wineserver (DXVK 2.5)', layer: 'Windows', cpu: '1.9%', mem: '310 MB', killable: false }]
      : []),
    ...(waydroidEnabled
      ? [{ pid: 761, name: 'waydroid-container (API 33)', layer: 'Android', cpu: '2.6%', mem: '640 MB', killable: false }]
      : []),
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col p-4 gap-4 overflow-y-auto mac-scroll">
      {/* Live CPU & Memory Graphs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`${card} sm:col-span-2`}>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold">CPU Load (8-core · Linux 6.11)</span>
            <span className="font-mono font-bold text-emerald-400 tabular-nums">{latestCpu}%</span>
          </div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-20 rounded-lg bg-black/25 overflow-hidden">
            <polygon
              points={`0,100 ${points} 100,100`}
              fill="rgba(52, 211, 153, 0.22)"
            />
            <polyline
              points={points}
              fill="none"
              stroke="#34d399"
              strokeWidth="2.2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        <div className={`${card} flex flex-col justify-between`}>
          <div>
            <div className="text-xs font-semibold">Memory Pressure</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-sky-400">
              {((memPct / 100) * 16).toFixed(1)} <span className="text-xs font-normal opacity-60">/ 16 GB</span>
            </div>
          </div>
          <div className="space-y-1.5 mt-3">
            <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-400 transition-all duration-500"
                style={{ width: `${memPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] opacity-55">
              <span>{windows.length} open windows</span>
              <span>Swap: 0 B</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Process Table */}
      <div className={`${card} flex-1 min-h-0 overflow-auto mac-scroll`}>
        <div className="text-xs font-semibold mb-2">Active Processes</div>
        <table className="w-full text-left text-[11.5px]">
          <thead>
            <tr className={`opacity-55 border-b ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              <th className="pb-1.5">PID</th>
              <th className="pb-1.5">Process Name</th>
              <th className="pb-1.5">Runtime</th>
              <th className="pb-1.5 text-right">CPU</th>
              <th className="pb-1.5 text-right">Memory</th>
              <th className="pb-1.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-200/70'}`}>
            {windows.map((w, idx) => (
              <tr key={w.id} className={isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-100/80'}>
                <td className="py-1.5 font-mono opacity-60">{1040 + idx * 17}</td>
                <td className="py-1.5 font-semibold">{w.title}</td>
                <td className="py-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      isDark ? 'bg-sky-500/20 text-sky-300' : 'bg-sky-500/12 text-sky-700'
                    }`}
                  >
                    {w.kind.type === 'system' ? 'Vesper Shell' : 'Store App'}
                  </span>
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">{(1.2 + idx * 0.7).toFixed(1)}%</td>
                <td className="py-1.5 text-right font-mono tabular-nums">{128 + idx * 42} MB</td>
                <td className="py-1.5 text-right">
                  <button
                    type="button"
                    onClick={() => onKillWindow(w.id)}
                    title="Force quit window"
                    className="inline-flex items-center gap-1 text-[10.5px] text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Quit
                  </button>
                </td>
              </tr>
            ))}
            {systemProcs.map((p) => (
              <tr key={p.pid} className="opacity-75">
                <td className="py-1.5 font-mono opacity-60">{p.pid}</td>
                <td className="py-1.5">{p.name}</td>
                <td className="py-1.5 text-[10.5px] opacity-70">{p.layer}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">{p.cpu}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">{p.mem}</td>
                <td className="py-1.5 text-right text-[10px] opacity-40">system</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
