#!/usr/bin/env bash
# Vesper OS 1.0 "Twilight" — One-Command Installer for Existing Debian / Ubuntu Systems
# Transforms an existing Debian 12+, Ubuntu 22.04/24.04+, or Linux Mint installation
# into the Vesper OS experience:
#   • macOS-inspired top menu bar, floating glass dock, left traffic lights & WhiteSur theme
#   • Vesper Store native desktop app (GTK4 / Libadwaita)
#   • vesper-pkg unified CLI (APT + Flatpak + Wine/Bottles + Waydroid)
#   • Optional Windows (Wine + Bottles) and Android (Waydroid) compatibility layers

set -euo pipefail

REPO_RAW="https://raw.githubusercontent.com/ShivyNimy/Vesper/main/os-builder"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

banner() {
    cat <<'EOF'
 __      __                           ____   _____
 \ \    / /                          / __ \ / ____|
  \ \  / /__  ___ _ __   ___ _ __   | |  | | (___
   \ \/ / _ \/ __| '_ \ / _ \ '__|  | |  | |\___ \
    \  /  __/\__ \ |_) |  __/ |     | |__| |____) |
     \/ \___||___/ .__/ \___|_|      \____/|_____/
                 | |
                 |_|   1.0 "Twilight" Desktop Installer
EOF
}

log() { printf "\033[1;34m[vesper-install]\033[0m %s\n" "$*"; }

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
    echo "Run with sudo: sudo bash $0" >&2
    exit 1
fi

banner

if ! command -v apt-get >/dev/null 2>&1; then
    echo "Error: This installer currently supports Debian/Ubuntu-based distributions with apt-get." >&2
    exit 1
fi

log "Installing base runtime dependencies (GTK4/Libadwaita, Python, Flatpak, Git, Inter font)..."
apt-get update -qq
apt-get install -y -qq \
    curl git ca-certificates python3 python3-gi gir1.2-gtk-4.0 gir1.2-adw-1 \
    flatpak fonts-inter fonts-jetbrains-mono || true

mkdir -p /usr/local/bin /usr/share/vesper /usr/share/vesper-store /usr/share/applications /usr/share/backgrounds/vesper

install_file() {
    local rel="$1" dest="$2" mode="${3:-0644}"
    if [[ -f "${SCRIPT_DIR}/${rel}" ]]; then
        cp "${SCRIPT_DIR}/${rel}" "$dest"
    else
        curl -fsSL "${REPO_RAW}/${rel}" -o "$dest"
    fi
    chmod "$mode" "$dest"
}

log "Installing Vesper Store & vesper-pkg CLI..."
apt-get install -y zenity plasma-discover plasma-discover-backend-flatpak
install_file "cli/vesper-install-file" "/usr/local/bin/vesper-install-file" 0755
install_file "config/vesper-install-file.desktop" "/usr/share/applications/vesper-install-file.desktop" 0644
install_file "vesper-commands/vesper-commands.py" "/usr/local/bin/vesper-commands" 0755
install_file "vesper-commands/vesper-commands.desktop" "/usr/share/applications/vesper-commands.desktop" 0644
install_file "cli/vesper-diagnostics" "/usr/local/bin/vesper-diagnostics" 0755
install_file "cli/vesper-pkg" "/usr/local/bin/vesper-pkg" 0755
install_file "vesper-store/vesper-store.py" "/usr/local/bin/vesper-store" 0755
install_file "vesper-store/catalog.json" "/usr/share/vesper-store/catalog.json" 0644
install_file "vesper-store/vesper-store.desktop" "/usr/share/applications/vesper-store.desktop" 0644
mkdir -p /usr/share/vesper/branding
install_file "config/branding/vesper-logo.svg" /usr/share/vesper/branding/vesper-logo.svg
for widget in island dock clock; do
    dest="/usr/share/vesper/plasma-widgets/org.vesper.${widget}"
    mkdir -p "$dest/contents/ui"
    install_file "config/plasma-widgets/org.vesper.${widget}/metadata.desktop" "$dest/metadata.desktop"
    install_file "config/plasma-widgets/org.vesper.${widget}/contents/ui/main.qml" "$dest/contents/ui/main.qml"
done
mkdir -p /usr/share/vesper/plasma-wallpapers/org.vesper.eclipse/contents/ui
install_file "config/plasma-wallpapers/org.vesper.eclipse/metadata.desktop" /usr/share/vesper/plasma-wallpapers/org.vesper.eclipse/metadata.desktop
install_file "config/plasma-wallpapers/org.vesper.eclipse/contents/ui/main.qml" /usr/share/vesper/plasma-wallpapers/org.vesper.eclipse/contents/ui/main.qml
# Configuration schemas and pages are required for persistent native settings.
for resource in \
    plasma-widgets/org.vesper.dock/contents/config/main.xml \
    plasma-widgets/org.vesper.dock/contents/config/config.qml \
    plasma-widgets/org.vesper.dock/contents/ui/configAppearance.qml \
    plasma-wallpapers/org.vesper.eclipse/contents/config/main.xml \
    plasma-wallpapers/org.vesper.eclipse/contents/ui/config.qml; do
    mkdir -p "/usr/share/vesper/$(dirname "$resource")"
    install_file "config/$resource" "/usr/share/vesper/$resource"
done
mkdir -p /usr/share/vesper/plasma-theme/widgets
install_file "config/plasma-theme/metadata.desktop" /usr/share/vesper/plasma-theme/metadata.desktop
install_file "config/plasma-theme/widgets/panel-background.svg" /usr/share/vesper/plasma-theme/widgets/panel-background.svg
install_file "config/plasma-vesper-layout.js" "/usr/share/vesper/plasma-vesper-layout.js" 0644
install_file "config/vesper-performance.sh" "/usr/share/vesper/vesper-performance.sh" 0755
install_file "config/vesper-macos-theme.sh" "/usr/share/vesper/vesper-macos-theme.sh" 0755
install_file "config/setup-compat-layers.sh" "/usr/share/vesper/setup-compat-layers.sh" 0755

if [[ -d "${SCRIPT_DIR}/wallpapers" ]]; then
    cp -f "${SCRIPT_DIR}/wallpapers/"*.jpg /usr/share/backgrounds/vesper/ 2>/dev/null || true
fi

install_file "config/setup-chromium.sh" "/usr/share/vesper/setup-chromium.sh" 0755
bash /usr/share/vesper/setup-chromium.sh

log "Enabling Flatpak / Flathub..."
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo || true

if [[ "${VESPER_SKIP_LAYERS:-1}" != "1" ]]; then
    log "Setting up Windows (Wine/Bottles) and Android (Waydroid) compatibility layers..."
    /usr/share/vesper/setup-compat-layers.sh all || true
fi

if [[ "${VESPER_SKIP_THEME:-0}" != "1" ]]; then
    log "Installing native Plasma appearance defaults..."
    apt-get install -y qdbus qtchooser libqt5dbus5 plasma-workspace plasma-desktop qml-module-qtquick-controls2 kcalc plasma-systemmonitor breeze breeze-icon-theme zenity
    if [[ ! -s /usr/share/backgrounds/vesper/obsidian-bloom.jpg ]]; then
        curl -fSL "https://raw.githubusercontent.com/ShivyNimy/Vesper/main/public/wallpapers/obsidian-bloom.jpg" -o /usr/share/backgrounds/vesper/obsidian-bloom.jpg
    fi
    /usr/share/vesper/vesper-macos-theme.sh --install-system
fi

cat <<'DONE'

✓ Vesper OS 1.0 "Twilight" environment installed!

Quick commands:
  • Launch Vesper Store:     vesper-store
  • Search all stores (CLI): vesper-pkg search spotify
  • Check layer status:      vesper-pkg status
  • Install .exe / .apk:     vesper-pkg install ./app.exe  |  ./app.apk
  • Initialize Waydroid:     sudo waydroid init

Log out and back in to apply the full macOS-inspired panel & blur effects.
DONE
