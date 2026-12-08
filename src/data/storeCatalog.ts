export type StoreLayer = 'linux' | 'windows' | 'android';
export type CompatRating = 'Native' | 'Platinum' | 'Gold';

export type StoreCategory =
  | 'All'
  | 'Social'
  | 'Gaming'
  | 'Creative'
  | 'Productivity'
  | 'Developer'
  | 'Media'
  | 'Browsers'
  | 'AI & Tools'
  | 'Utilities';

export interface StoreApp {
  slug: string;
  id: string;
  name: string;
  developer: string;
  layer: StoreLayer;
  sourceLabel: string;
  backend: 'flatpak' | 'apt' | 'wine' | 'proton' | 'waydroid';
  installRef: string;
  category: Exclude<StoreCategory, 'All'>;
  version: string;
  size: string;
  rating: number;
  reviews: string;
  compat: CompatRating;
  compatNote: string;
  tagline: string;
  description: string;
  features: string[];
  gradient: [string, string];
  glyph: string;
  popular?: boolean;
  downloadUrl?: string;
  defaultInstalled?: boolean;
}

type CompactAppTuple = [
  slug: string,
  id: string,
  name: string,
  developer: string,
  layer: StoreLayer,
  backend: StoreApp['backend'],
  category: Exclude<StoreCategory, 'All'>,
  version: string,
  size: string,
  rating: number,
  reviews: string,
  compat: CompatRating,
  glyph: string,
  g1: string,
  g2: string,
  tagline: string,
  features: [string, string, string, string],
  flags?: { popular?: boolean; defaultInstalled?: boolean; note?: string; source?: string }
];

const RAW_APPS: CompactAppTuple[] = [
[
    'vscode', 'com.visualstudio.code', 'VS Code', 'Microsoft', 'linux', 'flatpak', 'Developer',
    '1.96.2', '385 MB', 4.9, '182K', 'Native', 'VS', '#0066b8', '#23a6f0',
    'Code editor with IntelliSense, Git & extensions.',
    ['Wayland HiDPI rendering', 'Integrated zsh terminal', 'Built-in Git diff', 'Remote SSH & Docker'],
    { popular: true },
  ],
[
    'blender', 'org.blender.Blender', 'Blender 4.3', 'Blender Foundation', 'linux', 'flatpak', 'Creative',
    '4.3.1', '612 MB', 4.9, '94K', 'Native', 'BL', '#e87d0d', '#f5a623',
    '3D modeling, sculpting, animation & Cycles VFX.',
    ['Vulkan / CUDA compute', 'EEVEE Next viewport', 'Geometry Nodes', 'Grease Pencil 3.0'],
    { popular: true },
  ],
[
    'spotify', 'com.spotify.Client', 'Spotify', 'Spotify AB', 'linux', 'flatpak', 'Media',
    '1.2.52', '198 MB', 4.8, '420K', 'Native', 'SP', '#14833b', '#1ed760',
    'Stream millions of tracks, playlists & podcasts.',
    ['PipeWire Hi-Res audio', 'Island Now Playing', 'Offline sync', 'Spotify Connect'],
    { popular: true },
  ],
[
    'discord', 'com.discordapp.Discord', 'Discord', 'Discord Inc.', 'linux', 'flatpak', 'Social',
    '0.0.78', '165 MB', 4.8, '350K', 'Native', 'DC', '#404eed', '#7289da',
    'Voice, video & community chat with 60fps share.',
    ['PipeWire screen audio', 'Krisp noise filter', 'Low-latency voice', 'Desktop notifications'],
    { popular: true },
  ],
[
    'chromium', 'org.chromium.Chromium', 'Chromium', 'The Chromium Project', 'linux', 'flatpak', 'Browsers',
    'Stable', 'Varies', 4.7, '890K', 'Native', 'CR', '#1967d2', '#8ab4f8',
    'Open-source web browser with Google Search.',
    ['Wayland GPU acceleration', 'Tab groups & profiles', 'WebGPU ready', 'Extension store'],
    { popular: true, defaultInstalled: true },
  ],
[
    'brave', 'com.brave.Browser', 'Brave Browser', 'Brave Software', 'linux', 'flatpak', 'Browsers',
    '1.73', '268 MB', 4.8, '195K', 'Native', 'BR', '#d63e00', '#fb542b',
    'Built-in ad & tracker shield with Chromium speed.',
    ['Zero-config ad blocker', 'Tor private windows', 'Chrome extensions', 'Fast memory saver'],
  ],
[
    'kdenlive', 'org.kde.kdenlive', 'Kdenlive', 'KDE Community', 'linux', 'flatpak', 'Creative',
    '24.12', '290 MB', 4.7, '38K', 'Native', 'KD', '#2b5876', '#4e89ae',
    'Multi-track open-source video editor.',
    ['Proxy editing', 'Motion keyframes', 'Whisper auto subtitles', 'GPU transitions'],
  ],
[
    'gimp', 'org.gimp.GIMP', 'GIMP 3.0', 'GIMP Team', 'linux', 'flatpak', 'Creative',
    '3.0.0', '310 MB', 4.6, '52K', 'Native', 'GP', '#4a3f35', '#8c7a6b',
    'Non-destructive photo retouching & design.',
    ['PSD import/export', 'Non-destructive filters', 'Wide-gamut color', 'Python plug-ins'],
  ],
[
    'inkscape', 'org.inkscape.Inkscape', 'Inkscape', 'Inkscape Project', 'linux', 'flatpak', 'Creative',
    '1.4', '218 MB', 4.8, '44K', 'Native', 'IK', '#1f2937', '#6b7280',
    'Precision SVG vector illustration & logos.',
    ['Native SVG / PDF / EPS', 'Shape builder tool', 'Mesh gradients', 'CMYK export'],
  ],
[
    'audacity', 'org.audacityteam.Audacity', 'Audacity', 'Muse Group', 'linux', 'flatpak', 'Media',
    '3.7.0', '96 MB', 4.7, '88K', 'Native', 'AU', '#0038a8', '#f59e0b',
    'Multi-track audio recorder & waveform editor.',
    ['PipeWire studio input', 'AI noise removal', 'VST3 & LV2 plugins', 'FLAC / WAV / MP3'],
  ],
[
    'vlc', 'org.videolan.VLC', 'VLC Media Player', 'VideoLAN', 'linux', 'flatpak', 'Media',
    '3.0.21', '118 MB', 4.9, '240K', 'Native', 'VL', '#c44500', '#ff8800',
    'Plays virtually every video & audio format.',
    ['AV1 & 4K HDR decode', 'Subtitle auto-sync', 'RTSP / SMB streaming', '10-band EQ'],
    { popular: true },
  ],
[
    'libreoffice', 'org.libreoffice.LibreOffice', 'LibreOffice', 'Document Foundation', 'linux', 'flatpak', 'Productivity',
    '24.8.4', '740 MB', 4.7, '112K', 'Native', 'LO', '#0d7340', '#27ae60',
    'Full Word, Excel & PowerPoint office suite.',
    ['DOCX/XLSX/PPTX native', 'PDF signing & export', 'Dark canvas mode', 'Zero subscription'],
  ],
[
    'postman', 'com.getpostman.Postman', 'Postman', 'Postman Inc.', 'linux', 'flatpak', 'Developer',
    '11.22', '210 MB', 4.7, '67K', 'Native', 'PM', '#ef5b25', '#ff8c42',
    'API design, testing, GraphQL & collections.',
    ['REST / GraphQL / gRPC', 'Environment secrets', 'Automated test suites', 'Mock servers'],
  ],
[
    'slack', 'com.slack.Slack', 'Slack', 'Salesforce', 'linux', 'flatpak', 'Social',
    '4.41', '172 MB', 4.5, '134K', 'Native', 'SL', '#4a154b', '#e01e5a',
    'Team channels, Huddles & workflow automation.',
    ['PipeWire Huddles', 'Screen sharing', 'Multi-workspace', 'Quick switcher'],
  ],
[
    'zoom', 'us.zoom.Zoom', 'Zoom Workplace', 'Zoom Video', 'linux', 'flatpak', 'Social',
    '6.2.10', '220 MB', 4.5, '190K', 'Native', 'ZM', '#0b5cff', '#3b82f6',
    'HD video meetings, webinars & whiteboards.',
    ['Wayland screen share', 'Virtual backgrounds', 'Breakout rooms', 'HD audio'],
  ],
[
    'qbittorrent', 'org.qbittorrent.qBittorrent', 'qBittorrent', 'qBittorrent Team', 'linux', 'flatpak', 'Utilities',
    '5.0.3', '44 MB', 4.9, '79K', 'Native', 'qB', '#1e40af', '#60a5fa',
    'Clean, ad-free open-source torrent client.',
    ['Magnet & RSS feeds', 'Sequential download', 'VPN interface bind', 'Built-in search'],
  ],
[
    'flatseal', 'com.github.tchx84.Flatseal', 'Flatseal', 'Martin Abente', 'linux', 'flatpak', 'Utilities',
    '2.3.0', '4 MB', 4.9, '36K', 'Native', 'FS', '#0284c7', '#38bdf8',
    'Review and control permissions for every Flatpak app.',
    ['Filesystem sandboxing', 'GPU / webcam toggles', 'Network isolation', 'Instant reset'],
  ],
[
    'obsidian', 'md.obsidian.Obsidian', 'Obsidian', 'Dynalist Inc.', 'linux', 'flatpak', 'Productivity',
    '1.7.7', '148 MB', 4.9, '118K', 'Native', 'OB', '#4c1d95', '#8b5cf6',
    'Private Markdown second brain with interactive graph view.',
    ['Local-first Markdown', '1,800+ plugins', 'Canvas whiteboards', 'Instant search'],
    { popular: true },
  ],
[
    'krita', 'org.kde.krita', 'Krita', 'KDE / Krita Foundation', 'linux', 'flatpak', 'Creative',
    '5.2.6', '235 MB', 4.9, '74K', 'Native', 'KR', '#ec4899', '#6366f1',
    'Professional digital painting, comics & 2D animation studio.',
    ['Wacom / pen pressure', '100+ brush engines', 'Frame-by-frame animation', 'CMYK / HDR'],
  ],
[
    'handbrake', 'fr.handbrake.ghb', 'HandBrake', 'HandBrake Team', 'linux', 'flatpak', 'Media',
    '1.9.0', '54 MB', 4.8, '49K', 'Native', 'HB', '#dc2626', '#f97316',
    'Hardware-accelerated video transcoder (AV1, H.265, MP4).',
    ['VAAPI / NVENC / QSV', 'Batch queue presets', 'Subtitle burn-in', 'HDR10 passthrough'],
  ],
[
    'bitwarden', 'com.bitwarden.desktop', 'Bitwarden', 'Bitwarden Inc.', 'linux', 'flatpak', 'Utilities',
    '2024.11', '114 MB', 4.9, '104K', 'Native', 'BW', '#175ddc', '#3b82f6',
    'Open-source end-to-end encrypted password & passkey manager.',
    ['Zero-knowledge vault', 'Passkey & TOTP sync', 'Biometric unlock', 'Audited source'],
  ]
];

export const STORE_CATALOG: StoreApp[] = RAW_APPS.map(
  ([
    slug,
    id,
    name,
    developer,
    layer,
    backend,
    category,
    version,
    size,
    rating,
    reviews,
    compat,
    glyph,
    g1,
    g2,
    tagline,
    features,
    flags,
  ]) => {
    const defaultSource =
      layer === 'linux'
        ? backend === 'apt'
          ? 'APT · Native'
          : 'Flathub · Native'
        : layer === 'windows'
        ? backend === 'proton'
          ? 'Windows · Proton 9'
          : 'Microsoft Store · Wine 9'
        : 'Play Store · Waydroid';

    const defaultNote =
      layer === 'linux'
        ? 'Linux Flatpak available. Check the download page for CPU, GPU and runtime requirements; not individually verified on Vesper.'
        : layer === 'windows'
        ? 'Runs inside an isolated Vesper Bottles / Wine 9 prefix with DXVK Vulkan rendering.'
        : 'Runs inside the native Waydroid Android 13 LXC container with GPU & clipboard sharing.';

    return {
      slug,
      id,
      name,
      developer,
      layer,
      sourceLabel: flags?.source ?? defaultSource,
      backend,
      installRef: id,
      category,
      version: 'Latest upstream',
      size: 'Varies',
      rating,
      reviews,
      compat,
      compatNote: defaultNote,
      downloadUrl: `https://flathub.org/apps/${id}`,
      tagline,
      description: `${name} by ${developer} — ${tagline} Configured cleanly for Vesper OS 1.0 Twilight (${flags?.source ?? defaultSource}).`,
      features,
      gradient: [g1, g2],
      glyph,
      popular: flags?.popular,
      defaultInstalled: flags?.defaultInstalled,
    };
  }
);

export const STORE_CATEGORIES: StoreCategory[] = [
  'All',
  'Social',
  'Gaming',
  'Creative',
  'Productivity',
  'Developer',
  'Media',
  'Browsers',
  'AI & Tools',
  'Utilities',
];

export function getAppBySlug(slug: string): StoreApp | undefined {
  return STORE_CATALOG.find((a) => a.slug === slug || a.id.toLowerCase() === slug.toLowerCase());
}
