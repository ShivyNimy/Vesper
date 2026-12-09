#!/usr/bin/env bash
# Native Plasma 5.27 setup. Never configure /root or fetch unpinned themes at boot.
set -euo pipefail
VERSION=twilight-native-v3
ASSETS=/usr/share/vesper
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/vesper"
CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}"

if [[ "${1:-}" == --install-system ]]; then
    [[ $EUID -eq 0 ]] || { echo 'System setup requires sudo.' >&2; exit 1; }
    test -s "$ASSETS/plasma-vesper-layout.js"
    test -d "$ASSETS/plasma-widgets/org.vesper.dock"
    install -d /usr/share/icons/hicolor/scalable/apps
    install -m 0644 "$ASSETS/branding/vesper-logo.svg" /usr/share/icons/hicolor/scalable/apps/vesper-logo.svg
    gtk-update-icon-cache -f -t /usr/share/icons/hicolor 2>/dev/null || true
    install -d /usr/share/plasma/wallpapers
    cp -R "$ASSETS/plasma-wallpapers/"* /usr/share/plasma/wallpapers/
    install -d /usr/share/plasma/plasmoids /usr/share/plasma/desktoptheme/vesper-glass
    cp -R "$ASSETS/plasma-widgets/"* /usr/share/plasma/plasmoids/
    cp -R "$ASSETS/plasma-theme/"* /usr/share/plasma/desktoptheme/vesper-glass/
    test -s /usr/share/backgrounds/vesper/obsidian-bloom.jpg
    mkdir -p /etc/xdg/autostart /usr/share/applications
    cat > /etc/xdg/autostart/vesper-appearance.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=Vesper Desktop Appearance
Exec=/usr/share/vesper/vesper-macos-theme.sh --first-login
OnlyShowIn=KDE;
X-KDE-autostart-phase=2
NoDisplay=true
EOF
    cat > /usr/share/applications/vesper-appearance.desktop <<'EOF'
[Desktop Entry]
Type=Application
Name=Apply Vesper Appearance
Comment=Restore the Vesper wallpaper, top bar, floating dock and window controls (backs up current settings)
Exec=/usr/share/vesper/vesper-macos-theme.sh --ask
Icon=preferences-desktop-theme
Terminal=false
Categories=Settings;DesktopSettings;
OnlyShowIn=KDE;
EOF
    mkdir -p /etc/skel/.config/autostart
    cp /etc/xdg/autostart/vesper-appearance.desktop /etc/skel/.config/autostart/
    echo 'Vesper appearance registered for each user’s first Plasma login.'
    exit 0
fi

[[ $EUID -ne 0 ]] || { echo 'Run in your normal Plasma session, not with sudo.' >&2; exit 1; }
mkdir -p "$STATE" "$CONFIG"
exec 9>"$STATE/appearance.lock"
flock -n 9 || exit 0
if [[ "${1:-}" != --force && "${1:-}" != --ask && -f "$STATE/$VERSION" ]]; then
    [[ ! -x "$ASSETS/vesper-performance.sh" ]] || "$ASSETS/vesper-performance.sh" --auto
    exit 0
fi
if [[ "${1:-}" == --ask ]]; then
    zenity --question --title='Apply Vesper appearance?' --text='This replaces your panels and wallpaper. Your current configuration will be backed up in ~/.local/state/vesper. Continue?' || exit 0
fi
exec >>"$STATE/appearance.log" 2>&1
printf '\nVesper appearance %s — %s\n' "$VERSION" "$(date -Is)"
export QT_SELECT=qt5
DBUS=$(command -v qdbus || command -v qdbus-qt5 || true)
[[ -n "$DBUS" ]] || { echo 'qdbus missing; layout not applied.'; exit 1; }
command -v kwriteconfig5 >/dev/null
command -v plasma-apply-colorscheme >/dev/null
test -s "$ASSETS/plasma-vesper-layout.js"
test -s /usr/share/backgrounds/vesper/obsidian-bloom.jpg

# Wait for Plasma's DBus endpoint after autologin; do not mark success prematurely.
ready=false
for attempt in $(seq 1 45); do
    if "$DBUS" org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript 'print(desktops().length)' 2>/dev/null | grep -Eq '[1-9]'; then
        ready=true; break
    fi
    sleep 2
done
$ready || { echo 'Plasma not ready; will retry at next login.'; exit 1; }
backup="$STATE/backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
for file in plasma-org.kde.plasma.desktop-appletsrc plasmarc kdeglobals kwinrc kglobalshortcutsrc; do
    [[ ! -f "$CONFIG/$file" ]] || cp -p "$CONFIG/$file" "$backup/"
done
# Refresh the plugin registry after installing/updating native widgets.
kbuildsycoca5 --noincremental || true
plasma-apply-colorscheme BreezeDark
kwriteconfig5 --file plasmarc --group Theme --key name vesper-glass
kwriteconfig5 --file kdeglobals --group General --key font 'Inter,10,-1,5,400,0,0,0,0,0'
kwriteconfig5 --file kdeglobals --group General --key fixed 'JetBrains Mono,10,-1,5,400,0,0,0,0,0'
kwriteconfig5 --file kdeglobals --group Icons --key Theme breeze-dark
kwriteconfig5 --file kdeglobals --group General --key AccentColor '124,140,255'
kwriteconfig5 --file kdeglobals --group KDE --key AnimationDurationFactor 0.75
kwriteconfig5 --file kwinrc --group org.kde.kdecoration2 --key ButtonsOnLeft XIA
kwriteconfig5 --file kwinrc --group org.kde.kdecoration2 --key ButtonsOnRight ''
kwriteconfig5 --file kwinrc --group org.kde.kdecoration2 --key BorderSize None
blur=true
if [[ -f "$STATE/performance-profile" ]] && [[ $(cat "$STATE/performance-profile") == low ]]; then blur=false; fi
kwriteconfig5 --file kwinrc --group Plugins --key blurEnabled "$blur"
kwriteconfig5 --file kwinrc --group Plugins --key magiclampEnabled false
kwriteconfig5 --file kwinrc --group Effect-blur --key BlurStrength 10
kwriteconfig5 --file kwinrc --group Effect-blur --key NoiseStrength 2
kwriteconfig5 --file kglobalshortcutsrc --group org.kde.krunner.desktop --key _launch 'Meta+Space,Alt+F2,KRunner'
# Allow live-config's initial desktop defaults to settle before replacing layout.
if [[ "${1:-}" == --first-login ]]; then sleep 12; fi
result=$("$DBUS" org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript "$(cat "$ASSETS/plasma-vesper-layout.js")")
printf '%s\n' "$result"
[[ "$result" == *VESPER_LAYOUT_APPLIED* ]] || { echo "Layout failed. Backup: $backup"; exit 1; }
"$DBUS" org.kde.KWin /KWin reconfigure || true
# Panel theme may fully reload at next login; settings and layout are now saved.
[[ ! -x "$ASSETS/vesper-performance.sh" ]] || "$ASSETS/vesper-performance.sh" --auto
touch "$STATE/$VERSION"
echo "Applied Vesper native appearance. Backup: $backup"
