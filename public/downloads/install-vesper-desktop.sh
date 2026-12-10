#!/bin/bash
# GNOME-based Vesper installer. Use the complete extracted builder kit.
# Existing desktop packages are retained for rollback, not purged mid-session.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run: sudo bash $0" >&2; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
[[ -f "$HERE/config/setup-gnome.sh" && -d "$HERE/vesper-commands" ]] || {
    echo 'Extract the complete latest builder kit; the standalone installer is no longer sufficient.' >&2; exit 1;
}
WALLPAPERS="$HERE/wallpapers"
[[ -d "$WALLPAPERS" ]] || WALLPAPERS="$HERE/../public/wallpapers"
test -s "$WALLPAPERS/obsidian-bloom.jpg"
apt-get update
apt-get install -y gnome-shell gnome-session gnome-settings-daemon gnome-control-center \
    gdm3 gnome-shell-extension-dashtodock gnome-tweaks nautilus gnome-terminal \
    gnome-text-editor gnome-calculator gnome-system-monitor file-roller \
    xdg-desktop-portal-gnome xdg-desktop-portal-gtk dconf-cli adwaita-icon-theme \
    gnome-software gnome-software-plugin-flatpak flatpak fonts-inter fonts-jetbrains-mono \
    python3 python3-gi gir1.2-gtk-4.0 gir1.2-adw-1 zenity curl ca-certificates zram-tools
install -d /usr/local/bin /usr/share/vesper /usr/share/vesper-store /usr/share/applications /usr/share/backgrounds/vesper
for command in vesper-pkg vesper-install-file vesper-diagnostics vesper-display-recovery; do
    install -m 0755 "$HERE/cli/$command" "/usr/local/bin/$command"
done
install -m 0755 "$HERE/vesper-store/vesper-store.py" /usr/local/bin/vesper-store
install -m 0644 "$HERE/vesper-store/catalog.json" /usr/share/vesper-store/catalog.json
install -m 0644 "$HERE/vesper-store/vesper-store.desktop" /usr/share/applications/
install -m 0755 "$HERE/vesper-commands/vesper-commands.py" /usr/local/bin/vesper-commands
install -m 0644 "$HERE/vesper-commands/vesper-commands.desktop" /usr/share/applications/
install -m 0644 "$HERE/config/vesper-install-file.desktop" /usr/share/applications/
cp -R "$HERE/config/branding" /usr/share/vesper/
install -m 0644 "$WALLPAPERS/obsidian-bloom.jpg" /usr/share/backgrounds/vesper/
install -d /usr/share/gnome-shell/extensions
cp -R "$HERE/config/gnome-extensions/vesper-connectivity@vesper" /usr/share/gnome-shell/extensions/
install -m 0755 "$HERE/config/setup-gnome.sh" /usr/share/vesper/setup-gnome.sh
install -m 0755 "$HERE/config/setup-low-memory.sh" /usr/share/vesper/setup-low-memory.sh
/usr/share/vesper/setup-low-memory.sh apply
systemctl enable zramswap.service || true
install -m 0755 "$HERE/config/vesper-gnome-performance.sh" /usr/share/vesper/vesper-performance.sh
/usr/share/vesper/setup-gnome.sh
install -m 0755 "$HERE/config/setup-chromium.sh" /usr/share/vesper/setup-chromium.sh
bash /usr/share/vesper/setup-chromium.sh
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
# Let Debian's display-manager selector back up/manage the selection normally.
# Never stop the current graphical session or purge its desktop automatically.
printf '\nGNOME installed. To select GDM for the next boot, run: sudo dpkg-reconfigure gdm3\n'
printf 'Save work and reboot; select GNOME at login. Existing KDE packages remain for rollback.\n'
printf 'Boot branding is separate: sudo bash update-boot-branding.sh\n'
