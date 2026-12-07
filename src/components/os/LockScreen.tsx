import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Home, Lock, ShieldAlert, Unlock } from 'lucide-react';
import { hashLockSecret, type DesktopSettings } from './types';

interface LockScreenProps {
  settings: DesktopSettings;
  onUnlock: () => void;
  onResetLock: () => void;
  onReturnToLanding: () => void;
}

/**
 * Serene frosted Lock Screen over the live parallax wallpaper.
 * Supports optional password/PIN protection (hashed locally via hashLockSecret)
 * or instant swipe/click unlock when no password is set.
 */
export function LockScreen({
  settings,
  onUnlock,
  onResetLock,
  onReturnToLanding,
}: LockScreenProps) {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const requiresPassword = settings.lockEnabled && Boolean(settings.lockPasswordHash);
  const isDark = settings.theme === 'dark';
  const displayName = (settings.displayName || settings.username || 'Vesper').trim();
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const sync = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: !settings.clock24h,
        })
      );
      setDateStr(
        now.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })
      );
    };
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [settings.clock24h]);

  const triggerUnlock = () => {
    if (unlocking) return;
    setUnlocking(true);
    window.setTimeout(onUnlock, settings.reduceMotion ? 10 : 280);
  };

  const triggerReset = () => {
    if (unlocking) return;
    setUnlocking(true);
    window.setTimeout(onResetLock, settings.reduceMotion ? 10 : 280);
  };

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => window.clearTimeout(t);
  }, []);

  // Support pressing Enter / Space to unlock when no password is set, and Escape to cancel/clear
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (unlocking) return;
      if (!requiresPassword && (e.key === 'Enter' || e.key === ' ')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' && e.key === ' ') return;
        e.preventDefault();
        triggerUnlock();
      } else if (e.key === 'Escape') {
        if (confirmReset) {
          setConfirmReset(false);
        } else if (pw) {
          setPw('');
          setError('');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requiresPassword) {
      triggerUnlock();
      return;
    }
    if (hashLockSecret(pw) === settings.lockPasswordHash) {
      setError('');
      triggerUnlock();
    } else {
      setError('Incorrect password');
      setPw('');
      setShaking(true);
      window.setTimeout(() => setShaking(false), 400);
      inputRef.current?.focus();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vesper OS Lock Screen"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-between p-4 sm:p-8 select-none transition-all duration-300 ${
        unlocking ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
      }`}
      style={{
        background: isDark ? 'rgba(4, 6, 14, 0.34)' : 'rgba(241, 245, 255, 0.18)',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Top quiet indicator (exact signature Vesper vertical horizon pill — never doubled with TopIsland) */}
      <div className="w-full flex items-center justify-between">
        <div
          className={`vesper-brand-pill inline-flex items-center gap-2.5 h-9 px-4 rounded-full text-[12px] font-semibold tracking-[-0.015em] ${
            isDark ? 'vesper-pill-dark text-white/90' : 'vesper-pill-light text-slate-900'
          }`}
        >
          <span
            className="h-3.5 w-[3px] rounded-full"
            style={{
              background: `linear-gradient(180deg, ${settings.accentHex}, #e8a97c)`,
              boxShadow: `0 0 10px ${settings.accentHex}aa`,
            }}
          />
          <span>Vesper</span>
          <Lock className="w-3 h-3 opacity-55" />
        </div>

        <button
          type="button"
          onClick={onReturnToLanding}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-medium transition hover:scale-[1.03] cursor-pointer ${
            isDark ? 'vesper-pill-dark text-white/80 hover:text-white' : 'vesper-pill-light text-slate-700'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>
      </div>

      {/* Center Clock + Auth Card */}
      <div className="flex flex-col items-center text-center max-w-sm w-full -mt-4">
        <div
          className={`text-xs sm:text-sm font-medium tracking-[0.18em] uppercase mb-2 ${
            isDark ? 'text-white/70' : 'text-slate-900/70'
          }`}
        >
          {dateStr}
        </div>
        <div
          className={`text-6xl sm:text-[88px] font-extralight tracking-[-0.04em] leading-none tabular-nums ${
            isDark
              ? 'text-white drop-shadow-[0_14px_40px_rgba(0,0,0,0.45)]'
              : 'text-slate-900 drop-shadow-[0_6px_22px_rgba(255,255,255,0.75)]'
          }`}
        >
          {timeStr}
        </div>

        <div
          className={`mt-10 w-full rounded-[28px] p-6 space-y-4 anim-win-in ${
            shaking ? 'anim-shake' : ''
          } ${isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'}`}
        >
          {/* User avatar */}
          <div className="flex flex-col items-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-lg font-bold text-white shadow-xl ring-2 ring-white/30"
              style={{
                background: `linear-gradient(145deg, ${settings.accentHex}, #e8a97c)`,
                boxShadow: `0 12px 32px ${settings.accentHex}55`,
              }}
            >
              {initials || 'V'}
            </div>
            <h2 className="mt-3 text-base font-semibold tracking-tight">{displayName}</h2>
            <p className="text-[11px] opacity-55 mt-0.5">
              {settings.lockGreeting || `${settings.username}@${settings.hostname}`}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {requiresPassword ? (
              <>
                <div
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-full border transition ${
                    error
                      ? 'border-rose-400/70 bg-rose-500/10'
                      : isDark
                      ? 'bg-white/[0.08] border-white/15 focus-within:border-white/40'
                      : 'bg-white/90 border-slate-300 focus-within:border-slate-500'
                  }`}
                >
                  <input
                    ref={inputRef}
                    type={showPw ? 'text' : 'password'}
                    value={pw}
                    onChange={(e) => {
                      setPw(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Enter password or PIN"
                    autoComplete="current-password"
                    className="flex-1 min-w-0 bg-transparent outline-none text-xs text-center tracking-wider placeholder:tracking-normal placeholder:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="opacity-55 hover:opacity-100 cursor-pointer shrink-0"
                  >
                    {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="submit"
                    aria-label="Unlock"
                    style={{ backgroundColor: settings.accentHex }}
                    className="w-7 h-7 rounded-full text-white flex items-center justify-center hover:brightness-110 active:scale-95 transition cursor-pointer shrink-0"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {error && (
                  <p className="text-[11px] text-rose-400 font-medium flex items-center justify-center gap-1">
                    <ShieldAlert className="w-3 h-3" /> {error}
                  </p>
                )}
              </>
            ) : (
              <button
                type="submit"
                style={{ backgroundColor: settings.accentHex }}
                className="w-full py-2.5 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" /> Click or press Enter to Unlock
              </button>
            )}
          </form>

          {requiresPassword && (
            <div className="pt-1">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-[10.5px] opacity-40 hover:opacity-80 transition cursor-pointer"
                >
                  Forgot password?
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 text-[10.5px]">
                  <button
                    type="button"
                    onClick={triggerReset}
                    className="text-rose-400 hover:underline font-semibold cursor-pointer"
                  >
                    Confirm reset &amp; unlock
                  </button>
                  <span className="opacity-30">·</span>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom whisper hint */}
      <div
        className={`text-[11px] font-medium ${
          isDark ? 'text-white/45' : 'text-slate-900/55'
        }`}
      >
        {requiresPassword
          ? 'Local browser lock · Protected session'
          : 'Set a password anytime in Settings → Password & Lock'}
      </div>
    </div>
  );
}
