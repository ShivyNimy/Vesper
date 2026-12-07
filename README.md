# Vesper OS 1.0 “Twilight”

A Debian-based Linux operating system sculpted with **macOS-grade design**, paired with an official flagship website, an **interactive in-browser Live Desktop OS**, the unified **Vesper Store** (Linux + Microsoft Store/Windows + Play Store/Android), and a **real Debian 12 `live-build` ISO toolchain**.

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
