#!/bin/bash
# Disposable Debian container only. Does not alter the runner's boot manager.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y sddm qml-module-qtquick-controls2 qml-module-qtquick-layouts qml-module-qtquick-window2 libqt5svg5 xvfb xauth dbus-x11 xdotool imagemagick live-config python3 python3-pyqt5 python3-pyqt5.qtquick plymouth plymouth-themes grub-common
# Check that Debian's shipped user creation component consumes this variable.
grep -q 'LIVE_USER_FULLNAME' /lib/live/config/0030-user-setup
. os-builder/config/live/10-vesper.conf
test "$LIVE_USER_FULLNAME" = 'Vesper Live User'
mkdir -p /usr/share/vesper/boot-assets /usr/share/icons/hicolor/scalable/apps /usr/share/backgrounds/vesper /workspace/boot-results
cp -R os-builder/config/{os-release,boot,plymouth,sddm,look-and-feel} /usr/share/vesper/boot-assets/
cp os-builder/config/branding/vesper-logo.svg /usr/share/icons/hicolor/scalable/apps/
cp public/wallpapers/obsidian-bloom.jpg /usr/share/backgrounds/vesper/
python3 os-builder/config/apply-boot-branding.py --apply --desktop plasma | tee /workspace/boot-results/apply.log
# Assert system package diversion, config identity, and fallback/recovery settings.
dpkg-divert --list /etc/os-release | grep vesper-debian
grep -q '^ID_LIKE=debian' /etc/os-release
grep -q '^ShowDelay=0' /etc/plymouth/plymouthd.conf
plymouth-set-default-theme vesper
plymouth-set-default-theme | grep '^vesper$'
grub-script-check os-builder/config/grub/grub.cfg
bash -c 'GRUB_CMDLINE_LINUX_DEFAULT="nomodeset"; . os-builder/config/boot/99-vesper.cfg; test "$GRUB_CMDLINE_LINUX_DEFAULT" = "nomodeset quiet splash"; test "$GRUB_DISABLE_RECOVERY" = false'
useradd -m tester
chown -R tester:tester /workspace/boot-results
runuser -u tester -- env QT_QUICK_BACKEND=software xvfb-run -a -s '-screen 0 1280x800x24' dbus-run-session -- bash <<'SESSION'
set -euo pipefail
python3 /workspace/os-builder/tests/greeter-interaction.py
sddm-greeter --test-mode --theme /usr/share/sddm/themes/vesper > /workspace/boot-results/sddm.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 6
kill -0 "$pid"
import -window root /workspace/boot-results/login.png
# Interact with the test greeter; this intentionally does not test PAM or passwords.
xdotool key Tab Tab
sleep 1
if grep -E 'is not a type|is not defined|Cannot assign|Error loading|failed to load|TypeError|SyntaxError' /workspace/boot-results/sddm.log; then exit 1; fi
printf 'PASS: SDDM test-mode greeter remained alive and rendered without detected QML errors. Real PAM login not tested.\n'
SESSION
chmod -R a+rX /workspace/boot-results
