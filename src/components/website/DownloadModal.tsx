import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Link2,
  Terminal,
  Trash2,
  Usb,
  X,
} from 'lucide-react';
import { DOWNLOAD_METADATA, DOWNLOAD_URLS } from '../../data/generatedChecksums';

const CUSTOM_URL_STORAGE_KEY = 'vesper_custom_iso_url_v1';

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    /* invalid url */
  }
  return null;
}

const BIOS_KEYS = [
  { brand: 'ASUS / ASRock', key: 'F2 / DEL', boot: 'F8 / F11' },
  { brand: 'Dell / Lenovo', key: 'F2 / Fn+F2', boot: 'F12' },
  { brand: 'HP / MSI', key: 'F10 / DEL', boot: 'F9 / F11' },
  { brand: 'Acer / Gigabyte', key: 'F2 / DEL', boot: 'F12' },
];

const DIRECT_FILE_LINKS = [
  {
    key: 'bareMetalIso',
    label: 'Bare-Metal Bootable ISO (.iso) — VirtualBox',
    size: '11.3 MB',
    url: DOWNLOAD_URLS.bareMetalIso,
  },
  {
    key: 'builderKit',
    label: 'ISO Builder Kit (.tar.gz)',
    size: formatSize(DOWNLOAD_METADATA.builderKit.bytes),
    url: DOWNLOAD_METADATA.builderKit.url,
  },
  {
    key: 'bareMetalImg',
    label: 'Bare-Metal x86 Image (.img)',
    size: formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes),
    url: DOWNLOAD_METADATA.bareMetalImg.url,
  },
  {
    key: 'bareMetalElf',
    label: 'Multiboot Kernel (.elf)',
    size: formatSize(DOWNLOAD_METADATA.bareMetalElf.bytes),
    url: DOWNLOAD_METADATA.bareMetalElf.url,
  },
  {
    key: 'desktopInstaller',
    label: 'Linux Quick Installer (.sh)',
    size: formatSize(DOWNLOAD_METADATA.desktopInstaller.bytes),
    url: DOWNLOAD_METADATA.desktopInstaller.url,
  },
  {
    key: 'cliTool',
    label: 'vesper-pkg CLI',
    size: formatSize(DOWNLOAD_METADATA.cliTool.bytes),
    url: DOWNLOAD_METADATA.cliTool.url,
  },
  {
    key: 'checksums',
    label: 'SHA256SUMS.txt',
    size: 'manifest',
    url: DOWNLOAD_METADATA.checksumsFile.url,
  },
  {
    key: 'sourceZip',
    label: 'Full Repository Archive (.zip)',
    size: 'source',
    url: DOWNLOAD_URLS.sourceZip,
  },
] as const;

interface DownloadModalProps {
  open: boolean;
  isDark?: boolean;
  onClose: () => void;
  onOpenAllDevices?: () => void;
}

export function DownloadModal({
  open,
  isDark = true,
  onClose,
  onOpenAllDevices,
}: DownloadModalProps) {
  const [arch, setArch] = useState<'amd64' | 'arm64'>('amd64');
  const [drawer, setDrawer] = useState<'none' | 'urls' | 'iso' | 'usb'>('none');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_URL_STORAGE_KEY) || '';
      return sanitizeHttpUrl(saved) ?? '';
    } catch {
      return '';
    }
  });
  const [customDraft, setCustomDraft] = useState(customUrl);
  const [customErr, setCustomErr] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isoCmd = `curl -fsSLO ${DOWNLOAD_METADATA.builderKit.url} && tar -xzf ${DOWNLOAD_METADATA.builderKit.filename} && docker build -t vesper ./vesper-os-1.0-builder-kit && docker run --rm --privileged -v "$PWD:/w" -w /w/vesper-os-1.0-builder-kit vesper ${arch}`;

  const curlAllCmd = `curl -fsSLO ${DOWNLOAD_METADATA.builderKit.url} && curl -fsSLO ${DOWNLOAD_METADATA.bareMetalImg.url} && curl -fsSLO ${DOWNLOAD_METADATA.bareMetalElf.url} && curl -fsSLO ${DOWNLOAD_METADATA.desktopInstaller.url} && curl -fsSLO ${DOWNLOAD_METADATA.cliTool.url} && curl -fsSLO ${DOWNLOAD_METADATA.checksumsFile.url} && sha256sum -c SHA256SUMS.txt`;

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1600);
  };

  const saveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDraft.trim()) {
      clearCustomUrl();
      return;
    }
    const clean = sanitizeHttpUrl(customDraft);
    if (!clean) {
      setCustomErr('Enter a valid https:// or http:// URL.');
      return;
    }
    setCustomErr('');
    setCustomUrl(clean);
    setCustomDraft(clean);
    try {
      localStorage.setItem(CUSTOM_URL_STORAGE_KEY, clean);
    } catch {
      /* ignore */
    }
  };

  const clearCustomUrl = () => {
    setCustomUrl('');
    setCustomDraft('');
    setCustomErr('');
    try {
      localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  const validCustomUrl = sanitizeHttpUrl(customUrl);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[980] flex items-center justify-center p-4 bg-black/45 backdrop-blur-md anim-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[520px] max-h-[90dvh] overflow-y-auto mac-scroll rounded-[26px] p-6 sm:p-7 anim-win-in ${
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
            className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
              isDark ? 'bg-white/8 hover:bg-white/16 text-white/75' : 'bg-slate-900/6 hover:bg-slate-900/12 text-slate-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct Permanent OS Files Download Hub URL */}
        <div
          className={`mt-4 flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] ${
            isDark
              ? 'bg-white/[0.04] border-white/10 text-white/85'
              : 'bg-slate-900/[0.04] border-slate-900/10 text-slate-800'
          }`}
        >
          <Link2 className="w-3.5 h-3.5 shrink-0 opacity-60" />
          <a
            href={DOWNLOAD_URLS.folder}
            target="_blank"
            rel="noopener noreferrer"
            title="Open official OS files folder on GitHub"
            className="flex-1 min-w-0 font-mono truncate hover:underline opacity-85 hover:opacity-100"
          >
            {DOWNLOAD_URLS.folder}
          </a>
          <button
            type="button"
            onClick={() => copyText('hub', DOWNLOAD_URLS.folder)}
            title="Copy OS files URL"
            aria-label="Copy OS files URL"
            className="p-1 rounded-md hover:bg-current/10 transition cursor-pointer shrink-0"
          >
            {copiedKey === 'hub' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 opacity-65" />
            )}
          </button>
          <a
            href={DOWNLOAD_URLS.folder}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in new tab"
            aria-label="Open OS files folder in new tab"
            className="p-1 rounded-md hover:bg-current/10 transition cursor-pointer shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5 opacity-65" />
          </a>
        </div>

        {onOpenAllDevices && (
          <a
            href="/download"
            onClick={(e) => {
              e.preventDefault();
              onClose();
              onOpenAllDevices();
            }}
            className="mt-2.5 flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-[11.5px] font-medium bg-sky-500/15 hover:bg-sky-500/22 border border-sky-400/25 text-sky-400 transition"
          >
            <span>Open Full All-Devices Download Page (/download)</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        )}

        {/* Sliding Arch Pill */}
        <div
          className={`relative mt-4 p-1 rounded-full grid grid-cols-2 text-xs font-medium border ${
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
        <div className="mt-4 space-y-2.5">
          {validCustomUrl && (
            <a
              href={validCustomUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/22 transition-all duration-300"
            >
              <div className="min-w-0">
                <div className="text-[13px] font-semibold flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  Custom Mirror / ISO Download
                </div>
                <div className="text-[10.5px] font-mono opacity-65 truncate mt-0.5">
                  {validCustomUrl}
                </div>
              </div>
              <Download className="w-4 h-4 shrink-0 text-indigo-400 transition-transform duration-300 group-hover:translate-y-0.5" />
            </a>
          )}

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

        {/* Direct URLs, ISO build & Physical USB guide drawers */}
        <div className="mt-4 pt-4 border-t border-current/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'urls' ? 'none' : 'urls'))}
                className={`inline-flex items-center gap-1.5 transition cursor-pointer ${
                  drawer === 'urls' ? 'opacity-100 font-semibold' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Direct URLs
              </button>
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
            <div className="flex items-center gap-2.5 font-mono text-[10.5px]">
              <a
                href={DOWNLOAD_METADATA.cliTool.href}
                download={DOWNLOAD_METADATA.cliTool.filename}
                className="opacity-55 hover:opacity-100 transition"
              >
                vesper-pkg
              </a>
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
                SHA256
              </a>
            </div>
          </div>

          {drawer === 'urls' && (
            <div
              className={`mt-3 rounded-xl border p-3 text-[11px] space-y-2.5 anim-panel-in ${
                isDark ? 'bg-black/40 border-white/10' : 'bg-slate-100/90 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-60">
                  Direct GitHub HTTPS Mirrors
                </span>
                <button
                  type="button"
                  onClick={() => copyText('curlAll', curlAllCmd)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-current/10 hover:bg-current/15 text-[10px] font-mono cursor-pointer"
                >
                  {copiedKey === 'curlAll' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" /> Copy curl all
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5">
                {DIRECT_FILE_LINKS.map((item) => (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                      isDark ? 'bg-white/[0.04] border-white/8' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium">
                        <span className="truncate">{item.label}</span>
                        <span className="text-[9.5px] opacity-45 font-mono shrink-0">
                          {item.size}
                        </span>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block font-mono text-[9.5px] opacity-55 hover:opacity-100 hover:underline truncate"
                      >
                        {item.url}
                      </a>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyText(item.key, item.url)}
                        title={`Copy ${item.label} URL`}
                        className="p-1.5 rounded-md hover:bg-current/10 cursor-pointer"
                      >
                        {copiedKey === item.key ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-65" />
                        )}
                      </button>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Download ${item.label}`}
                        className="p-1.5 rounded-md hover:bg-current/10 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3 opacity-65" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10.5px]">
                <a
                  href={DOWNLOAD_URLS.isoWorkflow}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline font-medium"
                >
                  Cloud ISO Builder (GitHub Actions) <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={DOWNLOAD_URLS.releases}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 opacity-70 hover:opacity-100 hover:underline"
                >
                  GitHub Releases <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Optional user-supplied custom mirror / ISO URL */}
              <form
                onSubmit={saveCustomUrl}
                className={`pt-2.5 border-t space-y-1.5 ${
                  isDark ? 'border-white/10' : 'border-slate-200'
                }`}
              >
                <label className="text-[10px] opacity-60 block">
                  Optional: pin your own hosted `.iso` / mirror URL (saved in this browser)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={customDraft}
                    onChange={(e) => {
                      setCustomDraft(e.target.value);
                      if (customErr) setCustomErr('');
                    }}
                    placeholder="https://example.com/vesper-os-1.0-twilight-amd64.iso"
                    className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-mono outline-none ${
                      isDark
                        ? 'bg-black/40 border-white/15 text-white placeholder:text-white/30'
                        : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                  <button
                    type="submit"
                    className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold cursor-pointer shrink-0 ${
                      isDark ? 'bg-white text-slate-950' : 'bg-slate-900 text-white'
                    }`}
                  >
                    Save
                  </button>
                  {validCustomUrl && (
                    <button
                      type="button"
                      onClick={clearCustomUrl}
                      title="Remove custom URL"
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {customErr && <p className="text-[10px] text-rose-400">{customErr}</p>}
              </form>
            </div>
          )}

          {drawer === 'iso' && (
            <div className="mt-3 rounded-xl bg-black/50 border border-white/10 p-3 text-[10.5px] font-mono text-sky-200 relative anim-panel-in space-y-2">
              <div className="pr-8 break-all leading-relaxed">{isoCmd}</div>
              <div className="text-[10px] text-white/55 font-sans">
                Or trigger the cloud builder in GitHub Actions:{' '}
                <a
                  href={DOWNLOAD_URLS.isoWorkflow}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 hover:underline font-mono inline-flex items-center gap-0.5"
                >
                  build-iso.yml <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <button
                type="button"
                onClick={() => copyText('iso', isoCmd)}
                title="Copy command"
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                {copiedKey === 'iso' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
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
