#!/bin/bash
# Disposable Debian 12 container only. Nested session is not a GDM/PAM boot test.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y gnome-shell gnome-session gdm3 nautilus gnome-terminal gnome-shell-extension-dashtodock gnome-software gnome-software-plugin-flatpak dconf-cli fonts-inter fonts-jetbrains-mono xvfb xauth dbus-x11 imagemagick python3
install -d /usr/share/vesper /usr/share/backgrounds/vesper /workspace/gnome-results
cp -R os-builder/config/branding /usr/share/vesper/
cp public/wallpapers/obsidian-bloom.jpg /usr/share/backgrounds/vesper/
install -m 0755 os-builder/config/vesper-gnome-performance.sh /usr/share/vesper/vesper-performance.sh
install -d /usr/share/gnome-shell/extensions
cp -R os-builder/config/gnome-extensions/vesper-connectivity@vesper /usr/share/gnome-shell/extensions/
bash os-builder/config/setup-gnome.sh
python3 os-builder/cli/vesper-display-recovery --apply
grep -q "WaylandEnable = false" /etc/gdm3/daemon.conf
# Actual installed extension and service, not merely package-list assertions.
test -s /usr/share/gnome-shell/extensions/dash-to-dock@micxgx.gmail.com/metadata.json
test -s /lib/systemd/system/gdm3.service
cp /lib/systemd/system/gdm3.service /workspace/gnome-results/gdm-unit.txt
# A real GNOME Shell expects both system and session D-Bus. The container
# does not boot systemd, so start its disposable system bus explicitly.
mkdir -p /run/dbus
dbus-daemon --system --fork
# Debian package setup creates this empty directory even though this disposable
# container never booted logind. GNOME checks it to choose its login backend.
# Remove only the EMPTY marker so nested Shell uses its supported dummy backend.
# Never run this script on an installed OS; it is a container-only smoke test.
if [[ -d /run/systemd/seats ]]; then rmdir /run/systemd/seats; fi
useradd -m -s /bin/bash tester
mkdir -p /tmp/runtime-tester
chmod 700 /tmp/runtime-tester
chown tester:tester /tmp/runtime-tester /workspace/gnome-results
runuser -u tester -- env XDG_RUNTIME_DIR=/tmp/runtime-tester LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a -s '-screen 0 1280x800x24' dbus-run-session -- bash <<'SESSION'
set -euo pipefail
# Verify actual GNOME schemas and compiled defaults.
gsettings get org.gnome.desktop.background picture-uri | grep obsidian-bloom
gsettings get org.gnome.shell enabled-extensions | grep dash-to-dock
DCONF_PROFILE=gdm gsettings get org.gnome.login-screen logo | grep vesper-logo
before=$(gsettings get org.gnome.desktop.interface enable-animations)
search_before=$(gsettings get org.gnome.desktop.search-providers disable-external)
/usr/share/vesper/vesper-performance.sh low
test "$(gsettings get org.gnome.desktop.interface enable-animations)" = false
test "$(gsettings get org.gnome.desktop.search-providers disable-external)" = true
test "$(gsettings get org.gnome.nautilus.preferences show-image-thumbnails)" = "'never'"
/usr/share/vesper/vesper-performance.sh restore
test "$(gsettings get org.gnome.desktop.interface enable-animations)" = "$before"
test "$(gsettings get org.gnome.desktop.search-providers disable-external)" = "$search_before"
# Auto mode applies to new accounts on every Vesper machine, not just 4 GiB hosts.
# A user who explicitly restored their profile keeps that opt-out.
/usr/share/vesper/vesper-performance.sh --auto
test "$(cat "${XDG_STATE_HOME:-$HOME/.local/state}/vesper/gnome-performance/applied")" = restore
rm -rf "${XDG_STATE_HOME:-$HOME/.local/state}/vesper/gnome-performance"
/usr/share/vesper/vesper-performance.sh --auto
test "$(gsettings get org.gnome.desktop.interface enable-animations)" = false
test "$(gsettings get org.gnome.desktop.search-providers disable-external)" = true
/usr/share/vesper/vesper-performance.sh restore
test "$(gsettings get org.gnome.desktop.interface enable-animations)" = "$before"
test "$(gsettings get org.gnome.desktop.search-providers disable-external)" = "$search_before"
gnome-shell --nested --wayland > /workspace/gnome-results/shell.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 20
kill -0 "$pid"
gnome-extensions info dash-to-dock@micxgx.gmail.com | tee /workspace/gnome-results/dock.txt
gnome-extensions info vesper-connectivity@vesper | tee /workspace/gnome-results/connectivity.txt
grep -q 'State: ENABLED' /workspace/gnome-results/connectivity.txt
import -window root /workspace/gnome-results/desktop.png
printf 'PASS: GNOME schemas, GDM logo defaults, low-memory restore, nested Shell liveness and dock discovery. Real GDM authentication and ISO boot not tested.\n'
SESSION
chmod -R a+rX /workspace/gnome-results
