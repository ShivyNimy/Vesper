# Vesper OS 1.0 "Twilight" — Linux ISO Builder

This folder contains the real Debian 12 (`bookworm`) `live-build` toolchain, native **Vesper Store** GTK4/Libadwaita app, unified **`vesper-pkg`** CLI, macOS-inspired theme configurator, and compatibility layer scripts for building a genuine bootable **Vesper OS** ISO (`amd64` / `arm64`, UEFI + BIOS).

## What Gets Built Into Vesper OS

1. **Debian 12 Linux Base + Wayland Desktop** — Linux 6.1+ kernel, KDE Plasma (Wayland), PipeWire audio, NetworkManager, BlueZ, Calamares graphical installer, Plymouth twilight boot splash, and custom GRUB2 menu.
2. **macOS-Inspired UI Layout** — Top global translucent menu bar, floating glass dock, left-side traffic-light window controls, WhiteSur icon/cursor/window themes, Inter + JetBrains Mono fonts, KWin frosted glass blur, and `Meta+Space` Spotlight-like launcher.
3. **Vesper Store (`vesper-store`) & `vesper-pkg` CLI** — Unified software center routing across:
   - **Linux Native**: APT (`.deb`) and Flatpak (`flathub`).
   - **Windows Apps (Microsoft Store / WinGet / `.exe` / `.msi`)**: Wine + 32-bit multiarch + DXVK/Vulkan + Bottles isolated prefixes (and Steam Proton for PC games).
   - **Android Apps (Play Store / `.apk`)**: Waydroid container runtime on Wayland, ready for F-Droid, Aurora Store (privacy-friendly Play Store client), or user-initialized `GAPPS`.

> **Licensing & Redistribution Transparency**: Proprietary binaries belonging to Microsoft (official Microsoft Store app) and Google (Google Mobile Services / Play Store APK) cannot legally be redistributed inside a third-party open-source Linux ISO. Vesper OS legally ships and configures the open-source compatibility runtimes (**Wine/Bottles/Proton** and **Waydroid**) so you can install Windows and Android apps cleanly from one place.

---

## Option A — Build the Bootable `.iso` via GitHub Actions (Easiest)

1. Push this repository to GitHub.
2. Open the **Actions** tab → **Build Vesper OS Live ISO** → click **Run workflow**.
3. Pick `amd64` (standard PCs/Mac Intel) or `arm64`.
4. Download `vesper-os-1.0-twilight-amd64.iso` and its `.sha256` checksum from the workflow artifacts or GitHub Release.

## Option B — Build Locally with Docker (Linux, WSL2, macOS)

```bash
docker build -t vesper-iso-builder ./os-builder
docker run --rm --privileged \
  -v "$PWD:/workspace" \
  -w /workspace/os-builder \
  vesper-iso-builder amd64
```

The bootable ISO is written to `os-builder/out/vesper-os-1.0-twilight-amd64.iso`.

## Option C — Build Natively on Debian / Ubuntu

```bash
sudo apt-get update
sudo apt-get install -y live-build debootstrap squashfs-tools xorriso isolinux syslinux-efi grub-pc-bin grub-efi-amd64-bin mtools
cd os-builder
sudo ./build-iso.sh amd64
```

## Option D — Transform an Existing Ubuntu / Debian PC

```bash
sudo bash os-builder/install-vesper-desktop.sh
```

## Test in a Virtual Machine (QEMU)

```bash
qemu-system-x86_64 -enable-kvm -m 4096 -smp 4 -vga virtio \
  -cdrom os-builder/out/vesper-os-1.0-twilight-amd64.iso
```

## Flash to a Bootable USB Drive

- **Windows**: Use [Rufus](https://rufus.ie/) or [balenaEtcher](https://etcher.balena.io/) with an 8 GB+ USB stick.
- **macOS**: Use balenaEtcher.
- **Linux**:
  ```bash
  sudo dd if=os-builder/out/vesper-os-1.0-twilight-amd64.iso of=/dev/sdX bs=4M status=progress oflag=sync
  ```
  *(Replace `/dev/sdX` with your USB drive device name from `lsblk`.)*
