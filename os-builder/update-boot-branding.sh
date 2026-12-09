#!/bin/bash
# Explicit full boot update, separate from the appearance-only updater.
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Run: sudo bash $0" >&2; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
for command in python3 dpkg-divert update-initramfs; do
    command -v "$command" >/dev/null || { echo "Missing dependency: $command" >&2; exit 1; }
done
[[ -d /usr/share/sddm ]] || { echo 'Install SDDM first. This updater does not switch display managers.' >&2; exit 1; }
[[ -f /usr/share/icons/hicolor/scalable/apps/vesper-logo.svg ]] || { echo 'Apply update-appearance.sh first to install the Vesper logo and native desktop widgets.' >&2; exit 1; }
install -d /usr/share/vesper/boot-assets
for asset in os-release boot plymouth sddm look-and-feel; do
    cp -R "$HERE/config/$asset" /usr/share/vesper/boot-assets/
done
install -m 0755 "$HERE/config/apply-boot-branding.py" /usr/share/vesper/apply-boot-branding.py
python3 /usr/share/vesper/apply-boot-branding.py --apply --refresh
printf '\nBoot branding updated. Do not restart SDDM during your work. Save files, then reboot when ready.\nKeep the backup directory printed above for rollback.\n'
