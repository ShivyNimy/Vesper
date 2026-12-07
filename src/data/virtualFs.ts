export interface FsNode {
  type: 'dir' | 'file';
  name: string;
  content?: string;
  size?: string;
  modified: string;
  children?: Record<string, FsNode>;
  kind?: 'folder' | 'text' | 'script' | 'config' | 'image' | 'binary' | 'markdown';
  imageUrl?: string;
}

export function createInitialFs(): FsNode {
  return {
    type: 'dir',
    name: '/',
    modified: '2026-12-07 09:00',
    children: {
      home: {
        type: 'dir',
        name: 'home',
        modified: '2026-12-07 09:00',
        children: {
          vesper: {
            type: 'dir',
            name: 'vesper',
            modified: '2026-12-07 09:15',
            children: {
              Desktop: {
                type: 'dir',
                name: 'Desktop',
                modified: '2026-12-07 09:15',
                children: {
                  'Welcome to Vesper.md': {
                    type: 'file',
                    name: 'Welcome to Vesper.md',
                    kind: 'markdown',
                    modified: '2026-12-07 09:00',
                    content: `# Welcome to Vesper OS 1.0 "Twilight"

Vesper OS blends Debian Linux reliability, macOS-inspired visual polish,
and seamless app compatibility across three ecosystems:

  • Linux Native Apps   — APT (.deb) & Flatpak (Flathub)
  • Windows Apps        — Wine 9, DXVK, Bottles & Steam Proton
  • Android Apps        — Waydroid Wayland container + Aurora Store

Quick shortcuts inside this Live Desktop:
  • Ctrl+K / Cmd+K      — Open Spotlight Search
  • Click Vesper Store  — Install Linux, Windows & Android apps onto your Dock
  • Open Terminal       — Try \`neofetch\`, \`vesper-pkg status\`, \`vesper-pkg search spotify\`
  • Control Center      — Top-right toggle icon for Dark/Light glass, Wi-Fi & brightness
  • Build a Real ISO    — Check /home/vesper/Projects/os-builder or the Download tab!
`,
                  },
                  'Build-Real-ISO.sh': {
                    type: 'file',
                    name: 'Build-Real-ISO.sh',
                    kind: 'script',
                    modified: '2026-12-07 09:10',
                    content: `#!/usr/bin/env bash
# Run this on any Linux host or Docker Desktop (with the downloaded Builder Kit)
# to compile a real UEFI + BIOS bootable vesper-os-1.0-twilight-amd64.iso:

docker build -t vesper-iso-builder ./os-builder
docker run --rm --privileged \\
  -v "$PWD:/workspace" \\
  -w /workspace/os-builder \\
  vesper-iso-builder amd64

# Test immediately in QEMU:
qemu-system-x86_64 -enable-kvm -m 4096 -smp 4 \\
  -cdrom ./os-builder/out/vesper-os-1.0-twilight-amd64.iso
`,
                  },
                },
              },
              Documents: {
                type: 'dir',
                name: 'Documents',
                modified: '2026-12-07 09:12',
                children: {
                  'Architecture Notes.md': {
                    type: 'file',
                    name: 'Architecture Notes.md',
                    kind: 'markdown',
                    modified: '2026-12-06 18:40',
                    content: `# Vesper OS Runtime Architecture

Layer 4 │ Vesper Twilight Shell (Wayland Compositor, Global Menu, Glass Dock)
Layer 3 │ Vesper Store (GTK4/Libadwaita) + vesper-pkg Unified CLI
Layer 2 │ [Flatpak/APT]   [Wine 9 + Bottles + Proton]   [Waydroid LXC Android]
Layer 1 │ Linux 6.11-vesper Kernel (binder_linux, Vulkan, PipeWire, zram)
Layer 0 │ x86_64 & ARM64 UEFI / BIOS Hardware
`,
                  },
                  'Compatibility FAQ.txt': {
                    type: 'file',
                    name: 'Compatibility FAQ.txt',
                    kind: 'text',
                    modified: '2026-12-05 14:22',
                    content: `Q: How does Vesper run Microsoft Store / Windows apps?
A: Vesper routes .exe and .msi installers through Wine 9 + DXVK inside isolated
   Bottles prefixes, and Windows PC games through Valve Proton (DirectX → Vulkan).

Q: How does Vesper run Play Store / Android apps?
A: Vesper uses Waydroid — a full Android runtime running inside a native Linux
   container sharing your Wayland display and GPU with zero VM overhead.
   Users browse Play catalog APKs via Aurora Store, F-Droid, or user-initialized GAPPS.

Q: Why aren't proprietary Microsoft/Google binaries bundled in the ISO?
A: To remain 100% legal and open-source redistributable. Vesper ships the complete
   legal open-source runtime bridges out of the box.
`,
                  },
                  'Shopping & Ideas.txt': {
                    type: 'file',
                    name: 'Shopping & Ideas.txt',
                    kind: 'text',
                    modified: '2026-12-07 08:30',
                    content: `- Flash Vesper OS 1.0 to 16 GB USB-C drive with BalenaEtcher
- Install VS Code, Blender, Spotify from Vesper Store
- Enable Waydroid for WhatsApp & Instagram floating window
- Customize dock magnification & Alpine Dusk wallpaper
`,
                  },
                },
              },
              Downloads: {
                type: 'dir',
                name: 'Downloads',
                modified: '2026-12-07 09:05',
                children: {
                  'vesper-os-1.0-builder-kit.tar.gz': {
                    type: 'file',
                    name: 'vesper-os-1.0-builder-kit.tar.gz',
                    kind: 'binary',
                    size: '278 KB',
                    modified: '2026-12-07 09:05',
                    content: '[Binary gzip archive — download the real file from the Vesper Website Download Center!]',
                  },
                  'install-vesper-desktop.sh': {
                    type: 'file',
                    name: 'install-vesper-desktop.sh',
                    kind: 'script',
                    modified: '2026-12-07 09:05',
                    content: `#!/usr/bin/env bash
# One-command installer transforming Debian 12+ / Ubuntu 22.04-24.04+ into Vesper OS
sudo bash ./install-vesper-desktop.sh
`,
                  },
                },
              },
              Pictures: {
                type: 'dir',
                name: 'Pictures',
                modified: '2026-12-07 09:00',
                children: {
                  'obsidian-bloom.jpg': {
                    type: 'file',
                    name: 'obsidian-bloom.jpg',
                    kind: 'image',
                    size: '84 KB',
                    modified: '2026-12-07 09:00',
                    imageUrl: '/wallpapers/obsidian-bloom.jpg',
                  },
                  'twilight-waves.jpg': {
                    type: 'file',
                    name: 'twilight-waves.jpg',
                    kind: 'image',
                    size: '94 KB',
                    modified: '2026-12-07 09:00',
                    imageUrl: '/wallpapers/twilight-waves.jpg',
                  },
                  'alpine-dusk.jpg': {
                    type: 'file',
                    name: 'alpine-dusk.jpg',
                    kind: 'image',
                    size: '112 KB',
                    modified: '2026-12-07 09:00',
                    imageUrl: '/wallpapers/alpine-dusk.jpg',
                  },
                  'aurora-glass.jpg': {
                    type: 'file',
                    name: 'aurora-glass.jpg',
                    kind: 'image',
                    size: '68 KB',
                    modified: '2026-12-07 09:00',
                    imageUrl: '/wallpapers/aurora-glass.jpg',
                  },
                },
              },
              Projects: {
                type: 'dir',
                name: 'Projects',
                modified: '2026-12-07 09:10',
                children: {
                  'hello.py': {
                    type: 'file',
                    name: 'hello.py',
                    kind: 'script',
                    modified: '2026-12-07 09:10',
                    content: `#!/usr/bin/env python3
import platform

print("Hello from Vesper OS 1.0 Twilight!")
print("Kernel:", platform.system(), "6.11.4-vesper-amd64")
print("Stores unified: Linux (Flathub/APT) + Windows (Wine) + Android (Waydroid)")
`,
                  },
                  'os-builder-readme.md': {
                    type: 'file',
                    name: 'os-builder-readme.md',
                    kind: 'markdown',
                    modified: '2026-12-07 09:10',
                    content: `# os-builder/

Real Debian 12 (bookworm) live-build project included in this repository:
  • os-builder/build-iso.sh               — Produces real bootable .iso (UEFI + BIOS)
  • os-builder/Dockerfile                 — Containerized build on Windows/macOS/Linux
  • os-builder/vesper-store/vesper-store.py — Native GTK4/Libadwaita Linux Store GUI
  • os-builder/cli/vesper-pkg             — Unified CLI routing apt/flatpak/wine/waydroid
  • .github/workflows/build-iso.yml       — Automated CI ISO builder & Release publisher
`,
                  },
                },
              },
              '.zshrc': {
                type: 'file',
                name: '.zshrc',
                kind: 'config',
                modified: '2026-12-07 09:00',
                content: `# Vesper OS default zsh configuration
export VESPER_VERSION="1.0 Twilight"
export PATH="/usr/local/bin:/usr/bin:/bin"
alias ll="ls -la"
alias store="vesper-store"
alias pkg="vesper-pkg"
PROMPT="%F{cyan}vesper%f@%F{blue}twilight%f %~ %# "
`,
              },
            },
          },
        },
      },
      etc: {
        type: 'dir',
        name: 'etc',
        modified: '2026-12-07 09:00',
        children: {
          'os-release': {
            type: 'file',
            name: 'os-release',
            kind: 'config',
            modified: '2026-12-07 09:00',
            content: `NAME="Vesper OS"
VERSION="1.0 (Twilight)"
ID=vesper
ID_LIKE=debian
PRETTY_NAME="Vesper OS 1.0 Twilight"
VERSION_ID="1.0"
VERSION_CODENAME=twilight
HOME_URL="https://github.com/ShivyNimy/Vesper"
ANSI_COLOR="38;2;99;143;255"
`,
          },
          hostname: {
            type: 'file',
            name: 'hostname',
            kind: 'config',
            modified: '2026-12-07 09:00',
            content: 'vesper-twilight\n',
          },
          'vesper.conf': {
            type: 'file',
            name: 'vesper.conf',
            kind: 'config',
            modified: '2026-12-07 09:00',
            content: `[desktop]
compositor = kwin-wayland
theme = vesper-twilight-glass
button_layout = close,minimize,maximize:
dock_position = bottom
dock_magnification = true

[compatibility]
flatpak_remote = flathub
wine_runner = wine-9.18-staging-dxvk
proton_version = Proton-9.0-4
waydroid_enabled = true
android_image = lineage-20-vanilla
arm_translation = libndk
`,
          },
        },
      },
      opt: {
        type: 'dir',
        name: 'opt',
        modified: '2026-12-07 09:00',
        children: {
          wine: {
            type: 'dir',
            name: 'wine',
            modified: '2026-12-07 09:00',
            children: {
              'prefix.info': {
                type: 'file',
                name: 'prefix.info',
                kind: 'config',
                modified: '2026-12-07 09:00',
                content: 'Runner: wine-9.18-staging\nDXVK: 2.5.1\nVKD3D-Proton: 2.13\nArch: win64 (wow64)\nStatus: Active\n',
              },
            },
          },
          waydroid: {
            type: 'dir',
            name: 'waydroid',
            modified: '2026-12-07 09:00',
            children: {
              'waydroid.cfg': {
                type: 'file',
                name: 'waydroid.cfg',
                kind: 'config',
                modified: '2026-12-07 09:00',
                content: '[waydroid]\narch = x86_64\nandroid_version = 13 (API 33)\nmulti_windows = true\narm_bridge = libndk\nbinder = /dev/binderfs/binder\n',
              },
            },
          },
        },
      },
      var: {
        type: 'dir',
        name: 'var',
        modified: '2026-12-07 09:00',
        children: {
          log: {
            type: 'dir',
            name: 'log',
            modified: '2026-12-07 09:00',
            children: {
              'vesper-boot.log': {
                type: 'file',
                name: 'vesper-boot.log',
                kind: 'text',
                modified: '2026-12-07 09:00',
                content: `[    0.000000] Linux version 6.11.4-vesper-amd64 (gcc 13.3.0) #1 SMP PREEMPT_DYNAMIC
[    0.412881] systemd[1]: Starting Vesper OS 1.0 Twilight...
[    0.788102] kernel: binder_linux: loaded android binderfs for Waydroid
[    1.104320] systemd[1]: Started PipeWire Multimedia Service.
[    1.422910] systemd[1]: Started NetworkManager & BlueZ Bluetooth Stack.
[    1.890112] vesper-shell[642]: Wayland frosted glass compositor initialized (60Hz HiDPI)
[    2.144028] vesper-wine[718]: Wine 9.18 + DXVK 2.5.1 bridge warm standby ready
[    2.310844] waydroid-container[761]: Android 13 LXC container session ready
[    2.495001] systemd[1]: Reached target Vesper Graphical Desktop.
`,
              },
            },
          },
        },
      },
    },
  };
}

export function normalizePath(input: string, cwd: string): string {
  let raw = input.trim();
  if (!raw || raw === '~') return '/home/vesper';
  if (raw.startsWith('~/')) raw = '/home/vesper/' + raw.slice(2);
  const full = raw.startsWith('/') ? raw : `${cwd === '/' ? '' : cwd}/${raw}`;
  const parts = full.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return '/' + stack.join('/');
}

export function getNode(root: FsNode, absPath: string): FsNode | null {
  if (absPath === '/') return root;
  const parts = absPath.split('/').filter(Boolean);
  let curr: FsNode = root;
  for (const part of parts) {
    if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
      return null;
    }
    curr = curr.children[part];
  }
  return curr;
}

export function cloneFs(root: FsNode): FsNode {
  return JSON.parse(JSON.stringify(root)) as FsNode;
}

export function setFileContent(
  root: FsNode,
  absPath: string,
  content: string,
  kind: FsNode['kind'] = 'text'
): FsNode {
  const next = cloneFs(root);
  const parts = absPath.split('/').filter(Boolean);
  const filename = parts.pop();
  if (!filename) return next;
  let curr = next;
  for (const part of parts) {
    if (!curr.children) curr.children = {};
    if (!curr.children[part]) {
      curr.children[part] = {
        type: 'dir',
        name: part,
        modified: formatNow(),
        children: {},
      };
    }
    curr = curr.children[part];
  }
  if (!curr.children) curr.children = {};
  curr.children[filename] = {
    type: 'file',
    name: filename,
    kind: filename.endsWith('.md')
      ? 'markdown'
      : filename.endsWith('.sh') || filename.endsWith('.py')
      ? 'script'
      : filename.endsWith('.conf') || filename.startsWith('.')
      ? 'config'
      : kind,
    content,
    modified: formatNow(),
  };
  return next;
}

export function createDirectory(root: FsNode, absPath: string): FsNode {
  const next = cloneFs(root);
  const parts = absPath.split('/').filter(Boolean);
  let curr = next;
  for (const part of parts) {
    if (!curr.children) curr.children = {};
    if (!curr.children[part]) {
      curr.children[part] = {
        type: 'dir',
        name: part,
        modified: formatNow(),
        children: {},
      };
    }
    curr = curr.children[part];
  }
  return next;
}

export function deleteNode(root: FsNode, absPath: string): FsNode | null {
  if (absPath === '/' || absPath === '/home' || absPath === '/home/vesper') return null;
  const next = cloneFs(root);
  const parts = absPath.split('/').filter(Boolean);
  const target = parts.pop();
  if (!target) return null;
  const parent = getNode(next, '/' + parts.join('/'));
  if (!parent || parent.type !== 'dir' || !parent.children || !parent.children[target]) return null;
  delete parent.children[target];
  return next;
}

export function searchFs(root: FsNode, query: string, base = '/'): Array<{ path: string; node: FsNode }> {
  const results: Array<{ path: string; node: FsNode }> = [];
  const q = query.toLowerCase();
  function walk(node: FsNode, currPath: string) {
    if (currPath !== '/' && node.name.toLowerCase().includes(q)) {
      results.push({ path: currPath, node });
    }
    if (node.type === 'dir' && node.children) {
      for (const child of Object.values(node.children)) {
        const nextPath = currPath === '/' ? `/${child.name}` : `${currPath}/${child.name}`;
        walk(child, nextPath);
      }
    }
  }
  walk(root, base);
  return results.slice(0, 24);
}

export function formatBytesFromContent(node: FsNode): string {
  if (node.size) return node.size;
  if (node.type === 'dir') {
    const count = node.children ? Object.keys(node.children).length : 0;
    return `${count} item${count === 1 ? '' : 's'}`;
  }
  const bytes = new Blob([node.content ?? '']).size;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
