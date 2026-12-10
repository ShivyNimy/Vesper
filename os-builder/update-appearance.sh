#!/bin/bash
# GNOME defaults updater, not a desktop-environment migration tool.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run: sudo bash $0" >&2; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
command -v gnome-shell >/dev/null || { echo 'This kit now targets GNOME. Run install-vesper-desktop.sh from the full builder kit first.' >&2; exit 1; }
WALLPAPERS="$HERE/wallpapers"
[[ -d "$WALLPAPERS" ]] || WALLPAPERS="$HERE/../public/wallpapers"
test -s "$WALLPAPERS/obsidian-bloom.jpg"
apt-get install -y dconf-cli gnome-shell-extension-dashtodock gnome-tweaks fonts-inter fonts-jetbrains-mono
install -d /usr/share/vesper /usr/share/backgrounds/vesper
cp -R "$HERE/config/branding" /usr/share/vesper/
install -m 0644 "$WALLPAPERS/obsidian-bloom.jpg" /usr/share/backgrounds/vesper/
install -d /usr/share/gnome-shell/extensions
cp -R "$HERE/config/gnome-extensions/vesper-connectivity@vesper" /usr/share/gnome-shell/extensions/
install -m 0755 "$HERE/config/setup-gnome.sh" /usr/share/vesper/setup-gnome.sh
install -m 0755 "$HERE/config/vesper-gnome-performance.sh" /usr/share/vesper/vesper-performance.sh
/usr/share/vesper/setup-gnome.sh
printf '\nGNOME defaults updated. Existing user preferences take precedence. Log out/in to load extensions.\n'
