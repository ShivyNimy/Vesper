#!/usr/bin/env bash
# Vesper OS 1.0 "Twilight" — Universal Live App Store & Compatibility Layer Installer
# Gives Vesper Store live access to:
#   1. Linux Native:      APT (~64,000+ Debian pkgs) + Flatpak / Flathub (~2,800+ apps)
#   2. Windows / MS Store: Wine + 32-bit multiarch + DXVK + Bottles + Lutris + Heroic
#   3. Android / Play Store: Waydroid container + Aurora Store (live Play Store catalog,
#                            1.58M–3.95M apps via anonymous access) + F-Droid (~4,000 FOSS apps)
#                            OR official Google Play Store via `waydroid init -s GAPPS`.
#
# Legal & compatibility note: Proprietary Google Play Services and Microsoft Store UWP
# binaries cannot be redistributed inside an open-source ISO. Kernel anti-cheat games
# and strict Play Integrity / hardware-attested banking apps may not run under Wine/Waydroid.

set -euo pipefail

log()  { printf "\033[1;35m[vesper-layers]\033[0m %s\n" "$*"; }
warn() { printf "\033[1;33m[vesper-layers]\033[0m %s\n" "$*"; }

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
    echo "Please run as root (e.g. sudo $0 [all|flatpak|windows|android|aurora])" >&2
    exit 1
fi

setup_flatpak() {
    log "1/4 Configuring Flatpak + Flathub (live Linux app catalog)..."
    apt-get update -qq
    apt-get install -y -qq flatpak ca-certificates curl gnupg fuse3 libfuse2
    flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
    flatpak install -y --noninteractive flathub com.github.tchx84.Flatseal || true
    log "Flathub enabled."
}

setup_windows_layer() {
    log "2/4 Configuring Windows layer (Wine + i386 + DXVK + Bottles + Lutris + Heroic)..."
    dpkg --add-architecture i386 || true
    apt-get update -qq
    apt-get install -y -qq wine wine64 wine32:i386 winetricks mesa-vulkan-drivers vulkan-tools cabextract || \
        apt-get install -y -qq wine winetricks

    if command -v flatpak >/dev/null 2>&1; then
        for app in \
            com.usebottles.bottles \
            net.lutris.Lutris \
            com.heroicgameslauncher.hgl; do
            flatpak install -y --noninteractive flathub "$app" || \
                warn "Skipped ${app}; install later with: flatpak install flathub ${app}"
        done
    fi
    log "Windows Wine/Bottles/Lutris/Heroic runtime ready."
}

setup_android_layer() {
    log "3/4 Configuring Android container runtime (Waydroid)..."
    local distro_codename
    distro_codename="$(lsb_release -cs 2>/dev/null || echo bookworm)"

    curl -fsSL https://repo.waydro.id/waydroid.gpg -o /usr/share/keyrings/waydroid.gpg || {
        warn "Could not reach repo.waydro.id; skipping Waydroid repository setup."
        return 0
    }
    echo "deb [signed-by=/usr/share/keyrings/waydroid.gpg] https://repo.waydro.id/ ${distro_codename} main" \
        > /etc/apt/sources.list.d/waydroid.list

    apt-get update -qq
    apt-get install -y -qq waydroid || {
        warn "Waydroid package unavailable for codename '${distro_codename}'."
        return 0
    }

    if [[ -e /dev/binder || -e /dev/binderfs ]] || modprobe binder_linux 2>/dev/null; then
        log "Linux kernel binder_linux module active."
    else
        warn "binder_linux module not active yet (requires standard Debian/Ubuntu kernel on Wayland)."
    fi

    cat <<'NOTE'
[vesper-layers] Waydroid installed! Choose how to connect the full Google Play Store:
  Option A — Open-source Android + Aurora Store (anonymous live Play Store catalog):
      sudo waydroid init
      sudo systemctl enable --now waydroid-container
      waydroid session start &
      sudo /usr/share/vesper/setup-compat-layers.sh aurora

  Option B — Official Google Play Store (Google account + device ID registration):
      sudo waydroid init -s GAPPS
      sudo systemctl enable --now waydroid-container
NOTE
}

setup_aurora_and_fdroid() {
    log "4/4 Fetching Aurora Store (live Google Play client) & F-Droid into Waydroid..."
    if ! command -v waydroid >/dev/null 2>&1; then
        echo "Waydroid is not installed. Run: sudo $0 android" >&2
        exit 1
    fi

    local tmpdir
    tmpdir="$(mktemp -d)"
    trap 'rm -rf "$tmpdir"' RETURN

    # F-Droid official stable APK
    if curl -fsSL "https://f-droid.org/F-Droid.apk" -o "${tmpdir}/fdroid.apk"; then
        waydroid app install "${tmpdir}/fdroid.apk" || warn "Start 'waydroid session start' first, then re-run."
        log "Installed F-Droid."
    else
        warn "Could not download F-Droid.apk."
    fi

    # Aurora Store from F-Droid repository (queries official F-Droid index API)
    local aurora_url
    aurora_url="$(python3 - <<'PY' || true
import json, urllib.request
with urllib.request.urlopen("https://f-droid.org/api/v1/packages/com.aurora.store", timeout=15) as r:
    data = json.load(r)
code = data.get("suggestedVersionCode")
if code:
    print(f"https://f-droid.org/repo/com.aurora.store_{code}.apk")
PY
)"
    if [[ -n "$aurora_url" ]] && curl -fsSL "$aurora_url" -o "${tmpdir}/aurora.apk"; then
        waydroid app install "${tmpdir}/aurora.apk" || warn "Start 'waydroid session start' first, then re-run."
        log "Installed Aurora Store (live access to full Google Play Store catalog!)."
    else
        warn "Could not auto-fetch Aurora Store APK; install it directly inside F-Droid."
    fi
}

main() {
    local mode="${1:-all}"
    case "$mode" in
        all)
            setup_flatpak
            setup_windows_layer
            setup_android_layer
            ;;
        linux|flatpak)    setup_flatpak ;;
        windows|wine)     setup_windows_layer ;;
        android|waydroid) setup_android_layer ;;
        aurora|play)      setup_aurora_and_fdroid ;;
        *)
            echo "Usage: $0 [all|flatpak|windows|android|aurora]" >&2
            exit 1
            ;;
    esac
    log "Done!"
}

main "$@"
