import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Cloud,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Laptop,
  Link2,
  Monitor,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Terminal,
  Trash2,
  Usb,
} from 'lucide-react';
import { DOWNLOAD_METADATA, DOWNLOAD_URLS } from '../../data/generatedChecksums';

const CUSTOM_URL_STORAGE_KEY = 'vesper_custom_iso_url_v1';

type FilterCategory = 'all' | 'pc' | 'arm' | 'linux' | 'vm' | 'mobile';

interface DeviceLink {
  label: string;
  sub: string;
  href: string;
  mirrorUrl: string;
  downloadName?: string;
  externalOnly?: boolean;
  primary?: boolean;
}

interface DeviceCardSpec {
  id: string;
  title: string;
  subtitle: string;
  arch: string;
  badge: string;
  badgeTone: 'sky' | 'emerald' | 'violet' | 'amber' | 'slate';
  category: Exclude<FilterCategory, 'all'>[];
  icon: React.ComponentType<{ className?: string }>;
  note: string;
  commandLabel?: string;
  command?: string;
  links: DeviceLink[];
  showLaunchWeb?: boolean;
}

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
    /* ignore invalid URL */
  }
  return null;
}

function detectDeviceId(): { id: string; label: string } {
  if (typeof navigator === 'undefined') return { id: 'windows', label: 'Windows PC (x86_64)' };
  const ua = navigator.userAgent || '';
  if (/CrOS/i.test(ua)) return { id: 'chromebook', label: 'Chromebook' };
  if (/Android/i.test(ua)) return { id: 'mobile', label: 'Android Device' };
  if (/iPhone|iPad|iPod/i.test(ua)) return { id: 'mobile', label: 'iPhone / iPad' };
  if (/Macintosh|Mac OS X/i.test(ua)) return { id: 'mac-arm', label: 'Mac (Apple Silicon / Intel)' };
  if (/Linux/i.test(ua)) {
    if (/aarch64|arm64/i.test(ua)) return { id: 'arm-sbc', label: 'Linux ARM64 / Raspberry Pi' };
    return { id: 'linux', label: 'Linux PC (Debian / Ubuntu)' };
  }
  return { id: 'windows', label: 'Windows PC (x86_64)' };
}

const BIOS_KEYS = [
  { brand: 'ASUS / ASRock', setup: 'F2 / DEL', boot: 'F8 / F11' },
  { brand: 'Dell / Lenovo', setup: 'F2 / Fn+F2', boot: 'F12' },
  { brand: 'HP / MSI', setup: 'F10 / DEL', boot: 'F9 / F11' },
  { brand: 'Acer / Gigabyte', setup: 'F2 / DEL', boot: 'F12' },
  { brand: 'Intel Mac', setup: '—', boot: 'Hold Option ⌥' },
  { brand: 'Surface / UEFI', setup: 'Vol+ & Power', boot: 'Vol− & Power' },
];

const MASTER_FILES = [
  {
    key: 'builderKit',
    name: DOWNLOAD_METADATA.builderKit.filename,
    role: 'Full Debian 12 + Calamares + Vesper Store 2.0 ISO Builder Kit',
    devices: 'Windows, Mac, Linux, Raspberry Pi',
    size: formatSize(DOWNLOAD_METADATA.builderKit.bytes),
    href: DOWNLOAD_METADATA.builderKit.href,
    url: DOWNLOAD_METADATA.builderKit.url,
    sha256: DOWNLOAD_METADATA.builderKit.sha256,
  },
  {
    key: 'bareMetalImg',
    name: DOWNLOAD_METADATA.bareMetalImg.filename,
    role: 'From-scratch x86 BIOS Microkernel Disk Image (CLI shell)',
    devices: 'Legacy BIOS PC, QEMU, VirtualBox, VMware',
    size: formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes),
    href: DOWNLOAD_METADATA.bareMetalImg.href,
    url: DOWNLOAD_METADATA.bareMetalImg.url,
    sha256: DOWNLOAD_METADATA.bareMetalImg.sha256,
  },
  {
    key: 'bareMetalElf',
    name: DOWNLOAD_METADATA.bareMetalElf.filename,
    role: 'Multiboot ELF32 Kernel Binary (GRUB2 / QEMU -kernel)',
    devices: 'GRUB2 x86 PC, QEMU',
    size: formatSize(DOWNLOAD_METADATA.bareMetalElf.bytes),
    href: DOWNLOAD_METADATA.bareMetalElf.href,
    url: DOWNLOAD_METADATA.bareMetalElf.url,
    sha256: DOWNLOAD_METADATA.bareMetalElf.sha256,
  },
  {
    key: 'desktopInstaller',
    name: DOWNLOAD_METADATA.desktopInstaller.filename,
    role: 'In-place Desktop Theme + Vesper Store + Wine/Waydroid Installer',
    devices: 'Debian 12+, Ubuntu 22.04–24.04+, RPi OS 64-bit, Chromebook',
    size: formatSize(DOWNLOAD_METADATA.desktopInstaller.bytes),
    href: DOWNLOAD_METADATA.desktopInstaller.href,
    url: DOWNLOAD_METADATA.desktopInstaller.url,
    sha256: DOWNLOAD_METADATA.desktopInstaller.sha256,
  },
  {
    key: 'cliTool',
    name: DOWNLOAD_METADATA.cliTool.filename,
    role: 'Unified CLI Manager (apt / flatpak / .deb / .exe / .msi / .apk)',
    devices: 'Linux x86_64 & ARM64, Chromebook Crostini',
    size: formatSize(DOWNLOAD_METADATA.cliTool.bytes),
    href: DOWNLOAD_METADATA.cliTool.href,
    url: DOWNLOAD_METADATA.cliTool.url,
    sha256: DOWNLOAD_METADATA.cliTool.sha256,
  },
  {
    key: 'checksums',
    name: DOWNLOAD_METADATA.checksumsFile.filename,
    role: 'Verified SHA-256 Digest Manifest for All 5 Binaries',
    devices: 'All platforms (sha256sum -c)',
    size: '0.4 KB',
    href: DOWNLOAD_METADATA.checksumsFile.href,
    url: DOWNLOAD_METADATA.checksumsFile.url,
    sha256: 'Verify all artifacts above',
  },
] as const;

const DEVICE_CARDS: DeviceCardSpec[] = [
  {
    id: 'windows',
    title: 'Windows PC & Laptop',
    subtitle: 'Intel & AMD · Desktop / Laptop (UEFI & Legacy BIOS)',
    arch: 'x86_64 / amd64',
    badge: 'PC / Laptop',
    badgeTone: 'sky',
    category: ['pc'],
    icon: Monitor,
    note: 'Build a standalone ~2.8 GB bootable .iso via Docker Desktop/WSL2 or one-click GitHub Actions, then flash to USB with Rufus or balenaEtcher. Or flash the 1.41 MB bare-metal .img for instant Legacy BIOS / QEMU boot.',
    commandLabel: 'Build bootable amd64 .iso (WSL2 / Docker Desktop)',
    command: `curl -fsSLO ${DOWNLOAD_METADATA.builderKit.url} && tar -xzf ${DOWNLOAD_METADATA.builderKit.filename} && docker build -t vesper ./vesper-os-1.0-builder-kit && docker run --rm --privileged -v "$PWD:/w" -w /w/vesper-os-1.0-builder-kit vesper amd64`,
    links: [
      {
        label: 'Desktop ISO Builder Kit (.tar.gz)',
        sub: `${formatSize(DOWNLOAD_METADATA.builderKit.bytes)} · Standalone Debian 12 + Calamares`,
        href: DOWNLOAD_METADATA.builderKit.href,
        mirrorUrl: DOWNLOAD_METADATA.builderKit.url,
        downloadName: DOWNLOAD_METADATA.builderKit.filename,
        primary: true,
      },
      {
        label: 'Bare-Metal Bootable CD (.iso) — Ready Now',
        sub: '11.3 MB · Direct boot in VirtualBox / Rufus USB',
        href: DOWNLOAD_URLS.bareMetalIso,
        mirrorUrl: DOWNLOAD_URLS.bareMetalIso,
        externalOnly: true,
      },
      {
        label: 'Cloud Compile .iso (GitHub Actions)',
        sub: 'Build full ~2.8 GB amd64 UEFI+BIOS graphical .iso',
        href: DOWNLOAD_URLS.isoWorkflow,
        mirrorUrl: DOWNLOAD_URLS.isoWorkflow,
        externalOnly: true,
      },
      {
        label: 'Bare-Metal x86 Image (.img)',
        sub: `${formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes)} · Independent BIOS microkernel`,
        href: DOWNLOAD_METADATA.bareMetalImg.href,
        mirrorUrl: DOWNLOAD_METADATA.bareMetalImg.url,
        downloadName: DOWNLOAD_METADATA.bareMetalImg.filename,
      },
    ],
  },
  {
    id: 'linux',
    title: 'Linux Desktop & Laptop',
    subtitle: 'Debian 12+ · Ubuntu 22.04 / 24.04+ · Mint / Pop!_OS',
    arch: 'x86_64 & ARM64',
    badge: 'Direct Script',
    badgeTone: 'emerald',
    category: ['linux', 'pc'],
    icon: Terminal,
    note: 'Transform an existing Debian/Ubuntu install in place with the Vesper glass theme, native GTK4 Vesper Store 2.0, vesper-pkg CLI, Wine, and Waydroid — or build a clean live .iso.',
    commandLabel: 'One-line install on Debian / Ubuntu',
    command: `curl -fsSLO ${DOWNLOAD_METADATA.desktopInstaller.url} && sudo bash ${DOWNLOAD_METADATA.desktopInstaller.filename}`,
    links: [
      {
        label: 'Linux Quick Installer (.sh)',
        sub: `${formatSize(DOWNLOAD_METADATA.desktopInstaller.bytes)} · Full desktop + Vesper Store 2.0`,
        href: DOWNLOAD_METADATA.desktopInstaller.href,
        mirrorUrl: DOWNLOAD_METADATA.desktopInstaller.url,
        downloadName: DOWNLOAD_METADATA.desktopInstaller.filename,
        primary: true,
      },
      {
        label: 'vesper-pkg Unified CLI',
        sub: `${formatSize(DOWNLOAD_METADATA.cliTool.bytes)} · apt, flatpak, .deb, .exe, .msi, .apk`,
        href: DOWNLOAD_METADATA.cliTool.href,
        mirrorUrl: DOWNLOAD_METADATA.cliTool.url,
        downloadName: DOWNLOAD_METADATA.cliTool.filename,
      },
      {
        label: 'Desktop ISO Builder Kit (.tar.gz)',
        sub: `${formatSize(DOWNLOAD_METADATA.builderKit.bytes)} · live-build / Docker source`,
        href: DOWNLOAD_METADATA.builderKit.href,
        mirrorUrl: DOWNLOAD_METADATA.builderKit.url,
        downloadName: DOWNLOAD_METADATA.builderKit.filename,
      },
    ],
  },
  {
    id: 'mac-arm',
    title: 'Mac — Apple Silicon',
    subtitle: 'M1 · M2 · M3 · M4 (MacBook Air / Pro / Mini / Studio)',
    arch: 'ARM64 / aarch64',
    badge: 'UTM / VM / Web',
    badgeTone: 'violet',
    category: ['arm', 'pc'],
    icon: Laptop,
    note: 'Apple Silicon Macs lock bare-metal boot to signed firmware; build the ARM64 .iso to run at near-native speed in UTM, Parallels, or VMware Fusion — or use the Live Web Desktop.',
    commandLabel: 'Build ARM64 .iso via Docker (for UTM / VMware)',
    command: `curl -fsSLO ${DOWNLOAD_METADATA.builderKit.url} && tar -xzf ${DOWNLOAD_METADATA.builderKit.filename} && docker build -t vesper ./vesper-os-1.0-builder-kit && docker run --rm --privileged -v "$PWD:/w" -w /w/vesper-os-1.0-builder-kit vesper arm64`,
    showLaunchWeb: true,
    links: [
      {
        label: 'ISO Builder Kit — ARM64 (.tar.gz)',
        sub: `${formatSize(DOWNLOAD_METADATA.builderKit.bytes)} · Compile arm64 image for UTM / VM`,
        href: DOWNLOAD_METADATA.builderKit.href,
        mirrorUrl: DOWNLOAD_METADATA.builderKit.url,
        downloadName: DOWNLOAD_METADATA.builderKit.filename,
        primary: true,
      },
      {
        label: 'Cloud Compile ARM64 .iso (Actions)',
        sub: 'Select arm64 architecture on GitHub Actions',
        href: DOWNLOAD_URLS.isoWorkflow,
        mirrorUrl: DOWNLOAD_URLS.isoWorkflow,
        externalOnly: true,
      },
    ],
  },
  {
    id: 'mac-intel',
    title: 'Mac — Intel',
    subtitle: 'Intel Core MacBook · iMac · Mac Mini · Mac Pro',
    arch: 'x86_64 / amd64',
    badge: 'USB Boot / VM',
    badgeTone: 'sky',
    category: ['pc'],
    icon: Laptop,
    note: 'Build the amd64 UEFI .iso, write it to a USB stick using balenaEtcher or dd, then restart and hold Option (⌥) to boot Vesper OS alongside macOS.',
    commandLabel: 'Flash compiled .iso to USB on macOS',
    command: 'sudo dd if=vesper-os-1.0-twilight-amd64.iso of=/dev/rdiskX bs=4m status=progress',
    links: [
      {
        label: 'ISO Builder Kit — x86_64 (.tar.gz)',
        sub: `${formatSize(DOWNLOAD_METADATA.builderKit.bytes)} · UEFI bootable Debian 12 builder`,
        href: DOWNLOAD_METADATA.builderKit.href,
        mirrorUrl: DOWNLOAD_METADATA.builderKit.url,
        downloadName: DOWNLOAD_METADATA.builderKit.filename,
        primary: true,
      },
      {
        label: 'Bare-Metal x86 Image (.img)',
        sub: `${formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes)} · Run in QEMU on Intel Mac`,
        href: DOWNLOAD_METADATA.bareMetalImg.href,
        mirrorUrl: DOWNLOAD_METADATA.bareMetalImg.url,
        downloadName: DOWNLOAD_METADATA.bareMetalImg.filename,
      },
    ],
  },
  {
    id: 'arm-sbc',
    title: 'Raspberry Pi & ARM64 Boards',
    subtitle: 'Raspberry Pi 4 / 5 · Orange Pi · ARM64 Laptops',
    arch: 'ARM64 / aarch64',
    badge: 'ARM64',
    badgeTone: 'emerald',
    category: ['arm', 'linux'],
    icon: HardDrive,
    note: 'Install directly on Raspberry Pi OS 64-bit (Debian 12 Bookworm) or Debian ARM64 using the quick installer script, or compile an ARM64 live .iso via GitHub Actions.',
    commandLabel: 'Install on Raspberry Pi OS 64-bit',
    command: `curl -fsSLO ${DOWNLOAD_METADATA.desktopInstaller.url} && sudo bash ${DOWNLOAD_METADATA.desktopInstaller.filename}`,
    links: [
      {
        label: 'Debian ARM64 Installer (.sh)',
        sub: `${formatSize(DOWNLOAD_METADATA.desktopInstaller.bytes)} · Works on RPi OS Bookworm 64-bit`,
        href: DOWNLOAD_METADATA.desktopInstaller.href,
        mirrorUrl: DOWNLOAD_METADATA.desktopInstaller.url,
        downloadName: DOWNLOAD_METADATA.desktopInstaller.filename,
        primary: true,
      },
      {
        label: 'vesper-pkg CLI',
        sub: `${formatSize(DOWNLOAD_METADATA.cliTool.bytes)} · Lightweight bash package router`,
        href: DOWNLOAD_METADATA.cliTool.href,
        mirrorUrl: DOWNLOAD_METADATA.cliTool.url,
        downloadName: DOWNLOAD_METADATA.cliTool.filename,
      },
      {
        label: 'Cloud Compile ARM64 .iso',
        sub: 'ubuntu-24.04-arm runner on GitHub Actions',
        href: DOWNLOAD_URLS.isoWorkflow,
        mirrorUrl: DOWNLOAD_URLS.isoWorkflow,
        externalOnly: true,
      },
    ],
  },
  {
    id: 'vm',
    title: 'Virtual Machines & Emulators',
    subtitle: 'QEMU · VirtualBox · VMware · UTM · Proxmox',
    arch: 'x86 / x86_64 / ARM64',
    badge: 'Instant Boot',
    badgeTone: 'emerald',
    category: ['vm'],
    icon: Box,
    note: 'Boot the pre-compiled freestanding x86 microkernel image immediately in QEMU (zero build needed), or compile the full graphical Debian 12 .iso for VirtualBox/VMware.',
    commandLabel: 'Boot bare-metal image instantly in QEMU',
    command: `curl -fsSLO ${DOWNLOAD_METADATA.bareMetalImg.url} && qemu-system-x86_64 -m 64M -drive format=raw,file=${DOWNLOAD_METADATA.bareMetalImg.filename}`,
    links: [
      {
        label: 'Bare-Metal Bootable CD (.iso) — VirtualBox Ready',
        sub: '11.3 MB · QEMU-verified GRUB2 .iso (boots directly in VirtualBox / VMware)',
        href: DOWNLOAD_URLS.bareMetalIso,
        mirrorUrl: DOWNLOAD_URLS.bareMetalIso,
        externalOnly: true,
        primary: true,
      },
      {
        label: 'Bare-Metal Raw Disk Image (.img)',
        sub: `${formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes)} · Ready to boot in QEMU -drive`,
        href: DOWNLOAD_METADATA.bareMetalImg.href,
        mirrorUrl: DOWNLOAD_METADATA.bareMetalImg.url,
        downloadName: DOWNLOAD_METADATA.bareMetalImg.filename,
      },
      {
        label: 'Multiboot Kernel Binary (.elf)',
        sub: `${formatSize(DOWNLOAD_METADATA.bareMetalElf.bytes)} · qemu-system-i386 -kernel`,
        href: DOWNLOAD_METADATA.bareMetalElf.href,
        mirrorUrl: DOWNLOAD_METADATA.bareMetalElf.url,
        downloadName: DOWNLOAD_METADATA.bareMetalElf.filename,
      },
      {
        label: 'GitHub Release v1.0-twilight (Full .iso when built)',
        sub: 'Direct release downloads + SHA-256 sums',
        href: DOWNLOAD_URLS.releases,
        mirrorUrl: DOWNLOAD_URLS.releases,
        externalOnly: true,
      },
    ],
  },
  {
    id: 'baremetal',
    title: 'Legacy Bare-Metal x86 Hardware',
    subtitle: 'Standalone PCs · GRUB2 Multiboot · Hobby OS Dev',
    arch: 'x86-32 (IA-32 BIOS)',
    badge: 'Independent Kernel',
    badgeTone: 'amber',
    category: ['vm', 'pc'],
    icon: Cpu,
    note: '100% from-scratch freestanding microkernel (0.1-alpha) with zero Linux or Windows code. Boots from a 512 B MBR (0x55AA) into VGA 80×25 + serial COM1 with VesperFS and the vesper# CLI shell.',
    commandLabel: 'Write raw disk image to USB (Linux)',
    command: `sudo dd if=${DOWNLOAD_METADATA.bareMetalImg.filename} of=/dev/sdX bs=1M status=progress && sync`,
    links: [
      {
        label: 'vesper-baremetal-0.1-x86.img',
        sub: `${formatSize(DOWNLOAD_METADATA.bareMetalImg.bytes)} · 1.44 MB Legacy BIOS MBR image`,
        href: DOWNLOAD_METADATA.bareMetalImg.href,
        mirrorUrl: DOWNLOAD_METADATA.bareMetalImg.url,
        downloadName: DOWNLOAD_METADATA.bareMetalImg.filename,
        primary: true,
      },
      {
        label: 'vesper-kernel.elf (Multiboot)',
        sub: `${formatSize(DOWNLOAD_METADATA.bareMetalElf.bytes)} · Chainload from GRUB2`,
        href: DOWNLOAD_METADATA.bareMetalElf.href,
        mirrorUrl: DOWNLOAD_METADATA.bareMetalElf.url,
        downloadName: DOWNLOAD_METADATA.bareMetalElf.filename,
      },
      {
        label: 'Full Source Code (.zip)',
        sub: 'Includes vesper-kernel/ C & x86 Assembly source',
        href: DOWNLOAD_URLS.sourceZip,
        mirrorUrl: DOWNLOAD_URLS.sourceZip,
        externalOnly: true,
      },
    ],
  },
  {
    id: 'mobile',
    title: 'Android · iPhone · iPad · Chromebook',
    subtitle: 'Phones · Tablets · ChromeOS (Crostini Linux)',
    arch: 'Web / Touch / Crostini',
    badge: 'Instant Web OS',
    badgeTone: 'violet',
    category: ['mobile', 'linux'],
    icon: Smartphone,
    note: 'Flashable mobile ROMs aren’t available because phone bootloaders are locked per model. Run the full responsive Vesper OS desktop right in your browser (tap “Add to Home Screen”), or install vesper-pkg inside Chromebook Linux.',
    commandLabel: 'Chromebook Crostini Linux setup',
    command: `curl -fsSLO ${DOWNLOAD_METADATA.cliTool.url} && chmod +x vesper-pkg && sudo mv vesper-pkg /usr/local/bin/`,
    showLaunchWeb: true,
    links: [
      {
        label: 'Chromebook Quick Installer (.sh)',
        sub: `${formatSize(DOWNLOAD_METADATA.desktopInstaller.bytes)} · For ChromeOS Linux container`,
        href: DOWNLOAD_METADATA.desktopInstaller.href,
        mirrorUrl: DOWNLOAD_METADATA.desktopInstaller.url,
        downloadName: DOWNLOAD_METADATA.desktopInstaller.filename,
      },
      {
        label: 'vesper-pkg CLI (Chromebook / Termux)',
        sub: `${formatSize(DOWNLOAD_METADATA.cliTool.bytes)} · Unified bash tool`,
        href: DOWNLOAD_METADATA.cliTool.href,
        mirrorUrl: DOWNLOAD_METADATA.cliTool.url,
        downloadName: DOWNLOAD_METADATA.cliTool.filename,
      },
      {
        label: 'Browse All Files on GitHub',
        sub: 'Download any artifact directly on mobile',
        href: DOWNLOAD_URLS.folder,
        mirrorUrl: DOWNLOAD_URLS.folder,
        externalOnly: true,
      },
    ],
  },
];

const FILTERS: Array<{ id: FilterCategory; label: string }> = [
  { id: 'all', label: 'All Devices' },
  { id: 'pc', label: 'PC & Mac' },
  { id: 'linux', label: 'Linux' },
  { id: 'arm', label: 'ARM64' },
  { id: 'vm', label: 'VMs & Bare-Metal' },
  { id: 'mobile', label: 'Mobile & Chromebook' },
];

interface DownloadsPageProps {
  accentHex: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onBackHome: () => void;
  onEnterDesktop: () => void;
}

export function DownloadsPage({
  accentHex,
  isDark,
  onToggleTheme,
  onBackHome,
  onEnterDesktop,
}: DownloadsPageProps) {
  const [filter, setFilter] = useState<FilterCategory>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState<string>(() => {
    try {
      return sanitizeHttpUrl(localStorage.getItem(CUSTOM_URL_STORAGE_KEY) || '') ?? '';
    } catch {
      return '';
    }
  });
  const [customDraft, setCustomDraft] = useState(customUrl);
  const [customErr, setCustomErr] = useState('');

  const detected = useMemo(() => detectDeviceId(), []);

  const visibleCards = useMemo(() => {
    if (filter === 'all') return DEVICE_CARDS;
    return DEVICE_CARDS.filter((c) => c.category.includes(filter));
  }, [filter]);

  const pageShareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/download` : DOWNLOAD_URLS.folder;

  const curlAllCmd = `for f in vesper-os-1.0-builder-kit.tar.gz vesper-baremetal-0.1-x86.img vesper-kernel.elf install-vesper-desktop.sh vesper-pkg SHA256SUMS.txt; do curl -fsSLO "${DOWNLOAD_URLS.rawBase}/\${f}"; done && sha256sum -c SHA256SUMS.txt`;

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1600);
  };

  const scrollToCard = (id: string) => {
    setFilter('all');
    const targetId = id === 'chromebook' ? 'mobile' : id;
    window.setTimeout(() => {
      document.getElementById(`device-${targetId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 40);
  };

  const saveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDraft.trim()) {
      clearCustomUrl();
      return;
    }
    const clean = sanitizeHttpUrl(customDraft);
    if (!clean) {
      setCustomErr('Please enter a valid https:// or http:// URL.');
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
  const pill = isDark ? 'vesper-pill-dark text-white' : 'vesper-pill-light text-slate-900';
  const glass = isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900';
  const subtleBox = isDark
    ? 'bg-white/[0.045] border-white/[0.09]'
    : 'bg-white/75 border-slate-900/[0.08]';

  const badgeCls = (tone: DeviceCardSpec['badgeTone']) => {
    if (tone === 'emerald')
      return isDark
        ? 'bg-emerald-500/18 text-emerald-300 border-emerald-400/30'
        : 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (tone === 'violet')
      return isDark
        ? 'bg-violet-500/18 text-violet-300 border-violet-400/30'
        : 'bg-violet-100 text-violet-800 border-violet-300';
    if (tone === 'amber')
      return isDark
        ? 'bg-amber-500/18 text-amber-300 border-amber-400/30'
        : 'bg-amber-100 text-amber-800 border-amber-300';
    if (tone === 'sky')
      return isDark
        ? 'bg-sky-500/18 text-sky-300 border-sky-400/30'
        : 'bg-sky-100 text-sky-800 border-sky-300';
    return 'bg-current/10 border-current/15';
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto mac-scroll">
      {/* Sticky Minimal Glass Top Bar */}
      <header className="sticky top-0 z-30 px-4 sm:px-8 pt-3.5 pb-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onBackHome}
            className={`vesper-brand-pill inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium transition hover:scale-[1.03] active:scale-[0.97] cursor-pointer ${pill}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span
              className="h-3.5 w-[3px] rounded-full"
              style={{
                background: `linear-gradient(180deg, ${accentHex}, #e8a97c)`,
                boxShadow: `0 0 10px ${accentHex}aa`,
              }}
            />
            <span className="font-semibold tracking-[-0.015em]">Vesper</span>
          </button>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to Light Glass' : 'Switch to Dark Glass'}
            aria-label={isDark ? 'Switch to Light Glass' : 'Switch to Dark Glass'}
            className={`vesper-brand-pill w-9 h-9 rounded-full flex items-center justify-center transition hover:scale-[1.05] cursor-pointer ${pill}`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <a
            href={DOWNLOAD_URLS.folder}
            target="_blank"
            rel="noopener noreferrer"
            className={`hidden sm:inline-flex vesper-brand-pill items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-medium transition hover:scale-[1.03] ${pill}`}
          >
            <FolderOpen className="w-3.5 h-3.5 opacity-80" />
            GitHub Files
          </a>
          <button
            type="button"
            onClick={onEnterDesktop}
            className={`vesper-brand-pill inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold transition hover:scale-[1.03] active:scale-[0.97] cursor-pointer ${
              isDark
                ? 'bg-white text-[#070912] shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                : 'bg-slate-900 text-white shadow-md'
            }`}
          >
            Try Live OS
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 pb-16 space-y-8">
        {/* Hero Header */}
        <section className="text-center max-w-3xl mx-auto space-y-4 anim-fade-up">
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-medium ${pill}`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>SHA-256 Verified · Vesper OS 1.0 Twilight &amp; Microkernel 0.1-alpha</span>
          </div>

          <h1
            className={`text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.04em] leading-[1.02] ${
              isDark
                ? 'text-white drop-shadow-[0_12px_36px_rgba(0,0,0,0.45)]'
                : 'text-slate-900 drop-shadow-[0_6px_22px_rgba(255,255,255,0.75)]'
            }`}
          >
            Download for Every Device
          </h1>

          <p
            className={`text-sm sm:text-base max-w-2xl mx-auto leading-relaxed ${
              isDark ? 'text-white/70' : 'text-slate-800/80'
            }`}
          >
            Every official Vesper OS download link on one page — Windows, Linux, Apple Silicon &amp;
            Intel Mac, Raspberry Pi, Virtual Machines, bare-metal x86 hardware, and mobile web.
          </p>

          {/* Detected Device Jump + Shareable URLs */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => scrollToCard(detected.id)}
              style={{ backgroundColor: accentHex }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white shadow-lg hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Jump to {detected.label}
            </button>

            <button
              type="button"
              onClick={() => copyText('pageUrl', pageShareUrl)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium transition hover:scale-[1.03] cursor-pointer ${pill}`}
            >
              {copiedKey === 'pageUrl' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Page URL Copied
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 opacity-75" /> Copy Page Link (/download)
                </>
              )}
            </button>

            <a
              href={DOWNLOAD_URLS.isoWorkflow}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium transition hover:scale-[1.03] ${pill}`}
            >
              <Cloud className="w-3.5 h-3.5 text-sky-400" />
              Cloud ISO Builder
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          </div>
        </section>

        {/* Optional Custom Pinned Mirror Banner (when configured) */}
        {validCustomUrl && (
          <section className={`rounded-[24px] p-4 sm:p-5 border border-indigo-400/35 ${glass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">
                  Your Pinned Custom Mirror / .ISO
                </div>
                <div className="font-mono text-xs opacity-85 truncate mt-0.5">{validCustomUrl}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={validCustomUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-indigo-500 text-white text-xs font-semibold hover:bg-indigo-400 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Download ISO
                </a>
                <button
                  type="button"
                  onClick={() => copyText('customMirror', validCustomUrl)}
                  className="p-2 rounded-full bg-current/10 hover:bg-current/15 cursor-pointer"
                  title="Copy custom URL"
                >
                  {copiedKey === 'customMirror' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Filter Pills */}
        <nav
          aria-label="Filter downloads by device category"
          className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-white text-slate-950 font-semibold shadow-md'
                      : 'bg-slate-900 text-white font-semibold shadow-md'
                    : `${pill} opacity-80 hover:opacity-100`
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </nav>

        {/* All-Devices Download Cards Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {visibleCards.map((card) => {
            const Icon = card.icon;
            const isRecommended =
              card.id === detected.id ||
              (detected.id === 'chromebook' && card.id === 'mobile');

            return (
              <article
                key={card.id}
                id={`device-${card.id}`}
                className={`rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-300 ${glass} ${
                  isRecommended
                    ? isDark
                      ? 'ring-2 ring-white/40'
                      : 'ring-2 ring-slate-900/35'
                    : ''
                }`}
              >
                <div className="space-y-3.5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-lg"
                        style={{
                          background: `linear-gradient(135deg, ${accentHex}, #e8a97c)`,
                        }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base sm:text-[17px] font-semibold tracking-tight">
                            {card.title}
                          </h2>
                          {isRecommended && (
                            <span
                              style={{ backgroundColor: `${accentHex}2a`, color: accentHex }}
                              className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider"
                            >
                              Your Device
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] opacity-60 mt-0.5">{card.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                          card.badgeTone
                        )}`}
                      >
                        {card.badge}
                      </span>
                      <span className="text-[10px] font-mono opacity-45">{card.arch}</span>
                    </div>
                  </div>

                  {/* Description / Honest Note */}
                  <p className="text-xs opacity-75 leading-relaxed">{card.note}</p>

                  {/* Optional Instant Live Web OS CTA */}
                  {card.showLaunchWeb && (
                    <button
                      type="button"
                      onClick={onEnterDesktop}
                      style={{ backgroundColor: accentHex }}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-white text-xs font-semibold hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Monitor className="w-4 h-4" />
                        Launch Vesper Live Desktop in Browser (No Install)
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  {/* Per-Device Download Links */}
                  <div className="space-y-2">
                    {card.links.map((link, idx) => {
                      const copyId = `${card.id}-${idx}`;
                      return (
                        <div
                          key={link.label}
                          className={`flex items-center gap-1.5 rounded-2xl border p-1.5 transition ${
                            link.primary
                              ? isDark
                                ? 'bg-white text-[#070912] border-white shadow-[0_8px_24px_rgba(255,255,255,0.12)]'
                                : 'bg-slate-900 text-white border-slate-900 shadow-md'
                              : subtleBox
                          }`}
                        >
                          <a
                            href={link.href}
                            download={link.downloadName}
                            target={link.externalOnly ? '_blank' : undefined}
                            rel={link.externalOnly ? 'noopener noreferrer' : undefined}
                            className="flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:opacity-85 transition"
                          >
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold truncate">
                                {link.label}
                              </div>
                              <div className="text-[10.5px] opacity-65 truncate">{link.sub}</div>
                            </div>
                            {link.externalOnly ? (
                              <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
                            ) : (
                              <Download className="w-4 h-4 shrink-0 opacity-85" />
                            )}
                          </a>

                          {/* Copy Direct HTTPS URL */}
                          <button
                            type="button"
                            onClick={() => copyText(copyId, link.mirrorUrl)}
                            title="Copy direct GitHub HTTPS URL"
                            aria-label={`Copy URL for ${link.label}`}
                            className={`p-2 rounded-xl transition cursor-pointer shrink-0 ${
                              link.primary
                                ? isDark
                                  ? 'hover:bg-black/10 text-slate-800'
                                  : 'hover:bg-white/15 text-white'
                                : 'hover:bg-current/10 opacity-70 hover:opacity-100'
                            }`}
                          >
                            {copiedKey === copyId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Direct GitHub Mirror button (for local files) */}
                          {!link.externalOnly && (
                            <a
                              href={link.mirrorUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Download from GitHub mirror"
                              aria-label={`GitHub mirror for ${link.label}`}
                              className={`p-2 rounded-xl transition shrink-0 ${
                                link.primary
                                  ? isDark
                                    ? 'hover:bg-black/10 text-slate-800'
                                    : 'hover:bg-white/15 text-white'
                                  : 'hover:bg-current/10 opacity-70 hover:opacity-100'
                              }`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Inline Command Box */}
                {card.command && (
                  <div
                    className={`rounded-xl border p-3 text-[10.5px] font-mono relative ${
                      isDark
                        ? 'bg-black/45 border-white/10 text-sky-200'
                        : 'bg-slate-900 text-sky-200 border-slate-800'
                    }`}
                  >
                    {card.commandLabel && (
                      <div className="font-sans text-[10px] text-white/50 mb-1 pr-8">
                        {card.commandLabel}
                      </div>
                    )}
                    <div className="pr-8 break-all leading-relaxed select-all">{card.command}</div>
                    <button
                      type="button"
                      onClick={() => copyText(`cmd-${card.id}`, card.command!)}
                      title="Copy command"
                      aria-label={`Copy command for ${card.title}`}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                    >
                      {copiedKey === `cmd-${card.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* Master All-Files & Direct URLs Table */}
        <section className={`rounded-[28px] p-5 sm:p-7 space-y-4 ${glass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight">
                All Verified OS Files &amp; Direct URLs
              </h2>
              <p className="text-xs opacity-60 mt-0.5">
                Every file below is mirrored directly on{' '}
                <a
                  href={DOWNLOAD_URLS.folder}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:opacity-100"
                >
                  github.com/ShivyNimy/Vesper/tree/main/public/downloads
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText('curlAll', curlAllCmd)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-mono bg-current/10 hover:bg-current/15 transition cursor-pointer"
              >
                {copiedKey === 'curlAll' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied curl + verify
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy curl all
                  </>
                )}
              </button>
              <a
                href={DOWNLOAD_URLS.sourceZip}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-current/10 hover:bg-current/15 transition"
              >
                <Download className="w-3.5 h-3.5" /> Repo .zip
              </a>
              <a
                href={DOWNLOAD_URLS.releases}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-current/10 hover:bg-current/15 transition"
              >
                Releases <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="overflow-x-auto mac-scroll">
            <table className="w-full text-left border-collapse text-xs min-w-[680px]">
              <thead>
                <tr className="border-b border-current/10 text-[10.5px] uppercase tracking-wider opacity-55">
                  <th className="py-2.5 pr-4 font-semibold">File</th>
                  <th className="py-2.5 px-3 font-semibold">Devices</th>
                  <th className="py-2.5 px-3 font-semibold">Size</th>
                  <th className="py-2.5 px-3 font-semibold">SHA-256</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Download / URL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-current/8">
                {MASTER_FILES.map((file) => (
                  <tr key={file.key} className="hover:bg-current/[0.04] transition">
                    <td className="py-3 pr-4">
                      <div className="font-mono font-semibold text-[12px]">{file.name}</div>
                      <div className="text-[11px] opacity-55 mt-0.5">{file.role}</div>
                    </td>
                    <td className="py-3 px-3 text-[11px] opacity-70">{file.devices}</td>
                    <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap opacity-80">
                      {file.size}
                    </td>
                    <td className="py-3 px-3">
                      {file.key === 'checksums' ? (
                        <span className="text-[10.5px] opacity-55">{file.sha256}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => copyText(`sha-${file.key}`, file.sha256)}
                          title={`Click to copy full SHA-256: ${file.sha256}`}
                          className="inline-flex items-center gap-1 font-mono text-[10.5px] opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <span>{file.sha256.slice(0, 14)}…</span>
                          {copiedKey === `sha-${file.key}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-60" />
                          )}
                        </button>
                      )}
                    </td>
                    <td className="py-3 pl-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={file.href}
                          download={file.name}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                            isDark
                              ? 'bg-white text-slate-950 hover:bg-white/90'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <Download className="w-3 h-3" /> Save
                        </a>
                        <button
                          type="button"
                          onClick={() => copyText(`url-${file.key}`, file.url)}
                          title={`Copy ${file.url}`}
                          className="p-1.5 rounded-full bg-current/10 hover:bg-current/18 cursor-pointer"
                        >
                          {copiedKey === `url-${file.key}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open GitHub raw download mirror"
                          className="p-1.5 rounded-full bg-current/10 hover:bg-current/18"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom 2-column strip: BIOS/USB Flash Keys + Custom Mirror Pin */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          <div className={`rounded-[26px] p-5 sm:p-6 space-y-3.5 ${glass}`}>
            <div className="flex items-center gap-2">
              <Usb className="w-4 h-4 opacity-80" style={{ color: accentHex }} />
              <h3 className="text-sm font-semibold">USB Flash &amp; Boot Menu Keys</h3>
            </div>
            <p className="text-xs opacity-65 leading-relaxed">
              Flash your compiled <span className="font-mono">.iso</span> (or{' '}
              <span className="font-mono">vesper-baremetal-0.1-x86.img</span> for Legacy BIOS) using{' '}
              <strong>Rufus</strong> (Windows), <strong>balenaEtcher</strong> (Windows / Mac / Linux),
              or <span className="font-mono">dd</span>, then press your boot key at startup:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              {BIOS_KEYS.map((row) => (
                <div key={row.brand} className={`rounded-xl border px-3 py-2 ${subtleBox}`}>
                  <div className="font-semibold">{row.brand}</div>
                  <div className="font-mono text-[10px] opacity-60 mt-0.5">
                    Boot: {row.boot}
                  </div>
                  <div className="font-mono text-[9.5px] opacity-45">BIOS: {row.setup}</div>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-[26px] p-5 sm:p-6 space-y-3.5 ${glass}`}>
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 opacity-80" style={{ color: accentHex }} />
              <h3 className="text-sm font-semibold">Pin Your Own Hosted .ISO / Mirror URL</h3>
            </div>
            <p className="text-xs opacity-65 leading-relaxed">
              Already compiled the ~2.8 GB Debian 12 desktop <span className="font-mono">.iso</span>{' '}
              and uploaded it to GitHub Releases, S3, or cloud storage? Paste its HTTPS link below to
              pin a one-click download button across this page and the desktop modal.
            </p>
            <form onSubmit={saveCustomUrl} className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={customDraft}
                  onChange={(e) => {
                    setCustomDraft(e.target.value);
                    if (customErr) setCustomErr('');
                  }}
                  placeholder="https://example.com/vesper-os-1.0-twilight-amd64.iso"
                  className={`flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs font-mono outline-none ${
                    isDark
                      ? 'bg-black/40 border-white/15 text-white placeholder:text-white/30'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0 ${
                    isDark ? 'bg-white text-slate-950' : 'bg-slate-900 text-white'
                  }`}
                >
                  Save
                </button>
                {validCustomUrl && (
                  <button
                    type="button"
                    onClick={clearCustomUrl}
                    title="Clear custom URL"
                    className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {customErr && <p className="text-[11px] text-rose-400">{customErr}</p>}
              <p className="text-[10.5px] opacity-45">
                Stored locally in your browser · To change the default mirror for everyone, rebuild
                with <span className="font-mono">VESPER_DOWNLOAD_BASE_URL=https://...</span>
              </p>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
