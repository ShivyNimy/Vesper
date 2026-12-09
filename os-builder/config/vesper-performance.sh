#!/usr/bin/env bash
# Per-user, reversible Plasma profile. No panel/wallpaper reset or root settings.
set -euo pipefail
[[ $EUID -ne 0 ]] || { echo 'Run as your desktop user, without sudo.' >&2; exit 1; }
state="${XDG_STATE_HOME:-$HOME/.local/state}/vesper"
config="${XDG_CONFIG_HOME:-$HOME/.config}"
view="${XDG_DATA_HOME:-$HOME/.local/share}/dolphin/view_properties/global/.directory"
mode=${1:---auto}
if [[ $mode == --auto ]]; then
    [[ ! -f "$state/performance-profile" ]] || exit 0
    ram=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)
    (( ram <= 4500000 )) || exit 0
    mode=low
fi
[[ $mode == low || $mode == restore ]] || { echo 'Usage: vesper-performance.sh [low|restore|--auto]'; exit 1; }
mkdir -p "$state" "$config"
backup="$state/performance-backup"
files=(kwinrc baloofilerc ksmserverrc dolphinrc)
if [[ $mode == restore ]]; then
    [[ -d "$backup" ]] || { echo 'No saved profile to restore.'; exit 1; }
    for file in "${files[@]}"; do
        if [[ -f "$backup/$file" ]]; then cp -p "$backup/$file" "$config/$file";
        elif [[ -f "$backup/$file.absent" ]]; then rm -f "$config/$file"; fi
    done
    if [[ -f "$backup/dolphin-view" ]]; then
        mkdir -p "$(dirname "$view")"; cp -p "$backup/dolphin-view" "$view"
    elif [[ -f "$backup/dolphin-view.absent" ]]; then rm -f "$view"; fi
    echo restored > "$state/performance-profile"
else
    # Extend older backups without replacing their saved settings.
    if [[ -d "$backup" && ! -f "$backup/dolphinrc" && ! -f "$backup/dolphinrc.absent" ]]; then
        if [[ -f "$config/dolphinrc" ]]; then cp -p "$config/dolphinrc" "$backup/";
        else touch "$backup/dolphinrc.absent"; fi
    fi
    if [[ ! -d "$backup" ]]; then
        mkdir -p "$backup"
        for file in "${files[@]}"; do
            if [[ -f "$config/$file" ]]; then cp -p "$config/$file" "$backup/";
            else touch "$backup/$file.absent"; fi
        done
    fi
    if [[ ! -f "$backup/dolphin-view" && ! -f "$backup/dolphin-view.absent" ]]; then
        if [[ -f "$view" ]]; then cp -p "$view" "$backup/dolphin-view";
        else touch "$backup/dolphin-view.absent"; fi
    fi
    for effect in blur contrast magiclamp wobblywindows; do
        kwriteconfig5 --file kwinrc --group Plugins --key "${effect}Enabled" false
    done
    # Avoid HDD indexing and reopening a previous session's heavy applications.
    kwriteconfig5 --file baloofilerc --group 'Basic Settings' --key 'Indexing-Enabled' false
    kwriteconfig5 --file ksmserverrc --group General --key loginMode emptySession
    # Directory thumbnails can hammer an HDD full of videos/photos. Files remain
    # accessible; users can re-enable previews in Dolphin on demand.
    mkdir -p "$(dirname "$view")"
    kwriteconfig5 --file dolphinrc --group General --key GlobalViewProps true
    kwriteconfig5 --file "$view" --group Dolphin --key PreviewsShown false
    command -v balooctl >/dev/null && balooctl suspend || true
    echo low > "$state/performance-profile"
fi
QT_SELECT=qt5 qdbus org.kde.KWin /KWin reconfigure 2>/dev/null || true
echo "Performance profile: $mode. Log out/in to apply all changes. Dock, wallpaper and clock are unchanged."
