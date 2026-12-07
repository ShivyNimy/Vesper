export interface WallpaperOption {
  id: string;
  name: string;
  url: string;
  suggestedTheme: 'dark' | 'light';
}

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'obsidian-bloom',
    name: 'Eclipse',
    url: '/wallpapers/obsidian-bloom.jpg',
    suggestedTheme: 'dark',
  },
  {
    id: 'twilight-waves',
    name: 'Twilight',
    url: '/wallpapers/twilight-waves.jpg',
    suggestedTheme: 'dark',
  },
  {
    id: 'alpine-dusk',
    name: 'Alpine',
    url: '/wallpapers/alpine-dusk.jpg',
    suggestedTheme: 'dark',
  },
  {
    id: 'aurora-glass',
    name: 'Aurora',
    url: '/wallpapers/aurora-glass.jpg',
    suggestedTheme: 'light',
  },
];

export const ACCENT_COLORS = [
  { id: 'iris', name: 'Vesper Iris', hex: '#7c8cff' },
  { id: 'sky', name: 'Mist Sky', hex: '#38bdf8' },
  { id: 'violet', name: 'Dusk Violet', hex: '#a78bfa' },
  { id: 'amber', name: 'Horizon Gold', hex: '#f5b06e' },
  { id: 'mint', name: 'Aurora Mint', hex: '#34d399' },
  { id: 'coral', name: 'Soft Coral', hex: '#fb7185' },
] as const;
