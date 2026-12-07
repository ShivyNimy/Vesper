import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  Bot,
  Camera,
  Download,
  Hash,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  MicOff,
  Monitor,
  PhoneOff,
  Plus,
  Repeat2,
  Send,
  Square,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react';
import { WALLPAPERS } from '../../../../data/wallpapers';
import type { WorkspaceCommonProps } from './BrowserAndDev';

/* ══════════════════════ 1. MESSENGERS (DISCORD / WHATSAPP / TELEGRAM / SLACK) ══════════════════════ */
interface ChatMsg {
  id: number;
  from: string;
  text?: string;
  img?: string;
  audio?: string;
  time: string;
}

export function MessengerWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const isChannel = app.slug === 'discord' || app.slug === 'slack';
  const key = `vesper_chat_v2_${app.slug}`;
  const defaultRooms = isChannel ? ['general', 'vesper-os', 'gaming', 'music'] : ['Alex', 'Priya', 'Vesper Team', 'Saved Notes'];
  const [rooms, setRooms] = useState<string[]>(defaultRooms);
  const [activeRoom, setActiveRoom] = useState(defaultRooms[0]);
  const [messages, setMessages] = useState<Record<string, ChatMsg[]>>(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) return JSON.parse(s);
    } catch {
      /* ignore */
    }
    return {
      [defaultRooms[0]]: [
        { id: 1, from: isChannel ? 'vesper-bot' : defaultRooms[0], text: `Welcome to ${app.name} on Vesper OS! Send text, attach real images, or record a voice note.`, time: '09:30' },
        { id: 2, from: 'You', text: 'Loving the new glass taskbar & live apps!', time: '09:31' },
      ],
    };
  });
  const [input, setInput] = useState('');
  const [recording, setRecording] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const imgRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(messages));
    } catch {
      /* ignore */
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [key, messages, activeRoom]);

  const nowStr = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const pushMsg = (room: string, msg: ChatMsg) =>
    setMessages((p) => ({ ...p, [room]: [...(p[room] ?? []), msg] }));

  const sendText = (e: React.FormEvent) => {
    e.preventDefault();
    const t = input.trim();
    if (!t) return;
    pushMsg(activeRoom, { id: Date.now(), from: 'You', text: t, time: nowStr() });
    setInput('');
    if (activeRoom !== 'Saved Notes') {
      window.setTimeout(() => {
        const reply = t.endsWith('?') ? 'Totally — works smoothly in local preview! Use Open Web ↗ for live account sync.' : `Got it: "${t.slice(0, 60)}" 👍`;
        pushMsg(activeRoom, { id: Date.now() + 1, from: isChannel ? 'alex' : activeRoom, text: reply, time: nowStr() });
      }, 500);
    }
  };

  const toggleVoice = async () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const r = new MediaRecorder(s);
      r.ondataavailable = (ev) => ev.data.size > 0 && chunksRef.current.push(ev.data);
      r.onstop = () => {
        s.getTracks().forEach((t) => t.stop());
        const url = URL.createObjectURL(new Blob(chunksRef.current, { type: 'audio/webm' }));
        pushMsg(activeRoom, { id: Date.now(), from: 'You', audio: url, time: nowStr() });
      };
      r.start();
      recRef.current = r;
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  const roomMsgs = messages[activeRoom] ?? [];

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 min-h-0 flex">
        <aside className={`w-36 sm:w-48 border-r p-2 space-y-1 shrink-0 overflow-y-auto ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase opacity-55">
            <span>{isChannel ? 'Channels' : 'Chats'}</span>
            <button
              type="button"
              onClick={() => {
                const name = isChannel ? `room-${rooms.length + 1}` : `Friend ${rooms.length + 1}`;
                setRooms((p) => [...p, name]);
                setActiveRoom(name);
              }}
              className="hover:opacity-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {rooms.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setActiveRoom(r)}
              style={r === activeRoom ? { backgroundColor: `${app.gradient[0]}45` } : undefined}
              className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left truncate cursor-pointer ${r === activeRoom ? 'font-semibold' : 'opacity-70 hover:bg-current/8'}`}
            >
              {isChannel ? (
                <Hash className="w-3.5 h-3.5 opacity-60 shrink-0" />
              ) : (
                <span style={{ backgroundColor: app.gradient[0] }} className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {r[0]}
                </span>
              )}
              <span className="truncate">{r}</span>
            </button>
          ))}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="px-4 py-2 border-b border-current/10 font-semibold flex items-center justify-between">
            <span>{isChannel ? `# ${activeRoom}` : activeRoom}</span>
            <span className="text-[10px] opacity-45">Local chat · saved</span>
          </div>
          <div className="flex-1 overflow-y-auto mac-scroll p-4 space-y-2.5">
            {roomMsgs.map((m) => (
              <div key={m.id} className={`flex ${m.from === 'You' ? 'justify-end' : 'justify-start'}`}>
                <div
                  style={m.from === 'You' ? { backgroundColor: app.gradient[0] } : undefined}
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 space-y-1.5 ${
                    m.from === 'You' ? 'text-white rounded-br-sm' : isDark ? 'bg-white/10 rounded-bl-sm' : 'bg-slate-200 rounded-bl-sm'
                  }`}
                >
                  {m.from !== 'You' && <div className="text-[9.5px] font-bold opacity-65">{m.from}</div>}
                  {m.text && <div className="leading-relaxed">{m.text}</div>}
                  {m.img && <img src={m.img} alt="attachment" className="max-h-48 rounded-lg" />}
                  {m.audio && <audio src={m.audio} controls className="h-8 max-w-[210px]" />}
                  <div className="text-[9px] opacity-55 text-right">{m.time}</div>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <form onSubmit={sendText} className="p-2.5 border-t border-current/10 flex items-center gap-1.5">
            <input
              ref={imgRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                pushMsg(activeRoom, { id: Date.now(), from: 'You', img: URL.createObjectURL(f), time: nowStr() });
              }}
            />
            <button type="button" onClick={() => imgRef.current?.click()} className="p-2 rounded-full hover:bg-current/10 cursor-pointer" title="Send image">
              <ImageIcon className="w-4 h-4 opacity-70" />
            </button>
            <button
              type="button"
              onClick={toggleVoice}
              className={`p-2 rounded-full cursor-pointer ${recording ? 'bg-rose-500 text-white animate-pulse' : 'hover:bg-current/10 opacity-70'}`}
              title="Record voice note"
            >
              {recording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message ${isChannel ? '#' + activeRoom : activeRoom}…`}
              className={`flex-1 px-3.5 py-2 rounded-full outline-none ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}
            />
            <button type="submit" style={{ backgroundColor: app.gradient[1] }} className="w-8 h-8 rounded-full text-slate-950 flex items-center justify-center cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 2. VIDEO MEETING ROOM (ZOOM / MS TEAMS) ══════════════════════ */
export function VideoCallWorkspace({ app, runtimeBar }: WorkspaceCommonProps) {
  const [inCall, setInCall] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState('');
  const vidRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!inCall) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [inCall]);

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  const join = async (screen = false) => {
    setErr('');
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      const s = screen
        ? await navigator.mediaDevices.getDisplayMedia({ video: true })
        : await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = s;
      setInCall(true);
      setSecs(0);
      requestAnimationFrame(() => {
        if (vidRef.current) vidRef.current.srcObject = s;
      });
    } catch (e) {
      setErr(`Camera/Screen unavailable (${e instanceof Error ? e.message : 'denied'}). Joining with avatar tile.`);
      setInCall(true);
      setCamOn(false);
    }
  };

  const leave = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setInCall(false);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0e1118] text-white text-xs">
      {runtimeBar}
      {!inCall ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
          <Video className="w-12 h-12 text-sky-400" />
          <div>
            <h2 className="text-xl font-bold">{app.name} Meeting Room</h2>
            <p className="text-xs opacity-60 mt-1 max-w-sm">Test your real webcam, microphone, or screen share locally — or click Open Web ↗ for a live external meeting.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => join(false)} className="px-5 py-2.5 rounded-full bg-sky-500 font-bold cursor-pointer">Start Video Meeting</button>
            <button type="button" onClick={() => join(true)} className="px-4 py-2.5 rounded-full bg-white/15 font-semibold cursor-pointer">Share Screen</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 min-h-0 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10 flex items-center justify-center">
              <video ref={vidRef} autoPlay muted playsInline className={`w-full h-full object-cover ${camOn && streamRef.current ? '' : 'hidden'}`} />
              {(!camOn || !streamRef.current) && <div className="w-16 h-16 rounded-full bg-sky-500/30 flex items-center justify-center text-xl font-bold">You</div>}
              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-[10px]">You {micOn ? '' : '(Muted)'}</span>
            </div>
            <div className="relative rounded-2xl bg-[#161b29] border border-white/10 flex flex-col items-center justify-center gap-2">
              <div className="w-16 h-16 rounded-full bg-indigo-500/40 flex items-center justify-center text-xl font-bold">V</div>
              <span className="text-[11px] opacity-65">Waiting for others to join…</span>
            </div>
          </div>
          {err && <div className="px-4 py-1 text-[10.5px] text-amber-300 text-center">{err}</div>}
          <div className="p-3 border-t border-white/10 bg-black/45 flex items-center justify-center gap-3">
            <span className="font-mono text-[11px] opacity-60 mr-2">{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</span>
            <button
              type="button"
              onClick={() => {
                setMicOn((m) => {
                  streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !m));
                  return !m;
                });
              }}
              className={`p-2.5 rounded-full cursor-pointer ${micOn ? 'bg-white/15' : 'bg-rose-500'}`}
            >
              {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setCamOn((v) => {
                  streamRef.current?.getVideoTracks().forEach((t) => (t.enabled = !v));
                  return !v;
                });
              }}
              className={`p-2.5 rounded-full cursor-pointer ${camOn ? 'bg-white/15' : 'bg-rose-500'}`}
            >
              {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            </button>
            <button type="button" onClick={() => join(true)} className="p-2.5 rounded-full bg-emerald-500/25 text-emerald-300 cursor-pointer" title="Share screen">
              <Monitor className="w-4 h-4" />
            </button>
            <button type="button" onClick={leave} className="px-4 py-2 rounded-full bg-rose-600 font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <PhoneOff className="w-4 h-4" /> Leave
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ══════════════════════ 3. SNAPCHAT REAL WEBCAM FILTER CAMERA ══════════════════════ */
const SNAP_LENSES = [
  { name: 'Normal', css: 'none' },
  { name: 'Cyber', css: 'hue-rotate(190deg) saturate(2) contrast(1.2)' },
  { name: 'Warm', css: 'sepia(0.4) saturate(1.4) brightness(1.06)' },
  { name: 'Noir', css: 'grayscale(1) contrast(1.4)' },
  { name: 'Invert', css: 'invert(1)' },
  { name: 'Dream', css: 'brightness(1.15) saturate(1.5) blur(0.6px)' },
];

export function SnapCameraWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const [lens, setLens] = useState(0);
  const [active, setActive] = useState(false);
  const [caption, setCaption] = useState('');
  const [snapUrl, setSnapUrl] = useState<string | null>(null);
  const vidRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  const startCam = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = s;
      setActive(true);
      setSnapUrl(null);
      requestAnimationFrame(() => {
        if (vidRef.current) vidRef.current.srcObject = s;
      });
    } catch {
      setActive(false);
    }
  };

  const shoot = () => {
    const v = vidRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 640;
    c.height = v.videoHeight || 480;
    const ctx = c.getContext('2d')!;
    ctx.filter = SNAP_LENSES[lens].css;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    if (caption) {
      ctx.filter = 'none';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, c.height / 2 - 24, c.width, 48);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(caption, c.width / 2, c.height / 2 + 8);
    }
    setSnapUrl(c.toDataURL('image/png'));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-black text-white text-xs">
      {runtimeBar}
      <div className="flex-1 min-h-0 relative flex items-center justify-center p-3">
        {snapUrl ? (
          <img src={snapUrl} alt="snap" className="max-h-full rounded-2xl" />
        ) : active ? (
          <video ref={vidRef} autoPlay playsInline style={{ filter: SNAP_LENSES[lens].css }} className="max-h-full rounded-2xl" />
        ) : (
          <button type="button" onClick={startCam} className="flex flex-col items-center gap-3 p-8 rounded-3xl bg-[#FFFC00] text-black font-bold cursor-pointer">
            <Camera className="w-10 h-10" />
            Open Snap Lens Camera
          </button>
        )}
      </div>
      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar justify-center">
          {SNAP_LENSES.map((l, i) => (
            <button key={l.name} type="button" onClick={() => setLens(i)} className={`px-3 py-1 rounded-full cursor-pointer ${i === lens ? 'bg-[#FFFC00] text-black font-bold' : 'bg-white/15'}`}>
              {l.name}
            </button>
          ))}
        </div>
        {active && (
          <div className="flex items-center justify-center gap-2">
            <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Add snap caption…" className="px-3 py-1.5 rounded-full bg-white/15 outline-none text-xs w-44" />
            {snapUrl ? (
              <>
                <a href={snapUrl} download="vesper-snap.png" className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-emerald-400 text-black font-bold"><Download className="w-3.5 h-3.5" /> Save</a>
                <button type="button" onClick={() => setSnapUrl(null)} className="px-3 py-1.5 rounded-full bg-white/15 cursor-pointer">Retake</button>
              </>
            ) : (
              <button type="button" onClick={shoot} className="w-11 h-11 rounded-full border-4 border-white bg-[#FFFC00]/20 hover:bg-[#FFFC00] transition cursor-pointer" title="Capture Snap" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════ 4. TAILORED SOCIAL FEEDS (IG / X / REDDIT / PINTEREST / TIKTOK) ══════════════════════ */
export function SocialFeedWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const isReddit = app.slug === 'reddit';
  const isPinterest = app.slug === 'pinterest';
  const isTiktok = app.slug === 'tiktok';
  const fileRef = useRef<HTMLInputElement>(null);

  const [posts, setPosts] = useState<
    Array<{
      id: number;
      author: string;
      text: string;
      img?: string;
      video?: string;
      votes: number;
      liked: boolean;
      saved: boolean;
      comments: string[];
    }>
  >([
    { id: 1, author: isReddit ? 'r/vesperos · u/shivy' : '@vesper_os', text: 'Eclipse wallpaper + smoked glass window snapping looks crisp at 120Hz.', img: WALLPAPERS[0].url, votes: 248, liked: false, saved: false, comments: ['Super smooth dock!'] },
    { id: 2, author: isReddit ? 'r/linux · u/wayland' : '@linux_daily', text: 'Alpine Dusk setup running Flatpaks, Wine 9, and Waydroid side-by-side.', img: WALLPAPERS[2].url, votes: 142, liked: false, saved: false, comments: [] },
    { id: 3, author: isReddit ? 'r/unixporn · u/twilight' : '@design_glass', text: 'Aurora Glass theme + custom keyboard shortcuts.', img: WALLPAPERS[3].url, votes: 189, liked: false, saved: false, comments: [] },
  ]);
  const [draft, setDraft] = useState('');
  const [attachedImg, setAttachedImg] = useState<string | undefined>();
  const [attachedVid, setAttachedVid] = useState<string | undefined>();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() && !attachedImg && !attachedVid) return;
    setPosts((p) => [{ id: Date.now(), author: isReddit ? 'r/vesperos · u/you' : '@you', text: draft.trim(), img: attachedImg, video: attachedVid, votes: 1, liked: true, saved: false, comments: [] }, ...p]);
    setDraft('');
    setAttachedImg(undefined);
    setAttachedVid(undefined);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <form onSubmit={submit} className="p-3 border-b border-current/10 flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept={isTiktok ? 'video/*,image/*' : 'image/*'}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const u = URL.createObjectURL(f);
            if (f.type.startsWith('video/')) setAttachedVid(u);
            else setAttachedImg(u);
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} className="p-2 rounded-full bg-current/10 hover:bg-current/18 cursor-pointer" title="Attach media">
          <Upload className="w-3.5 h-3.5" />
        </button>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={isTiktok ? 'Upload a local .mp4 reel or post caption…' : `Create a ${app.name} post…`}
          className={`flex-1 px-3.5 py-2 rounded-full outline-none ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}
        />
        <button type="submit" style={{ backgroundColor: app.gradient[0] }} className="px-4 py-1.5 rounded-full text-white font-semibold cursor-pointer">
          Post
        </button>
      </form>

      <div className={`flex-1 overflow-y-auto mac-scroll p-4 ${isPinterest ? 'grid grid-cols-2 sm:grid-cols-3 gap-3 content-start' : 'space-y-3 max-w-xl mx-auto w-full'}`}>
        {posts.map((post) => (
          <div key={post.id} className={`rounded-2xl overflow-hidden border ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
            {post.video && <video src={post.video} controls className="w-full max-h-72 bg-black" />}
            {post.img && !post.video && <img src={post.img} alt="" className={`w-full object-cover ${isPinterest ? 'aspect-[3/4]' : 'max-h-60'}`} />}
            <div className="p-3 space-y-2">
              <div className="font-semibold text-[11px] opacity-80">{post.author}</div>
              {post.text && <p className="leading-relaxed opacity-90">{post.text}</p>}
              <div className="flex items-center gap-4 pt-1 text-[11px]">
                {isReddit ? (
                  <div className="inline-flex items-center gap-1 bg-current/10 rounded-full px-2 py-0.5">
                    <button type="button" onClick={() => setPosts((p) => p.map((x) => (x.id === post.id ? { ...x, votes: x.votes + 1, liked: true } : x)))} className="hover:text-orange-400 cursor-pointer"><ArrowBigUp className="w-4 h-4" /></button>
                    <span className="font-mono font-bold">{post.votes}</span>
                    <button type="button" onClick={() => setPosts((p) => p.map((x) => (x.id === post.id ? { ...x, votes: x.votes - 1, liked: false } : x)))} className="hover:text-indigo-400 cursor-pointer"><ArrowBigDown className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setPosts((p) => p.map((x) => (x.id === post.id ? { ...x, liked: !x.liked, votes: x.liked ? x.votes - 1 : x.votes + 1 } : x)))} className={`inline-flex items-center gap-1 cursor-pointer ${post.liked ? 'text-rose-400 font-bold' : 'opacity-65'}`}>
                    <Heart className={`w-3.5 h-3.5 ${post.liked ? 'fill-current' : ''}`} /> {post.votes}
                  </button>
                )}
                {app.slug === 'x-twitter' && <span className="inline-flex items-center gap-1 opacity-55"><Repeat2 className="w-3.5 h-3.5" /></span>}
                <span className="inline-flex items-center gap-1 opacity-55"><MessageCircle className="w-3.5 h-3.5" /> {post.comments.length}</span>
                <button type="button" onClick={() => setPosts((p) => p.map((x) => (x.id === post.id ? { ...x, saved: !x.saved } : x)))} className={`ml-auto cursor-pointer ${post.saved ? 'text-sky-400' : 'opacity-55'}`}>
                  <Bookmark className={`w-3.5 h-3.5 ${post.saved ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════ 5. AI ASSISTANT (CHATGPT / GEMINI — RICH LOCAL UTILITY ENGINE) ══════════════════════ */
function computeSmartLocalReply(appName: string, prompt: string): string {
  const q = prompt.trim();
  const low = q.toLowerCase();
  if (/^uuid$/i.test(q) || low.includes('generate uuid')) {
    return `Generated UUID v4:\n${crypto.randomUUID()}`;
  }
  if (low.includes('password')) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    const arr = new Uint32Array(20);
    crypto.getRandomValues(arr);
    return `CSPRNG 20-char password:\n${Array.from(arr, (n) => chars[n % chars.length]).join('')}`;
  }
  const b64e = q.match(/^base64\s+encode\s+(.+)$/i);
  if (b64e) return `Base64 encoded:\n${btoa(b64e[1])}`;
  const b64d = q.match(/^base64\s+decode\s+(.+)$/i);
  if (b64d) {
    try { return `Base64 decoded:\n${atob(b64d[1])}`; } catch { return 'Invalid Base64 string.'; }
  }
  const tempMatch = low.match(/(-?\d+(?:\.\d+)?)\s*°?\s*(c|f)\s+(?:to|in)\s+°?\s*(c|f)/);
  if (tempMatch) {
    const v = parseFloat(tempMatch[1]);
    if (tempMatch[2] === 'c' && tempMatch[3] === 'f') return `${v}°C = ${((v * 9) / 5 + 32).toFixed(2)}°F`;
    if (tempMatch[2] === 'f' && tempMatch[3] === 'c') return `${v}°F = ${(((v - 32) * 5) / 9).toFixed(2)}°C`;
  }
  const distMatch = low.match(/(\d+(?:\.\d+)?)\s*(km|mi|kg|lb)\s+(?:to|in)\s*(km|mi|kg|lb)/);
  if (distMatch) {
    const v = parseFloat(distMatch[1]);
    if (distMatch[2] === 'km' && distMatch[3] === 'mi') return `${v} km = ${(v * 0.621371).toFixed(3)} miles`;
    if (distMatch[2] === 'mi' && distMatch[3] === 'km') return `${v} miles = ${(v / 0.621371).toFixed(3)} km`;
    if (distMatch[2] === 'kg' && distMatch[3] === 'lb') return `${v} kg = ${(v * 2.20462).toFixed(3)} lb`;
    if (distMatch[2] === 'lb' && distMatch[3] === 'kg') return `${v} lb = ${(v / 2.20462).toFixed(3)} kg`;
  }
  if (q.startsWith('{') || q.startsWith('[')) {
    try { return `Valid JSON:\n${JSON.stringify(JSON.parse(q), null, 2)}`; } catch (e) { return `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`; }
  }
  const mathExpr = q.replace(/^(calc|compute|what is)\s+/i, '').replace(/\^/g, '**').replace(/×/g, '*').replace(/÷/g, '/');
  if (/^[0-9+\-*/().%\s]+$/.test(mathExpr) && /[0-9]/.test(mathExpr)) {
    try {
      const val = Function(`"use strict"; return (${mathExpr});`)();
      if (typeof val === 'number' && Number.isFinite(val)) return `${q} = ${val}`;
    } catch { /* fallthrough */ }
  }
  if (low.includes('time') || low.includes('date')) return `Local clock: ${new Date().toLocaleString()}`;
  if (low.includes('vesper') || low.includes('install') || low.includes('linux')) {
    return `Vesper OS CLI cheat sheet:\n• vesper-pkg search <name> --source=all\n• vesper-pkg install <slug>\n• vesper-pkg play <android-pkg-id>\n• vesper-pkg setup-stores`;
  }
  return `Offline ${appName} sandbox tools ready! Try:\n• Math: "256 * 19 + 42"\n• Units: "100 km to mi" or "37 c to f"\n• Generators: "uuid" or "generate password"\n• Dev: paste JSON to format, or "base64 encode hello"\n\nFor live cloud LLM reasoning, click Open Web ↗ in the window bar.`;
}

export function AiAssistantWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const [msgs, setMsgs] = useState([
    { from: 'ai', text: `Hello! Built-in offline ${app.name} workspace is active. Ask me math, unit conversions ("100 km to mi"), UUIDs, passwords, JSON formatting, Base64, or Vesper CLI help — or click Open Web ↗ for your live cloud account.` },
  ]);
  const [input, setInput] = useState('');

  const send = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setMsgs((p) => [...p, { from: 'you', text: t }, { from: 'ai', text: computeSmartLocalReply(app.name, t) }]);
    setInput('');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 overflow-y-auto mac-scroll p-4 space-y-3 max-w-2xl mx-auto w-full">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'you' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 whitespace-pre-wrap leading-relaxed ${m.from === 'you' ? 'bg-indigo-500 text-white' : isDark ? 'bg-white/[0.07] border border-white/10' : 'bg-slate-100'}`}>
              {m.from === 'ai' && <div className="text-[10px] font-bold opacity-60 mb-1 flex items-center gap-1"><Bot className="w-3 h-3" /> {app.name}</div>}
              {m.text}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {['uuid', 'generate password', '37 c to f', '1024 * 768', 'base64 encode VesperOS', 'vesper commands'].map((s) => (
            <button key={s} type="button" onClick={() => send(s)} className="px-2.5 py-1 rounded-full bg-current/10 hover:bg-current/18 text-[10.5px] cursor-pointer">
              {s}
            </button>
          ))}
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="p-3 border-t border-current/10 flex gap-2 max-w-2xl mx-auto w-full">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Ask ${app.name}…`} className={`flex-1 px-4 py-2 rounded-full outline-none ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
        <button type="submit" className="px-4 py-2 rounded-full bg-indigo-500 text-white font-semibold cursor-pointer"><Send className="w-3.5 h-3.5" /></button>
      </form>
    </div>
  );
}

/* ══════════════════════ 6. SHAZAM REAL MIC AUDIO ANALYZER ══════════════════════ */
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function ShazamWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const [listening, setListening] = useState(false);
  const [freq, setFreq] = useState(0);
  const [level, setLevel] = useState(0);
  const [err, setErr] = useState('');
  const cleanRef = useRef<() => void>(() => {});

  useEffect(() => () => cleanRef.current(), []);

  const toggle = async () => {
    setErr('');
    if (listening) {
      cleanRef.current();
      setListening(false);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(s);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let raf = 0;
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let maxVal = 0, maxIdx = 0, sum = 0;
        for (let i = 2; i < data.length; i++) {
          sum += data[i];
          if (data[i] > maxVal) { maxVal = data[i]; maxIdx = i; }
        }
        setLevel(Math.round((sum / data.length / 255) * 100));
        setFreq(Math.round((maxIdx * ctx.sampleRate) / analyser.fftSize));
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      cleanRef.current = () => {
        cancelAnimationFrame(raf);
        s.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
      };
      setListening(true);
    } catch (e) {
      setErr(`Mic access required: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const noteName = freq > 40 ? (() => {
    const midi = Math.round(69 + 12 * Math.log2(freq / 440));
    return `${NOTES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
  })() : '—';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#0088ff] to-[#003b80] text-white text-xs">
      {runtimeBar}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-5">
        <button
          type="button"
          onClick={toggle}
          style={{ transform: listening ? `scale(${1 + level * 0.004})` : 'scale(1)' }}
          className="w-36 h-36 rounded-full bg-white text-[#0088ff] font-black text-4xl shadow-2xl flex items-center justify-center transition-transform cursor-pointer"
        >
          S
        </button>
        <div>
          <h3 className="text-lg font-bold">{listening ? 'Listening via Microphone…' : 'Tap to Analyze Sound'}</h3>
          <p className="text-[11px] opacity-80 mt-1">
            {listening ? `Dominant frequency: ${freq} Hz · Musical note: ${noteName} · Level: ${level}%` : 'Live Web Audio FFT pitch & note analyzer (no external fingerprint database)'}
          </p>
        </div>
        {err && <div className="px-3 py-1 rounded-full bg-black/35 text-amber-200 text-[11px]">{err}</div>}
      </div>
    </div>
  );
}
