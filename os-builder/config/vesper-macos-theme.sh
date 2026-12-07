#!/usr/bin/env bash
# Vesper OS 1.0 "Twilight" — macOS Desktop Theme & Layout Configurator
# Configures KDE Plasma 5/6 or GNOME with macOS-inspired top global menu bar,
# floating glass dock, left-side traffic-light window controls, WhiteSur theme,
# Inter + JetBrains Mono typography, and frosted Wayland blur.

set -euo pipefail

WALLPAPER_DIR="/usr/share/backgrounds/vesper"
TMP_DIR="$(mktemp -d)"
cleanup() { rm -rf "$TMP_DIR"; }
trap cleanup EXIT

log() { printf "\033[1;34m[vesper-theme]\033[0m %s\n" "$*"; }

require_cmd() {
    command -v "$1" >/dev/null 2>&1 || {
        log "Missing dependency: $1 (install it via apt first)"
        return 1
    }
}

install_whitesur_assets() {
    log "Installing WhiteSur macOS-inspired GTK, KDE, Icon & Cursor themes..."
    mkdir -p "$TMP_DIR/themes"

    if command -v git >/dev/null 2>&1; then
        git clone --depth=1 https://github.com/vinceliuice/WhiteSur-icon-theme.git "$TMP_DIR/icons" && \
            "$TMP_DIR/icons/install.sh" -a -b || log "Warning: WhiteSur icon theme install skipped (offline?)"

        git clone --depth=1 https://github.com/vinceliuice/WhiteSur-cursors.git "$TMP_DIR/cursors" && \
            "$TMP_DIR/cursors/install.sh" || log "Warning: WhiteSur cursor install skipped"

        if command -v plasmashell >/dev/null 2>&1; then
            git clone --depth=1 https://github.com/vinceliuice/WhiteSur-kde.git "$TMP_DIR/kde" && \
                "$TMP_DIR/kde/install.sh" || log "Warning: WhiteSur KDE theme install skipped"
        fi

        if command -v gnome-shell >/dev/null 2>&1; then
            git clone --depth=1 https://github.com/vinceliuice/WhiteSur-gtk-theme.git "$TMP_DIR/gtk" && \
                "$TMP_DIR/gtk/install.sh" -l -c Dark -c Light || log "Warning: WhiteSur GTK theme install skipped"
        fi
    else
        log "git not installed; skipping remote WhiteSur theme clone."
    fi
}

configure_kde_macos_layout() {
    log "Applying macOS-style window buttons (left traffic lights), blur & fonts for KDE Plasma..."
    local kwrite="kwriteconfig6"
    command -v kwriteconfig6 >/dev/null 2>&1 || kwrite="kwriteconfig5"
    command -v "$kwrite" >/dev/null 2>&1 || { log "kwriteconfig not found; skipping Plasma rc tweaks."; return 0; }

    # Traffic-light buttons on top-left (Close, Minimize, Maximize)
    "$kwrite" --file kwinrc --group org.kde.kdecoration2 --key ButtonsOnLeft "XIA"
    "$kwrite" --file kwinrc --group org.kde.kdecoration2 --key ButtonsOnRight ""
    "$kwrite" --file kwinrc --group org.kde.kdecoration2 --key BorderSize "None"

    # Enable frosted glass background blur & smooth magic-lamp minimize
    "$kwrite" --file kwinrc --group Plugins --key blurEnabled true
    "$kwrite" --file kwinrc --group Plugins --key magiclampEnabled true
    "$kwrite" --file kwinrc --group Effect-blur --key BlurStrength 12
    "$kwrite" --file kwinrc --group Effect-blur --key NoiseStrength 2

    # Crisp Inter + JetBrains Mono typography
    "$kwrite" --file kdeglobals --group General --key font "Inter,10,-1,5,400,0,0,0,0,0"
    "$kwrite" --file kdeglobals --group General --key fixed "JetBrains Mono,10,-1,5,400,0,0,0,0,0"
    "$kwrite" --file kdeglobals --group General --key toolBarFont "Inter,9,-1,5,400,0,0,0,0,0"
    "$kwrite" --file kdeglobals --group General --key menuFont "Inter,10,-1,5,400,0,0,0,0,0"
    "$kwrite" --file kdeglobals --group Icons --key Theme "WhiteSur-dark"

    # Spotlight-like Meta+Space shortcut for KRunner
    "$kwrite" --file kglobalshortcutsrc --group org.kde.krunner.desktop --key _launch "Meta+Space,Alt+F2,KRunner"

    # Install Plasma default layout script (Top Menu Bar + Bottom Floating Dock)
    local layout_dir="/etc/skel/.config/vesper"
    mkdir -p "$layout_dir" 2>/dev/null || layout_dir="$HOME/.config/vesper"
    mkdir -p "$layout_dir"
    cat > "$layout_dir/plasma-macos-layout.js" <<'EOF'
// Vesper OS macOS-style Plasma panel script (top menu bar + bottom floating dock)
var allPanels = panels();
for (var i = 0; i < allPanels.length; i++) {
    allPanels[i].remove();
}

// Top macOS-style translucent menu bar
var topBar = new Panel("org.kde.panel");
topBar.location = "top";
topBar.height = 28;
topBar.floating = false;
topBar.addWidget("org.kde.plasma.kickoff");
topBar.addWidget("org.kde.plasma.appmenu");
topBar.addWidget("org.kde.plasma.panelspacer");
topBar.addWidget("org.kde.plasma.systemtray");
topBar.addWidget("org.kde.plasma.digitalclock");

// Bottom floating glass dock
var dock = new Panel("org.kde.panel");
dock.location = "bottom";
dock.height = 58;
dock.floating = true;
dock.alignment = "center";
dock.lengthMode = "fit";
dock.hiding = "dodgewindows";
var tasks = dock.addWidget("org.kde.plasma.icontasks");
tasks.currentConfigGroup = ["General"];
tasks.writeConfig("launchers", [
    "applications:org.kde.dolphin.desktop",
    "applications:chromium.desktop",
    "applications:vesper-store.desktop",
    "applications:org.kde.konsole.desktop",
    "applications:systemsettings.desktop"
]);
dock.addWidget("org.kde.plasma.trash");
EOF
}

configure_gnome_macos_layout() {
    log "Applying macOS-style GNOME settings (left traffic lights, Inter font, dark theme)..."
    command -v gsettings >/dev/null 2>&1 || return 0
    gsettings set org.gnome.desktop.wm.preferences button-layout 'close,minimize,maximize:' || true
    gsettings set org.gnome.desktop.interface color-scheme 'prefer-dark' || true
    gsettings set org.gnome.desktop.interface font-name 'Inter 10.5' || true
    gsettings set org.gnome.desktop.interface monospace-font-name 'JetBrains Mono 10' || true
    gsettings set org.gnome.desktop.interface icon-theme 'WhiteSur-dark' || true
    gsettings set org.gnome.desktop.interface cursor-theme 'WhiteSur-cursors' || true
    if [[ -f "$WALLPAPER_DIR/twilight-waves.jpg" ]]; then
        gsettings set org.gnome.desktop.background picture-uri-dark "file://$WALLPAPER_DIR/twilight-waves.jpg" || true
        gsettings set org.gnome.desktop.background picture-uri "file://$WALLPAPER_DIR/aurora-glass.jpg" || true
    fi
}

main() {
    log "Configuring Vesper OS macOS-inspired appearance..."
    install_whitesur_assets
    if command -v plasmashell >/dev/null 2>&1 || command -v kwriteconfig6 >/dev/null 2>&1 || command -v kwriteconfig5 >/dev/null 2>&1; then
        configure_kde_macos_layout
    fi
    if command -v gnome-shell >/dev/null 2>&1 || command -v gsettings >/dev/null 2>&1; then
        configure_gnome_macos_layout
    fi
    log "Done! Log out and log back in (or restart your compositor) to enjoy Vesper Twilight."
}

main "$@"
