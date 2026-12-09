#!/usr/bin/env bash
# Per-user, reversible Plasma profile. No panel/wallpaper reset or root settings.
set -euo pipefail
[[ $EUID -ne 0 ]] || { echo 'Run as your desktop user, without sudo.' >&2; exit 1; }
state="${XDG_STATE_HOME:-$HOME/.local/state}/vesper"
config="${XDG_CONFIG_HOME:-$HOME/.config}"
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
files=(kwinrc baloofilerc ksmserverrc)
if [[ $mode == restore ]]; then
    [[ -d "$backup" ]] || { echo 'No saved profile to restore.'; exit 1; }
    for file in "${files[@]}"; do
        if [[ -f "$backup/$file" ]]; then cp -p "$backup/$file" "$config/$file";
        elif [[ -f "$backup/$file.absent" ]]; then rm -f "$config/$file"; fi
    done
    echo restored > "$state/performance-profile"
else
    if [[ ! -d "$backup" ]]; then
        mkdir -p "$backup"
        for file in "${files[@]}"; do
            if [[ -f "$config/$file" ]]; then cp -p "$config/$file" "$backup/";
            else touch "$backup/$file.absent"; fi
        done
    fi
    for effect in blur contrast magiclamp wobblywindows; do
        kwriteconfig5 --file kwinrc --group Plugins --key "${effect}Enabled" false
    done
    # Avoid HDD indexing and reopening a previous session's heavy applications.
    kwriteconfig5 --file baloofilerc --group 'Basic Settings' --key 'Indexing-Enabled' false
    kwriteconfig5 --file ksmserverrc --group General --key loginMode emptySession
    command -v balooctl >/dev/null && balooctl suspend || true
    echo low > "$state/performance-profile"
fi
QT_SELECT=qt5 qdbus org.kde.KWin /KWin reconfigure 2>/dev/null || true
echo "Performance profile: $mode. Log out/in to apply all changes. Dock, wallpaper and clock are unchanged."
