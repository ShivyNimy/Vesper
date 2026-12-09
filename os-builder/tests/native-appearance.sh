#!/usr/bin/env bash
# Real Plasma 5.27 session smoke test in a disposable Debian container.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y plasma-desktop plasma-workspace kwin-x11 qdbus qtchooser libqt5dbus5 breeze breeze-icon-theme fonts-inter fonts-jetbrains-mono chromium konsole dolphin kate python3-gi gir1.2-gtk-4.0 gir1.2-adw-1 xdotool qml-module-qtquick-controls2 kcalc plasma-systemmonitor xvfb xauth dbus-x11 imagemagick
install -d /usr/share/vesper /usr/share/backgrounds/vesper
cp -R os-builder/config/plasma-widgets os-builder/config/plasma-theme os-builder/config/plasma-wallpapers /usr/share/vesper/
install -m 0755 os-builder/config/vesper-performance.sh /usr/share/vesper/vesper-performance.sh
cp -R os-builder/config/branding /usr/share/vesper/
install -m 0755 os-builder/config/vesper-macos-theme.sh /usr/share/vesper/vesper-macos-theme.sh
install -m 0644 os-builder/config/plasma-vesper-layout.js /usr/share/vesper/plasma-vesper-layout.js
install -m 0644 public/wallpapers/obsidian-bloom.jpg /usr/share/backgrounds/vesper/obsidian-bloom.jpg
/usr/share/vesper/vesper-macos-theme.sh --install-system
mkdir -p /usr/share/vesper/boot-assets
cp -R os-builder/config/{os-release,boot,plymouth,sddm,look-and-feel} /usr/share/vesper/boot-assets/
python3 os-builder/config/apply-boot-branding.py --apply --desktop plasma
install -m 0755 os-builder/vesper-store/vesper-store.py /usr/local/bin/vesper-store
install -d /usr/share/vesper-store
install -m 0644 os-builder/vesper-store/catalog.json /usr/share/vesper-store/catalog.json
install -m 0644 os-builder/vesper-store/vesper-store.desktop /usr/share/applications/vesper-store.desktop
install -m 0644 os-builder/config/vesper-install-file.desktop /usr/share/applications/vesper-install-file.desktop
install -m 0755 os-builder/cli/vesper-install-file /usr/local/bin/vesper-install-file
useradd -m -s /bin/bash tester
mkdir -p /workspace/appearance-results /tmp/runtime-tester
chown tester:tester /workspace/appearance-results /tmp/runtime-tester
chmod 700 /tmp/runtime-tester
runuser -u tester -- env XDG_RUNTIME_DIR=/tmp/runtime-tester QT_SELECT=qt5 LIBGL_ALWAYS_SOFTWARE=1 QT_QUICK_BACKEND=software xvfb-run -a -s '-screen 0 1280x800x24' dbus-run-session -- bash <<'SESSION'
set -euo pipefail
trap 'cp -r "$HOME/.local/state/vesper" /workspace/appearance-results/state 2>/dev/null || true; cp "$HOME/.config/plasma-org.kde.plasma.desktop-appletsrc" /workspace/appearance-results/ 2>/dev/null || true' EXIT
kwin_x11 --replace > /workspace/appearance-results/kwin.log 2>&1 &
plasmashell > /workspace/appearance-results/plasma.log 2>&1 &
# Prove the NEW profile starts with Vesper, before the repair/reset script runs.
initial_ok=false
for attempt in $(seq 1 30); do
    initial=$(qdbus org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript 'var p=panels(); for(var i=0;i<p.length;i++){var w=p[i].widgets();for(var j=0;j<w.length;j++)print(w[j].type);}' 2>/dev/null || true)
    if [[ "$initial" == *org.vesper.island* && "$initial" == *org.vesper.dock* ]]; then initial_ok=true; break; fi
    sleep 1
done
$initial_ok || { echo 'Initial look-and-feel did not create the Vesper desktop' >&2; exit 1; }
printf '%s\n' "$initial" > /workspace/appearance-results/initial-layout.txt
/usr/share/vesper/vesper-macos-theme.sh --force
/usr/share/vesper/vesper-performance.sh low
test "$(kreadconfig5 --file kwinrc --group Plugins --key blurEnabled)" = false
test "$(kreadconfig5 --file baloofilerc --group 'Basic Settings' --key 'Indexing-Enabled')" = false
sleep 15
{ free -m; ps -eo comm,rss,%cpu --sort=-rss | head -25; } > /workspace/appearance-results/resource-snapshot.txt
import -window root /workspace/appearance-results/desktop.png
# Actual pointer interaction with the dock: terminal is the fourth slot at 1280px.
xdotool mousemove 547 755
sleep 1
import -window root /workspace/appearance-results/dock-hover.png
xdotool click 1
for attempt in $(seq 1 15); do
    if xdotool search --class konsole > /workspace/appearance-results/terminal-windows.txt; then break; fi
    sleep 1
done
test -s /workspace/appearance-results/terminal-windows.txt
printf '::notice title=Native dock interaction::PASS: clicking the native animated dock launched a real Konsole window.\n'
# Read back actual session state, not merely generated settings files.
result=$(qdbus org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript 'var p=panels(); print(p.length); for(var i=0;i<p.length;i++) print(p[i].location);')
printf '%s\n' "$result" | tee /workspace/appearance-results/panels.txt
[[ "$result" == *top* && "$result" == *bottom* ]]
test -f "$HOME/.local/state/vesper/twilight-native-v3"
qdbus org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell.evaluateScript 'var p=panels(); for(var i=0;i<p.length;i++){ var w=p[i].widgets(); for(var j=0;j<w.length;j++) print(w[j].type); }' | tee /workspace/appearance-results/widgets.txt
# Subsequent first login must preserve the user's customized session.
/usr/share/vesper/vesper-macos-theme.sh --first-login
if grep -E '(org.vesper.*main.qml:[0-9]+:[0-9]+:|main.qml:.*(is not a type|is not defined|Cannot assign))' /workspace/appearance-results/plasma.log; then
    echo 'Native QML failed to load' >&2
    exit 1
fi
printf '::notice title=Native appearance::PASS: Plasma 5.27 applied the layout in a real user session; top and bottom panels read back successfully. Screenshot artifact attached.\n'
SESSION
# The disposable desktop user owns private config files; allow the CI uploader
# to read the captured test-only evidence (no user credentials in this session).
chmod -R a+rX /workspace/appearance-results
