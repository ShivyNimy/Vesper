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
  // ═══════════════════════ LINUX NATIVE (FLATHUB / APT) ═══════════════════════
  [
    'vscode', 'com.visualstudio.code', 'VS Code', 'Microsoft', 'linux', 'flatpak', 'Developer',
    '1.96.2', '385 MB', 4.9, '182K', 'Native', 'VS', '#0066b8', '#23a6f0',
    'Code editor with IntelliSense, Git & extensions.',
    ['Wayland HiDPI rendering', 'Integrated zsh terminal', 'Built-in Git diff', 'Remote SSH & Docker'],
    { popular: true, defaultInstalled: true },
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
    { popular: true, defaultInstalled: true },
  ],
  [
    'steam', 'com.valvesoftware.Steam', 'Steam + Proton', 'Valve Corporation', 'linux', 'proton', 'Gaming',
    '2.10.91', '440 MB', 4.9, '680K', 'Native', 'ST', '#0f2544', '#2a75bb',
    'Linux & 18,000+ Windows PC games via Proton 9.',
    ['Proton 9 DX12 → Vulkan', 'Shader pre-caching', 'Controller & DualSense', 'Steam Cloud saves'],
    { popular: true, source: 'Flathub · Proton 9' },
  ],
  [
    'discord', 'com.discordapp.Discord', 'Discord', 'Discord Inc.', 'linux', 'flatpak', 'Social',
    '0.0.78', '165 MB', 4.8, '350K', 'Native', 'DC', '#404eed', '#7289da',
    'Voice, video & community chat with 60fps share.',
    ['PipeWire screen audio', 'Krisp noise filter', 'Low-latency voice', 'Desktop notifications'],
    { popular: true },
  ],
  [
    'chrome', 'com.google.Chrome', 'Google Chrome', 'Google LLC', 'linux', 'flatpak', 'Browsers',
    '131.0', '315 MB', 4.7, '890K', 'Native', 'GC', '#1a73e8', '#34a853',
    'Fast web browser with Google profile sync.',
    ['Wayland GPU acceleration', 'Tab groups & profiles', 'WebGPU ready', 'Extension store'],
    { popular: true },
  ],
  [
    'firefox', 'org.mozilla.firefox', 'Firefox', 'Mozilla Foundation', 'linux', 'flatpak', 'Browsers',
    '133.0', '242 MB', 4.8, '210K', 'Native', 'FF', '#e66000', '#ffbe3d',
    'Privacy-first open-source web browser.',
    ['Enhanced tracking block', 'Multi-account containers', 'VAAPI video decode', 'Picture-in-picture'],
  ],
  [
    'brave', 'com.brave.Browser', 'Brave Browser', 'Brave Software', 'linux', 'flatpak', 'Browsers',
    '1.73', '268 MB', 4.8, '195K', 'Native', 'BR', '#d63e00', '#fb542b',
    'Built-in ad & tracker shield with Chromium speed.',
    ['Zero-config ad blocker', 'Tor private windows', 'Chrome extensions', 'Fast memory saver'],
  ],
  [
    'obs', 'com.obsproject.Studio', 'OBS Studio', 'OBS Project', 'linux', 'flatpak', 'Creative',
    '31.0.0', '224 MB', 4.9, '76K', 'Native', 'OB', '#1e2230', '#4f5a78',
    'Broadcast-grade recording & live streaming.',
    ['Wayland portal capture', 'NVENC / VAAPI encode', 'Multi-track PipeWire', 'VST audio filters'],
  ],
  [
    'davinci', 'com.blackmagic.Resolve', 'DaVinci Resolve', 'Blackmagic Design', 'linux', 'apt', 'Creative',
    '19.1', '2.4 GB', 4.9, '62K', 'Native', 'DR', '#1d3557', '#e63946',
    'Hollywood color grading, editing & Fusion VFX.',
    ['GPU accelerated timeline', 'Fairlight audio studio', 'Node color grading', '4K/8K ProRes'],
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
    'figma-linux', 'io.github.Figma_Linux.figma_linux', 'Figma', 'Figma Community', 'linux', 'flatpak', 'Creative',
    '0.11.4', '142 MB', 4.8, '71K', 'Native', 'FG', '#a259ff', '#0acf83',
    'Collaborative interface design & prototyping.',
    ['Local system fonts', 'Auto-layout & Dev Mode', 'Multiplayer cursors', 'Hardware canvas'],
    { popular: true },
  ],
  [
    'docker', 'com.docker.Desktop', 'Docker Engine', 'Docker Inc.', 'linux', 'apt', 'Developer',
    '27.4', '460 MB', 4.9, '158K', 'Native', 'DK', '#0db7ed', '#2496ed',
    'Native Linux containers & Compose without VMs.',
    ['Zero-VM Linux speed', 'Docker Compose v2', 'BuildKit caching', 'Kubernetes toggle'],
  ],
  [
    'intellij', 'com.jetbrains.IntelliJ-IDEA-Community', 'IntelliJ IDEA', 'JetBrains', 'linux', 'flatpak', 'Developer',
    '2024.3', '980 MB', 4.9, '84K', 'Native', 'IJ', '#fe315d', '#087cfa',
    'Ergonomic IDE for Java, Kotlin & backend systems.',
    ['Deep static analysis', 'Smart refactoring', 'Built-in profiler', 'Git & DB tools'],
  ],
  [
    'postman', 'com.getpostman.Postman', 'Postman', 'Postman Inc.', 'linux', 'flatpak', 'Developer',
    '11.22', '210 MB', 4.7, '67K', 'Native', 'PM', '#ef5b25', '#ff8c42',
    'API design, testing, GraphQL & collections.',
    ['REST / GraphQL / gRPC', 'Environment secrets', 'Automated test suites', 'Mock servers'],
  ],
  [
    'neovim', 'io.neovim.nvim', 'Neovim', 'Neovim Project', 'linux', 'apt', 'Developer',
    '0.10.3', '28 MB', 4.9, '92K', 'Native', 'NV', '#15803d', '#38bdf8',
    'Hyperextensible modal editor with Lua & LSP.',
    ['Built-in LSP client', 'Tree-sitter syntax', 'Millisecond startup', 'Lazy.nvim ready'],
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

  // ═══════════════ MICROSOFT STORE / WINDOWS (WINE 9 / PROTON) ═══════════════
  [
    'ms-word', 'Microsoft.Word', 'Microsoft Word', 'Microsoft', 'windows', 'wine', 'Productivity',
    '2024', '420 MB', 4.8, '540K', 'Gold', 'W', '#185abd', '#41a5ee',
    'Industry-standard documents, track changes & PDFs.',
    ['Full DOCX fidelity', 'OneDrive cloud sync', 'Smart Copilot ready', 'Isolated Bottles prefix'],
    { popular: true, source: 'Microsoft Store · Wine 9' },
  ],
  [
    'ms-excel', 'Microsoft.Excel', 'Microsoft Excel', 'Microsoft', 'windows', 'wine', 'Productivity',
    '2024', '390 MB', 4.8, '490K', 'Gold', 'X', '#107c41', '#33c481',
    'Spreadsheets, pivot tables, charts & formulas.',
    ['XLSX macros & VBA', 'Dynamic pivot tables', 'Power Query support', 'High-DPI scaling'],
    { popular: true, source: 'Microsoft Store · Wine 9' },
  ],
  [
    'ms-powerpoint', 'Microsoft.PowerPoint', 'PowerPoint', 'Microsoft', 'windows', 'wine', 'Productivity',
    '2024', '360 MB', 4.7, '320K', 'Gold', 'P', '#b7472a', '#ff8f6b',
    'Create sleek presentations, Morph & animations.',
    ['Morph slide transitions', 'Designer layouts', 'Presenter view', 'Export 4K video'],
    { source: 'Microsoft Store · Wine 9' },
  ],
  [
    'ms-teams', 'Microsoft.Teams', 'Microsoft Teams', 'Microsoft', 'windows', 'wine', 'Social',
    '24.302', '278 MB', 4.5, '280K', 'Gold', 'TM', '#464eb8', '#7b83eb',
    'Work chat, HD video calls & calendar sync.',
    ['PipeWire mic passthrough', 'Shared channels', 'Calendar alerts', 'File collaboration'],
    { source: 'Microsoft Store · Bridge' },
  ],
  [
    'ms-edge', 'com.microsoft.Edge', 'Microsoft Edge', 'Microsoft', 'windows', 'flatpak', 'Browsers',
    '131.0', '320 MB', 4.5, '260K', 'Native', 'ED', '#0078d4', '#00d2a0',
    'Vertical tabs, Workspaces & Microsoft sync.',
    ['Official native build', 'Split-screen tabs', 'PDF ink annotations', 'Sleeping tabs'],
    { source: 'Microsoft Store · Native' },
  ],
  [
    'powertoys', 'Microsoft.PowerToys', 'PowerToys', 'Microsoft', 'windows', 'wine', 'Utilities',
    '0.87.1', '245 MB', 4.8, '94K', 'Gold', 'PT', '#005a9e', '#38bdf8',
    'Windows power-user toolkit bridged on Vesper.',
    ['Color Picker', 'Batch PowerRename', 'Image Resizer', 'OCR Text Extractor'],
    { source: 'Microsoft Store · WinGet' },
  ],
  [
    'photoshop', 'Adobe.Photoshop', 'Adobe Photoshop', 'Adobe Inc.', 'windows', 'wine', 'Creative',
    '2024 (v25)', '1.8 GB', 4.9, '610K', 'Gold', 'Ps', '#001e36', '#31a8ff',
    'Pre-tuned Bottles recipe for Windows Photoshop.',
    ['DXVK Vulkan canvas', 'Bring your own license', 'Camera RAW support', 'Layer blend modes'],
    { popular: true, source: 'Windows EXE · Wine/DXVK' },
  ],
  [
    'premiere', 'Adobe.PremierePro', 'Premiere Pro', 'Adobe Inc.', 'windows', 'wine', 'Creative',
    '2024', '2.1 GB', 4.7, '310K', 'Gold', 'Pr', '#1a0033', '#9999ff',
    'Pro timeline video editing in managed Win64 prefix.',
    ['Bring your own license', 'DirectX → Vulkan bridge', 'Lumetri color tools', 'Shared ~/Videos'],
    { source: 'Windows EXE · Bottles' },
  ],
  [
    'aftereffects', 'Adobe.AfterEffects', 'After Effects', 'Adobe Inc.', 'windows', 'wine', 'Creative',
    '2024', '2.3 GB', 4.8, '245K', 'Gold', 'Ae', '#0f0030', '#cf96fd',
    'Motion graphics, keyframes & compositing runner.',
    ['Isolated Win64 prefix', 'Vulkan rendering layer', 'Plugin folder mapping', 'EXR/MP4 export'],
    { source: 'Windows EXE · Bottles' },
  ],
  [
    'fl-studio', 'ImageLine.FLStudio', 'FL Studio 24', 'Image-Line', 'windows', 'wine', 'Media',
    '24.2', '1.1 GB', 4.9, '290K', 'Platinum', 'FL', '#d95300', '#ffb703',
    'Beatmaking & DAW studio (Platinum Wine rating).',
    ['WineASIO low latency', 'VST2 & VST3 plugins', 'Piano roll & mixer', 'Bring your own license'],
    { popular: true, source: 'Windows EXE · Wine 9' },
  ],
  [
    'affinity', 'Serif.AffinityStudio', 'Affinity Photo 2', 'Serif / Canva', 'windows', 'wine', 'Creative',
    '2.5.6', '590 MB', 4.8, '88K', 'Gold', 'AF', '#5b21b6', '#c084fc',
    'Pro raster & vector photo suite via Vulkan bridge.',
    ['DXVK hardware accel', 'RAW develop persona', 'PSD / ICC support', 'One-time license'],
    { source: 'Microsoft Store · Wine 9' },
  ],
  [
    'notepadpp', 'Notepad++.Notepad++', 'Notepad++', 'Don Ho', 'windows', 'wine', 'Developer',
    '8.7.4', '14 MB', 4.9, '165K', 'Platinum', 'N+', '#3d8c40', '#8bc34a',
    'Lightning-fast Win32 text & source code editor.',
    ['WineHQ Platinum', 'Opens 500MB+ logs', '80+ syntax grammars', 'Regex multi-file find'],
    { source: 'Windows · Wine 9' },
  ],
  [
    'paintnet', 'dotPDN.PaintDotNet', 'Paint.NET', 'dotPDN LLC', 'windows', 'wine', 'Creative',
    '5.1.2', '92 MB', 4.8, '73K', 'Gold', 'PD', '#2563eb', '#60a5fa',
    'Fast Windows layered raster & pixel art editor.',
    ['.NET 8 managed prefix', 'Unlimited undo', 'Layer blending', 'Community plugins'],
    { source: 'Microsoft Store · Bottles' },
  ],
  [
    'foobar2000', 'PeterPawlowski.foobar2000', 'foobar2000', 'Peter Pawlowski', 'windows', 'wine', 'Media',
    '2.24', '18 MB', 4.9, '52K', 'Platinum', 'fb', '#272936', '#64748b',
    'Audiophile FLAC/DSD player with bit-perfect output.',
    ['Gapless lossless audio', 'Custom DSP chains', 'Batch converter', 'WineHQ Platinum'],
    { source: 'Microsoft Store · Wine 9' },
  ],
  [
    'epic-heroic', 'com.heroicgameslauncher.hgl', 'Epic & GOG', 'Heroic Games', 'windows', 'proton', 'Gaming',
    '2.15.2', '154 MB', 4.8, '124K', 'Platinum', 'EG', '#0f766e', '#2dd4bf',
    'Play Windows Epic Games, GOG & Amazon libraries.',
    ['Auto Proton-GE runner', 'Cloud save sync', 'MangoHud FPS overlay', 'Offline mode'],
    { popular: true, source: 'Windows Store · Proton' },
  ],
  [
    'xbox-cloud', 'Microsoft.GamingApp', 'Xbox Cloud Gaming', 'Microsoft', 'windows', 'wine', 'Gaming',
    '24.11', '64 MB', 4.6, '215K', 'Platinum', 'XB', '#107c10', '#4ade80',
    'Stream Game Pass titles at 1080p60 with controller.',
    ['Xbox / PS5 DualSense', 'Zero local install', 'Low-latency WebRTC', 'Full-screen window'],
    { source: 'Microsoft Store · Bridge' },
  ],
  [
    'gtav-launcher', 'RockstarGames.Launcher', 'Rockstar Games', 'Rockstar Games', 'windows', 'proton', 'Gaming',
    '1.0.94', '312 MB', 4.7, '178K', 'Platinum', 'R★', '#ca8a04', '#facc15',
    'Launch GTA V, RDR2 & classics via Proton DXVK.',
    ['Story mode Platinum', 'Vulkan shader cache', 'Controller support', 'Cloud profiles'],
    { source: 'Windows EXE · Proton 9' },
  ],
  [
    'apple-music', 'AppleInc.AppleMusicWin', 'Apple Music', 'Apple Inc.', 'windows', 'wine', 'Media',
    '1.5.1', '145 MB', 4.7, '160K', 'Gold', '♫', '#e11d48', '#fb7185',
    '100M+ songs, synced lyrics & lossless catalog.',
    ['Time-synced lyrics', 'Curated radio', 'Library sync', 'PipeWire output'],
    { source: 'Microsoft Store · Bridge' },
  ],
  [
    '7zip-winrar', '7zip.7zip', 'WinRAR & 7-Zip', 'Igor Pavlov / RARLAB', 'windows', 'wine', 'Utilities',
    '24.09', '8 MB', 4.9, '190K', 'Platinum', '7z', '#334155', '#0f172a',
    'High-ratio archive manager for RAR, 7z & ISO.',
    ['AES-256 encryption', 'Multi-core LZMA2', 'Split volumes', 'ISO inspect'],
    { source: 'Microsoft Store · Wine 9' },
  ],
  [
    'rufus', 'Rufus.Rufus', 'Rufus USB Flasher', 'Pete Batard', 'windows', 'wine', 'Utilities',
    '4.6', '4 MB', 4.9, '142K', 'Gold', 'RF', '#1d4ed8', '#93c5fd',
    'Create bootable UEFI/BIOS USB sticks from ISOs.',
    ['GPT / MBR partitioning', 'DD & ISO hybrid mode', 'SHA-256 verify', 'Fast block write'],
    { source: 'Microsoft Store · WinGet' },
  ],
  [
    'fdm', 'SoftDeluxe.FreeDownloadManager', 'Download Manager', 'SoftDeluxe', 'windows', 'wine', 'Utilities',
    '6.24', '68 MB', 4.8, '88K', 'Platinum', 'DM', '#0369a1', '#38bdf8',
    'Multi-connection accelerated file downloader.',
    ['Pause & resume safely', 'Browser extension', 'Bandwidth limiter', 'Torrent support'],
    { source: 'Windows · Wine 9' },
  ],
  [
    'whatsapp-win', 'Microsoft.WhatsAppDesktop', 'WhatsApp (Win)', 'Meta Platforms', 'windows', 'wine', 'Social',
    '2.2448', '118 MB', 4.6, '320K', 'Gold', 'W+', '#075e54', '#25d366',
    'Desktop-ratio Windows Store WhatsApp container.',
    ['Multi-device sync', 'Desktop notifications', 'Drag-drop files', 'Voice notes'],
    { source: 'Microsoft Store · Wine 9' },
  ],

  // ═══════════════ GOOGLE PLAY STORE / ANDROID (WAYDROID LXC) ═══════════════
  [
    'whatsapp', 'com.whatsapp', 'WhatsApp', 'Meta Platforms', 'android', 'waydroid', 'Social',
    '2.25.3', '88 MB', 4.8, '1.8M', 'Platinum', 'WA', '#128c7e', '#25d366',
    'Private messaging, voice & HD video calls.',
    ['End-to-end encrypted', 'Shared clipboard & files', 'HD voice & video', 'Multi-window portrait'],
    { popular: true, defaultInstalled: true },
  ],
  [
    'instagram', 'com.instagram.android', 'Instagram', 'Meta Platforms', 'android', 'waydroid', 'Social',
    '364.0', '96 MB', 4.6, '1.4M', 'Platinum', 'IG', '#c13584', '#f77737',
    'Reels, Stories & DMs in a floating window.',
    ['Direct ~/Pictures upload', '60fps smooth Reels', 'Phone or tablet ratio', 'Instant DM alerts'],
    { popular: true },
  ],
  [
    'youtube', 'com.google.android.youtube', 'YouTube', 'Google LLC', 'android', 'waydroid', 'Media',
    '19.48', '132 MB', 4.8, '2.1M', 'Platinum', 'YT', '#cc0000', '#ff4d4d',
    '4K videos, Shorts, live streams & subscriptions.',
    ['Hardware 4K60 decode', 'Picture-in-picture', 'Offline downloads', 'Keyboard shortcuts'],
    { popular: true },
  ],
  [
    'yt-music', 'com.google.android.apps.youtube.music', 'YouTube Music', 'Google LLC', 'android', 'waydroid', 'Media',
    '7.29', '58 MB', 4.7, '620K', 'Platinum', 'YM', '#b91c1c', '#f43f5e',
    'Music videos, official albums & smart mixes.',
    ['Background audio', 'Synced lyrics', 'Audio/Video switch', 'Offline mixtape'],
  ],
  [
    'tiktok', 'com.zhiliaoapp.musically', 'TikTok', 'ByteDance', 'android', 'waydroid', 'Social',
    '37.6', '148 MB', 4.6, '1.6M', 'Platinum', 'TT', '#111827', '#fe2c55',
    'Short-form video feed & live creators.',
    ['Smooth scroll wheel', 'Portrait snap mode', 'GPU video decode', 'Draft uploads'],
  ],
  [
    'snapchat', 'com.snapchat.android', 'Snapchat', 'Snap Inc.', 'android', 'waydroid', 'Social',
    '13.21', '114 MB', 4.5, '920K', 'Gold', 'SC', '#eab308', '#fde047',
    'Snaps, Stories & instant chat with webcam.',
    ['Webcam passthrough', 'Streaks & chat', 'Snap Map', 'Notifications'],
  ],
  [
    'telegram', 'org.telegram.messenger', 'Telegram', 'Telegram FZ-LLC', 'android', 'waydroid', 'Social',
    '11.6.1', '62 MB', 4.9, '1.1M', 'Platinum', 'TG', '#0088cc', '#38bdf8',
    'Fast cloud messaging, channels & mini-apps.',
    ['2 GB file sharing', 'Secret E2E chats', 'Android Mini Apps', 'Custom themes'],
    { popular: true },
  ],
  [
    'x-twitter', 'com.twitter.android', 'X', 'X Corp.', 'android', 'waydroid', 'Social',
    '10.72', '84 MB', 4.4, '780K', 'Platinum', '𝕏', '#09090b', '#3f3f46',
    'Real-time news, Spaces & global conversations.',
    ['Responsive wide layout', 'Audio Spaces', 'HD video playback', 'Push alerts'],
  ],
  [
    'reddit', 'com.reddit.frontpage', 'Reddit', 'Reddit Inc.', 'android', 'waydroid', 'Social',
    '2024.49', '92 MB', 4.6, '540K', 'Platinum', 'RD', '#ea580c', '#fb923c',
    'Communities, discussions & trending topics.',
    ['Tablet dual-pane', 'Dark glass theme', 'Video auto-mute', 'Custom feeds'],
  ],
  [
    'chatgpt', 'com.openai.chatgpt', 'ChatGPT', 'OpenAI', 'android', 'waydroid', 'AI & Tools',
    '1.2024', '48 MB', 4.9, '840K', 'Platinum', 'AI', '#0f766e', '#10b981',
    'Conversational AI, voice mode & coding help.',
    ['PipeWire voice mode', 'Synced chat history', 'Image & file upload', 'Fast floating window'],
    { popular: true },
  ],
  [
    'gemini', 'com.google.android.apps.bard', 'Google Gemini', 'Google LLC', 'android', 'waydroid', 'AI & Tools',
    '1.0.69', '42 MB', 4.7, '410K', 'Platinum', 'GM', '#3b82f6', '#a855f7',
    'Multimodal AI assistant for writing & research.',
    ['Live voice brainstorm', 'Google Docs bridge', 'Code explanation', 'Quick overlay'],
  ],
  [
    'netflix', 'com.netflix.mediaclient', 'Netflix', 'Netflix Inc.', 'android', 'waydroid', 'Media',
    '8.141', '104 MB', 4.7, '1.5M', 'Gold', 'N', '#991b1b', '#e50914',
    'Stream series, films & anime with downloads.',
    ['Offline episode cache', 'Full-screen window', 'Spatial audio', 'Profile switcher'],
    { popular: true },
  ],
  [
    'prime-video', 'com.amazon.avod.thirdpartyclient', 'Prime Video', 'Amazon', 'android', 'waydroid', 'Media',
    '3.0.391', '86 MB', 4.5, '690K', 'Gold', 'PV', '#0284c7', '#38bdf8',
    'Movies, Amazon Originals & live sports.',
    ['X-Ray cast info', 'Offline downloads', 'Watch Party', 'Multi-language subs'],
  ],
  [
    'hotstar', 'in.startv.hotstar', 'Disney+ Hotstar', 'Disney Star', 'android', 'waydroid', 'Media',
    '24.11', '78 MB', 4.6, '910K', 'Gold', 'D+', '#0f172a', '#2563eb',
    'Live cricket, Marvel, Pixar & regional cinema.',
    ['1080p live sports', 'Offline downloads', 'Multi-audio tracks', 'Clean landscape UI'],
  ],
  [
    'minecraft', 'com.mojang.minecraftpe', 'Minecraft', 'Mojang Studios', 'android', 'waydroid', 'Gaming',
    '1.21.51', '540 MB', 4.9, '1.3M', 'Platinum', 'MC', '#2e7d32', '#66bb6a',
    'Bedrock Edition with full keyboard & mouse lock.',
    ['Cross-play Realms', 'Keyboard & mouse', 'Controller support', 'GPU passthrough'],
    { popular: true },
  ],
  [
    'roblox', 'com.roblox.client', 'Roblox', 'Roblox Corp.', 'android', 'waydroid', 'Gaming',
    '2.652', '185 MB', 4.7, '2.4M', 'Platinum', 'RB', '#1e293b', '#64748b',
    'Millions of interactive 3D worlds at 60+ fps.',
    ['Sober / Waydroid fast path', 'WASD mouse lock', 'Voice chat mic', 'Vulkan renderer'],
    { popular: true },
  ],
  [
    'bgmi', 'com.pubg.imobile', 'BGMI / PUBG', 'Krafton', 'android', 'waydroid', 'Gaming',
    '3.5.0', '1.1 GB', 4.6, '1.9M', 'Gold', 'BG', '#92400e', '#f59e0b',
    'Battle royale with libndk ARM64 & keymapper.',
    ['WASD + mouse keymap', '90fps Wayland sync', 'libndk ARM64 bridge', 'Squad voice chat'],
  ],
  [
    'free-fire', 'com.dts.freefiremax', 'Free Fire MAX', 'Garena', 'android', 'waydroid', 'Gaming',
    '2.108', '680 MB', 4.5, '1.7M', 'Platinum', 'FF', '#c2410c', '#fb923c',
    'Fast-paced survival shooter with smooth keymap.',
    ['Ultra HD textures', 'Low-RAM container', 'Keymap presets', 'Fast matchmaking'],
  ],
  [
    'cod-mobile', 'com.activision.callofduty.shooter', 'Call of Duty Mobile', 'Activision', 'android', 'waydroid', 'Gaming',
    '1.0.48', '2.1 GB', 4.7, '1.2M', 'Gold', 'CD', '#374151', '#eab308',
    'Multiplayer & Battle Royale with controller.',
    ['Native gamepad support', 'Vulkan acceleration', 'High refresh sync', 'Squad mic'],
  ],
  [
    'genshin', 'com.miHoYo.GenshinImpact', 'Genshin Impact', 'HoYoverse', 'android', 'waydroid', 'Gaming',
    '5.2.0', '820 MB', 4.8, '940K', 'Gold', 'GI', '#4338ca', '#818cf8',
    'Open-world action RPG rendered on host GPU.',
    ['Direct GPU sharing', 'Gamepad & keymap', 'Cross-save progress', 'Widescreen 16:9'],
  ],
  [
    'clash-of-clans', 'com.supercell.clashofclans', 'Clash of Clans', 'Supercell', 'android', 'waydroid', 'Gaming',
    '16.654', '340 MB', 4.8, '1.6M', 'Platinum', 'CC', '#b45309', '#facc15',
    'Build villages, train troops & raid clans.',
    ['Instant mouse deploy', 'Zoom scroll wheel', 'Multi-window friendly', 'Low CPU usage'],
  ],
  [
    'subway-surfers', 'com.kiloo.subwaysurf', 'Subway Surfers', 'SYBO Games', 'android', 'waydroid', 'Gaming',
    '3.40.0', '165 MB', 4.8, '2.2M', 'Platinum', 'SS', '#0284c7', '#f472b6',
    'Classic endless runner mapped to arrow keys.',
    ['Arrow / WASD swipe', '120Hz smooth glide', 'Offline play', 'Instant launch'],
  ],
  [
    'capcut', 'com.lemon.lvoverseas', 'CapCut', 'ByteDance', 'android', 'waydroid', 'Creative',
    '13.4', '238 MB', 4.7, '680K', 'Platinum', 'CP', '#111827', '#4b5563',
    'Short-form video editor with AI auto-captions.',
    ['Shared ~/Videos folder', 'Auto captions & LUTs', 'Keyframe timeline', '4K 60fps export'],
    { popular: true },
  ],
  [
    'canva', 'com.canva.editor', 'Canva', 'Canva Pty Ltd', 'android', 'waydroid', 'Creative',
    '2.294', '82 MB', 4.8, '890K', 'Platinum', 'CV', '#00c4cc', '#7d2ae8',
    'Posters, social graphics, decks & Magic Resize.',
    ['Tablet widescreen UI', '1M+ templates', 'Brand kits', 'Direct PNG/PDF save'],
  ],
  [
    'lightroom', 'com.adobe.lrmobile', 'Lightroom', 'Adobe Inc.', 'android', 'waydroid', 'Creative',
    '10.1', '144 MB', 4.8, '430K', 'Platinum', 'Lr', '#001e36', '#31a8ff',
    'RAW photo grading, presets & AI masking.',
    ['Shared ~/Pictures', 'Presets & color curves', 'DNG RAW support', 'Cloud sync'],
  ],
  [
    'notion', 'notion.id', 'Notion', 'Notion Labs', 'android', 'waydroid', 'Productivity',
    '0.6.289', '112 MB', 4.8, '340K', 'Platinum', 'NT', '#18181b', '#52525b',
    'Docs, wikis, tasks & databases in one space.',
    ['Tablet dual-column', 'Offline page cache', 'Markdown shortcuts', 'Kanban boards'],
  ],
  [
    'duolingo', 'com.duolingo', 'Duolingo', 'Duolingo Inc.', 'android', 'waydroid', 'Productivity',
    '6.12.4', '74 MB', 4.8, '580K', 'Platinum', 'DU', '#46a302', '#89e219',
    'Fun daily lessons in 40+ languages & math.',
    ['PipeWire mic drills', 'Streak notifications', 'Offline lessons', 'Compact window'],
  ],
  [
    'google-maps', 'com.google.android.apps.maps', 'Google Maps', 'Google LLC', 'android', 'waydroid', 'Utilities',
    '11.154', '116 MB', 4.7, '1.1M', 'Platinum', 'GM', '#16a34a', '#3b82f6',
    'Satellite maps, Street View & saved places.',
    ['3D GPU globe zoom', 'Offline map tiles', 'Live traffic layers', 'Street View'],
  ],
  [
    'aurora-store', 'com.aurora.store', 'Aurora Store', 'Aurora OSS', 'android', 'waydroid', 'Utilities',
    '4.6.2', '12 MB', 4.9, '68K', 'Platinum', 'AU', '#1d4ed8', '#06b6d4',
    'Open-source client for the full Play APK catalog.',
    ['Anonymous browsing', 'SHA-256 APK verify', 'No tracking required', 'Region spoof'],
    { source: 'Play Catalog · Open Source' },
  ],
  [
    'f-droid', 'org.fdroid.fdroid', 'F-Droid', 'F-Droid Team', 'android', 'waydroid', 'Utilities',
    '1.21.1', '14 MB', 4.9, '52K', 'Platinum', 'FD', '#15803d', '#0284c7',
    'Trusted repository of free & open-source Android apps.',
    ['Reproducible builds', 'Zero ads / trackers', 'Auto APK updates', 'Offline repo mirror'],
    { source: 'FOSS Android · Waydroid' },
  ],
  [
    'pinterest', 'com.pinterest', 'Pinterest', 'Pinterest Inc.', 'android', 'waydroid', 'Social',
    '12.46', '78 MB', 4.7, '610K', 'Platinum', 'PI', '#b91c1c', '#ef4444',
    'Visual moodboards, wallpapers & design ideas.',
    ['Widescreen masonry', 'Save to ~/Pictures', 'Board collections', 'Visual search'],
  ],
  [
    'shazam', 'com.shazam.android', 'Shazam', 'Apple Inc.', 'android', 'waydroid', 'AI & Tools',
    '15.8', '36 MB', 4.9, '470K', 'Platinum', 'SZ', '#0066ff', '#38bdf8',
    'Identify any song playing near you or on desktop.',
    ['PipeWire audio listen', 'Auto Spotify sync', 'Pop-up lyrics', 'Tiny footprint'],
  ],

  // ── Essential Store Bridges & Additional Global Apps (+24 → 102 verified) ──
  [
    'bottles', 'com.usebottles.bottles', 'Bottles', 'Bottles Devs', 'linux', 'flatpak', 'Utilities',
    '51.17', '156 MB', 4.9, '42K', 'Native', 'BT', '#4f46e5', '#a855f7',
    'Run Windows .exe / .msi installers in isolated Wine prefixes.',
    ['Pre-tuned DXVK & VKD3D', 'Gaming / App presets', 'One-click DLL installer', 'Snapshot rollback'],
    { popular: true, source: 'Windows Bridge · Flathub' },
  ],
  [
    'lutris', 'net.lutris.Lutris', 'Lutris', 'Lutris Team', 'linux', 'flatpak', 'Gaming',
    '0.5.18', '118 MB', 4.8, '58K', 'Native', 'LT', '#d97706', '#facc15',
    'Unified launcher for PC, GOG, EA, Ubisoft & retro games.',
    ['Wine-GE & Proton runners', 'Community install scripts', 'MangoHud FPS overlay', 'Gamepad support'],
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
    'thunderbird', 'org.mozilla.Thunderbird', 'Thunderbird', 'MZLA / Mozilla', 'linux', 'flatpak', 'Productivity',
    '128.5', '128 MB', 4.7, '91K', 'Native', 'TB', '#0369a1', '#38bdf8',
    'Open-source email, calendar, contacts & RSS client.',
    ['Unified multi-inbox', 'OpenPGP encryption', 'CardDAV / CalDAV', 'Zero ad tracking'],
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
  ],
  [
    'ms-outlook', '9NRX63209R7B', 'Microsoft Outlook', 'Microsoft', 'windows', 'wine', 'Productivity',
    '2024', '390 MB', 4.4, '410K', 'Gold', 'OL', '#0078d4', '#28a8ea',
    'Mail, calendar & contacts across Exchange, Gmail & iCloud.',
    ['Focused Inbox', 'Integrated calendar', 'Exchange & IMAP', 'PWA fallback ready'],
  ],
  [
    'ms-onenote', 'XPFFZHVGQWWLHB', 'Microsoft OneNote', 'Microsoft', 'windows', 'wine', 'Productivity',
    '2024', '280 MB', 4.6, '290K', 'Gold', 'ON', '#5b21b6', '#9333ea',
    'Freeform digital notebooks, ink annotations & sections.',
    ['Stylus & ink support', 'OneDrive sync', 'Audio notes', 'OCR text search'],
  ],
  [
    'power-bi', '9NTXR16HNW1T', 'Power BI Desktop', 'Microsoft', 'windows', 'wine', 'Productivity',
    '2.138', '680 MB', 4.5, '84K', 'Gold', 'BI', '#b45309', '#facc15',
    'Interactive business analytics dashboards & DAX models.',
    ['SQL / CSV / Excel sources', 'Custom chart visuals', 'Power Query transforms', 'PDF export'],
    { note: 'Older/Win32 builds work best inside Bottles; cloud Power BI web runs natively in Chrome/Firefox.' },
  ],
  [
    'sharex', '9NBLGGH4Z1SP', 'ShareX', 'ShareX Team', 'windows', 'wine', 'Utilities',
    '16.1', '18 MB', 4.9, '92K', 'Gold', 'SX', '#1e293b', '#38bdf8',
    'Fast screenshots, OCR capture & screen recording tools.',
    ['Region capture & GIFs', 'Scrolling capture', 'Built-in OCR', 'Custom upload hooks'],
  ],
  [
    'everything-search', 'voidtools.Everything', 'Everything Search', 'voidtools', 'windows', 'wine', 'Utilities',
    '1.4.1', '3 MB', 4.9, '165K', 'Platinum', 'EV', '#d97706', '#f59e0b',
    'Instant filename search across massive drives.',
    ['Sub-millisecond index', 'Regex filters', 'Tiny RAM usage', 'Portable .exe'],
    { source: 'WinGet · Wine 9' },
  ],
  [
    'winscp', 'WinSCP.WinSCP', 'WinSCP', 'Martin Prikryl', 'windows', 'wine', 'Developer',
    '6.3.5', '12 MB', 4.8, '77K', 'Platinum', 'WS', '#047857', '#10b981',
    'Popular Windows SFTP, SCP, WebDAV & Amazon S3 client.',
    ['Dual-pane transfers', 'SSH key integration', 'Directory sync', 'Scripting automation'],
    { source: 'WinGet · Wine 9' },
  ],
  [
    'acrobat-reader', 'XPDP273C0XHQH2', 'Adobe Acrobat Reader', 'Adobe Inc.', 'windows', 'wine', 'Productivity',
    '2024', '420 MB', 4.5, '620K', 'Gold', 'AC', '#991b1b', '#ef4444',
    'View, sign, fill forms & annotate PDF documents.',
    ['Digital signatures', 'Interactive forms', 'Comment threads', 'Bottle preset'],
  ],
  [
    'amazon-music', '9NMS233VM4Z9', 'Amazon Music', 'Amazon', 'windows', 'wine', 'Media',
    '9.4', '145 MB', 4.3, '210K', 'Gold', 'AM', '#0284c7', '#22d3ee',
    'HD & Ultra HD lossless music streaming and podcasts.',
    ['Lossless FLAC audio', 'Synced lyrics', 'Offline playlists', 'Podcasts'],
  ],
  [
    'google-play-store', 'com.android.vending', 'Google Play Store', 'Google LLC', 'android', 'waydroid', 'Utilities',
    '43.6', '85 MB', 4.8, '10M+', 'Gold', 'GP', '#0ea5e9', '#22c55e',
    'Gateway to millions of live Android apps inside Waydroid.',
    ['1.58M–3.95M live catalog', 'Google account sync', 'Auto app updates', 'Requires GAPPS init'],
    {
      popular: true,
      source: 'Official GAPPS · Waydroid',
      note: 'Proprietary Play binaries are not bundled in the ISO. Run `sudo waydroid init -s GAPPS` or use open-source Aurora Store (`sudo vesper-pkg setup-stores aurora`).',
    },
  ],
  [
    'google-drive', 'com.google.android.apps.docs', 'Google Drive', 'Google LLC', 'android', 'waydroid', 'Productivity',
    '2.24', '62 MB', 4.6, '8.5M', 'Platinum', 'GD', '#16a34a', '#facc15',
    'Cloud storage, sharing & cross-device document sync.',
    ['Shared drives', 'Offline PDF access', 'Quick file search', 'Waydroid clipboard'],
  ],
  [
    'google-docs', 'com.google.android.apps.docs.editors.docs', 'Google Docs', 'Google LLC', 'android', 'waydroid', 'Productivity',
    '1.24', '58 MB', 4.5, '2.9M', 'Platinum', 'DC', '#1d4ed8', '#60a5fa',
    'Real-time collaborative documents with comment suggestions.',
    ['Live co-editing', 'DOCX import/export', 'Offline drafting', 'Smart chips'],
  ],
  [
    'google-photos', 'com.google.android.apps.photos', 'Google Photos', 'Google LLC', 'android', 'waydroid', 'Media',
    '7.9', '88 MB', 4.6, '4.8M', 'Platinum', 'PH', '#ef4444', '#3b82f6',
    'Smart photo backup, album sharing & visual search.',
    ['Semantic search', 'Shared partner albums', 'Magic photo editor', 'Save to ~/Pictures'],
  ],
  [
    'uber', 'com.ubercab', 'Uber', 'Uber Technologies', 'android', 'waydroid', 'Utilities',
    '4.552', '104 MB', 4.6, '11M', 'Gold', 'UB', '#0f172a', '#475569',
    'Book rides, auto, rentals & track live arrival times.',
    ['Live trip map', 'Fare estimates', 'Multi-stop rides', 'Safety share'],
  ],
  [
    'zomato', 'com.application.zomato', 'Zomato', 'Zomato Ltd.', 'android', 'waydroid', 'Utilities',
    '18.5', '76 MB', 4.5, '7.8M', 'Gold', 'ZO', '#991b1b', '#e11d48',
    'Food delivery, restaurant reviews & dining table booking.',
    ['Live order tracker', 'Dining offers', 'Verified menus', 'Quick reorder'],
  ],
  [
    'paytm', 'net.one97.paytm', 'Paytm', 'One97 Communications', 'android', 'waydroid', 'Utilities',
    '10.46', '112 MB', 4.4, '9.1M', 'Gold', 'PY', '#0369a1', '#00baf2',
    'Bills, tickets, recharges & merchant payments.',
    ['Utility bill pay', 'Train & flight tickets', 'Balance history', 'Check Play Integrity'],
    { note: 'Note: Banking/UPI apps that enforce strict hardware Play Integrity attestation may restrict emulator/Waydroid environments.' },
  ],
  [
    'virtualbox', 'virtualbox', 'VirtualBox', 'Oracle', 'linux', 'apt', 'Developer',
    '7.0', '195 MB', 4.7, '82K', 'Native', 'VB', '#1d4ed8', '#38bdf8',
    'Run full Windows, Linux & custom OS VMs on Vesper OS.',
    ['Live snapshots', 'USB 3.0 passthrough', 'Shared folders', 'Boot .iso / .img'],
  ],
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
        ? 'Native Linux execution on Wayland with full hardware GPU acceleration.'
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
      version,
      size,
      rating,
      reviews,
      compat,
      compatNote: flags?.note ?? defaultNote,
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
