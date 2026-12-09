> **Current native desktop: GNOME (Debian 12 / GNOME 43).** The new ISO build
> replaces Plasma/SDDM with GNOME Shell/GDM, Files, Terminal, Settings and Software.
> See [GNOME migration](docs/GNOME-MIGRATION.md). Older Plasma screenshots and
> sections below describe previous builds, not the new native desktop. The React
> browser preview is a separate simulation and has not become a GNOME session.

# Vesper OS 1.0 “Twilight”

A Debian-based Linux operating system sculpted with **macOS-grade design**, paired with an official flagship website, an **interactive in-browser Live Desktop OS**, the unified **Vesper Store** (102 apps across Linux + Windows + Android), a **real Debian 12 `live-build` ISO toolchain**, and a **freestanding x86-32 bare-metal microkernel (`0.1-alpha`)**.

---

## Direct OS File Download URLs

- **All-Devices Single Web Page:** open `/download` on the Vesper OS website (auto-detects your device, includes Windows, Linux, Apple Silicon Mac, Intel Mac, Raspberry Pi / ARM64, Virtual Machines, Legacy Bare-Metal x86, and Android / iOS / Chromebook links + SHA-256 verification).
- **Browse All OS Files on GitHub:** **https://github.com/ShivyNimy/Vesper/tree/main/public/downloads**

| File | Size | Direct Download URL |
| :--- | :--- | :--- |
| **Bare-Metal Bootable ISO** (`.iso` — **VirtualBox / VMware / QEMU Ready**) | 11.3 MB | https://github.com/ShivyNimy/Vesper/releases/download/v1.0-twilight/vesper-baremetal-0.1-x86.iso |
| **Desktop ISO Builder Kit** (`.tar.gz`) | 316.8 KB | https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/vesper-os-1.0-builder-kit.tar.gz |
| **Bare-Metal x86 BIOS Image** (`.img`) | 1.41 MB | https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/vesper-baremetal-0.1-x86.img |
| **Multiboot Kernel ELF** (`.elf`) | 21.4 KB | https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/vesper-kernel.elf |
| **Linux Quick Installer** (`.sh`) | 3.8 KB | https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/install-vesper-desktop.sh |
| **Unified CLI Manager** (`vesper-pkg`) | 18.1 KB | https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/vesper-pkg |
| **SHA-256 Manifest** (`SHA256SUMS.txt`) | 447 B | https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/SHA256SUMS.txt |
| **Full Repository Archive** (`.zip`) | Source | https://github.com/ShivyNimy/Vesper/archive/refs/heads/main.zip |

- **Cloud `.iso` Builder (GitHub Actions):** https://github.com/ShivyNimy/Vesper/actions/workflows/build-iso.yml
- **GitHub Releases:** https://github.com/ShivyNimy/Vesper/releases

Download & verify all artifacts in one command:

```bash
for f in vesper-os-1.0-builder-kit.tar.gz vesper-baremetal-0.1-x86.img vesper-kernel.elf install-vesper-desktop.sh vesper-pkg SHA256SUMS.txt; do
  curl -fsSLO "https://github.com/ShivyNimy/Vesper/raw/main/public/downloads/${f}"
done
sha256sum -c SHA256SUMS.txt
```

> **Note:** When deployed with a custom host/CDN, you can override the generated download mirror base URL via `VESPER_DOWNLOAD_BASE_URL=https://your-host/downloads npm run build`. Full standalone ~2.8 GB bootable Debian 12 `.iso` images are compiled via Docker (`os-builder/`) or the GitHub Actions workflow above.

---

## What’s Inside This Repository

| Component | Path | Description |
| :--- | :--- | :--- |
| **Official Website** | `src/components/website/` | Apple/macOS-style launch site with live desktop preview, Vesper Store showcase, architecture diagram, wallpaper showcase, and verified Download Center. |
| **Live In-Browser OS** | `src/components/os/` (`/desktop`) | Interactive macOS-styled desktop shell with boot splash (and Linux verbose `systemd` toggle), translucent Menu Bar, Control Center, Spotlight (`Ctrl+K`), magnified glass Dock, Launchpad, and 9 working apps (`Vesper Store`, `Terminal`, `Finder`, `Settings`, `Notes`, `Atlas Browser`, `Calculator`, `Activity Monitor`, and installed-app sandboxes). |
| **Real Linux ISO Builder** | `os-builder/` | Complete Debian 12 (`bookworm`) `live-build` generator producing a genuine UEFI + BIOS bootable `vesper-os-1.0-twilight-<arch>.iso` (`amd64` / `arm64`), `Dockerfile`, Plymouth boot splash, GRUB2 config, and macOS KDE/GNOME theme applicator. |
| **Native Vesper Store App** | `os-builder/vesper-store/` | Real Python GTK4 / Libadwaita desktop app (`vesper-store.py` + CLI fallback) with unified `catalog.json` routing `flatpak`, `apt`, `wine`/`bottles`, and `waydroid`. |
| **Unified CLI Manager** | `os-builder/cli/vesper-pkg` | Real runnable bash CLI handling catalog installs plus local `.deb`, `.flatpak`, `.exe`, `.msi`, and `.apk` files. |
| **GitHub Actions CI Builder** | `.github/workflows/build-iso.yml` | One-click workflow to compile and publish a real ~2.8 GB bootable ISO + `.sha256` checksum to GitHub Releases. |
| **Downloadable Artifacts** | `public/downloads/` | Auto-packaged by `scripts/package-downloads.sh` (`vesper-os-1.0-builder-kit.tar.gz`, `install-vesper-desktop.sh`, `vesper-pkg`, `SHA256SUMS.txt`). |

---

## Run the Website & Live OS Locally

```bash
npm install
npm run dev
```

Visit `http://localhost:5173` for the official website, or `http://localhost:5173/desktop` to jump straight into the live macOS-styled Vesper OS desktop.

To build for production (automatically re-packages downloadable archives & updates SHA-256 checksums):

```bash
npm run build
```

---

## Build a Real Bootable `.iso`

See [`os-builder/README.md`](os-builder/README.md) for complete Docker, GitHub Actions, native Debian `live-build`, QEMU, and USB flashing (Rufus / balenaEtcher / `dd`) instructions.

```bash
# Quick Docker ISO build (Linux / WSL2 / macOS):
docker build -t vesper-iso-builder ./os-builder
docker run --rm --privileged \
  -v "$PWD:/workspace" \
  -w /workspace/os-builder \
  vesper-iso-builder amd64
```

Or transform an existing Debian 12+ / Ubuntu 22.04–24.04+ installation in place:

```bash
sudo bash os-builder/install-vesper-desktop.sh
```

---

## Licensing & Compatibility Note

Proprietary binaries belonging to Microsoft (official Microsoft Store) and Google (Google Mobile Services / Play Store) cannot legally be redistributed inside a third-party open-source Linux ISO. Vesper OS legally ships and configures the open-source compatibility runtimes — **Flatpak / Flathub**, **Wine 9 + DXVK + Bottles + Proton**, and **Waydroid (Android 13 LXC) + Aurora Store / F-Droid** — under one unified **Vesper Store** interface.

*Not affiliated with Apple Inc., Microsoft Corporation, or Google LLC.*

### Minimal default apps & Chromium

The preview starts with system utilities and a Chromium external shortcut.
Spotify, WhatsApp and VS Code remain optional Store installs. The one-time v2
migration removes these former seeded apps; other saved installs are preserved.
Saved Chrome shortcuts migrate to Chromium, without resetting user installs.
Preview Store installs are simulations, not native software downloads.

The preview's Chromium dock and Launchpad icons are normal links that open
https://www.google.com/chrome/ in a new tab, without a launcher panel or
embedded browser. The preview stays open; no parent-frame navigation is needed. It opens Chrome's official website,
not the installed Chrome application; websites cannot select your host browser.
The native Linux browser setup below is unchanged.

Future Debian desktop ISO builds install native Chromium from Debian repositories
(on amd64 and arm64), with HTTP/HTTPS and HTML system defaults. The Ubuntu desktop
installer uses Flathub's org.chromium.Chromium instead of Ubuntu's transitional
Snap package. Existing per-user browser defaults are respected. Google remains
the search engine; Debian Chromium receives a user-overridable search policy.
Chrome and Google's APT repository are no longer installed by Vesper setup.
Previously published ISOs are unchanged until rebuilt; running the installer on
an existing computer does not uninstall browsers the user already has.


### Browser handoff verification

Run `npm test` for migration and navigation unit tests, and `npm run test:e2e`
for real headless Chromium tests (Linux; the browser is distributed through npm).
The suite covers Dock, Launchpad, Store, Spotlight, saved home-screen shortcuts,
mobile, popup-blocked mode and sandboxed iframe behavior, plus core app/route smoke
checks. Google responses are stubbed: these tests verify navigation, not the
availability of Google's service on your network.

All Chromium shortcut entry points share one synchronous handoff. The desktop
shortcut supports single-click and keyboard activation. A denied new tab displays
an explicit warning and a selectable/copyable URL; it does not claim the browser
opened. If the surrounding preview forbids popups, only its host can grant that
permission. Opening the preview standalone or copying the URL is the fallback.

### Installing apps downloaded through Chromium

On future Linux ISO builds, open **Install Downloaded App** from the application
menu (or right-click a supported download → Open With → Install Downloaded App).
Select a file, read the compatibility/security warning, then type `INSTALL` to
proceed. The tool never runs a download automatically. It accepts Debian packages
with a matching architecture, Flatpak bundles/references, AppImages, Windows
EXE/MSI via an installed Wine runtime, and APKs via a configured Waydroid session.
Missing runtimes and unsupported formats produce errors rather than a fake success.
AppImages are copied to `~/Applications`, not automatically executed. Native
package managers retain their own approval prompts. Only use trusted publishers.

Existing Debian/Ubuntu users can rerun the updated desktop installer; previously
built ISOs do not include this new helper until rebuilt. Apps installed in a live
session are not persistent across reboot without persistence. This feature does
not apply to the website preview or guarantee compatibility with arbitrary apps.

### Curated Linux-only Store

The Store now lists 21 optional native Linux Flatpak apps with browser-accessible
Flathub download pages (including Blender, VLC, LibreOffice, Krita, GIMP and
Spotify). Both the website catalog and the installed GTK Store use the same
selection. Windows/Android entries, compatibility-layer launchers and broad
external-store discovery were removed from the Store. The standalone CLI's
advanced compatibility commands are unchanged. Sober is excluded because its
Roblox gameplay on Vesper remains unverified. YouTube and WhatsApp Web are
websites, not native downloadable entries in this catalog.

The web Store opens real download pages and never pretends to install native
software. If the preview blocks external tabs, copy the displayed download URL.
The installed GTK Store also offers native Flatpak installation. These entries
have Linux distribution sources, not a promise of universal hardware support or
completed Vesper runtime testing. Existing downloaded ISOs require a rebuild or
Store update to receive this smaller catalog.

### Native desktop appearance repair (existing ISO installs)

The native Plasma desktop now applies its layout **in each user's actual session**,
not in the ISO builder's root home. It uses bundled Breeze Dark assets, the same
Obsidian Bloom wallpaper as the preview, a top menu/status bar, centered floating
dock, left-side close/minimize/maximize controls, Inter typography and KWin blur.
This is a native Plasma interpretation, not the React preview's exact animations,
widgets or colored macOS traffic-light buttons. VM graphics may limit blur.

To update an existing Vesper desktop without reinstalling or changing apps:
extract the latest builder kit, open a terminal inside the extracted folder and run
`sudo bash update-appearance.sh`. Then log out and back in. Alternatively run
`/usr/share/vesper/vesper-macos-theme.sh --ask` **without sudo** in the Plasma session.
This replaces panels and wallpaper after confirmation; user files/apps are unchanged.
Settings are backed up to `~/.local/state/vesper/backup-*`; diagnostic output is in
`~/.local/state/vesper/appearance.log`. The first-login marker is written only after
Plasma confirms success. Later logins preserve the user's customizations.

### Native preview-style desktop (appearance v3)

The appearance updater now installs native Plasma/QML components rather than
relying on stock panel widgets: a three-pill top island, Eclipse wallpaper with
centered live clock and Store button, and a rounded dock using Plasma's real task
model. Dock hover magnification uses short eased transitions and respects Plasma's
zero-animation setting. Running windows can be activated/minimized from the dock.
The grid button opens KRunner; top actions open real system settings/lock/Downloads.
Desktop shortcuts are hidden through Folder View filtering, not deleted.

This is no longer only a wallpaper swap. It still isn't the React shell: native
application windows and some icons differ; widget dragging/preview-only workspaces
are not reproduced. No fixed frame rate is promised. For VirtualBox use VMSVGA,
128 MB video memory, and try 3D acceleration with Guest Additions matching the host.
If 3D causes artifacts, turn it off; turn down animation speed/disable blur as needed.

Use the updated appearance-only archive and log out/in. Appearance v3 has a new
per-user success marker, so v2 users receive it once without resetting their later
customizations. Diagnostics and backups remain in `~/.local/state/vesper`.

### Software catalog and crash troubleshooting

Vesper Store's **All Linux Apps** button opens KDE Discover with Debian's native
package catalog and Flathub. Vesper does not use Kali rolling repositories: mixing
those with Debian 12 is unsupported and can break upgrades. Optional applications
remain user-selected, not preinstalled. Catalog availability does not imply every
application works on every GPU or virtual machine.

Roblox Player's Windows installer is not a supported Wine route. Recognizable
Roblox `.exe`/`.msi` filenames are rejected with guidance instead of launching a
known unsupported route (renamed installers cannot be reliably identified).
Changing Wine's reported Windows version is not a compatibility fix. Experimental
[Sober](https://sober.vinegarhq.org/) is a separate third-party Linux option;
startup testing is not proof of gameplay or VirtualBox compatibility. It is not
preinstalled and is not advertised as a supported native Roblox release.

For a crashing Flatpak, run `flatpak run APP_ID` in Terminal and save the output.
Also collect `uname -a`, `flatpak --version`, and `vulkaninfo --summary` (if installed).
Include the app name, install source, and whether this is VirtualBox or physical
hardware. Do not post account tokens or unrelated personal logs. These fixes do
not constitute a claim that all third-party crashes have been resolved.

### Personalize the native desktop

- Right-click the Vesper dock and choose its **Configure** action → **Style & Motion**.
  Adjust hover magnification (0–35%), transition duration (80–400 ms), glass opacity,
  corner radius, and the active-window accent. Reduced motion disables dock zoom
  and transitions; Plasma's global disabled-animation setting also takes precedence.
- Right-click the desktop → **Configure Desktop and Wallpaper** → **Vesper Eclipse**.
  Use a local image URL, dim the wallpaper, change clock size/position and 12/24-hour
  format, or hide the clock and Store shortcut independently. Press **Apply** to save.
- These are native Plasma settings, independent of the browser preview. Settings
  persist in your Plasma profile; a nonpersistent live USB still loses changes at reboot.

The dock uses eased press feedback and animated running-window indicators without
continuous decorative animation or added blur passes. This aims to keep idle GPU
work low; it is not a measured frame-rate or VirtualBox performance guarantee.

### 4 GB RAM / mechanical HDD profile

The full ISO retains the same Plasma top pills, Eclipse clock and floating dock.
On first appearance setup, computers reporting at most ~4.3 GiB RAM automatically
receive a low-memory profile: disable expensive KWin blur/background contrast and
wobbly/magic-lamp effects, disable Baloo file indexing, and start an empty session
instead of reopening previous applications. Compositing and dock hover animations
remain enabled. Clocks refresh every 10 seconds (minute changes can lag by 10s).

New full ISOs enable `zram-tools`: LZ4 compressed swap with logical capacity of
25% of RAM (~1 GB on a 4 GB PC), priority 100. It consumes RAM only as used and
trades some CPU for less HDD swapping; it does not create additional physical RAM.
Existing disk swap is not deleted and disks are not repartitioned. No security
updates, networking or audio services are disabled. The existing-desktop installer
now leaves optional Windows/Android compatibility setup off unless explicitly
requested with `VESPER_SKIP_LAYERS=0`; it does not remove existing runtimes.

Manual desktop profile (normal user, no sudo):

```sh
/usr/share/vesper/vesper-performance.sh low
/usr/share/vesper/vesper-performance.sh restore
```

Restore copies the three saved config files back, including their original settings;
it can overwrite later changes to those same files. Log out/in after either action.
The appearance updater includes the desktop profile but does **not** install zram.
For the full ISO check compressed swap after boot with `zramctl` and `swapon --show`.
To disable its zram service: `sudo systemctl disable --now zramswap.service` (close
heavy apps first). Re-enable with `sudo systemctl enable --now zramswap.service`.

4 GB is a limited budget: use a few Chromium tabs, avoid running Android containers
or large games alongside it, and prefer native Debian applications when available.
On a 4 GB host, test on physical hardware rather than allocating most of its RAM
to VirtualBox. Disk installation is normally more responsive than a live USB.
No measured idle RAM, frame-rate or application compatibility claim is made yet.

### Vesper shell and boot branding

The native launcher, top-left desktop mark, Store desktop entry and OS identity
icon use the project's split-prism V logo. The full ISO's Plymouth splash uses
that same logo with a progress-driven reveal and small progress bar, not a video
or looping particle animation. Disk-unlock/password and other boot prompts retain
their callbacks; actual encrypted boot behavior still needs VM/hardware validation.
The initramfs is regenerated when selecting the theme. The appearance updater
changes desktop branding only, not Plymouth or the bootloader.

Firmware/vendor logos before the OS starts are outside Vesper's control. Third-party
application icons, KDE/Debian attribution, licenses and diagnostic identifiers are
retained: Vesper branding does not imply Vesper authored those components.

### HDD performance follow-up and Roblox diagnosis

The low-memory profile additionally switches Dolphin to shared view settings with
file previews off (re-enable them using Dolphin's preview toggle when needed).
Both its settings and the global view file are backed up/restorable. If you already
applied the earlier low profile, run `vesper-performance.sh low` again to opt into
these additions. Existing per-folder view files are not deleted. Wallpaper images
are decoded near screen resolution rather than keeping full-resolution photos in
memory. This reduces unnecessary work; no measured speedup is claimed.

Run `vesper-diagnostics --graphics` in Terminal on the affected PC. It prints a
local report of memory, swap/zram, disk rotation, CPU instruction support, processes
(names only), I/O wait, virtualization and Vulkan capabilities. It does not upload
anything or change settings. Review the output before sharing. A CPU check passing
is not proof Sober will run: graphics, runtime and application restrictions still
apply. The Windows Roblox player's Wine compatibility problem cannot be fixed by
swap tuning or changing an OS version label.

Native CI now saves a resource snapshot alongside its screenshot. Hosted CI uses
shared runner resources; those numbers are not an idle-RAM benchmark for a 4 GB PC.

### Vesper Commands

Open **Vesper Commands** from application search to browse 17 useful commands for
diagnostics, desktop profiles, app installation, Sober and system updates. The guide
works offline, supports search and selectable command text, and has a Copy button
on every entry. Paste into Terminal, review, then press Enter yourself. The guide
never executes commands or requests administrator privileges. Notes identify commands
that install software or change settings. This is a curated guide, not a list of
every Linux command. `vesper-commands --list` prints the guide without GTK.

Included in the full ISO and existing-desktop installer; not in the appearance-only
update. Catalog/search checks pass; GUI clipboard behavior still needs desktop testing.

#### Installed command inventory

Vesper Commands now defaults to a live inventory of executable files in the app's
`PATH`, with separate Bash built-ins and guided-example views. Refresh after
installing tools; restart the app if your session's PATH changes. Entries include
resolved search locations and copyable command names plus local `man` / Bash `help`
guidance. Missing manuals are possible. Inventory scanning never launches discovered
programs, sources user shell startup files or uploads data. A fixed clean Bash
process lists its built-ins only. Names are shell-quoted before copying.

Scanning runs off the UI thread and results are paged in groups of 40 to avoid
creating thousands of widgets on a 4 GB machine. Executable presence does not prove
runtime compatibility. Terminal-session aliases/functions, scripts outside PATH,
other shells' built-ins, uninstalled software, subcommands and arbitrary argument
combinations cannot all be enumerated. Use `vesper-commands --all` for the inventory
in a terminal, or `--list` for guided examples. No Run button is provided.

## Boot, login and identity overhaul

See [Boot branding: stages, exact commands, backup and recovery](docs/BOOT-BRANDING.md).
This covers BIOS Syslinux and EFI/installed GRUB, early Plymouth, Vesper SDDM login,
and the initial Plasma look-and-feel. New live images now request a login rather
than autologin. Compatibility codename remains Bookworm; displayed variant is Twilight.
Full firmware-to-desktop and real authentication validation is separate from CI smoke tests.
