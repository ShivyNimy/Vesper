import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Camera,
  Car,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Folder,
  KeyRound,
  Layers,
  MapPin,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Trash2,
  Upload,
  Usb,
  Wallet,
} from 'lucide-react';
import { STORE_CATALOG, type StoreApp } from '../../../../data/storeCatalog';
import { searchFs, type FsNode } from '../../../../data/virtualFs';
import { StoreAppSquircle, type SystemAppId } from '../../../VesperLogo';
import type { WorkspaceCommonProps } from './BrowserAndDev';

/* ══════════════════════ 1. GOOGLE MAPS (REAL OPENSTREETMAP EMBED) ══════════════════════ */
const CITY_PINS = [
  { name: 'Agra (Taj Mahal)', lat: 27.1751, lon: 78.0421 },
  { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { name: 'London', lat: 51.5074, lon: -0.1278 },
  { name: 'New York', lat: 40.7128, lon: -74.006 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
];

export function MapsWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [pin, setPin] = useState(CITY_PINS[0]);
  const [span, setSpan] = useState(0.05);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  const searchPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const localHit = CITY_PINS.find((c) => c.name.toLowerCase().includes(q.toLowerCase()));
    if (localHit) { setPin(localHit); setStatus(''); return; }
    setStatus('Searching OpenStreetMap…');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const data = await r.json();
      if (data?.[0]) {
        setPin({ name: data[0].display_name.split(',')[0], lat: Number(data[0].lat), lon: Number(data[0].lon) });
        setStatus('');
      } else setStatus('Place not found.');
    } catch {
      setStatus('Live search unavailable offline — pick a preset city below.');
    }
  };

  const bbox = `${(pin.lon - span).toFixed(4)},${(pin.lat - span * 0.7).toFixed(4)},${(pin.lon + span).toFixed(4)},${(pin.lat + span * 0.7).toFixed(4)}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${pin.lat},${pin.lon}`;

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className={`px-3 py-2 border-b space-y-2 ${isDark ? 'bg-black/25 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
        <form onSubmit={searchPlace} className="flex gap-2">
          <div className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-full border ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`}>
            <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search any city or landmark…" className="w-full bg-transparent outline-none" />
          </div>
          <button type="submit" className="px-3.5 py-1.5 rounded-full bg-sky-500 text-white font-semibold cursor-pointer">Go</button>
          <button type="button" onClick={() => setSpan((s) => Math.max(0.006, s * 0.55))} className="px-2.5 rounded-full bg-current/10 font-bold cursor-pointer">+</button>
          <button type="button" onClick={() => setSpan((s) => Math.min(2, s * 1.7))} className="px-2.5 rounded-full bg-current/10 font-bold cursor-pointer">−</button>
        </form>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CITY_PINS.map((c) => (
            <button key={c.name} type="button" onClick={() => setPin(c)} className={`px-2.5 py-0.5 rounded-full text-[10.5px] whitespace-nowrap cursor-pointer ${pin.name === c.name ? 'bg-sky-500 text-white font-semibold' : 'bg-current/10'}`}>
              {c.name}
            </button>
          ))}
          {status && <span className="text-[10px] text-amber-400 ml-2">{status}</span>}
        </div>
      </div>
      <iframe key={src} src={src} title={`Map of ${pin.name}`} className="flex-1 w-full border-0 bg-slate-900" />
    </div>
  );
}

/* ══════════════════════ 2. UBER RIDE ESTIMATOR + LIVE MAP ══════════════════════ */
export function UberWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [pickup, setPickup] = useState('Taj East Gate, Agra');
  const [drop, setDrop] = useState('Agra Cantt Railway Station');
  const [km, setKm] = useState(7.4);
  const [tier, setTier] = useState('Uber Go');
  const [booked, setBooked] = useState(false);

  const rides = [
    { name: 'Moto', mult: 9, eta: '2 min' },
    { name: 'Uber Auto', mult: 14, eta: '3 min' },
    { name: 'Uber Go', mult: 19, eta: '4 min' },
    { name: 'Premier Sedan', mult: 27, eta: '6 min' },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row text-xs">
      <div className="flex-1 min-h-0 flex flex-col">
        {runtimeBar}
        <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2">
          <div className="p-4 space-y-3 overflow-auto">
            <h3 className="text-base font-bold flex items-center gap-2"><Car className="w-4 h-4" /> Ride Fare Estimator</h3>
            <input value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder="Pickup location" className={`w-full px-3 py-2 rounded-xl border outline-none ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`} />
            <input value={drop} onChange={(e) => setDrop(e.target.value)} placeholder="Dropoff location" className={`w-full px-3 py-2 rounded-xl border outline-none ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`} />
            <div>
              <div className="flex justify-between text-[11px] opacity-70 mb-1"><span>Est. Distance</span><span className="font-mono">{km.toFixed(1)} km</span></div>
              <input type="range" min={1} max={45} step={0.5} value={km} onChange={(e) => setKm(Number(e.target.value))} className={`w-full ${isDark ? 'accent-white' : 'accent-slate-900'}`} />
            </div>
            <div className="space-y-1.5">
              {rides.map((r) => (
                <button key={r.name} type="button" onClick={() => { setTier(r.name); setBooked(false); }} className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border cursor-pointer ${tier === r.name ? (isDark ? 'border-white bg-white/15 font-bold' : 'border-slate-900 bg-slate-900/10 font-bold') : 'border-current/10 hover:bg-current/5'}`}>
                  <span>{r.name} <span className="text-[10px] opacity-55 font-normal">· {r.eta}</span></span>
                  <span className="font-mono">₹{Math.round(30 + km * r.mult)}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setBooked((b) => !b)} className={`w-full py-2.5 rounded-xl font-bold cursor-pointer ${isDark ? 'bg-white text-black' : 'bg-slate-900 text-white'}`}>
              {booked ? `✓ ${tier} Demo Ride Requested (Cancel)` : `Request ${tier} (Demo)`}
            </button>
          </div>
          <iframe
            title="Uber Map"
            src="https://www.openstreetmap.org/export/embed.html?bbox=77.98%2C27.14%2C78.08%2C27.21&layer=mapnik&marker=27.1751%2C78.0421"
            className="w-full h-56 sm:h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 3. ZOMATO MENU & CART ══════════════════════ */
const MENU = [
  { id: 1, name: 'Paneer Tikka Masala', rest: 'Pinch of Spice', price: 340, veg: true, rating: '4.6' },
  { id: 2, name: 'Margherita Woodfire Pizza', rest: 'Roma Kitchen', price: 299, veg: true, rating: '4.5' },
  { id: 3, name: 'Hyderabadi Dum Biryani', rest: 'Royal Zaika', price: 380, veg: false, rating: '4.7' },
  { id: 4, name: 'Crispy Masala Dosa', rest: 'Dakshin Express', price: 185, veg: true, rating: '4.4' },
  { id: 5, name: 'Cold Brew Iced Latte', rest: 'Roast & Glass', price: 210, veg: true, rating: '4.8' },
];

export function ZomatoWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [ordered, setOrdered] = useState(false);

  const items = vegOnly ? MENU.filter((m) => m.veg) : MENU;
  const total = MENU.reduce((s, m) => s + (cart[m.id] || 0) * m.price, 0);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="px-4 py-2.5 border-b border-current/10 flex items-center justify-between">
        <span className="font-bold text-rose-500 text-sm">zomato · Agra</span>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} className="accent-emerald-500" />
          <span>Pure Veg</span>
        </label>
      </div>
      <div className="flex-1 overflow-auto p-4 space-y-2.5">
        {items.map((m) => (
          <div key={m.id} className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
            <div>
              <div className="font-semibold flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-sm border ${m.veg ? 'bg-emerald-500 border-emerald-400' : 'bg-rose-500 border-rose-400'}`} />
                {m.name}
              </div>
              <div className="text-[10.5px] opacity-60">{m.rest} · ★ {m.rating} · ₹{m.price}</div>
            </div>
            <div className="flex items-center gap-1.5">
              {(cart[m.id] || 0) > 0 && (
                <button type="button" onClick={() => setCart((p) => ({ ...p, [m.id]: Math.max(0, (p[m.id] || 0) - 1) }))} className="w-6 h-6 rounded-lg bg-rose-500/20 text-rose-400 font-bold cursor-pointer">−</button>
              )}
              {(cart[m.id] || 0) > 0 && <span className="w-4 text-center font-mono font-bold">{cart[m.id]}</span>}
              <button type="button" onClick={() => { setCart((p) => ({ ...p, [m.id]: (p[m.id] || 0) + 1 })); setOrdered(false); }} className="px-3 py-1 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">+ Add</button>
            </div>
          </div>
        ))}
      </div>
      {total > 0 && (
        <div className="p-3 border-t border-current/10 bg-rose-600 text-white flex items-center justify-between">
          <span className="font-bold flex items-center gap-1.5"><ShoppingBag className="w-4 h-4" /> Total ₹{total} + ₹{Math.round(total * 0.05)} GST</span>
          <button type="button" onClick={() => setOrdered(true)} className="px-4 py-1.5 rounded-full bg-white text-rose-600 font-bold cursor-pointer">
            {ordered ? '✓ Demo Order Placed!' : 'Place Demo Order'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════ 4. PAYTM WALLET & BILL SPLITTER + UPI LINK ══════════════════════ */
export function PaytmWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [upiId, setUpiId] = useState('vesper@upi');
  const [amount, setAmount] = useState('500');
  const [people, setPeople] = useState('4');
  const [copied, setCopied] = useState(false);

  const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=VesperUser&am=${encodeURIComponent(amount)}&cu=INR`;
  const perPerson = ((parseFloat(amount) || 0) / Math.max(1, parseInt(people, 10) || 1)).toFixed(2);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 overflow-auto p-5 max-w-md mx-auto w-full space-y-4">
        <div className="rounded-2xl p-4 bg-gradient-to-r from-[#00baf2] to-[#002970] text-white space-y-1">
          <div className="text-[10.5px] opacity-80 flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5" /> UPI Link &amp; Bill Splitter Utility</div>
          <div className="text-2xl font-extrabold font-mono">₹{perPerson} <span className="text-xs font-normal opacity-80">/ person</span></div>
        </div>
        <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
          <div>
            <label className="text-[10.5px] opacity-60 block mb-1">UPI ID</label>
            <input value={upiId} onChange={(e) => setUpiId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-current/8 outline-none font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10.5px] opacity-60 block mb-1">Amount (₹)</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-current/8 outline-none font-mono" />
            </div>
            <div>
              <label className="text-[10.5px] opacity-60 block mb-1">Split Between</label>
              <input type="number" min={1} value={people} onChange={(e) => setPeople(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-current/8 outline-none font-mono" />
            </div>
          </div>
          <div className={`p-2.5 rounded-xl font-mono text-[10.5px] flex items-center justify-between gap-2 ${isDark ? 'bg-black/30 text-white' : 'bg-slate-900/8 text-slate-900'}`}>
            <span className="truncate">{upiLink}</span>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(upiLink).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="cursor-pointer shrink-0">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="text-[10px] opacity-45">Generates standard UPI payment deep links locally. No real transactions are executed in this preview.</p>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 5. BITWARDEN VAULT + CSPRNG GENERATOR ══════════════════════ */
export function BitwardenWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const key = 'vesper_bitwarden_vault';
  const genPw = (n: number) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-+=';
    const arr = new Uint32Array(n);
    crypto.getRandomValues(arr);
    return Array.from(arr, (v) => chars[v % chars.length]).join('');
  };

  const [items, setItems] = useState<Array<{ id: string; site: string; user: string; pass: string }>>(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) return JSON.parse(s);
    } catch { /* ignore */ }
    return [{ id: '1', site: 'GitHub', user: 'vesper@example.com', pass: genPw(16) }];
  });
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [len, setLen] = useState(20);
  const [pw, setPw] = useState(() => genPw(20));
  const [newSite, setNewSite] = useState('');
  const [newUser, setNewUser] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(items)); } catch { /* ignore */ }
  }, [items]);

  const copy = (txt: string, id: string) => {
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 overflow-auto mac-scroll p-4 max-w-xl mx-auto w-full space-y-4">
        <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="font-bold flex items-center gap-1.5 text-sky-400"><KeyRound className="w-4 h-4" /> CSPRNG Password Generator</div>
          <div className={`p-3 rounded-xl font-mono text-sm flex items-center justify-between gap-2 break-all ${isDark ? 'bg-black/35 text-white' : 'bg-slate-900/8 text-slate-900'}`}>
            <span>{pw}</span>
            <div className="flex gap-1 shrink-0">
              <button type="button" onClick={() => copy(pw, 'gen')} className="p-1.5 rounded bg-current/10 cursor-pointer">{copiedId === 'gen' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}</button>
              <button type="button" onClick={() => setPw(genPw(len))} className="p-1.5 rounded bg-sky-500 text-white cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="opacity-65">Length: {len}</span>
            <input type="range" min={8} max={40} value={len} onChange={(e) => { const n = Number(e.target.value); setLen(n); setPw(genPw(n)); }} className="flex-1 accent-sky-400" />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSite.trim()) return;
            setItems((p) => [{ id: String(Date.now()), site: newSite.trim(), user: newUser.trim() || 'user', pass: pw }, ...p]);
            setNewSite(''); setNewUser(''); setPw(genPw(len));
          }}
          className="flex flex-wrap gap-2"
        >
          <input value={newSite} onChange={(e) => setNewSite(e.target.value)} placeholder="Site (e.g. Discord)" className="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl bg-current/8 outline-none" />
          <input value={newUser} onChange={(e) => setNewUser(e.target.value)} placeholder="Username / Email" className="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl bg-current/8 outline-none" />
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-sky-500 text-white font-semibold cursor-pointer inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Save</button>
        </form>

        <div className="space-y-1.5">
          {items.map((it) => (
            <div key={it.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
              <div className="min-w-0">
                <div className="font-semibold truncate">{it.site} <span className="opacity-50 font-normal">· {it.user}</span></div>
                <div className="font-mono text-[11px] opacity-70 truncate">{reveal[it.id] ? it.pass : '••••••••••••••'}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => setReveal((p) => ({ ...p, [it.id]: !p[it.id] }))} className="p-1.5 rounded hover:bg-current/10 cursor-pointer">{reveal[it.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
                <button type="button" onClick={() => copy(it.pass, it.id)} className="p-1.5 rounded hover:bg-current/10 cursor-pointer">{copiedId === it.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}</button>
                <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="p-1.5 rounded hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[10px] opacity-45">Demo local vault stored in browser localStorage — do not store sensitive real banking passwords here.</p>
      </div>
    </div>
  );
}

/* ══════════════════════ 6. POWERTOYS 4-IN-1 REAL SUITE ══════════════════════ */
export function PowerToysWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [tab, setTab] = useState<'color' | 'resize' | 'text' | 'units'>('color');
  const [hex, setHex] = useState('#7c8cff');
  const [srcImg, setSrcImg] = useState<string | null>(null);
  const [rw, setRw] = useState(800);
  const [rh, setRh] = useState(600);
  const [txt, setTxt] = useState('Vesper OS 1.0 Twilight');
  const [uVal, setUVal] = useState('10');

  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;

  const downloadResized = () => {
    if (!srcImg) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = rw; c.height = rh;
      c.getContext('2d')!.drawImage(img, 0, 0, rw, rh);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `resized-${rw}x${rh}.png`;
      a.click();
    };
    img.src = srcImg;
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="px-3 py-2 border-b border-current/10 flex gap-1.5 overflow-x-auto no-scrollbar">
        {[['color', 'Color Picker'], ['resize', 'Image Resizer'], ['text', 'Text Tools'], ['units', 'Unit Converter']].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id as typeof tab)} className={`px-3 py-1 rounded-full font-semibold cursor-pointer shrink-0 ${tab === id ? 'bg-sky-500 text-white' : 'bg-current/10'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-auto p-5 max-w-lg mx-auto w-full space-y-4">
        {tab === 'color' && (
          <div className="space-y-3 text-center">
            <div style={{ backgroundColor: hex }} className="w-full h-32 rounded-2xl border border-white/20 shadow-lg" />
            <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="w-20 h-10 cursor-pointer bg-transparent" />
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="p-2.5 rounded-xl bg-current/8">HEX: {hex.toUpperCase()}</div>
              <div className="p-2.5 rounded-xl bg-current/8">RGB: {r}, {g}, {b}</div>
            </div>
          </div>
        )}
        {tab === 'resize' && (
          <div className="space-y-3">
            <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setSrcImg(URL.createObjectURL(f)); }} className="block w-full text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={rw} onChange={(e) => setRw(Number(e.target.value))} placeholder="Width" className={`px-3 py-2 rounded-xl border ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`} />
              <input type="number" value={rh} onChange={(e) => setRh(Number(e.target.value))} placeholder="Height" className={`px-3 py-2 rounded-xl border ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`} />
            </div>
            {srcImg && <img src={srcImg} alt="preview" className="max-h-40 rounded-xl mx-auto" />}
            <button type="button" disabled={!srcImg} onClick={downloadResized} className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold disabled:opacity-35 cursor-pointer">
              Resize &amp; Download PNG
            </button>
          </div>
        )}
        {tab === 'text' && (
          <div className="space-y-2.5">
            <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={4} className="w-full p-3 rounded-xl bg-current/8 outline-none font-mono" />
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setTxt(txt.toUpperCase())} className="px-2.5 py-1 rounded-lg bg-current/10 cursor-pointer">UPPER</button>
              <button type="button" onClick={() => setTxt(txt.toLowerCase())} className="px-2.5 py-1 rounded-lg bg-current/10 cursor-pointer">lower</button>
              <button type="button" onClick={() => setTxt(txt.replace(/\s+/g, '_').toLowerCase())} className="px-2.5 py-1 rounded-lg bg-current/10 cursor-pointer">snake_case</button>
              <button type="button" onClick={() => setTxt(btoa(txt))} className="px-2.5 py-1 rounded-lg bg-current/10 cursor-pointer">Base64 ↑</button>
              <button type="button" onClick={() => { try { setTxt(atob(txt)); } catch { /* ignore */ } }} className="px-2.5 py-1 rounded-lg bg-current/10 cursor-pointer">Base64 ↓</button>
            </div>
            <div className="text-[10.5px] opacity-55">{txt.trim() ? txt.trim().split(/\s+/).length : 0} words · {txt.length} chars</div>
          </div>
        )}
        {tab === 'units' && (() => {
          const v = parseFloat(uVal) || 0;
          return (
            <div className="space-y-3">
              <input type="number" value={uVal} onChange={(e) => setUVal(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-current/8 outline-none font-mono text-base" />
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="p-2.5 rounded-xl bg-current/8">{v} km = {(v * 0.62137).toFixed(2)} mi</div>
                <div className="p-2.5 rounded-xl bg-current/8">{v} kg = {(v * 2.20462).toFixed(2)} lb</div>
                <div className="p-2.5 rounded-xl bg-current/8">{v} °C = {((v * 9) / 5 + 32).toFixed(1)} °F</div>
                <div className="p-2.5 rounded-xl bg-current/8">{v} GB = {(v * 1024).toFixed(0)} MB</div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

/* ══════════════════════ 7. 7-ZIP / WINRAR (REAL GZIP COMPRESSION) ══════════════════════ */
export function ArchiverWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const [result, setResult] = useState<{ name: string; orig: number; comp: number; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const compressFile = async (f: File) => {
    setBusy(true);
    try {
      const cs = new CompressionStream('gzip');
      const compressed = await new Response(f.stream().pipeThrough(cs)).blob();
      setResult({ name: `${f.name}.gz`, orig: f.size, comp: compressed.size, url: URL.createObjectURL(compressed) });
    } catch {
      setResult({ name: f.name, orig: f.size, comp: f.size, url: URL.createObjectURL(f) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4 max-w-md mx-auto">
        <Archive className="w-11 h-11 text-amber-400" />
        <div>
          <h3 className="text-base font-bold">Real Gzip File Compressor</h3>
          <p className="text-[11px] opacity-60 mt-1">Compresses any file locally using native Web <code className="font-mono">CompressionStream(&apos;gzip&apos;)</code>.</p>
        </div>
        <label className="px-5 py-2.5 rounded-full bg-amber-400 text-black font-bold cursor-pointer">
          {busy ? 'Compressing…' : 'Select File to Compress'}
          <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && compressFile(e.target.files[0])} />
        </label>
        {result && (
          <div className="w-full p-4 rounded-2xl border border-current/15 bg-current/[0.04] space-y-2">
            <div className="font-mono font-bold truncate">{result.name}</div>
            <div className="text-[11px] opacity-70">
              {(result.orig / 1024).toFixed(1)} KB → <b>{(result.comp / 1024).toFixed(1)} KB</b> ({Math.max(0, Math.round((1 - result.comp / Math.max(1, result.orig)) * 100))}% smaller)
            </div>
            <a href={result.url} download={result.name} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-bold">
              <Download className="w-3.5 h-3.5" /> Download .gz
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════ 8. RUFUS USB FLASHER + REAL SHA-256 VERIFIER ══════════════════════ */
export function RufusWorkspace({ isDark, runtimeBar }: WorkspaceCommonProps) {
  const [fileName, setFileName] = useState('vesper-baremetal-0.1-x86.img');
  const [sizeStr, setSizeStr] = useState('1.47 MB');
  const [sha, setSha] = useState('a7460d8611776a64da27ddbca7f241ce4375a7ec29298ca2c82bf2b1189b2de3');
  const [scheme, setScheme] = useState<'GPT (UEFI)' | 'MBR (Legacy BIOS)'>('GPT (UEFI)');
  const [hashing, setHashing] = useState(false);

  const hashFile = async (f: File) => {
    setHashing(true);
    setFileName(f.name);
    setSizeStr(`${(f.size / 1024 / 1024).toFixed(2)} MB`);
    try {
      const buf = await f.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      setSha(Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join(''));
    } finally {
      setHashing(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="flex-1 overflow-auto p-5 max-w-md mx-auto w-full space-y-3.5">
        <div className="flex items-center gap-2 font-bold text-sm"><Usb className="w-4 h-4 text-sky-400" /> ISO / IMG Checksum &amp; Flash Prep</div>
        <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold truncate">{fileName}</div>
              <div className="text-[10.5px] opacity-55">{sizeStr}</div>
            </div>
            <label className="px-3 py-1.5 rounded-xl bg-sky-500 text-white font-semibold cursor-pointer shrink-0">
              Select ISO/IMG
              <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && hashFile(e.target.files[0])} />
            </label>
          </div>
          <div>
            <div className="text-[10px] uppercase opacity-55 mb-1">Real SHA-256 Digest (Web Crypto)</div>
            <div className="p-2 rounded-lg bg-black/35 font-mono text-[10px] break-all text-emerald-300">
              {hashing ? 'Computing SHA-256…' : sha}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase opacity-55 mb-1">Partition Scheme</div>
            <div className="grid grid-cols-2 gap-2">
              {(['GPT (UEFI)', 'MBR (Legacy BIOS)'] as const).map((s) => (
                <button key={s} type="button" onClick={() => setScheme(s)} className={`py-1.5 rounded-lg font-semibold cursor-pointer ${scheme === s ? 'bg-sky-500 text-white' : 'bg-current/10'}`}>{s}</button>
              ))}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-black/40 font-mono text-[10px] break-all">
            $ sudo dd if=&quot;{fileName}&quot; of=/dev/sdX bs=4M status=progress conv=fsync
          </div>
          <p className="text-[10px] opacity-45">Browsers cannot write raw sectors to USB drives directly; use the verified command above or Rufus/Etcher on desktop.</p>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════ 9. DOWNLOAD MANAGER (QBITTORRENT / FDM) ══════════════════════ */
export function DownloadManagerWorkspace({ app, isDark, runtimeBar }: WorkspaceCommonProps) {
  const [items, setItems] = useState([
    { id: 1, name: 'vesper-baremetal-0.1-x86.img', url: '/downloads/vesper-baremetal-0.1-x86.img', size: '1.47 MB', pct: 100, paused: false },
    { id: 2, name: 'vesper-os-1.0-builder-kit.tar.gz', url: '/downloads/vesper-os-1.0-builder-kit.tar.gz', size: '324 KB', pct: 100, paused: false },
    { id: 3, name: 'vesper-kernel.elf', url: '/downloads/vesper-kernel.elf', size: '21.9 KB', pct: 100, paused: false },
  ]);
  const [newUrl, setNewUrl] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => {
      setItems((p) => p.map((it) => (!it.paused && it.pct < 100 ? { ...it, pct: Math.min(100, it.pct + 12) } : it)));
    }, 600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const u = newUrl.trim();
          if (!u) return;
          setItems((p) => [{ id: Date.now(), name: u.split('/').pop() || u.slice(0, 32), url: u, size: 'Queued', pct: 8, paused: false }, ...p]);
          setNewUrl('');
        }}
        className="p-3 border-b border-current/10 flex gap-2"
      >
        <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={`Paste direct URL or magnet link into ${app.name}…`} className={`flex-1 px-3 py-1.5 rounded-full border outline-none ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`} />
        <button type="submit" className="px-4 py-1.5 rounded-full bg-sky-500 text-white font-semibold cursor-pointer">+ Add</button>
      </form>
      <div className="flex-1 overflow-auto p-3 space-y-2">
        {items.map((it) => (
          <div key={it.id} className={`p-3 rounded-xl border space-y-1.5 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold truncate">{it.name}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10.5px] opacity-60">{it.size} · {it.pct}%</span>
                {it.pct < 100 && (
                  <button type="button" onClick={() => setItems((p) => p.map((x) => (x.id === it.id ? { ...x, paused: !x.paused } : x)))} className="p-1 rounded bg-current/10 cursor-pointer">
                    {it.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  </button>
                )}
                {it.url.startsWith('/') || it.url.startsWith('http') ? (
                  <a href={it.url} download={it.name} target="_blank" rel="noreferrer" className="p-1 rounded bg-emerald-500/20 text-emerald-400" title="Download file">
                    <Download className="w-3 h-3" />
                  </a>
                ) : null}
                <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== it.id))} className="p-1 rounded hover:text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-current/10 overflow-hidden">
              <div style={{ width: `${it.pct}%` }} className={`h-full transition-all ${it.pct === 100 ? 'bg-emerald-400' : 'bg-sky-400'}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════ 10. SHAREX REAL SCREENSHOT & ANNOTATOR ══════════════════════ */
export function ShareXWorkspace({ runtimeBar }: WorkspaceCommonProps) {
  const cRef = useRef<HTMLCanvasElement>(null);
  const [hasShot, setHasShot] = useState(false);
  const [err, setErr] = useState('');
  const drawing = useRef(false);

  const captureScreen = async () => {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const v = document.createElement('video');
      v.srcObject = stream;
      await v.play();
      await new Promise((r) => setTimeout(r, 180));
      const c = cRef.current!;
      c.width = v.videoWidth || 1280;
      c.height = v.videoHeight || 720;
      c.getContext('2d')!.drawImage(v, 0, 0);
      stream.getTracks().forEach((t) => t.stop());
      setHasShot(true);
    } catch (e) {
      setErr(`Capture canceled: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0f131d] text-white text-xs">
      {runtimeBar}
      <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2">
        <button type="button" onClick={captureScreen} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-500 font-bold cursor-pointer">
          <Camera className="w-3.5 h-3.5" /> Capture Screen / Window
        </button>
        {hasShot && (
          <button
            type="button"
            onClick={() => {
              const a = document.createElement('a');
              a.href = cRef.current!.toDataURL('image/png');
              a.download = `sharex-${Date.now()}.png`;
              a.click();
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Save PNG
          </button>
        )}
      </div>
      {err && <div className="px-3 py-1 bg-rose-500/20 text-rose-300 text-[11px]">{err}</div>}
      <div className="flex-1 min-h-0 p-4 flex items-center justify-center">
        <canvas
          ref={cRef}
          onPointerDown={(e) => {
            if (!hasShot) return;
            drawing.current = true;
            const c = cRef.current!, r = c.getBoundingClientRect(), ctx = c.getContext('2d')!;
            ctx.beginPath(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5; ctx.lineCap = 'round';
            ctx.moveTo(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const c = cRef.current!, r = c.getBoundingClientRect(), ctx = c.getContext('2d')!;
            ctx.lineTo(((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height);
            ctx.stroke();
          }}
          onPointerUp={() => (drawing.current = false)}
          className={`max-w-full max-h-full rounded-xl border border-white/15 cursor-crosshair touch-none ${hasShot ? '' : 'hidden'}`}
        />
        {!hasShot && (
          <div className="text-center opacity-60 space-y-2">
            <Upload className="w-8 h-8 mx-auto opacity-50" />
            <div>Click <b>Capture Screen / Window</b> to snap a real screenshot, draw red annotations, and download PNG.</div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════ 11. EVERYTHING INSTANT SEARCH (REAL OS STATE) ══════════════════════ */
export function EverythingSearchWorkspace({
  isDark,
  runtimeBar,
  fs,
  installedSlugs,
  onOpenStoreApp,
  onInstallApp,
  onOpenSystemApp,
}: WorkspaceCommonProps & {
  fs: FsNode;
  installedSlugs: string[];
  onOpenStoreApp: (slug: string) => void;
  onInstallApp: (app: StoreApp) => void;
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>, payload?: Record<string, string>) => void;
}) {
  const [q, setQ] = useState('');
  const appHits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return STORE_CATALOG.filter((a) => !t || a.name.toLowerCase().includes(t) || a.slug.includes(t) || a.category.toLowerCase().includes(t)).slice(0, 24);
  }, [q]);
  const fileHits = useMemo(() => (q.trim() ? searchFs(fs, q.trim()).slice(0, 12) : []), [fs, q]);

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="p-2.5 border-b border-current/10 flex items-center gap-2">
        <Search className="w-4 h-4 text-amber-400 shrink-0" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Instant search across all 102 apps & /home/vesper files…" className="flex-1 bg-transparent outline-none" />
        <span className="text-[10.5px] opacity-50 font-mono">{appHits.length + fileHits.length} hits</span>
      </div>
      <div className="flex-1 overflow-auto mac-scroll divide-y divide-current/[0.06]">
        {fileHits.map((f) => (
          <button
            key={f.path}
            type="button"
            onClick={() => f.node.type === 'dir' ? onOpenSystemApp('finder', { path: f.path }) : onOpenSystemApp('notes', { file: f.path })}
            className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-current/8 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              {f.node.type === 'dir' ? <Folder className="w-3.5 h-3.5 text-sky-400" /> : <FileText className="w-3.5 h-3.5 opacity-60" />}
              <span className="font-mono">{f.path}</span>
            </span>
            <span className="text-[10px] opacity-45">{f.node.type}</span>
          </button>
        ))}
        {appHits.map((a) => {
          const inst = installedSlugs.includes(a.slug);
          return (
            <div key={a.slug} className={`px-3.5 py-2 flex items-center justify-between gap-2 ${isDark ? 'hover:bg-white/[0.05]' : 'hover:bg-slate-100'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <StoreAppSquircle app={a} size={24} />
                <span className="font-medium truncate">{a.name}</span>
                <span className="text-[10px] opacity-45 truncate hidden sm:inline">{a.sourceLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => (inst ? onOpenStoreApp(a.slug) : onInstallApp(a))}
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold cursor-pointer ${inst ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500 text-white'}`}
              >
                {inst ? 'Open' : 'Install'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ══════════════════════ 12. STORE GATEWAYS (PLAY / AURORA / F-DROID / BOTTLES / FLATSEAL) ══════════════════════ */
export function LayerManagerWorkspace({
  app,
  isDark,
  runtimeBar,
  installedSlugs,
  onInstallApp,
  onOpenStoreApp,
}: WorkspaceCommonProps & {
  installedSlugs: string[];
  onInstallApp: (app: StoreApp) => void;
  onOpenStoreApp: (slug: string) => void;
}) {
  const [q, setQ] = useState('');
  const [perms, setPerms] = useState<Record<string, boolean>>({
    'Wayland Display': true,
    'GPU Acceleration (Vulkan/DRI)': true,
    'PipeWire Audio': true,
    'Network Access': true,
    'Home Folder Read/Write': false,
    'USB & Bluetooth Devices': false,
  });

  const isBottles = app.slug === 'bottles';
  const isFlatseal = app.slug === 'flatseal';
  const layerFilter = isBottles ? 'windows' : isFlatseal ? 'linux' : 'android';
  const list = STORE_CATALOG.filter(
    (a) => a.layer === layerFilter && a.slug !== app.slug && (!q.trim() || a.name.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col text-xs">
      {runtimeBar}
      <div className="px-4 py-2.5 border-b border-current/10 flex items-center justify-between gap-2 flex-wrap">
        <div className="font-bold flex items-center gap-1.5">
          {isFlatseal ? <Shield className="w-4 h-4 text-sky-400" /> : <Layers className="w-4 h-4 text-emerald-400" />}
          <span>{app.name} ({list.length} {layerFilter} packages)</span>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search packages…" className={`px-3 py-1 rounded-full border outline-none text-xs ${isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-300'}`} />
      </div>

      <div className="flex-1 overflow-auto mac-scroll p-3 space-y-3">
        {isFlatseal && (
          <div className={`p-3 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 gap-2 ${isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'}`}>
            {Object.entries(perms).map(([label, on]) => (
              <button key={label} type="button" onClick={() => setPerms((p) => ({ ...p, [label]: !on }))} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-current/8 cursor-pointer">
                <span className="truncate">{label}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${on ? 'bg-emerald-500/20 text-emerald-400' : 'bg-current/10 opacity-50'}`}>{on ? 'ALLOW' : 'DENY'}</span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {list.map((a) => {
            const inst = installedSlugs.includes(a.slug);
            return (
              <div key={a.slug} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <StoreAppSquircle app={a} size={32} />
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{a.name}</div>
                    <div className="text-[10px] opacity-55 truncate">{a.size} · {a.compat}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (inst ? onOpenStoreApp(a.slug) : onInstallApp(a))}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-bold shrink-0 cursor-pointer ${inst ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500 text-white'}`}
                >
                  {inst ? (isBottles ? 'Run' : 'Open') : 'Install'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
