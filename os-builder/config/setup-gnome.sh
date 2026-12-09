#!/bin/bash
# System defaults only: existing per-user preferences override them.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo 'Use sudo.' >&2; exit 1; }
ASSETS=/usr/share/vesper
backup="/var/lib/vesper/gnome-backups/$(date +%Y%m%dT%H%M%S%N)"
mkdir -p /etc/dconf/db/gdm.d
mkdir -p "$backup" /etc/dconf/profile /etc/dconf/db/vesper.d /etc/dconf/db/vesper-gdm.d /usr/share/icons/hicolor/scalable/apps
for path in /etc/dconf/profile/user /etc/dconf/profile/gdm /etc/dconf/db/vesper.d/00-desktop /etc/dconf/db/vesper-gdm.d/00-login; do
    if [[ -e "$path" ]]; then cp --parents -p "$path" "$backup/"; else echo "$path" >> "$backup/previously-absent.txt"; fi
done
install -m 0644 "$ASSETS/branding/vesper-logo.svg" /usr/share/icons/hicolor/scalable/apps/vesper-logo.svg
# Do not replace an existing profile or user preferences.
[[ -f /etc/dconf/profile/user ]] || printf 'user-db:user\n' > /etc/dconf/profile/user
grep -qx 'system-db:vesper' /etc/dconf/profile/user || echo 'system-db:vesper' >> /etc/dconf/profile/user
if [[ ! -f /etc/dconf/profile/gdm ]]; then
    printf 'user-db:user\nsystem-db:vesper-gdm\nsystem-db:gdm\nfile-db:/usr/share/gdm/greeter-dconf-defaults\n' > /etc/dconf/profile/gdm
elif ! grep -qx 'system-db:vesper-gdm' /etc/dconf/profile/gdm; then
    # Higher-priority custom defaults immediately after the user database.
    sed -i '1a system-db:vesper-gdm' /etc/dconf/profile/gdm
fi
cat > /etc/dconf/db/vesper.d/00-desktop <<'SETTINGS'
[org/gnome/desktop/background]
picture-uri='file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg'
picture-uri-dark='file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg'
picture-options='zoom'
[org/gnome/desktop/screensaver]
picture-uri='file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg'
[org/gnome/desktop/interface]
color-scheme='prefer-dark'
font-name='Inter 10'
monospace-font-name='JetBrains Mono 10'
icon-theme='Adwaita'
clock-show-weekday=true
[org/gnome/desktop/wm/preferences]
button-layout='close,minimize,maximize:'
[org/gnome/shell]
favorite-apps=['vesper-store.desktop', 'org.gnome.Nautilus.desktop', 'org.gnome.Terminal.desktop', 'chromium.desktop', 'vesper-commands.desktop', 'org.gnome.Settings.desktop']
enabled-extensions=['dash-to-dock@micxgx.gmail.com', 'vesper-connectivity@vesper']
disable-user-extensions=false
[org/gnome/shell/extensions/dash-to-dock]
dock-position='BOTTOM'
extend-height=false
dash-max-icon-size=48
dock-fixed=false
intellihide=true
transparency-mode='FIXED'
background-opacity=0.9
show-trash=false
show-mounts=false
SETTINGS
cat > /etc/dconf/db/vesper-gdm.d/00-login <<'SETTINGS'
[org/gnome/login-screen]
logo='/usr/share/icons/hicolor/scalable/apps/vesper-logo.svg'
banner-message-enable=true
banner-message-text='Welcome to Vesper OS'
[org/gnome/desktop/interface]
clock-show-weekday=true
SETTINGS
dconf update
# The low-memory profile is opt-in per user, automatically considered at first GNOME login.
install -d /etc/xdg/autostart
cat > /etc/xdg/autostart/vesper-gnome-performance.desktop <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Vesper memory profile
Exec=/usr/share/vesper/vesper-performance.sh --auto
OnlyShowIn=GNOME;
NoDisplay=true
DESKTOP
printf 'GNOME defaults installed. Original configuration: %s\n' "$backup"
