import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Layers,
  Smartphone,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { StoreApp } from '../../../data/storeCatalog';
import type { FsNode } from '../../../data/virtualFs';
import type { SystemAppId } from '../../VesperLogo';
import { OFFICIAL_WEB_URLS } from './workspaces/officialUrls';
import {
  ApiClientWorkspace,
  BrowserWorkspace,
  CodeIdeWorkspace,
  DockerWorkspace,
  VirtualBoxWorkspace,
  WinScpWorkspace,
} from './workspaces/BrowserAndDev';
import {
  Blender3dWorkspace,
  ObsRecorderWorkspace,
  ProPhotoStudioWorkspace,
  VideoEditorWorkspace,
} from './workspaces/CreativeWorkspaces';
import {
  AudacityWorkspace,
  CinemaPlayerWorkspace,
  FlStudioWorkspace,
  HandBrakeWorkspace,
  MusicPlayerWorkspace,
  PhotosGalleryWorkspace,
  YouTubeWorkspace,
} from './workspaces/MediaWorkspaces';
import {
  CloudDriveWorkspace,
  DuolingoWorkspace,
  KnowledgeBaseWorkspace,
  MailWorkspace,
  PdfReaderWorkspace,
  SlidesWorkspace,
  SpreadsheetWorkspace,
  WordProcessorWorkspace,
} from './workspaces/ProductivityWorkspaces';
import {
  AiAssistantWorkspace,
  MessengerWorkspace,
  ShazamWorkspace,
  SnapCameraWorkspace,
  SocialFeedWorkspace,
  VideoCallWorkspace,
} from './workspaces/SocialAndAiWorkspaces';
import { GamingWorkspace } from './workspaces/GamingWorkspaces';
import {
  ArchiverWorkspace,
  BitwardenWorkspace,
  DownloadManagerWorkspace,
  EverythingSearchWorkspace,
  LayerManagerWorkspace,
  MapsWorkspace,
  PaytmWorkspace,
  PowerToysWorkspace,
  RufusWorkspace,
  ShareXWorkspace,
  UberWorkspace,
  ZomatoWorkspace,
} from './workspaces/UtilityWorkspaces';

interface InstalledAppRunnerProps {
  app: StoreApp;
  isDark: boolean;
  wineEnabled: boolean;
  waydroidEnabled: boolean;
  fs: FsNode;
  installedSlugs: string[];
  onUpdateFs: (next: FsNode) => void;
  onInstallApp: (app: StoreApp) => void;
  onOpenStoreApp: (slug: string) => void;
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>, payload?: Record<string, string>) => void;
  onEnableLayer: (layer: 'windows' | 'android') => void;
  onUninstall: (app: StoreApp) => void;
}

export function InstalledAppRunner({
  app,
  isDark,
  wineEnabled,
  waydroidEnabled,
  fs,
  installedSlugs,
  onUpdateFs,
  onInstallApp,
  onOpenStoreApp,
  onOpenSystemApp,
  onEnableLayer,
  onUninstall,
}: InstalledAppRunnerProps) {
  // Compatibility bridge pause gates
  if (app.layer === 'windows' && app.backend !== 'flatpak' && !wineEnabled) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
        <Layers className="w-10 h-10 text-indigo-400" />
        <div>
          <h3 className="text-base font-semibold">Wine 9 Bridge is Paused</h3>
          <p className="text-xs opacity-60 mt-1 max-w-sm">
            Enable the Windows compatibility layer to launch {app.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEnableLayer('windows')}
          className="px-5 py-2 rounded-full bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
        >
          Enable Wine 9
        </button>
      </div>
    );
  }

  if (app.layer === 'android' && !waydroidEnabled) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
        <Smartphone className="w-10 h-10 text-emerald-400" />
        <div>
          <h3 className="text-base font-semibold">Waydroid Container is Stopped</h3>
          <p className="text-xs opacity-60 mt-1 max-w-sm">
            Start Waydroid to launch Play Store app {app.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEnableLayer('android')}
          className="px-5 py-2 rounded-full bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          Start Waydroid
        </button>
      </div>
    );
  }

  const officialUrl = OFFICIAL_WEB_URLS[app.slug];

  const runtimeBar = (
    <div
      className={`h-8 shrink-0 px-3 border-b flex items-center justify-between gap-2 text-[10.5px] ${
        isDark ? 'bg-black/30 border-white/[0.08] text-white' : 'bg-slate-100/90 border-slate-200 text-slate-800'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {app.layer === 'linux' ? (
          <Terminal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        ) : app.layer === 'windows' ? (
          <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        )}
        <span className="font-medium truncate">{app.sourceLabel}</span>
        <span className="hidden md:inline-flex items-center gap-1 text-[9.5px] font-semibold text-emerald-400 ml-1">
          <CheckCircle2 className="w-3 h-3" /> {app.compat}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {officialUrl && (
          <a
            href={officialUrl}
            target="_blank"
            rel="noreferrer"
            title={`Open official ${app.name} web app in a new tab`}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-current/10 hover:bg-current/20 text-[10px] font-semibold transition"
          >
            Open Web <ExternalLink className="w-2.5 h-2.5" />
          </a>
        )}
        <button
          type="button"
          onClick={() => onUninstall(app)}
          title={`Uninstall ${app.name}`}
          className="opacity-45 hover:opacity-100 hover:text-rose-400 transition cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );

  const common = { app, isDark, runtimeBar };
  const s = app.slug;

  // ── Browsers (4) ──
  if (app.category === 'Browsers') return <BrowserWorkspace {...common} />;

  // ── Developer (8) ──
  if (s === 'postman') return <ApiClientWorkspace {...common} />;
  if (s === 'docker') return <DockerWorkspace {...common} />;
  if (s === 'winscp') return <WinScpWorkspace {...common} fs={fs} onUpdateFs={onUpdateFs} />;
  if (s === 'virtualbox') return <VirtualBoxWorkspace {...common} />;
  if (app.category === 'Developer') return <CodeIdeWorkspace {...common} />;

  // ── Creative (16) ──
  if (s === 'blender') return <Blender3dWorkspace {...common} />;
  if (s === 'obs') return <ObsRecorderWorkspace {...common} />;
  if (['davinci', 'premiere', 'aftereffects', 'kdenlive', 'capcut'].includes(s)) {
    return <VideoEditorWorkspace {...common} />;
  }
  if (app.category === 'Creative') return <ProPhotoStudioWorkspace {...common} />;

  // ── Media (14) ──
  if (s === 'youtube') return <YouTubeWorkspace {...common} />;
  if (s === 'fl-studio') return <FlStudioWorkspace {...common} />;
  if (s === 'audacity') return <AudacityWorkspace {...common} />;
  if (s === 'handbrake') return <HandBrakeWorkspace {...common} />;
  if (s === 'google-photos') return <PhotosGalleryWorkspace {...common} />;
  if (['spotify', 'apple-music', 'yt-music', 'amazon-music', 'foobar2000'].includes(s)) {
    return <MusicPlayerWorkspace {...common} />;
  }
  if (['vlc', 'netflix', 'prime-video', 'hotstar'].includes(s)) {
    return <CinemaPlayerWorkspace {...common} />;
  }

  // ── Productivity (14) ──
  if (['ms-word', 'libreoffice', 'google-docs', 'ms-onenote'].includes(s)) {
    return <WordProcessorWorkspace {...common} />;
  }
  if (s === 'notion' || s === 'obsidian') return <KnowledgeBaseWorkspace {...common} />;
  if (s === 'ms-excel' || s === 'power-bi') return <SpreadsheetWorkspace {...common} />;
  if (s === 'ms-powerpoint') return <SlidesWorkspace {...common} />;
  if (s === 'ms-outlook' || s === 'thunderbird') return <MailWorkspace {...common} />;
  if (s === 'acrobat-reader') return <PdfReaderWorkspace {...common} />;
  if (s === 'google-drive') return <CloudDriveWorkspace {...common} />;
  if (s === 'duolingo') return <DuolingoWorkspace {...common} />;

  // ── Social & AI (16) ──
  if (['discord', 'slack', 'whatsapp', 'whatsapp-win', 'telegram'].includes(s)) {
    return <MessengerWorkspace {...common} />;
  }
  if (s === 'zoom' || s === 'ms-teams') return <VideoCallWorkspace {...common} />;
  if (s === 'snapchat') return <SnapCameraWorkspace {...common} />;
  if (['instagram', 'tiktok', 'x-twitter', 'reddit', 'pinterest'].includes(s)) {
    return <SocialFeedWorkspace {...common} />;
  }
  if (s === 'chatgpt' || s === 'gemini') return <AiAssistantWorkspace {...common} />;
  if (s === 'shazam') return <ShazamWorkspace {...common} />;

  // ── Gaming (13) ──
  if (app.category === 'Gaming') return <GamingWorkspace {...common} />;

  // ── Utilities (17) ──
  if (s === 'google-maps') return <MapsWorkspace {...common} />;
  if (s === 'uber') return <UberWorkspace {...common} />;
  if (s === 'zomato') return <ZomatoWorkspace {...common} />;
  if (s === 'paytm') return <PaytmWorkspace {...common} />;
  if (s === 'bitwarden') return <BitwardenWorkspace {...common} />;
  if (s === 'powertoys') return <PowerToysWorkspace {...common} />;
  if (s === '7zip-winrar') return <ArchiverWorkspace {...common} />;
  if (s === 'rufus') return <RufusWorkspace {...common} />;
  if (s === 'qbittorrent' || s === 'fdm') return <DownloadManagerWorkspace {...common} />;
  if (s === 'sharex') return <ShareXWorkspace {...common} />;
  if (s === 'everything-search') {
    return (
      <EverythingSearchWorkspace
        {...common}
        fs={fs}
        installedSlugs={installedSlugs}
        onInstallApp={onInstallApp}
        onOpenStoreApp={onOpenStoreApp}
        onOpenSystemApp={onOpenSystemApp}
      />
    );
  }
  // aurora-store, f-droid, google-play-store, bottles, flatseal
  return (
    <LayerManagerWorkspace
      {...common}
      installedSlugs={installedSlugs}
      onInstallApp={onInstallApp}
      onOpenStoreApp={onOpenStoreApp}
    />
  );
}
