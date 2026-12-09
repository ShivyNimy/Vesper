#!/bin/bash
# GNOME profile, not KDE settings; never silently restores a full user database.
set -euo pipefail
[[ $EUID -ne 0 ]] || { echo 'Run without sudo in your GNOME session.' >&2; exit 1; }
state="${XDG_STATE_HOME:-$HOME/.local/state}/vesper/gnome-performance"
mode=${1:---auto}
if [[ $mode == --auto ]]; then
    [[ ! -f "$state/applied" ]] || exit 0
    ram=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo)
    (( ram <= 4500000 )) || exit 0
    mode=low
fi
[[ $mode == low || $mode == restore ]] || { echo 'Usage: vesper-performance.sh [low|restore|--auto]'; exit 1; }
mkdir -p "$state"
keys=(/org/gnome/desktop/interface/enable-animations /org/gnome/nautilus/preferences/show-image-thumbnails /org/gnome/nautilus/preferences/recursive-search)
if [[ $mode == restore ]]; then
    [[ -f "$state/backup-complete" ]] || { echo 'No GNOME backup found.'; exit 1; }
    for i in "${!keys[@]}"; do
        if [[ -s "$state/$i" ]]; then dconf write "${keys[$i]}" "$(cat "$state/$i")";
        else dconf reset "${keys[$i]}"; fi
    done
else
    if [[ ! -f "$state/backup-complete" ]]; then
        for i in "${!keys[@]}"; do dconf read "${keys[$i]}" > "$state/$i"; done
        touch "$state/backup-complete"
    fi
    gsettings set org.gnome.desktop.interface enable-animations false
    gsettings set org.gnome.nautilus.preferences show-image-thumbnails 'never'
    gsettings set org.gnome.nautilus.preferences recursive-search 'never'
fi
echo "$mode" > "$state/applied"
echo "GNOME profile: $mode. Wallpaper and dock layout retained. Restore affects only these three preferences."
