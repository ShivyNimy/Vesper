import type { SystemAppId } from '../VesperLogo';

export type WindowAppKind =
  | { type: 'system'; appId: Exclude<SystemAppId, 'launchpad'> }
  | { type: 'store-app'; slug: string };

export interface OSWindow {
  id: string;
  title: string;
  kind: WindowAppKind;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
  minimized: boolean;
  minimizing?: boolean;
  closing?: boolean;
  maximized: boolean;
  animatingBounds?: boolean;
  prevBounds?: { x: number; y: number; width: number; height: number };
  payload?: Record<string, string>;
}

export type WidgetId =
  | 'clock'
  | 'weather'
  | 'calendar'
  | 'system'
  | 'notes'
  | 'music'
  | 'quicklaunch';

export interface WidgetPosition {
  x: number;
  y: number;
}

export interface DesktopWidgetConfig {
  clock: boolean;
  weather: boolean;
  calendar: boolean;
  system: boolean;
  notes: boolean;
  music: boolean;
  quicklaunch: boolean;
  weatherCity: string;
  stickyNote: string;
  positions?: Partial<Record<WidgetId, WidgetPosition>>;
}

export type ShortcutAction =
  | 'spotlight'
  | 'settings'
  | 'store'
  | 'terminal'
  | 'finder'
  | 'launchpad'
  | 'controlCenter'
  | 'lockScreen'
  | 'toggleTheme'
  | 'snapLeft'
  | 'snapRight'
  | 'snapMax'
  | 'closeWindow';

export type KeyboardShortcuts = Record<ShortcutAction, string>;

export const DEFAULT_SHORTCUTS: KeyboardShortcuts = {
  spotlight: 'Ctrl+K',
  settings: 'Ctrl+,',
  store: 'Alt+S',
  terminal: 'Alt+T',
  finder: 'Alt+F',
  launchpad: 'Alt+A',
  controlCenter: 'Alt+P',
  lockScreen: 'Alt+L',
  toggleTheme: 'Alt+D',
  snapLeft: 'Alt+ArrowLeft',
  snapRight: 'Alt+ArrowRight',
  snapMax: 'Alt+ArrowUp',
  closeWindow: 'Alt+W',
};

export const SHORTCUT_LABELS: Record<ShortcutAction, { label: string; group: string }> = {
  spotlight: { label: 'Quick Search', group: 'System' },
  launchpad: { label: 'App Drawer', group: 'System' },
  controlCenter: { label: 'Quick Panel', group: 'System' },
  lockScreen: { label: 'Lock Screen', group: 'System' },
  toggleTheme: { label: 'Toggle Dark / Light Glass', group: 'System' },
  store: { label: 'Open Vesper Store', group: 'Apps' },
  finder: { label: 'Open Files', group: 'Apps' },
  terminal: { label: 'Open Terminal', group: 'Apps' },
  settings: { label: 'Open Settings', group: 'Apps' },
  snapLeft: { label: 'Snap Active Window Left', group: 'Windows' },
  snapRight: { label: 'Snap Active Window Right', group: 'Windows' },
  snapMax: { label: 'Maximize / Restore Window', group: 'Windows' },
  closeWindow: { label: 'Close Active Window', group: 'Windows' },
};

export const DEFAULT_WIDGETS: DesktopWidgetConfig = {
  clock: true,
  weather: false,
  calendar: false,
  system: false,
  notes: false,
  music: false,
  quicklaunch: false,
  weatherCity: 'Agra, IN',
  stickyNote: 'Vesper OS 1.0 Twilight\n• Drag windows to screen edges to snap\n• Press Ctrl+K for Quick Search\n• Drag any widget to move it freely',
  positions: {},
};

export const DEFAULT_PINNED_SYSTEM: SystemAppId[] = [
  'launchpad',
  'store',
  'finder',
  'terminal',
  'notes',
  'calculator',
  'activity',
  'settings',
];

export interface DesktopSettings {
  username: string;
  displayName: string;
  hostname: string;
  theme: 'dark' | 'light';
  wallpaperId: string;
  customWallpaperUrl?: string | null;
  accentHex: string;
  glassBlur: 'low' | 'medium' | 'ultra';
  reduceMotion: boolean;
  uiScale: number;
  clock24h: boolean;
  dockSize: number;
  dockMagnification: boolean;
  dockAutoHide: boolean;
  pinnedSystemApps: SystemAppId[];
  pinnedStoreSlugs: string[];
  showDesktopIcons: boolean;
  desktopItems: string[]; // 'sys:<id>' or 'app:<slug>'
  widgets: DesktopWidgetConfig;
  lockEnabled: boolean;
  lockPasswordHash: string;
  lockGreeting: string;
  autoLockMinutes: 0 | 1 | 5 | 15;
  shortcuts: KeyboardShortcuts;
  brightness: number;
  volume: number;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  wineBridgeEnabled: boolean;
  waydroidEnabled: boolean;
}

export interface IslandNotice {
  id: string;
  title: string;
  detail?: string;
  accent?: string;
}

/** Normalize a KeyboardEvent into a portable combo string like "Ctrl+Shift+K" or "Alt+ArrowLeft" */
export function eventToShortcut(e: KeyboardEvent): string | null {
  const key = e.key;
  if (['Control', 'Shift', 'Alt', 'Meta', 'OS'].includes(key)) return null;
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey && key.length === 1 ? !/[A-Z!@#$%^&*()_+{}|:"<>?]/.test(key) || e.shiftKey : e.shiftKey) {
    if (key.length > 1 || e.ctrlKey || e.altKey || e.metaKey) parts.push('Shift');
  }
  const cleanKey = key === ' ' ? 'Space' : key.length === 1 ? key.toUpperCase() : key;
  parts.push(cleanKey);
  if (parts.length < 2 && !/^F\d{1,2}$/.test(cleanKey)) return null;
  return parts.join('+');
}

/** Deterministic salted hash for local browser lock-screen PIN/password */
export function hashLockSecret(secret: string): string {
  const salted = `vesper::twilight::v1::${secret}`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}
