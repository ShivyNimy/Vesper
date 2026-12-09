# Vesper on GNOME

## Scope

The **new ISO** now selects GNOME Shell 43 and GDM on Debian 12, not Plasma/SDDM.
It uses Files (Nautilus), GNOME Terminal, Text Editor, Calculator, System Monitor,
Settings, and GNOME Software (APT/Flatpak). Vesper Store, Commands, downloaded-file
installer, Chromium, Plymouth branding, GRUB/BIOS menus, identity and zram remain.
Calamares is still a Qt application; Qt dependencies are not a second KDE desktop.

The exact former Plasma layout is not reproduced: the detached top pills and
wallpaper clock were Plasma widgets. GNOME uses its top bar/overview and a bottom
Dash to Dock extension, dark appearance, Vesper wallpaper, left window buttons and
pinned Vesper apps. No unsupported GNOME Shell resource patching is used. GDM uses
its standard tested login UI with Vesper logo and welcome message, not the old
custom SDDM card. Third-party application/license branding remains.

## 4 GB / HDD considerations

GNOME is not promised to be lighter or faster than Plasma, and does not fix Roblox
Wine compatibility. We select explicit packages instead of the full GNOME desktop
task, add no blur/particle extensions, and retain compressed swap. The GNOME-specific
low-memory profile disables animations, Files thumbnails and recursive Files search.
Wallpaper and dock stay. It automatically applies once to a new user with <=~4.3 GiB
RAM; `low` can apply it explicitly and `restore` restores just those three keys:

```sh
/usr/share/vesper/vesper-performance.sh low
/usr/share/vesper/vesper-performance.sh restore
```

Run these in a GNOME session, without sudo. Backups live in
`~/.local/state/vesper/gnome-performance`. This replaces the old KDE-specific command
in new installs. The new helper does not restore old Plasma backups.

## Install / update

For a fresh installation, use the **new GNOME ISO once its build completes**. Old
ISO downloads remain Plasma. Nothing remotely changes your existing computer.

For an existing system, extract the entire latest builder kit (not the standalone
installer script), back up personal files, and run:

```sh
sudo bash install-vesper-desktop.sh
sudo dpkg-reconfigure gdm3
# Select GDM, save work, then reboot and choose GNOME at login.
```

The existing-system installer deliberately does NOT purge KDE or stop the running
display manager. That would risk losing the session and rollback. Once GNOME boots
successfully, inspect old package removal with APT rather than running a blanket
`apt purge kde*` or `autoremove` blindly. Fresh ISOs do not select the KDE desktop.

The GNOME-only appearance updater is `sudo bash update-appearance.sh`. Global defaults
are in `/etc/dconf/db/vesper.d/00-desktop`; GDM defaults in
`/etc/dconf/db/vesper-gdm.d/00-login`. `sudo dconf update` compiles them. Existing user
preferences take priority. Enable the dock in Extensions/Tweaks if your account
already overrides the system extension list. Global-file backups are kept under
`/var/lib/vesper/gnome-backups`; restore recorded originals and remove only files
listed as previously absent, then run `sudo dconf update`.

For boot branding after desktop setup:

```sh
sudo bash update-boot-branding.sh
```

This uses the boot helper's `--desktop gnome` path: no SDDM/Plasma files are installed.
Its per-file backup/restore and initramfs regeneration remain unchanged. GDM login
branding is managed by `setup-gnome.sh`, not by editing GDM's compiled resources.

## Validation boundaries

Local tests check package selection, build routing, GNOME-mode identity/boot updates
without KDE files, command guide and Store behavior. CI separately tests the real
Debian schemas, Dash to Dock package, GDM logo defaults, profile restore and a nested
GNOME Shell with its built-in dummy login backend (the container does not boot
logind). Nested software rendering is not evidence of GPU performance, full ISO
boot, GDM/PAM login or real-hardware compatibility. Those require the new image.
Legacy Plasma tests/assets remain in source for historical releases, but are not
copied into the new ISO. The web preview and old screenshots are not exact GNOME previews.
