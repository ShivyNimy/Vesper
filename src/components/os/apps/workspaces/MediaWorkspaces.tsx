import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  ExternalLink,
  Film,
  Heart,
  Mic,
  Pause,
  Play,
  Plus,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
  ThumbsUp,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { StoreAppSquircle } from '../../../VesperLogo';
import { WALLPAPERS } from '../../../../data/wallpapers';
import type { WorkspaceCommonProps } from './BrowserAndDev';

/* ══════════════════════ 1. YOUTUBE (REAL EMBED PLAYER) ══════════════════════ */
const YT_VIDEOS = [
  { id: 'jfKfPfyJRdk', title: 'lofi hip hop radio 📚 beats to relax/study to', channel: 'Lofi Girl', views: 'Live' },
  { id: 'aqz-KE-bpKQ', title: 'Big Buck Bunny 60fps 4K — Open Movie', channel: 'Blender Foundation', views: '14M views' },
  { id: 'LXb3EKWsInQ', title: 'COSTA RICA IN 4K 60fps HDR (Ultra HD)', channel: 'Jacob + Katie Schwarz', views: '110M views' },
  { id: 'eRsGyueVLvQ', title: 'Sintel — Open Movie by Blender Institute', channel: 'Blender', views: '6.8M views' },
  { id: 'YE7VzlLtp-4', title: 'Big Buck Bunny (Classic HD)', channel: 'Blender', views: '12M views' },
];

function extractYouTubeId(input: string): string | null {
  const s = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function YouTubeWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState(YT_VIDEOS[1]);
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Array<{ user: string; text: string }>>([
    { user: '@vesper_user', text: 'Plays smoothly right inside a snapped Vesper OS window!' },
  ]);
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(query);
    if (id) {
      setCurrent({ id, title: `YouTube Video (${id})`, channel: 'Custom Link', views: 'Playing live' });
      return;
    }
    const q = query.trim().toLowerCase();
    const match = YT_VIDEOS.find((v) => v.title.toLowerCase().includes(q) || v.channel.toLowerCase().includes(q));
    if (match) {
      setCurrent(match);
    } else if (q) {
      window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0f0f0f] text-white text-xs">
      {runtimeBar}
      <form onSubmit={handleSubmit} className="px-3.5 py-2 border-b border-white/10 flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.08] border border-white/12">
          <Search className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Paste any YouTube URL / video ID to play live, or search…"
            className="w-full bg-transparent outline-none text-xs"
          />
        </div>
        <button type="submit" className="px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-500 font-semibold cursor-pointer">
          Play
        </button>
      </form>
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden mac-scroll">
        <div className="flex-1 flex flex-col p-3 gap-3 md:overflow-y-auto mac-scroll">
          <div className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
            <iframe
              key={current.id}
              src={`https://www.youtube-nocookie.com/embed/${current.id}?rel=0`}
              title={current.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-sm font-bold">{current.title}</h3>
              <p className="text-[11px] opacity-60 mt-0.5">{current.channel} · {current.views}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLikes((p) => ({ ...p, [current.id]: !p[current.id] }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full cursor-pointer ${likes[current.id] ? 'bg-white text-black font-semibold' : 'bg-white/12'}`}
              >
                <ThumbsUp className="w-3.5 h-3.5" /> {likes[current.id] ? 'Liked' : 'Like'}
              </button>
              <a
                href={`https://www.youtube.com/watch?v=${current.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20"
              >
                YouTube <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && draft.trim()) {
                    setComments((p) => [{ user: '@you', text: draft.trim() }, ...p]);
                    setDraft('');
                  }
                }}
                placeholder="Add a comment…"
                className="flex-1 bg-transparent border-b border-white/20 py-1 outline-none text-xs"
              />
            </div>
            {comments.map((c, i) => (
              <div key={i} className="text-[11px]">
                <span className="font-semibold opacity-80 mr-1.5">{c.user}</span>
                <span className="opacity-70">{c.text}</span>
              </div>
            ))}
          </div>
        </div>

        <aside className="md:w-64 border-t md:border-t-0 md:border-l border-white/10 p-3 space-y-2 md:overflow-y-auto mac-scroll shrink-0">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider opacity-55">Up Next (Playable Embeds)</div>
          {YT_VIDEOS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setCurrent(v)}
              className={`w-full text-left p-2 rounded-xl flex gap-2.5 items-center transition cursor-pointer ${current.id === v.id ? 'bg-white/15' : 'hover:bg-white/[0.07]'}`}
            >
              <img
                src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                alt=""
                className="w-20 aspect-video rounded-lg object-cover bg-white/10 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold line-clamp-2 leading-snug">{v.title}</div>
                <div className="text-[10px] opacity-55 truncate mt-0.5">{v.channel}</div>
              </div>
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
}

/* ══════════════════════ 2. MUSIC STREAMING & LOCAL MP3 PLAYER ══════════════════════ */
const SYNTH_SONGS = [
  { id: 's1', title: 'Eclipse Arpeggio', artist: 'Vesper Synth Lab', album: 'Twilight Vol. 1', notes: [220, 261.63, 329.63, 392, 329.63, 261.63], tempo: 280 },
  { id: 's2', title: 'Midnight Wayland', artist: 'Nordic Pulse', album: 'Glass Horizon', notes: [196, 246.94, 293.66, 392, 329.63, 293.66], tempo: 320 },
  { id: 's3', title: 'Alpine Lo-Fi', artist: 'Blue Hour Club', album: 'Snowfall', notes: [174.61, 220, 261.63, 349.23, 261.63, 220], tempo: 360 },
  { id: 's4', title: 'Cyber Drift', artist: 'Kernel Beats', album: 'Ring 0', notes: [146.83, 220, 293.66, 349.23, 329.63, 261.63], tempo: 220 },
  { id: 's5', title: 'Obsidian Bloom', artist: 'Vesper Ambient', album: 'Twilight Vol. 2', notes: [164.81, 196, 246.94, 329.63, 246.94, 196], tempo: 390 },
];

export function MusicPlayerWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const [localTracks, setLocalTracks] = useState<Array<{ id: string; title: string; url: string }>>([]);
  const [activeId, setActiveId] = useState('s1');
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [volume, setVolume] = useState(0.5);
  const [search, setSearch] = useState('');
  const [spotifyEmbed, setSpotifyEmbed] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const audioElRef = useRef<HTMLAudioElement>(null);
  const synthTimerRef = useRef<number | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const activeLocal = localTracks.find((t) => t.id === activeId);
  const activeSynth = SYNTH_SONGS.find((t) => t.id === activeId) ?? SYNTH_SONGS[0];

  // Real melodic Web Audio arpeggiator playback
  useEffect(() => {
    if (synthTimerRef.current) window.clearInterval(synthTimerRef.current);
    if (!playing || activeLocal || spotifyEmbed) {
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      ctxRef.current = ctx;
      let step = 0;
      const playNote = () => {
        const freq = activeSynth.notes[step % activeSynth.notes.length];
        step++;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const now = ctx.currentTime;
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.14), now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + activeSynth.tempo / 1000);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + activeSynth.tempo / 1000 + 0.05);
      };
      playNote();
      synthTimerRef.current = window.setInterval(playNote, activeSynth.tempo);
    } catch {
      setPlaying(false);
    }
    return () => {
      if (synthTimerRef.current) window.clearInterval(synthTimerRef.current);
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
    };
  }, [playing, activeSynth, activeLocal, volume, spotifyEmbed]);

  useEffect(() => {
    if (audioElRef.current) audioElRef.current.volume = volume;
  }, [volume]);

  const allIds = [...localTracks.map((t) => t.id), ...SYNTH_SONGS.map((s) => s.id)];
  const stepTrack = (dir: -1 | 1) => {
    const i = allIds.indexOf(activeId);
    const next = allIds[(i + dir + allIds.length) % allIds.length];
    setActiveId(next);
    setPlaying(true);
  };

  const filteredSynth = SYNTH_SONGS.filter(
    (s) => !search.trim() || s.title.toLowerCase().includes(search.toLowerCase()) || s.artist.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col text-white text-xs" style={{ background: `linear-gradient(180deg, ${app.gradient[0]}55 0%, #090c14 55%)` }}>
      {runtimeBar}
      <div className="p-4 flex items-center justify-between gap-3 flex-wrap border-b border-white/10">
        <div className="flex items-center gap-3.5">
          <StoreAppSquircle app={app} size={52} />
          <div>
            <h2 className="text-lg font-bold">{app.name}</h2>
            <p className="text-[11px] opacity-65">Load local MP3/WAV/FLAC files or play built-in synth tracks</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (!files.length) return;
              const added = files.map((f) => ({ id: `loc-${Date.now()}-${f.name}`, title: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }));
              setLocalTracks((p) => [...added, ...p]);
              setActiveId(added[0].id);
              setSpotifyEmbed(false);
              setPlaying(true);
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Add MP3 / Audio
          </button>
          {app.slug === 'spotify' && (
            <button
              type="button"
              onClick={() => setSpotifyEmbed((v) => !v)}
              className={`px-3 py-1.5 rounded-full font-semibold cursor-pointer ${spotifyEmbed ? 'bg-[#1DB954] text-black' : 'bg-white/12'}`}
            >
              {spotifyEmbed ? 'Built-in Player' : 'Spotify Embed'}
            </button>
          )}
        </div>
      </div>

      {spotifyEmbed ? (
        <div className="flex-1 p-4">
          <iframe
            title="Spotify Playlist Embed"
            src="https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            className="w-full h-full rounded-2xl border-0"
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto mac-scroll p-4 space-y-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 border border-white/10 max-w-xs">
            <Search className="w-3.5 h-3.5 opacity-55" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter songs…" className="bg-transparent outline-none w-full" />
          </div>

          {localTracks.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wider opacity-55 font-semibold px-2">Your Local Audio Files</div>
              {localTracks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveId(t.id);
                    setPlaying(true);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer ${activeId === t.id ? 'bg-white/18 font-semibold' : 'hover:bg-white/[0.08]'}`}
                >
                  <span className="truncate">{t.title}</span>
                  <span className="text-[10px] opacity-60">LOCAL</span>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider opacity-55 font-semibold px-2">Built-in Web Audio Melodies</div>
            {filteredSynth.map((s, idx) => (
              <div
                key={s.id}
                onClick={() => {
                  setActiveId(s.id);
                  setPlaying(true);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition ${activeId === s.id ? 'bg-white/16 font-semibold' : 'hover:bg-white/[0.07]'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-4 text-center font-mono opacity-45">{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="truncate">{s.title}</div>
                    <div className="text-[10.5px] opacity-55 font-normal truncate">{s.artist} · {s.album}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLiked((p) => ({ ...p, [s.id]: !p[s.id] }));
                  }}
                  className={`p-1 cursor-pointer ${liked[s.id] ? 'text-rose-400' : 'opacity-40 hover:opacity-100'}`}
                >
                  <Heart className={`w-3.5 h-3.5 ${liked[s.id] ? 'fill-current' : ''}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Playback bar */}
      <div className="border-t border-white/10 bg-black/55 px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{activeLocal ? activeLocal.title : activeSynth.title}</div>
          <div className="text-[10.5px] opacity-55 truncate">{activeLocal ? 'Local file' : activeSynth.artist}</div>
        </div>
        {activeLocal ? (
          <audio ref={audioElRef} src={activeLocal.url} controls autoPlay onEnded={() => stepTrack(1)} className="h-8 max-w-[260px]" />
        ) : (
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setActiveId(allIds[Math.floor(Math.random() * allIds.length)])} className="opacity-60 hover:opacity-100 cursor-pointer" title="Shuffle">
              <Shuffle className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => stepTrack(-1)} className="opacity-75 hover:opacity-100 cursor-pointer"><SkipBack className="w-4 h-4" /></button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              style={{ backgroundColor: app.gradient[1] }}
              className="w-9 h-9 rounded-full text-slate-950 flex items-center justify-center hover:scale-105 transition cursor-pointer"
            >
              {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <button type="button" onClick={() => stepTrack(1)} className="opacity-75 hover:opacity-100 cursor-pointer"><SkipForward className="w-4 h-4" /></button>
          </div>
        )}
        <div className="hidden sm:flex items-center gap-1.5 w-24">
          <Volume2 className="w-3.5 h-3.5 opacity-60" />
          <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-white" />
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 3. FL STUDIO REAL 16-STEP BEAT SEQUENCER ══════════════════════ */
const DRUM_ROWS = [
  { name: 'Kick 808', color: '#f97316' },
  { name: 'Snare', color: '#eab308' },
  { name: 'Hi-Hat', color: '#38bdf8' },
  { name: 'Clap', color: '#fb7185' },
  { name: 'Bass C2', color: '#34d399' },
  { name: 'Lead G4', color: '#a855f7' },
];

const PRESET_BEAT = [
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
  [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0],
  [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
].map((r) => r.map(Boolean));

export function FlStudioWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const [grid, setGrid] = useState<boolean[][]>(PRESET_BEAT);
  const [playing, setPlaying] = useState(false);
  const [bpm, setBpm] = useState(118);
  const [step, setStep] = useState(0);
  const gridRef = useRef(grid);
  gridRef.current = grid;

  useEffect(() => {
    if (!playing) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    let cur = 0;

    const trigger = (row: number) => {
      const now = ctx.currentTime;
      const g = ctx.createGain();
      g.connect(ctx.destination);
      if (row === 0) {
        // Kick
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(140, now);
        o.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        g.gain.setValueAtTime(0.4, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o.connect(g); o.start(now); o.stop(now + 0.19);
      } else if (row === 1 || row === 2 || row === 3) {
        // Noise drum (Snare / Hat / Clap)
        const dur = row === 2 ? 0.05 : 0.12;
        const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const flt = ctx.createBiquadFilter();
        flt.type = row === 2 ? 'highpass' : 'bandpass';
        flt.frequency.value = row === 2 ? 7000 : row === 3 ? 1600 : 1000;
        g.gain.setValueAtTime(row === 2 ? 0.12 : 0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(g); src.start(now);
      } else {
        // Bass / Lead synth
        const o = ctx.createOscillator();
        o.type = row === 4 ? 'sawtooth' : 'triangle';
        const bassScale = [65.41, 73.42, 82.41, 98];
        const leadScale = [392, 440, 523.25, 587.33];
        o.frequency.value = (row === 4 ? bassScale : leadScale)[cur % 4];
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o.connect(g); o.start(now); o.stop(now + 0.19);
      }
    };

    const tick = () => {
      setStep(cur);
      gridRef.current.forEach((row, ri) => {
        if (row[cur]) trigger(ri);
      });
      cur = (cur + 1) % 16;
    };
    tick();
    const id = window.setInterval(tick, (60 / bpm / 4) * 1000);
    return () => {
      window.clearInterval(id);
      ctx.close().catch(() => {});
    };
  }, [playing, bpm]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#1b2028] text-white text-xs select-none">
      {runtimeBar}
      <div className="px-4 py-2.5 border-b border-white/10 bg-[#141820] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-bold cursor-pointer ${playing ? 'bg-orange-500 text-slate-950' : 'bg-emerald-400 text-slate-950'}`}
          >
            {playing ? <><Square className="w-3 h-3 fill-current" /> Stop</> : <><Play className="w-3 h-3 fill-current" /> Play Beat</>}
          </button>
          <div className="flex items-center gap-1.5 font-mono text-[11px] bg-black/40 px-3 py-1 rounded-full border border-white/10">
            <span>{bpm} BPM</span>
            <input type="range" min={75} max={170} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-20 accent-orange-500" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <button type="button" onClick={() => setGrid(PRESET_BEAT)} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">Preset</button>
          <button type="button" onClick={() => setGrid(DRUM_ROWS.map(() => Array.from({ length: 16 }, () => Math.random() > 0.72)))} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer">Random</button>
          <button type="button" onClick={() => setGrid(DRUM_ROWS.map(() => Array(16).fill(false)))} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-rose-500/30 cursor-pointer">Clear</button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-auto p-4 flex flex-col justify-center gap-2">
        {DRUM_ROWS.map((row, ri) => (
          <div key={row.name} className="flex items-center gap-2 min-w-[540px]">
            <span className="w-20 text-[11px] font-semibold truncate px-2 py-1.5 rounded-lg bg-black/35 border border-white/10 shrink-0" style={{ borderLeft: `3px solid ${row.color}` }}>
              {row.name}
            </span>
            <div style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }} className="flex-1 grid gap-1">
              {row && grid[ri].map((on, ci) => (
                <button
                  key={ci}
                  type="button"
                  onClick={() => setGrid((p) => p.map((r, rIdx) => (rIdx === ri ? r.map((v, cIdx) => (cIdx === ci ? !v : v)) : r)))}
                  style={{ backgroundColor: on ? row.color : ci % 4 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)' }}
                  className={`h-9 rounded-md transition cursor-pointer ${playing && step === ci ? 'ring-2 ring-white scale-105' : ''}`}
                />
              ))}
            </div>
          </div>
        ))}
        <p className="text-[10.5px] opacity-50 pt-2">Channel Rack — toggle any of the 16 steps to synthesize real Web Audio drums, bass &amp; lead live.</p>
      </div>
    </div>
  );
}

/* ══════════════════════ 4. AUDACITY REAL MIC RECORDER & WAVEFORM ══════════════════════ */
export function AudacityWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [trackName, setTrackName] = useState('No audio loaded');
  const [speed, setSpeed] = useState(1);
  const [err, setErr] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const drawWaveform = async (blobOrUrl: string) => {
    try {
      const resp = await fetch(blobOrUrl);
      const buf = await resp.arrayBuffer();
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const decoded = await ctx.decodeAudioData(buf);
      const ch = decoded.getChannelData(0);
      const c = canvasRef.current;
      const g = c?.getContext('2d');
      if (c && g) {
        g.fillStyle = '#0d1322';
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = '#38bdf8';
        const step = Math.max(1, Math.floor(ch.length / c.width));
        for (let x = 0; x < c.width; x++) {
          let max = 0;
          for (let j = 0; j < step; j++) {
            const v = Math.abs(ch[x * step + j] ?? 0);
            if (v > max) max = v;
          }
          const h = Math.max(2, max * c.height * 0.9);
          g.fillRect(x, (c.height - h) / 2, 1, h);
        }
      }
      ctx.close().catch(() => {});
    } catch {
      /* ignore decode error */
    }
  };

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  const toggleRec = async () => {
    setErr('');
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setTrackName(`mic-recording-${new Date().toLocaleTimeString()}.webm`);
        drawWaveform(url);
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch (e) {
      setErr(`Microphone unavailable: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#141824] text-white text-xs">
      {runtimeBar}
      <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleRec}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-bold cursor-pointer ${recording ? 'bg-rose-600 animate-pulse' : 'bg-rose-500 hover:bg-rose-400'}`}
          >
            <Mic className="w-3.5 h-3.5" /> {recording ? 'Stop Recording' : 'Record Mic'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const u = URL.createObjectURL(f);
              setAudioUrl(u);
              setTrackName(f.name);
              drawWaveform(u);
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Open Audio
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="opacity-60">Speed {speed}×</span>
          <input type="range" min={0.5} max={2} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-20 accent-sky-400" />
          {audioUrl && (
            <a href={audioUrl} download={trackName} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-bold">
              <Download className="w-3.5 h-3.5" /> Export
            </a>
          )}
        </div>
      </div>
      {err && <div className="px-4 py-1.5 bg-rose-500/20 text-rose-300 text-[11px]">{err}</div>}
      <div className="flex-1 p-4 flex flex-col justify-center gap-3">
        <div className="font-mono text-[11px] opacity-65">{trackName}</div>
        <canvas ref={canvasRef} width={760} height={180} className="w-full h-44 rounded-xl bg-[#0d1322] border border-white/10" />
        {audioUrl ? (
          <audio ref={audioRef} src={audioUrl} controls className="w-full" />
        ) : (
          <p className="text-center text-[11px] opacity-50">Record from your microphone or open any MP3/WAV/OGG file to visualize its real waveform.</p>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════ 5. VLC & STREAMING CINEMA ══════════════════════ */
export function CinemaPlayerWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const isVlc = app.slug === 'vlc';
  const [playlist, setPlaylist] = useState<Array<{ name: string; url: string }>>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [trailerId, setTrailerId] = useState<string | null>(null);
  const vidRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const featured = [
    { title: 'Big Buck Bunny (4K Open Movie)', yt: 'aqz-KE-bpKQ', tag: 'Animation · 60fps' },
    { title: 'Sintel — Fantasy Short Film', yt: 'eRsGyueVLvQ', tag: 'Sci-Fi / Fantasy' },
    { title: 'Costa Rica 4K HDR Nature', yt: 'LXb3EKWsInQ', tag: 'Documentary · HDR' },
  ];

  useEffect(() => {
    if (vidRef.current) vidRef.current.playbackRate = speed;
  }, [speed]);

  const activeClip = playlist[activeIdx];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#080a10] text-white text-xs">
      {runtimeBar}
      <input
        ref={fileRef}
        type="file"
        accept="video/*,audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (!files.length) return;
          const added = files.map((f) => ({ name: f.name, url: URL.createObjectURL(f) }));
          setPlaylist((p) => [...p, ...added]);
          setActiveIdx(playlist.length);
          setTrailerId(null);
        }}
      />
      <div className="flex-1 min-h-0 overflow-y-auto mac-scroll p-4 space-y-4">
        {trailerId ? (
          <div className="space-y-2">
            <div className="aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
              <iframe src={`https://www.youtube-nocookie.com/embed/${trailerId}?autoplay=1`} title="Movie" allowFullScreen className="w-full h-full border-0" />
            </div>
            <button type="button" onClick={() => setTrailerId(null)} className="px-3 py-1 rounded-full bg-white/12 cursor-pointer">← Back to Browse</button>
          </div>
        ) : activeClip ? (
          <div className="space-y-2">
            <video ref={vidRef} src={activeClip.url} controls autoPlay className="w-full max-h-[340px] rounded-xl bg-black" />
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold truncate">{activeClip.name}</span>
              <div className="flex items-center gap-1.5">
                {[0.5, 1, 1.5, 2].map((s) => (
                  <button key={s} type="button" onClick={() => setSpeed(s)} className={`px-2 py-0.5 rounded-full cursor-pointer ${speed === s ? 'bg-white text-black font-bold' : 'bg-white/10'}`}>
                    {s}×
                  </button>
                ))}
                <button type="button" onClick={() => fileRef.current?.click()} className="px-2.5 py-0.5 rounded-full bg-white/15 cursor-pointer">+ Add</button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl p-6 border border-white/10 flex flex-col items-center text-center gap-3" style={{ background: `radial-gradient(circle at top, ${app.gradient[0]}55, #0a0c14 75%)` }}>
            <StoreAppSquircle app={app} size={62} />
            <h2 className="text-xl font-bold">{app.name}</h2>
            <p className="text-[11.5px] opacity-70 max-w-md">
              {isVlc
                ? 'Open one or more local MP4, WebM, MKV, or MP3 files to build a playlist with variable playback speed.'
                : 'Watch open-license full films right in-window, play your own local video files, or open the official streaming site for your DRM subscription.'}
            </p>
            <div className="flex gap-2 flex-wrap justify-center">
              <button type="button" onClick={() => fileRef.current?.click()} style={{ backgroundColor: app.gradient[1] }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-slate-950 font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Open Local Video
              </button>
            </div>
          </div>
        )}

        {!isVlc && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Streamable Open-License Films</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {featured.map((m) => (
                <button
                  key={m.yt}
                  type="button"
                  onClick={() => setTrailerId(m.yt)}
                  className="group rounded-xl overflow-hidden border border-white/10 bg-white/[0.04] text-left hover:border-white/30 transition cursor-pointer"
                >
                  <img src={`https://i.ytimg.com/vi/${m.yt}/mqdefault.jpg`} alt="" className="w-full aspect-video object-cover group-hover:scale-105 transition duration-300" />
                  <div className="p-2.5">
                    <div className="font-semibold text-[11.5px] truncate">{m.title}</div>
                    <div className="text-[10px] opacity-55">{m.tag}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {playlist.length > 1 && (
          <div className="space-y-1">
            <div className="text-[10.5px] uppercase opacity-55 font-semibold">Playlist</div>
            {playlist.map((p, i) => (
              <button key={p.url} type="button" onClick={() => setActiveIdx(i)} className={`w-full text-left px-3 py-1.5 rounded-lg cursor-pointer ${i === activeIdx ? 'bg-white/16 font-semibold' : 'hover:bg-white/[0.07]'}`}>
                {i + 1}. {p.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════ 6. HANDBRAKE VIDEO INSPECTOR ══════════════════════ */
export function HandBrakeWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [info, setInfo] = useState<{ name: string; sizeMb: string; width: number; height: number; dur: string; type: string } | null>(null);
  const [preset, setPreset] = useState('Fast 1080p30');
  const [quality, setQuality] = useState(22);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadFile = (f: File) => {
    const url = URL.createObjectURL(f);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => {
      setInfo({
        name: f.name,
        sizeMb: (f.size / 1024 / 1024).toFixed(2),
        width: v.videoWidth,
        height: v.videoHeight,
        dur: `${Math.floor(v.duration / 60)}m ${Math.round(v.duration % 60)}s`,
        type: f.type || 'video',
      });
      URL.revokeObjectURL(url);
    };
    v.src = url;
  };

  const estFactor = preset.includes('720p') ? 0.42 : preset.includes('Discord') ? 0.25 : Math.max(0.25, 1 - (quality - 14) * 0.035);
  const cli = `HandBrakeCLI -i "${info?.name || 'input.mp4'}" -o "output.mp4" -Z "${preset}" -q ${quality}`;

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 overflow-auto p-5 max-w-xl mx-auto w-full space-y-4">
        <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={`w-full p-6 rounded-2xl border-2 border-dashed flex flex-col items-center gap-2 cursor-pointer transition ${isDark ? 'border-white/15 hover:border-sky-400 bg-white/[0.03]' : 'border-slate-300 hover:border-sky-500 bg-slate-50'}`}
        >
          <Film className="w-8 h-8 text-sky-400" />
          <span className="font-semibold">{info ? info.name : 'Choose a Video File to Inspect & Configure Transcode'}</span>
          <span className="text-[11px] opacity-55">Reads real resolution, duration &amp; size locally in browser</span>
        </button>

        {info && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-current/5"><div className="opacity-50">Resolution</div><div className="font-bold">{info.width}×{info.height}</div></div>
            <div className="p-2.5 rounded-xl bg-current/5"><div className="opacity-50">Duration</div><div className="font-bold">{info.dur}</div></div>
            <div className="p-2.5 rounded-xl bg-current/5"><div className="opacity-50">Input Size</div><div className="font-bold">{info.sizeMb} MB</div></div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400"><div className="opacity-70">Est. Output</div><div className="font-bold">{(Number(info.sizeMb) * estFactor).toFixed(2)} MB</div></div>
          </div>
        )}

        <div className="space-y-3 p-4 rounded-2xl border border-current/10 bg-current/[0.03]">
          <div>
            <label className="font-semibold block mb-1">Preset</label>
            <select value={preset} onChange={(e) => setPreset(e.target.value)} className={`w-full p-2 rounded-xl border outline-none ${isDark ? 'bg-black/40 border-white/15' : 'bg-white border-slate-300'}`}>
              <option>Fast 1080p30</option>
              <option>HQ 1080p30 Surround</option>
              <option>Fast 720p30</option>
              <option>Web / Discord Small (H.265)</option>
            </select>
          </div>
          <div>
            <div className="flex justify-between font-semibold mb-1">
              <span>Constant Quality (RF)</span>
              <span className="font-mono">RF {quality}</span>
            </div>
            <input type="range" min={14} max={34} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-sky-400" />
          </div>
          <div className="font-mono text-[10.5px] p-2.5 rounded-xl bg-black/35 text-emerald-300 break-all">
            $ {cli}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 7. GOOGLE PHOTOS GALLERY + CAMERA SHUTTER ══════════════════════ */
export function PhotosGalleryWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [photos, setPhotos] = useState<Array<{ id: string; title: string; url: string; fav: boolean }>>(() =>
    WALLPAPERS.map((w) => ({ id: w.id, title: w.name, url: w.url, fav: w.id === 'obsidian-bloom' }))
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterFav, setFilterFav] = useState(false);
  const [camOpen, setCamOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const selected = photos.find((p) => p.id === selectedId);
  const shown = filterFav ? photos.filter((p) => p.fav) : photos;

  const openCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = s;
      setCamOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.srcObject = s;
      });
    } catch {
      setCamOpen(false);
    }
  };

  const snapPhoto = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 640;
    c.height = v.videoHeight || 480;
    c.getContext('2d')!.drawImage(v, 0, 0);
    setPhotos((p) => [{ id: `cam-${Date.now()}`, title: `Camera ${new Date().toLocaleTimeString()}`, url: c.toDataURL('image/jpeg', 0.92), fav: false }, ...p]);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setCamOpen(false);
  };

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className={`px-4 py-2 border-b flex items-center justify-between gap-2 flex-wrap ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setFilterFav(false)} className={`px-3 py-1 rounded-full cursor-pointer ${!filterFav ? 'bg-sky-500 text-white font-semibold' : 'bg-current/10'}`}>All ({photos.length})</button>
          <button type="button" onClick={() => setFilterFav(true)} className={`px-3 py-1 rounded-full cursor-pointer ${filterFav ? 'bg-rose-500 text-white font-semibold' : 'bg-current/10'}`}>Favorites</button>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              files.forEach((f) => {
                const url = URL.createObjectURL(f);
                setPhotos((p) => [{ id: `up-${Date.now()}-${f.name}`, title: f.name, url, fav: false }, ...p]);
              });
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-current/10 hover:bg-current/18 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Upload
          </button>
          <button type="button" onClick={openCamera} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500 text-white font-semibold cursor-pointer">
            <Camera className="w-3.5 h-3.5" /> Take Photo
          </button>
        </div>
      </div>

      {camOpen ? (
        <div className="flex-1 p-4 flex flex-col items-center justify-center gap-3 bg-black">
          <video ref={videoRef} autoPlay playsInline className="max-h-[300px] rounded-xl" />
          <div className="flex gap-2">
            <button type="button" onClick={snapPhoto} className="px-5 py-2 rounded-full bg-white text-black font-bold cursor-pointer">Capture</button>
            <button type="button" onClick={() => { streamRef.current?.getTracks().forEach((t) => t.stop()); setCamOpen(false); }} className="px-4 py-2 rounded-full bg-white/15 text-white cursor-pointer">Cancel</button>
          </div>
        </div>
      ) : selected ? (
        <div className="flex-1 p-4 flex flex-col items-center justify-center gap-3 bg-black/75">
          <img src={selected.url} alt={selected.title} className="max-h-[320px] max-w-full rounded-xl object-contain" />
          <div className="flex items-center gap-2 text-white">
            <button type="button" onClick={() => setSelectedId(null)} className="px-3 py-1 rounded-full bg-white/15 cursor-pointer">← Grid</button>
            <button type="button" onClick={() => setPhotos((p) => p.map((x) => (x.id === selected.id ? { ...x, fav: !x.fav } : x)))} className="px-3 py-1 rounded-full bg-white/15 cursor-pointer">
              <Heart className={`w-3.5 h-3.5 inline ${selected.fav ? 'fill-rose-400 text-rose-400' : ''}`} />
            </button>
            <a href={selected.url} download={`${selected.title}.jpg`} className="px-3 py-1 rounded-full bg-emerald-500 text-slate-950 font-bold">Download</a>
            <button type="button" onClick={() => { setPhotos((p) => p.filter((x) => x.id !== selected.id)); setSelectedId(null); }} className="px-3 py-1 rounded-full bg-rose-500/30 text-rose-300 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto mac-scroll p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
          {shown.map((p) => (
            <div key={p.id} onClick={() => setSelectedId(p.id)} className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-white/10 cursor-pointer">
              <img src={p.url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
              <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 to-transparent text-white flex items-center justify-between text-[10.5px]">
                <span className="truncate">{p.title}</span>
                {p.fav && <Heart className="w-3 h-3 fill-rose-400 text-rose-400 shrink-0" />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
