#!/usr/bin/env bash
# Update ONLY appearance on an existing Debian 12 / Vesper Plasma desktop.
# Run from the extracted builder kit: sudo bash update-appearance.sh
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[[ $EUID -eq 0 ]] || { echo 'Run: sudo bash update-appearance.sh' >&2; exit 1; }
[[ -f "$HERE/config/plasma-vesper-layout.js" ]] || { echo 'Extract the entire kit first.' >&2; exit 1; }
WALLPAPERS="$HERE/wallpapers"
[[ -d "$WALLPAPERS" ]] || WALLPAPERS="$HERE/../public/wallpapers"
test -s "$WALLPAPERS/obsidian-bloom.jpg"
apt-get update
apt-get install -y qdbus qtchooser libqt5dbus5 plasma-workspace plasma-desktop qml-module-qtquick-controls2 kcalc plasma-systemmonitor breeze breeze-icon-theme fonts-inter fonts-jetbrains-mono zenity
install -d /usr/share/vesper /usr/share/backgrounds/vesper
cp -R "$HERE/config/plasma-widgets" "$HERE/config/plasma-theme" "$HERE/config/plasma-wallpapers" /usr/share/vesper/
install -m 0755 "$HERE/config/vesper-performance.sh" /usr/share/vesper/vesper-performance.sh
cp -R "$HERE/config/branding" /usr/share/vesper/
install -m 0755 "$HERE/config/vesper-macos-theme.sh" /usr/share/vesper/vesper-macos-theme.sh
install -m 0644 "$HERE/config/plasma-vesper-layout.js" /usr/share/vesper/plasma-vesper-layout.js
install -m 0644 "$WALLPAPERS/obsidian-bloom.jpg" /usr/share/backgrounds/vesper/obsidian-bloom.jpg
/usr/share/vesper/vesper-macos-theme.sh --install-system
printf '\nAppearance update installed. Log out and back in to apply it.\nOr run this in a terminal as your NORMAL user (without sudo):\n  /usr/share/vesper/vesper-macos-theme.sh --ask\n'
