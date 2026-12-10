#!/usr/bin/env bash
# Backed-up zram/sysctl tuning for 4 GB machines with slow disk swap.
set -euo pipefail
mode=${1:-apply}
root=${VESPER_SYSTEM_ROOT:-/}
root=${root%/}; [[ -n "$root" ]] || root=/
[[ $mode == apply || $mode == restore ]] || { echo 'Usage: setup-low-memory.sh [apply|restore]' >&2; exit 2; }
[[ $root != / || $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
backup_root="$root/var/lib/vesper/performance-backups"
state="$backup_root/low-memory-active"
files=(etc/default/zramswap etc/sysctl.d/90-vesper-low-memory.conf)

if [[ $mode == restore ]]; then
    [[ -s "$state" ]] || { echo 'No active Vesper low-memory configuration backup.' >&2; exit 1; }
    backup_rel=$(cat "$state")
    [[ $backup_rel == var/lib/vesper/performance-backups/* ]] || { echo 'Invalid backup path; no files changed.' >&2; exit 1; }
    backup="$root/$backup_rel"
    for rel in "${files[@]}"; do
        mkdir -p "$root/$(dirname "$rel")"
        if [[ -f "$backup/$rel" || -L "$backup/$rel" ]]; then
            cp -a "$backup/$rel" "$root/$rel"
        elif [[ -f "$backup/$rel.vesper-absent" ]]; then
            rm -f "$root/$rel"
        else
            echo "Backup incomplete at $backup; no further files restored." >&2
            exit 1
        fi
    done
    rm -f "$state"
    echo "Restored zram and sysctl configuration from $backup_rel. Reboot for kernel settings to take effect."
    exit 0
fi

mkdir -p "$backup_root"
if [[ ! -s "$state" ]]; then
    backup_rel="var/lib/vesper/performance-backups/$(date -u +%Y%m%dT%H%M%SZ)"
    backup="$root/$backup_rel"
    mkdir -p "$backup"
    for rel in "${files[@]}"; do
        if [[ -e "$root/$rel" || -L "$root/$rel" ]]; then
            mkdir -p "$backup/$(dirname "$rel")"
            cp -a "$root/$rel" "$backup/$rel"
        else
            mkdir -p "$backup/$(dirname "$rel")"
            touch "$backup/$rel.vesper-absent"
        fi
    done
    printf '%s\n' "$backup_rel" > "$state.tmp"
    mv "$state.tmp" "$state"
fi
mkdir -p "$root/etc/default" "$root/etc/sysctl.d"
printf 'ALGO=lz4\nPERCENT=50\nPRIORITY=100\n' > "$root/etc/default/zramswap.vesper-new"
chmod 0644 "$root/etc/default/zramswap.vesper-new"
mv "$root/etc/default/zramswap.vesper-new" "$root/etc/default/zramswap"
cat > "$root/etc/sysctl.d/90-vesper-low-memory.conf.vesper-new" <<'SYSCTL'
# Prefer fast compressed zram before lower-priority disk swap under memory pressure.
vm.swappiness = 100
SYSCTL
chmod 0644 "$root/etc/sysctl.d/90-vesper-low-memory.conf.vesper-new"
mv "$root/etc/sysctl.d/90-vesper-low-memory.conf.vesper-new" "$root/etc/sysctl.d/90-vesper-low-memory.conf"
echo "Applied LZ4 zram cap at 50% of RAM and vm.swappiness=100. Original files: $(cat "$state"). Reboot to apply."
