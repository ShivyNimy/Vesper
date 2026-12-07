import React, { useEffect, useRef, useState } from 'react';
import {
  createDirectory,
  deleteNode,
  getNode,
  normalizePath,
  setFileContent,
  type FsNode,
} from '../../../data/virtualFs';
import { STORE_CATALOG, type StoreApp } from '../../../data/storeCatalog';
import type { SystemAppId } from '../../VesperLogo';

interface TerminalLine {
  id: number;
  kind: 'cmd' | 'out' | 'err' | 'neofetch' | 'success' | 'info';
  cwd?: string;
  text: string;
}

interface TerminalAppProps {
  username?: string;
  hostname?: string;
  fs: FsNode;
  onUpdateFs: (next: FsNode) => void;
  installedSlugs: string[];
  wineEnabled: boolean;
  waydroidEnabled: boolean;
  onInstallApp: (app: StoreApp) => void;
  onUninstallApp: (app: StoreApp) => void;
  onOpenSystemApp: (id: Exclude<SystemAppId, 'launchpad'>) => void;
  onOpenStoreApp: (slug: string) => void;
}

const NEOFETCH_ART = [
  '        .     *        ',
  '          .:|:.        ',
  '        .:::|:::.      ',
  '   --==<<<<(+)>>>>==-- ',
  '        \':::|:::\'      ',
  '          \':|:\'        ',
  '        *     \'        ',
  '    VESPER TWILIGHT    ',
];

export function TerminalApp({
  username = 'vesper',
  hostname = 'twilight',
  fs,
  onUpdateFs,
  installedSlugs,
  wineEnabled,
  waydroidEnabled,
  onInstallApp,
  onUninstallApp,
  onOpenSystemApp,
  onOpenStoreApp,
}: TerminalAppProps) {
  const safeUser = username.trim() || 'vesper';
  const safeHost = hostname.trim() || 'twilight';
  const [cwd, setCwd] = useState('/home/vesper');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number>(-1);
  const nextId = useRef(10);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: 'info',
      text: 'Vesper OS 1.0 "Twilight" (Linux 6.11.4-vesper-amd64) — zsh 5.9',
    },
    {
      id: 2,
      kind: 'out',
      text: 'Type `help` for commands, `neofetch` for system info, or `vesper-pkg status` for Linux/Windows/Android bridges.',
    },
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const push = (kind: TerminalLine['kind'], text: string, promptCwd?: string) => {
    setLines((prev) => [...prev, { id: nextId.current++, kind, text, cwd: promptCwd }]);
  };

  const displayCwd = (p: string) => (p === '/home/vesper' ? '~' : p.startsWith('/home/vesper/') ? '~' + p.slice(12) : p);

  const runCommand = (raw: string, silentEcho = false) => {
    const trimmed = raw.trim();
    if (!silentEcho) {
      push('cmd', trimmed, displayCwd(cwd));
    }
    if (!trimmed) return;

    if (!silentEcho) {
      setHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
      setHistIdx(-1);
    }

    // Handle simple stdout redirection: echo "hi" > file.txt
    const redirMatch = trimmed.match(/^echo\s+(.+?)\s*>\s*(\S+)$/);
    if (redirMatch) {
      const content = redirMatch[1].replace(/^["']|["']$/g, '') + '\n';
      const target = normalizePath(redirMatch[2], cwd);
      onUpdateFs(setFileContent(fs, target, content));
      push('success', `Wrote ${content.length} bytes to ${target}`);
      return;
    }

    const parts = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map((t) => t.replace(/^["']|["']$/g, '')) ?? [];
    const cmd = (parts[0] ?? '').toLowerCase();
    const args = parts.slice(1);

    if (cmd === 'sudo') {
      if (args.length === 0) {
        push('out', 'usage: sudo <command>');
        return;
      }
      runCommand(args.join(' '), true);
      return;
    }

    switch (cmd) {
      case 'clear':
        setLines([]);
        return;

      case 'help':
        push(
          'out',
          [
            'Available commands in Vesper OS Live Shell:',
            '  Files:     ls [-la], cd <dir>, pwd, cat <file>, mkdir <dir>, touch <file>, rm <path>, echo "txt" > file',
            '  Packages:  vesper-pkg [status|list|search <q>|install <slug>|remove <slug>|update]',
            '             apt, flatpak, winget, wine, waydroid',
            '  System:    neofetch, fastfetch, uname -a, whoami, hostname, date, uptime, free -h, df -h, ps',
            '  Desktop:   open [store|files|settings|notes|calculator|activity|<installed-app>]',
            '  Shell:     history, clear, help',
          ].join('\n')
        );
        return;

      case 'pwd':
        push('out', cwd);
        return;

      case 'whoami':
        push('out', safeUser);
        return;

      case 'hostname':
        push('out', safeHost);
        return;

      case 'date':
        push('out', new Date().toString());
        return;

      case 'uptime':
        push('out', ' 09:42:18 up 1 day, 4:19,  1 user,  load average: 0.24, 0.31, 0.28');
        return;

      case 'uname':
        if (args.includes('-a')) {
          push('out', `Linux ${safeHost} 6.11.4-vesper-amd64 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`);
        } else {
          push('out', 'Linux');
        }
        return;

      case 'free':
        push(
          'out',
          [
            '               total        used        free      shared  buff/cache   available',
            'Mem:            16Gi       3.4Gi       9.8Gi       412Mi       2.8Gi        12Gi',
            'Swap:          8.0Gi          0B       8.0Gi',
          ].join('\n')
        );
        return;

      case 'df':
        push(
          'out',
          [
            'Filesystem      Size  Used Avail Use% Mounted on',
            '/dev/nvme0n1p2  256G   24G  220G  10% /',
            '/dev/nvme0n1p1  512M   34M  478M   7% /boot/efi',
            'waydroid-lxc     32G  2.8G   29G   9% /opt/waydroid',
            'wine-prefix      64G  1.9G   62G   3% /opt/wine',
          ].join('\n')
        );
        return;

      case 'ps':
        push(
          'out',
          [
            '  PID TTY          TIME CMD',
            '    1 ?        00:00:02 systemd',
            '  412 ?        00:00:04 kwin_wayland --blur',
            '  520 ?        00:00:01 pipewire',
            `  718 ?        00:00:02 wineserver (${wineEnabled ? 'active' : 'paused'})`,
            `  761 ?        00:00:03 waydroid-container (${waydroidEnabled ? 'running' : 'stopped'})`,
            '  904 pts/0    00:00:00 zsh',
          ].join('\n')
        );
        return;

      case 'history':
        push(
          'out',
          history
            .slice()
            .reverse()
            .map((h, i) => `  ${String(i + 1).padStart(3)}  ${h}`)
            .join('\n') || '(empty)'
        );
        return;

      case 'echo':
        push('out', args.join(' '));
        return;

      case 'ls': {
        const showAll = args.some((a) => a.startsWith('-') && a.includes('a'));
        const longFmt = args.some((a) => a.startsWith('-') && a.includes('l'));
        const pathArg = args.find((a) => !a.startsWith('-'));
        const targetPath = pathArg ? normalizePath(pathArg, cwd) : cwd;
        const node = getNode(fs, targetPath);
        if (!node) {
          push('err', `ls: cannot access '${pathArg}': No such file or directory`);
          return;
        }
        if (node.type === 'file') {
          push('out', node.name);
          return;
        }
        const entries = Object.values(node.children ?? {})
          .filter((c) => showAll || !c.name.startsWith('.'))
          .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
        if (entries.length === 0) {
          push('out', '(empty directory)');
          return;
        }
        if (longFmt) {
          const rows = entries.map((e) => {
            const perms = e.type === 'dir' ? 'drwxr-xr-x' : e.kind === 'script' ? '-rwxr-xr-x' : '-rw-r--r--';
            const size = e.type === 'dir' ? '4096' : String((e.content ?? '').length || 1024);
            return `${perms}  vesper vesper ${size.padStart(6)}  ${e.modified}  ${e.type === 'dir' ? e.name + '/' : e.name}`;
          });
          push('out', rows.join('\n'));
        } else {
          push('out', entries.map((e) => (e.type === 'dir' ? `${e.name}/` : e.name)).join('   '));
        }
        return;
      }

      case 'cd': {
        const target = normalizePath(args[0] ?? '~', cwd);
        const node = getNode(fs, target);
        if (!node) {
          push('err', `cd: no such file or directory: ${args[0]}`);
          return;
        }
        if (node.type !== 'dir') {
          push('err', `cd: not a directory: ${args[0]}`);
          return;
        }
        setCwd(target);
        return;
      }

      case 'cat': {
        if (!args[0]) {
          push('err', 'cat: missing file operand');
          return;
        }
        const target = normalizePath(args[0], cwd);
        const node = getNode(fs, target);
        if (!node) {
          push('err', `cat: ${args[0]}: No such file or directory`);
          return;
        }
        if (node.type === 'dir') {
          push('err', `cat: ${args[0]}: Is a directory`);
          return;
        }
        push('out', node.content ?? `[Image asset: ${node.imageUrl}]`);
        return;
      }

      case 'mkdir': {
        if (!args[0]) {
          push('err', 'mkdir: missing operand');
          return;
        }
        const target = normalizePath(args[0], cwd);
        onUpdateFs(createDirectory(fs, target));
        push('success', `Created directory ${target}`);
        return;
      }

      case 'touch': {
        if (!args[0]) {
          push('err', 'touch: missing file operand');
          return;
        }
        const target = normalizePath(args[0], cwd);
        if (!getNode(fs, target)) {
          onUpdateFs(setFileContent(fs, target, ''));
        }
        push('success', `Updated ${target}`);
        return;
      }

      case 'rm': {
        const pathArg = args.find((a) => !a.startsWith('-'));
        if (!pathArg) {
          push('err', 'rm: missing operand');
          return;
        }
        const target = normalizePath(pathArg, cwd);
        const next = deleteNode(fs, target);
        if (!next) {
          push('err', `rm: cannot remove '${pathArg}': No such file or protected path`);
          return;
        }
        onUpdateFs(next);
        push('out', `Removed ${target}`);
        return;
      }

      case 'grep': {
        const [pattern, fileArg] = args;
        if (!pattern || !fileArg) {
          push('err', 'usage: grep <pattern> <file>');
          return;
        }
        const node = getNode(fs, normalizePath(fileArg, cwd));
        if (!node || node.type !== 'file') {
          push('err', `grep: ${fileArg}: No such file`);
          return;
        }
        const hits = (node.content ?? '')
          .split('\n')
          .filter((l) => l.toLowerCase().includes(pattern.toLowerCase()));
        push('out', hits.join('\n') || '(no matches)');
        return;
      }

      case 'neofetch':
      case 'fastfetch': {
        push('neofetch', '');
        return;
      }

      case 'open': {
        const t = (args[0] ?? '').toLowerCase();
        const sysMap: Record<string, Exclude<SystemAppId, 'launchpad'>> = {
          store: 'store',
          'vesper-store': 'store',
          finder: 'finder',
          files: 'finder',
          settings: 'settings',
          notes: 'notes',
          calculator: 'calculator',
          calc: 'calculator',
          activity: 'activity',
          terminal: 'terminal',
        };
        if (sysMap[t]) {
          onOpenSystemApp(sysMap[t]);
          push('info', `Launched ${t}...`);
          return;
        }
        const storeHit = STORE_CATALOG.find(
          (a) => a.slug === t || a.name.toLowerCase() === t || a.id.toLowerCase() === t
        );
        if (storeHit && installedSlugs.includes(storeHit.slug)) {
          onOpenStoreApp(storeHit.slug);
          push('info', `Launching ${storeHit.name} via ${storeHit.backend}...`);
          return;
        }
        push('err', `open: app '${args[0] ?? ''}' not found or not installed. Try 'vesper-pkg install ${t || 'blender'}'.`);
        return;
      }

      case 'vesper-store':
        onOpenSystemApp('store');
        push('info', 'Opening Vesper Store GUI...');
        return;

      case 'vesper-pkg':
      case 'pkg': {
        const sub = (args[0] ?? '').toLowerCase();
        if (!sub || sub === '--help' || sub === 'help') {
          push(
            'out',
            [
              'vesper-pkg 1.0.0 — Vesper OS Unified Package Manager',
              '  vesper-pkg status                  Show APT, Flatpak, Wine & Waydroid status',
              '  vesper-pkg list [linux|windows|android]',
              '  vesper-pkg search <query>          Search Linux, MS Store & Play Store apps',
              '  vesper-pkg install <slug>          Install & pin app to Dock + Launchpad',
              '  vesper-pkg remove <slug>           Uninstall app',
              '  vesper-pkg update                  Sync repositories',
            ].join('\n')
          );
          return;
        }
        if (sub === 'status') {
          push(
            'out',
            [
              'Vesper OS Compatibility Layer Status',
              '────────────────────────────────────────────────',
              '  ● APT (Debian 12 bookworm)   ready (/usr/bin/apt-get)',
              '  ● Flatpak (Flathub remote)   ready (2,800+ Linux apps)',
              `  ${wineEnabled ? '●' : '○'} Wine 9.18 + DXVK + Bottles   ${wineEnabled ? 'active (win64/wow64)' : 'paused (enable in Settings)'}`,
              `  ${waydroidEnabled ? '●' : '○'} Waydroid Android 13 LXC      ${waydroidEnabled ? 'running (Wayland multi-window)' : 'stopped (enable in Settings)'}`,
              `  ● Installed Store Apps       ${installedSlugs.length} (${installedSlugs.join(', ') || 'none'})`,
            ].join('\n')
          );
          return;
        }
        if (sub === 'list') {
          const layer = args[1]?.replace('--layer=', '');
          const rows = STORE_CATALOG.filter((a) => !layer || a.layer === layer).map((a) => {
            const mark = installedSlugs.includes(a.slug) ? '[installed]' : '           ';
            return `${a.slug.padEnd(18)} ${a.layer.toUpperCase().padEnd(8)} ${a.backend.padEnd(9)} ${mark} ${a.name}`;
          });
          push('out', rows.join('\n'));
          return;
        }
        if (sub === 'search') {
          const q = args.slice(1).join(' ').toLowerCase();
          if (!q) {
            push('err', 'usage: vesper-pkg search <query>');
            return;
          }
          const hits = STORE_CATALOG.filter(
            (a) =>
              a.name.toLowerCase().includes(q) ||
              a.slug.includes(q) ||
              a.layer.includes(q) ||
              a.category.toLowerCase().includes(q) ||
              a.tagline.toLowerCase().includes(q)
          );
          if (hits.length === 0) {
            push('out', `No packages matching '${q}'.`);
            return;
          }
          push(
            'out',
            hits
              .map((a) => `[${a.layer.toUpperCase()}] ${a.slug} — ${a.name} (${a.size}, ${a.backend})`)
              .join('\n')
          );
          return;
        }
        if (sub === 'install') {
          const target = (args[1] ?? '').toLowerCase();
          if (!target) {
            push('err', 'usage: vesper-pkg install <slug>');
            return;
          }
          const app = STORE_CATALOG.find(
            (a) => a.slug === target || a.id.toLowerCase() === target || a.name.toLowerCase() === target
          );
          if (!app) {
            push('err', `Package '${target}' not found. Run 'vesper-pkg list' to view available slugs.`);
            return;
          }
          if (installedSlugs.includes(app.slug)) {
            push('info', `${app.name} is already installed. Run 'open ${app.slug}' to launch it.`);
            return;
          }
          onInstallApp(app);
          push(
            'success',
            `[vesper-pkg] Installed ${app.name} (${app.id}) via ${app.backend} (${app.size}).\n  Pinned to Vesper OS Dock & Launchpad — run 'open ${app.slug}' to launch!`
          );
          return;
        }
        if (sub === 'remove' || sub === 'uninstall') {
          const target = (args[1] ?? '').toLowerCase();
          const app = STORE_CATALOG.find((a) => a.slug === target || a.id.toLowerCase() === target);
          if (!app || !installedSlugs.includes(app.slug)) {
            push('err', `Package '${target}' is not currently installed.`);
            return;
          }
          onUninstallApp(app);
          push('out', `[vesper-pkg] Removed ${app.name} and cleaned ${app.backend} metadata.`);
          return;
        }
        if (sub === 'update') {
          push(
            'success',
            'Hit:1 https://deb.debian.org/debian bookworm InRelease\nHit:2 https://dl.flathub.org/repo flathub\nSync: Wine 9.18 / WinGet manifest cache OK\nSync: Waydroid Aurora catalog index OK\nAll indexes up to date.'
          );
          return;
        }
        push('err', `vesper-pkg: unknown subcommand '${sub}'`);
        return;
      }

      case 'apt':
      case 'flatpak':
      case 'winget':
      case 'wine':
      case 'waydroid':
        push(
          'info',
          `[${cmd}] Bridged seamlessly through Vesper unified manager. Try: vesper-pkg status  or  vesper-pkg install <slug>`
        );
        return;

      default:
        push('err', `zsh: command not found: ${cmd}. Type 'help' to see available commands.`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const next = Math.min(history.length - 1, histIdx + 1);
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx <= 0) {
        setHistIdx(-1);
        setInput('');
      } else {
        const next = histIdx - 1;
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.split(/\s+/);
      const last = parts[parts.length - 1] ?? '';
      const dir = getNode(fs, cwd);
      if (parts.length > 1 && dir?.type === 'dir' && dir.children) {
        const match = Object.keys(dir.children).find((k) => k.toLowerCase().startsWith(last.toLowerCase()));
        if (match) {
          parts[parts.length - 1] = match;
          setInput(parts.join(' '));
        }
      }
    } else if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex-1 min-h-0 bg-[#0b0e17]/95 text-[#e6edf7] font-mono text-[12.5px] leading-[1.6] p-4 overflow-y-auto mac-scroll cursor-text select-text"
    >
      {lines.map((line) => {
        if (line.kind === 'cmd') {
          return (
            <div key={line.id} className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-emerald-400 font-semibold">{safeUser}</span>
              <span className="text-slate-500">@</span>
              <span className="text-sky-400 font-semibold">{safeHost}</span>
              <span className="text-violet-300">{line.cwd}</span>
              <span className="text-slate-400">%</span>
              <span className="text-white">{line.text}</span>
            </div>
          );
        }
        if (line.kind === 'neofetch') {
          const specs = [
            [`${safeUser}@${safeHost}`, ''],
            ['──────────────────────', ''],
            ['OS', 'Vesper OS 1.0 "Twilight" (Debian 12 base)'],
            ['Kernel', '6.11.4-vesper-amd64'],
            ['DE / WM', 'Vesper Shell · KWin Wayland (Blur)'],
            ['Theme', 'Vesper Smoked Obsidian Glass'],
            ['Packages', `${installedSlugs.length} installed · ${STORE_CATALOG.length} Store catalog`],
            ['Windows', wineEnabled ? 'Wine 9.18 + DXVK + Proton 9 (Active)' : 'Paused'],
            ['Android', waydroidEnabled ? 'Waydroid Android 13 LXC (Active)' : 'Stopped'],
            ['Shell', 'zsh 5.9 + vesper-pkg 1.0.0'],
          ];
          return (
            <div key={line.id} className="my-2 flex flex-col sm:flex-row gap-4 text-[12px]">
              <pre className="text-sky-400 font-bold leading-5 select-none">{NEOFETCH_ART.join('\n')}</pre>
              <div className="space-y-0.5 leading-5">
                {specs.map(([k, v], idx) => (
                  <div key={idx}>
                    {v ? (
                      <>
                        <span className="text-violet-300 font-semibold">{k}:</span>{' '}
                        <span className="text-slate-200">{v}</span>
                      </>
                    ) : (
                      <span className="text-sky-300 font-bold">{k}</span>
                    )}
                  </div>
                ))}
                <div className="flex gap-1.5 pt-1.5">
                  {['#ff5f57', '#febc2e', '#28c840', '#38bdf8', '#818cf8', '#c084fc', '#fb7185', '#f8fafc'].map(
                    (c) => (
                      <span key={c} style={{ backgroundColor: c }} className="w-3.5 h-3.5 rounded-sm inline-block" />
                    )
                  )}
                </div>
              </div>
            </div>
          );
        }
        return (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-words mb-1 ${
              line.kind === 'err'
                ? 'text-rose-400'
                : line.kind === 'success'
                ? 'text-emerald-300'
                : line.kind === 'info'
                ? 'text-sky-300'
                : 'text-slate-300'
            }`}
          >
            {line.text}
          </pre>
        );
      })}

      {/* Active input line */}
      <div className="flex items-center gap-1.5 mt-1">
        <span className="text-emerald-400 font-semibold shrink-0">{safeUser}</span>
        <span className="text-slate-500 shrink-0">@</span>
        <span className="text-sky-400 font-semibold shrink-0">{safeHost}</span>
        <span className="text-violet-300 shrink-0">{displayCwd(cwd)}</span>
        <span className="text-slate-400 shrink-0">%</span>
        <input
          ref={inputRef}
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
          aria-label="Terminal command input"
          className="flex-1 min-w-0 bg-transparent text-white outline-none caret-sky-400"
        />
      </div>
      <div ref={bottomRef} />
    </div>
  );
}
