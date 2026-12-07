import React from 'react';
import { Bluetooth, Layers, Smartphone, Sun, Volume2, Wifi } from 'lucide-react';
import type { DesktopSettings } from './types';
import { WALLPAPERS } from '../../data/wallpapers';

interface ControlCenterProps {
  open: boolean;
  settings: DesktopSettings;
  onUpdate: (patch: Partial<DesktopSettings>) => void;
  onClose: () => void;
}

export function ControlCenter({ open, settings, onUpdate, onClose }: ControlCenterProps) {
  if (!open) return null;
  const isDark = settings.theme === 'dark';

  const tile = isDark
    ? 'bg-white/[0.06] border border-white/[0.09]'
    : 'bg-white/75 border border-slate-900/[0.07]';

  const toggles = [
    {
      label: 'Wi-Fi',
      sub: settings.wifiEnabled ? 'Connected' : 'Off',
      active: settings.wifiEnabled,
      icon: Wifi,
      color: settings.accentHex,
      onClick: () => onUpdate({ wifiEnabled: !settings.wifiEnabled }),
    },
    {
      label: 'Bluetooth',
      sub: settings.bluetoothEnabled ? 'On' : 'Off',
      active: settings.bluetoothEnabled,
      icon: Bluetooth,
      color: settings.accentHex,
      onClick: () => onUpdate({ bluetoothEnabled: !settings.bluetoothEnabled }),
    },
    {
      label: 'Wine 9',
      sub: settings.wineBridgeEnabled ? 'Windows ready' : 'Paused',
      active: settings.wineBridgeEnabled,
      icon: Layers,
      color: '#818cf8',
      onClick: () => onUpdate({ wineBridgeEnabled: !settings.wineBridgeEnabled }),
    },
    {
      label: 'Waydroid',
      sub: settings.waydroidEnabled ? 'Android ready' : 'Stopped',
      active: settings.waydroidEnabled,
      icon: Smartphone,
      color: '#34d399',
      onClick: () => onUpdate({ waydroidEnabled: !settings.waydroidEnabled }),
    },
  ];

  return (
    <>
      <div className="fixed inset-0 z-[910]" onClick={onClose} />
      <div
        className={`fixed top-[54px] right-3 sm:right-4 w-[310px] rounded-[24px] p-3.5 z-[920] space-y-3 anim-panel-in select-none ${
          isDark ? 'vesper-glass-dark text-white' : 'vesper-glass-light text-slate-900'
        }`}
      >
        {/* 2x2 Quick Toggle Grid */}
        <div className="grid grid-cols-2 gap-2">
          {toggles.map(({ label, sub, active, icon: Icon, color, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={`rounded-2xl p-3 flex items-center gap-2.5 text-left transition-all duration-200 active:scale-[0.97] cursor-pointer ${tile}`}
            >
              <span
                style={{ backgroundColor: active ? color : undefined }}
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300 ${
                  active ? 'text-white shadow-sm' : isDark ? 'bg-white/10 text-white/45' : 'bg-slate-200 text-slate-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-[12px] font-semibold truncate">{label}</div>
                <div className="text-[10px] opacity-55 truncate">{sub}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Display Brightness */}
        <div className={`rounded-2xl p-3 space-y-2 ${tile}`}>
          <div className="flex items-center justify-between text-[11px] font-medium opacity-75">
            <span className="flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" /> Brightness
            </span>
            <span className="tabular-nums">{settings.brightness}%</span>
          </div>
          <input
            type="range"
            min={55}
            max={100}
            value={settings.brightness}
            onChange={(e) => onUpdate({ brightness: Number(e.target.value) })}
            className={`w-full vesper-slider ${!isDark ? 'vesper-slider-light' : ''}`}
          />
        </div>

        {/* Volume */}
        <div className={`rounded-2xl p-3 space-y-2 ${tile}`}>
          <div className="flex items-center justify-between text-[11px] font-medium opacity-75">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" /> Sound
            </span>
            <span className="tabular-nums">{settings.volume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={settings.volume}
            onChange={(e) => onUpdate({ volume: Number(e.target.value) })}
            className={`w-full vesper-slider ${!isDark ? 'vesper-slider-light' : ''}`}
          />
        </div>

        {/* 4-Wallpaper Crossfade Strip */}
        <div className={`rounded-2xl p-3 space-y-2 ${tile}`}>
          <div className="text-[11px] font-medium opacity-75">Wallpaper</div>
          <div className="grid grid-cols-4 gap-1.5">
            {WALLPAPERS.map((wp) => {
              const selected = wp.id === settings.wallpaperId;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onUpdate({ wallpaperId: wp.id, theme: wp.suggestedTheme })}
                  title={wp.name}
                  className={`relative aspect-[16/11] rounded-lg overflow-hidden transition-all duration-300 cursor-pointer ${
                    selected
                      ? isDark
                        ? 'ring-2 ring-white scale-[1.04]'
                        : 'ring-2 ring-slate-900 scale-[1.04]'
                      : 'opacity-65 hover:opacity-100 hover:scale-[1.02]'
                  }`}
                >
                  <img src={wp.url} alt={wp.name} className="w-full h-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
