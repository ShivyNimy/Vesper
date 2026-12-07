import React, { useEffect, useState } from 'react';
import { Check, Copy, Cpu, Download, Terminal, Usb, X } from 'lucide-react';
import { DOWNLOAD_METADATA } from '../../data/generatedChecksums';

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const BIOS_KEYS = [
  { brand: 'ASUS / ASRock', key: 'F2 / DEL', boot: 'F8 / F11' },
  { brand: 'Dell / Lenovo', key: 'F2 / Fn+F2', boot: 'F12' },
  { brand: 'HP / MSI', key: 'F10 / DEL', boot: 'F9 / F11' },
  { brand: 'Acer / Gigabyte', key: 'F2 / DEL', boot: 'F12' },
];

interface DownloadModalProps {
  open: boolean;
  isDark?: boolean;
  onClose: () => void;
}

export function DownloadModal({ open, isDark = true, onClose }: DownloadModalProps) {
  const [arch, setArch] = useState<'amd64' | 'arm64'>('amd64');
  const [drawer, setDrawer] = useState<'none' | 'iso' | 'usb'>('none');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isoCmd = `tar -xzf ${DOWNLOAD_METADATA.builderKit.filename} && docker build -t vesper ./vesper-os-1.0-builder-kit && docker run --rm --privileged -v "$PWD:/w" -w /w/vesper-os-1.0-builder-kit vesper ${arch}`;

  const copyCmd = () => {
    navigator.clipboard?.writeText(isoCmd).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[980] flex items-center justify-center p-4 bg-black/45 backdrop-blur-md anim-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[496px] max-h-[90vh] overflow-y-auto mac-scroll rounded-[26px] p-6 sm:p-7 anim-win-in ${
          isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Download Vesper OS</h2>
            <p className="text-xs opacity-55 mt-1">
              1.0 Twilight Desktop Builder · Bare-Metal Kernel 0.1-alpha
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
              isDark ? 'bg-white/8 hover:bg-white/16 text-white/75' : 'bg-slate-900/6 hover:bg-slate-900/12 text-slate-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sliding Arch Pill */}
        <div
          className={`relative mt-5 p-1 rounded-full grid grid-cols-2 text-xs font-medium border ${
            isDark ? 'bg-white/[0.06] border-white/10' : 'bg-slate-900/[0.06] border-slate-900/8'
          }`}
        >
          <span
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full transition-transform duration-300 ${
              isDark ? 'bg-white text-slate-950' : 'bg-slate-900 text-white'
            }`}
            style={{
              transform: arch === 'amd64' ? 'translate3d(4px, 0, 0)' : 'translate3d(calc(100% + 4px), 0, 0)',
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
          <button
            type="button"
            onClick={() => setArch('amd64')}
            className={`relative z-10 py-1.5 rounded-full transition-colors cursor-pointer ${
              arch === 'amd64' ? (isDark ? 'text-slate-950 font-semibold' : 'text-white font-semibold') : 'opacity-65'
            }`}
          >
            x86_64
          </button>
          <button
            type="button"
            onClick={() => setArch('arm64')}
            className={`relative z-10 py-1.5 rounded-full transition-colors cursor-pointer ${
              arch === 'arm64' ? (isDark ? 'text-slate-950 font-semibold' : 'text-white font-semibold') : 'opacity-65'
            }`}
          >
            ARM64
          </button>
        </div>

        {/* Real Verified Download Actions */}
        <div className="mt-5 space-y-2.5">
          <a
            href={DOWNLOAD_METADATA.builderKit.href}
            download={DOWNLOAD_METADATA.builderKit.filename}
            className={`group flex items-center justify-between gap-3 p-4 rounded-2xl transition-all duration-300 ${
              isDark
                ? 'bg-white text-[#070912] hover:bg-white/92 shadow-[0_12px_32px_rgba(255,255,255,0.14)]'
                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg'
            }`}
          >
            <div>
              <div className="text-sm font-semibold">Full Desktop ISO Builder Kit (.tar.gz)</div>
              <div className="text-[11px] opacity-65 mt-0.5">
                Standalone Debian 12 + Calamares + Firmware + Vesper Store 2.0 ·{' '}
                {formatSize(DOWNLOAD_METADATA.builderKit.bytes)}
              </div>
            </div>
            <Download className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:translate-y-0.5" />
          </a>

          <a
            href={DOWNLOAD_METADATA.bareMetalImg.href}
            download={DOWNLOAD_METADATA.bareMetalImg.filename}
            className={`group flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-300 ${
              isDark
                ? 'bg-emerald-500/[0.09] hover:bg-emerald-500/[0.16] border-emerald-400/25'
                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
            }`}
          >
            <div>
              <div className="text-[13px] font-semibold flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                Bare-Metal Independent Kernel (.img)
              </div>
              <div className="text-[11px] opacity-65 mt-0.5">
                100% from-scratch x86 BIOS image (no Linux/Windows · CLI shell only) ·{' '}
                {formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes)}
              </div>
            </div>
            <Download className="w-4 h-4 shrink-0 text-emerald-400 transition-transform duration-300 group-hover:translate-y-0.5" />
          </a>

          <a
            href={DOWNLOAD_METADATA.desktopInstaller.href}
            download={DOWNLOAD_METADATA.desktopInstaller.filename}
            className={`group flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-300 ${
              isDark
                ? 'bg-white/[0.05] hover:bg-white/[0.1] border-white/10'
                : 'bg-white/75 hover:bg-white border-slate-900/10'
            }`}
          >
            <div>
              <div className="text-[13px] font-medium">Linux Quick Installer (.sh)</div>
              <div className="text-[11px] opacity-55">
                For existing Debian / Ubuntu · {formatSize(DOWNLOAD_METADATA.desktopInstaller.bytes)}
              </div>
            </div>
            <Download className="w-4 h-4 shrink-0 opacity-70 transition-transform duration-300 group-hover:translate-y-0.5" />
          </a>
        </div>

        {/* ISO build & Physical USB guide drawers */}
        <div className="mt-4 pt-4 border-t border-current/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'iso' ? 'none' : 'iso'))}
                className={`inline-flex items-center gap-1.5 transition cursor-pointer ${
                  drawer === 'iso' ? 'opacity-100 font-semibold' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                Compile .iso ({arch})
              </button>
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'usb' ? 'none' : 'usb'))}
                className={`inline-flex items-center gap-1.5 transition cursor-pointer ${
                  drawer === 'usb' ? 'opacity-100 font-semibold' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <Usb className="w-3.5 h-3.5" />
                Flash USB
              </button>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <a
                href={DOWNLOAD_METADATA.bareMetalElf.href}
                download={DOWNLOAD_METADATA.bareMetalElf.filename}
                className="opacity-55 hover:opacity-100 transition"
              >
                kernel.elf
              </a>
              <a
                href={DOWNLOAD_METADATA.checksumsFile.href}
                download={DOWNLOAD_METADATA.checksumsFile.filename}
                className="opacity-55 hover:opacity-100 transition"
              >
                SHA256SUMS
              </a>
            </div>
          </div>

          {drawer === 'iso' && (
            <div className="mt-3 rounded-xl bg-black/50 border border-white/10 p-3 text-[10.5px] font-mono text-sky-200 relative anim-panel-in space-y-2">
              <div className="pr-8 break-all leading-relaxed">{isoCmd}</div>
              <div className="text-[10px] text-white/50">
                Or trigger the GitHub Actions workflow <span className="text-white/75">.github/workflows/build-iso.yml</span>{' '}
                to compile in the cloud.
              </div>
              <button
                type="button"
                onClick={copyCmd}
                title="Copy command"
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}

          {drawer === 'usb' && (
            <div
              className={`mt-3 rounded-xl border p-3.5 text-[11px] space-y-2.5 anim-panel-in ${
                isDark ? 'bg-black/40 border-white/10' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <div className="opacity-75 leading-relaxed">
                Flash your compiled desktop <span className="font-mono">.iso</span> (or{' '}
                <span className="font-mono">vesper-baremetal-0.1-x86.img</span> for Legacy BIOS / QEMU) using{' '}
                <span className="font-semibold">Rufus</span>, <span className="font-semibold">balenaEtcher</span>, or{' '}
                <span className="font-mono">sudo dd if=&lt;image&gt; of=/dev/sdX bs=4M status=progress</span>:
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                {BIOS_KEYS.map((row) => (
                  <div
                    key={row.brand}
                    className={`rounded-lg px-2.5 py-1.5 border ${
                      isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="font-sans font-semibold opacity-85">{row.brand}</div>
                    <div className="opacity-60">
                      Setup {row.key} · Boot {row.boot}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
