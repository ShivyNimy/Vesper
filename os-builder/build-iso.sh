#!/usr/bin/env bash
# Vesper OS 1.0 "Twilight" — Standalone Bootable Live/Install ISO Builder
# Uses official Debian `live-build` to produce a UEFI + Legacy BIOS hybrid ISO
# that installs directly onto a blank PC (no existing OS required) via Calamares.
#
# Usage:
#   sudo ./build-iso.sh [amd64|arm64]
#
# Output:
#   ./out/vesper-os-1.0-twilight-<arch>.iso
#   ./out/vesper-os-1.0-twilight-<arch>.iso.sha256

set -euo pipefail

ARCH="${1:-amd64}"
DISTRO="bookworm"
VERSION="1.0"
CODENAME="twilight"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
WORK_DIR="${SCRIPT_DIR}/.build-${ARCH}"
OUT_DIR="${SCRIPT_DIR}/out"
ISO_NAME="vesper-os-${VERSION}-${CODENAME}-${ARCH}.iso"

log() { printf "\033[1;34m[vesper-iso]\033[0m %s\n" "$*"; }

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
    echo "Error: build-iso.sh must be run as root (sudo ./build-iso.sh ${ARCH})." >&2
    exit 1
fi

for dep in lb mksquashfs xorriso debootstrap cpio rsync file; do
    if ! command -v "$dep" >/dev/null 2>&1; then
        echo "Missing required tool: $dep" >&2
        echo "Install on Debian/Ubuntu with:" >&2
        echo "  sudo apt-get update && sudo apt-get install -y live-build debootstrap squashfs-tools xorriso isolinux syslinux-efi grub-pc-bin grub-efi-amd64-bin mtools" >&2
        exit 1
    fi
done

log "Preparing live-build workspace for Vesper OS ${VERSION} (${CODENAME}) [${ARCH}]..."
rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR" "$OUT_DIR"
cd "$WORK_DIR"

BOOTLOADERS="syslinux,grub-efi"
if [[ "$ARCH" == "arm64" ]]; then
    BOOTLOADERS="grub-efi"
fi

lb config \
    --architecture "$ARCH" \
    --distribution "$DISTRO" \
    --archive-areas "main contrib non-free non-free-firmware" \
    --binary-images iso-hybrid \
    --bootloaders "$BOOTLOADERS" \
    --debian-installer none \
    --iso-application "Vesper OS ${VERSION} Twilight" \
    --iso-publisher "Vesper OS Project" \
    --iso-volume "VESPER_OS_1_0" \
    --linux-flavours "$ARCH" \
    --memtest none \
    --apt-recommends true \
    --apt-indices false \
    --cache-packages false \
    --compression gzip \
    --bootappend-live "boot=live components live-config.noautologin quiet splash locales=en_US.UTF-8 username=vesper hostname=vesper-pc"

# The Debian live-build --compression flag covers tarballs; its rootfs builder
# hardcodes XZ. Use LZ4 for a more responsive live session on CPU-limited PCs.
python3 "${SCRIPT_DIR}/config/fast-squashfs.py"

log "Injecting verified Debian 12 (bookworm) package manifest..."
mkdir -p config/package-lists
cp "${SCRIPT_DIR}/config/packages.list.chroot" config/package-lists/vesper.list.chroot
if [[ "$ARCH" == "arm64" ]]; then
    sed -i 's/^linux-image-amd64$/linux-image-arm64/' config/package-lists/vesper.list.chroot
    sed -i 's/^grub-efi-amd64-bin$/grub-efi-arm64-bin/' config/package-lists/vesper.list.chroot
    sed -i '/^grub-pc-bin$/d' config/package-lists/vesper.list.chroot
    sed -i '/^wine64$/d' config/package-lists/vesper.list.chroot
    sed -i '/^intel-microcode$/d' config/package-lists/vesper.list.chroot
    sed -i '/^amd64-microcode$/d' config/package-lists/vesper.list.chroot
fi

# Pre-flight filter against live Debian Bookworm index when running on matching arch
if [[ "$(dpkg --print-architecture 2>/dev/null || true)" == "$ARCH" ]] && command -v apt-get >/dev/null 2>&1; then
    apt-get update -qq || true
    FILTERED_LIST="$(mktemp)"
    while IFS= read -r line; do
        trimmed="$(echo "$line" | sed 's/#.*//' | xargs || true)"
        if [[ -z "$trimmed" ]]; then
            echo "$line" >> "$FILTERED_LIST"
            continue
        fi
        if apt-cache show "$trimmed" >/dev/null 2>&1; then
            echo "$trimmed" >> "$FILTERED_LIST"
        else
            log "Warning: skipping unavailable Bookworm package: ${trimmed}"
        fi
    done < config/package-lists/vesper.list.chroot
    mv "$FILTERED_LIST" config/package-lists/vesper.list.chroot
fi

log "Installing Vesper OS branding, Calamares blank-PC installer, CLI, wallpapers & Vesper Store..."
CHROOT_INC="config/includes.chroot"
mkdir -p \
    "${CHROOT_INC}/etc" \
    "${CHROOT_INC}/etc/calamares/branding/vesper" \
    "${CHROOT_INC}/etc/skel/Desktop" \
    "${CHROOT_INC}/usr/local/bin" \
    "${CHROOT_INC}/usr/share/vesper" \
    "${CHROOT_INC}/usr/share/vesper-store" \
    "${CHROOT_INC}/usr/share/applications" \
    "${CHROOT_INC}/usr/share/backgrounds/vesper" \
    "${CHROOT_INC}/usr/share/plymouth/themes/vesper"

mkdir -p "${CHROOT_INC}/etc/live/config.conf.d"
install -m 0644 "${SCRIPT_DIR}/config/live/10-vesper.conf" "${CHROOT_INC}/etc/live/config.conf.d/10-vesper.conf"
install -m 0755 "${SCRIPT_DIR}/cli/vesper-install-file" "${CHROOT_INC}/usr/local/bin/vesper-install-file"
cp "${SCRIPT_DIR}/config/vesper-install-file.desktop" "${CHROOT_INC}/usr/share/applications/vesper-install-file.desktop"
install -m 0755 "${SCRIPT_DIR}/config/vesper-install-file.desktop" "${CHROOT_INC}/etc/skel/Desktop/vesper-install-file.desktop"
cp "${SCRIPT_DIR}/config/setup-chromium.sh" "${CHROOT_INC}/usr/share/vesper/setup-chromium.sh"
install -m 0755 "${SCRIPT_DIR}/vesper-commands/vesper-commands.py" "${CHROOT_INC}/usr/local/bin/vesper-commands"
install -m 0644 "${SCRIPT_DIR}/vesper-commands/vesper-commands.desktop" "${CHROOT_INC}/usr/share/applications/vesper-commands.desktop"
# Apply identity after packages are installed, with diversions and backups.
mkdir -p "${CHROOT_INC}/usr/share/vesper/boot-assets"
for asset in os-release boot plymouth; do
    cp -R "${SCRIPT_DIR}/config/$asset" "${CHROOT_INC}/usr/share/vesper/boot-assets/"
done
install -m 0755 "${SCRIPT_DIR}/config/apply-boot-branding.py" "${CHROOT_INC}/usr/share/vesper/apply-boot-branding.py"
cp "${SCRIPT_DIR}/cli/vesper-pkg" "${CHROOT_INC}/usr/local/bin/vesper-pkg"
cp "${SCRIPT_DIR}/vesper-store/vesper-store.py" "${CHROOT_INC}/usr/local/bin/vesper-store"
cp "${SCRIPT_DIR}/vesper-store/catalog.json" "${CHROOT_INC}/usr/share/vesper-store/catalog.json"
cp "${SCRIPT_DIR}/vesper-store/vesper-store.desktop" "${CHROOT_INC}/usr/share/applications/vesper-store.desktop"
mkdir -p "${CHROOT_INC}/usr/share/gnome-shell/extensions"
cp -R "${SCRIPT_DIR}/config/gnome-extensions/vesper-connectivity@vesper" "${CHROOT_INC}/usr/share/gnome-shell/extensions/"
install -m 0755 "${SCRIPT_DIR}/config/setup-gnome.sh" "${CHROOT_INC}/usr/share/vesper/setup-gnome.sh"
cp "${SCRIPT_DIR}/config/setup-compat-layers.sh" "${CHROOT_INC}/usr/share/vesper/setup-compat-layers.sh"
cp "${SCRIPT_DIR}/config/plymouth/vesper.plymouth" "${CHROOT_INC}/usr/share/plymouth/themes/vesper/"
cp "${SCRIPT_DIR}/config/plymouth/"*.png "${CHROOT_INC}/usr/share/plymouth/themes/vesper/"
cp -R "${SCRIPT_DIR}/config/branding" "${CHROOT_INC}/usr/share/vesper/"
cp "${SCRIPT_DIR}/config/plymouth/vesper.script" "${CHROOT_INC}/usr/share/plymouth/themes/vesper/"

# Calamares blank-PC graphical installer branding + Live Desktop shortcut
mkdir -p "${CHROOT_INC}/etc/calamares/modules"
cp "${SCRIPT_DIR}/config/calamares/modules/"*.conf "${CHROOT_INC}/etc/calamares/modules/"
cp "${SCRIPT_DIR}/config/calamares/settings.conf" "${CHROOT_INC}/etc/calamares/settings.conf"
cp "${SCRIPT_DIR}/config/calamares/branding/vesper/branding.desc" "${CHROOT_INC}/etc/calamares/branding/vesper/branding.desc"
cp "${SCRIPT_DIR}/config/calamares/install-vesper.desktop" "${CHROOT_INC}/usr/share/applications/install-vesper.desktop"
cp "${SCRIPT_DIR}/config/calamares/install-vesper.desktop" "${CHROOT_INC}/etc/skel/Desktop/install-vesper.desktop"
cp "${SCRIPT_DIR}/vesper-store/vesper-store.desktop" "${CHROOT_INC}/etc/skel/Desktop/vesper-store.desktop"

chmod +x \
    "${CHROOT_INC}/usr/local/bin/vesper-pkg" \
    "${CHROOT_INC}/usr/local/bin/vesper-store" \
    "${CHROOT_INC}/usr/share/vesper/setup-compat-layers.sh" \
    "${CHROOT_INC}/etc/skel/Desktop/install-vesper.desktop" \
    "${CHROOT_INC}/etc/skel/Desktop/vesper-store.desktop"

# Copy Vesper custom wallpapers if present
for wp_dir in "${REPO_ROOT}/public/wallpapers" "${SCRIPT_DIR}/wallpapers"; do
    if [[ -d "$wp_dir" ]]; then
        cp -f "${wp_dir}"/*.jpg "${CHROOT_INC}/usr/share/backgrounds/vesper/" 2>/dev/null || true
    fi
done

# Custom GRUB2 config + optional standalone bare-metal Vesper microkernel entry
# Do not create config/bootloaders/grub-pc unless supplying the COMPLETE
# live-build template set. An empty directory overrides Debian's templates
# and causes binary_grub_cfg to fail with "cannot stat .../*".
mkdir -p config/includes.binary/boot/grub
mkdir -p config/includes.binary/boot/grub/vesper
cp "${SCRIPT_DIR}/config/grub/grub.cfg" config/includes.binary/boot/grub/vesper/live.cfg
cp "${SCRIPT_DIR}/config/boot/"{grub-theme.txt,vesper-logo.png,syslinux-splash.png} config/includes.binary/boot/grub/vesper/
# Keep the patcher outside the ISO; binary hooks execute after generated boot menus.
cp "${SCRIPT_DIR}/config/boot/brand-live-media.py" config/brand-live-media.py
mkdir -p config/hooks/live
cat > config/hooks/live/0999-vesper-branding.hook.binary <<'BINARY'
#!/bin/sh
set -eu
# live-build runs binary hooks with the binary staging directory as cwd.
python3 ../config/brand-live-media.py .
BINARY
chmod +x config/hooks/live/0999-vesper-branding.hook.binary
if [[ "$ARCH" == "amd64" ]]; then
    for kpath in "${REPO_ROOT}/vesper-kernel/out/vesper-kernel.elf" "${REPO_ROOT}/public/downloads/vesper-kernel.elf"; do
        if [[ -f "$kpath" ]]; then
            cp "$kpath" config/includes.binary/boot/vesper-kernel.elf
            log "Bundled standalone Vesper Bare-Metal Microkernel (/boot/vesper-kernel.elf)."
            break
        fi
    done
fi

install -m 0755 "${SCRIPT_DIR}/cli/vesper-display-recovery" "${CHROOT_INC}/usr/local/bin/vesper-display-recovery"
install -m 0755 "${SCRIPT_DIR}/config/vesper-safe-graphics.sh" "${CHROOT_INC}/usr/share/vesper/vesper-safe-graphics.sh"
mkdir -p "${CHROOT_INC}/usr/lib/systemd/system"
install -m 0644 "${SCRIPT_DIR}/config/vesper-safe-graphics.service" "${CHROOT_INC}/usr/lib/systemd/system/vesper-safe-graphics.service"
install -m 0755 "${SCRIPT_DIR}/cli/vesper-diagnostics" "${CHROOT_INC}/usr/local/bin/vesper-diagnostics"

# Backed-up LZ4 zram + swappiness tuning for 4 GB / HDD systems.
install -m 0755 "${SCRIPT_DIR}/config/setup-low-memory.sh" "${CHROOT_INC}/usr/share/vesper/setup-low-memory.sh"
install -m 0755 "${SCRIPT_DIR}/config/vesper-gnome-performance.sh" "${CHROOT_INC}/usr/share/vesper/vesper-performance.sh"

# Live chroot hook: Plymouth splash, Flathub, services, default desktop theme
mkdir -p config/hooks/live
cat > config/hooks/live/0100-vesper-setup.hook.chroot <<'HOOK'
#!/usr/bin/env bash
set -euo pipefail

# Theme and initramfs rebuilt below, after all assets have been installed.

if command -v flatpak >/dev/null 2>&1; then
    flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo || true
fi

# Install the real browser, not a custom webview. Fail visibly if installation fails.
bash /usr/share/vesper/setup-chromium.sh

# Live-config's normal login is enabled by live-config.noautologin on the
# kernel command line. Do not inject an SDDM autologin file.

systemctl enable NetworkManager || true
systemctl enable bluetooth || true
systemctl enable gdm3
ln -sf /lib/systemd/system/gdm3.service /etc/systemd/system/display-manager.service
printf "/usr/sbin/gdm3\n" > /etc/X11/default-display-manager
bash /usr/share/vesper/setup-low-memory.sh apply
systemctl enable zramswap.service
systemctl enable vesper-safe-graphics.service

/usr/share/vesper/setup-gnome.sh
# Conservative default for older GPUs/VMs; original GDM config is backed up.
/usr/local/bin/vesper-display-recovery --apply
python3 /usr/share/vesper/apply-boot-branding.py --apply --desktop gnome --refresh
HOOK
chmod +x config/hooks/live/0100-vesper-setup.hook.chroot

log "Running Debian live-build (~12-25 min depending on network & CPU)..."
lb build

# Confirm the live filesystem will decode with LZ4 on the shipped ISO.
mapfile -t ROOTFS_IMAGES < <(find "${WORK_DIR}/binary" -type f -name filesystem.squashfs -print)
[[ ${#ROOTFS_IMAGES[@]} -eq 1 ]] || { log "Expected exactly one live SquashFS, found ${#ROOTFS_IMAGES[@]}"; exit 1; }
SQUASHFS_REPORT="$(unsquashfs -s "${ROOTFS_IMAGES[0]}")"
printf '%s\n' "$SQUASHFS_REPORT"
grep -Eqi '^Compression lz4$' <<< "$SQUASHFS_REPORT" || { log "Live rootfs is not LZ4-compressed; refusing to publish"; exit 1; }

BUILT_ISO="$(find "$WORK_DIR" -maxdepth 1 \( -name '*.hybrid.iso' -o -name '*.iso' \) | head -n 1)"
if [[ -z "$BUILT_ISO" || ! -f "$BUILT_ISO" ]]; then
    echo "Error: live-build finished but no .iso image was found." >&2
    exit 1
fi

mv "$BUILT_ISO" "${OUT_DIR}/${ISO_NAME}"
(
    cd "$OUT_DIR"
    sha256sum "$ISO_NAME" > "${ISO_NAME}.sha256"
)

log "SUCCESS! Standalone bootable ISO generated:"
log "  ISO:    ${OUT_DIR}/${ISO_NAME}"
log "  SHA256: $(cat "${OUT_DIR}/${ISO_NAME}.sha256")"
log "Test on a blank virtual disk:"
log "  qemu-img create -f qcow2 blank-ssd.qcow2 32G"
log "  qemu-system-x86_64 -enable-kvm -m 4096 -smp 4 -cdrom ${OUT_DIR}/${ISO_NAME} -hda blank-ssd.qcow2"
