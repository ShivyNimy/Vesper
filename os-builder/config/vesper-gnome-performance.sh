#!/bin/bash
# Responsiveness profile, not KDE settings; never silently restores a full user database.
set -euo pipefail
[[ $EUID -ne 0 ]] || { echo 'Run without sudo in your GNOME session.' >&2; exit 1; }
state="${XDG_STATE_HOME:-$HOME/.local/state}/vesper/gnome-performance"
mode=${1:---auto}
if [[ $mode == --auto ]]; then
    # The user requested responsiveness over animation/search effects. Apply on
    # every Vesper machine; do not guess VM/host memory from /proc/meminfo.
    # Upgrade a previously applied profile once to include its newer settings.
    if [[ -f "$state/applied" ]]; then
        [[ $(cat "$state/applied") == low && ! -f "$state/search-backed-up" ]] || exit 0
    fi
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
    if [[ -f "$state/search-backed-up" ]]; then
        if [[ -s "$state/search-external" ]]; then
            dconf write /org/gnome/desktop/search-providers/disable-external "$(cat "$state/search-external")"
        else
            dconf reset /org/gnome/desktop/search-providers/disable-external
        fi
    fi
else
    if [[ ! -f "$state/backup-complete" ]]; then
        for i in "${!keys[@]}"; do dconf read "${keys[$i]}" > "$state/$i"; done
        touch "$state/backup-complete"
    fi
    if [[ ! -f "$state/search-backed-up" ]]; then
        dconf read /org/gnome/desktop/search-providers/disable-external > "$state/search-external"
        touch "$state/search-backed-up"
    fi
    gsettings set org.gnome.desktop.search-providers disable-external true
    gsettings set org.gnome.desktop.interface enable-animations false
    gsettings set org.gnome.nautilus.preferences show-image-thumbnails 'never'
    gsettings set org.gnome.nautilus.preferences recursive-search 'never'
fi
echo "$mode" > "$state/applied"
echo "GNOME profile: $mode. Wallpaper and dock layout retained. External Overview search providers are disabled in low mode; restore reverses the saved preferences."
