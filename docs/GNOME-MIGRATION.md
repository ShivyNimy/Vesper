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

## Responsiveness defaults

GNOME is not promised to be lighter or faster than Plasma, and does not fix Roblox
Wine compatibility. We select explicit packages instead of the full GNOME desktop
task, add no blur/particle extensions, and retain compressed swap. The responsiveness
profile disables animations, Files thumbnails, recursive Files search and external
Overview search while keeping the wallpaper and dock. It applies once to every new
user regardless of reported RAM. `low` reapplies it explicitly and `restore` restores
the backed-up preferences:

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

## Black-screen / display restart recovery

The reported repeated black screens are not yet diagnosed: no guest journal or
hardware/VM details have been received. The new image defaults GDM to Xorg (not
Wayland) as a conservative compatibility fallback. This is not a guarantee that a
GPU, memory-pressure or GNOME crash is fixed, and does not disable kernel drivers.
The original GDM config is saved in `/var/lib/vesper/display-backups`.

New BIOS/UEFI boot menus include **Vesper display recovery (Xorg, visible messages)**.
It uses `vesper.graphics=safe plymouth.enable=0`, applies Xorg before the login
manager starts, and exposes messages instead of concealing them behind Plymouth.
Unlike the separate last-resort nomodeset entry, it preserves normal kernel graphics
modesetting. On a nonpersistent live USB its changes disappear at reboot; on a
persistent/installed system the backed-up GDM setting remains until restored.

From a working console on the NEW image:

```sh
sudo vesper-display-recovery --report
sudo vesper-display-recovery --apply
# Save work before rebooting. The helper itself never restarts GDM.
sudo reboot
```

To restore, use `sudo vesper-display-recovery --restore /var/lib/vesper/display-backups/ACTUAL_TIMESTAMP`
and reboot when safe. Never send account passwords; review diagnostic logs before
sharing. On OLD ISOs the helper and new menu do not exist; use the manual fallback
below or download a new image after its build succeeds.

Old-ISO temporary test (TTY via Ctrl+Alt+F3, live user `vesper`, live password `live`):

```sh
sudo cp -a /etc/gdm3/daemon.conf /etc/gdm3/daemon.conf.before-xorg-$(date +%s)
sudo python3 - <<'PY'
import configparser
from pathlib import Path
p = Path('/etc/gdm3/daemon.conf')
c = configparser.ConfigParser(interpolation=None, strict=False)
c.optionxform = str
c.read(p)
if not c.has_section('daemon'): c.add_section('daemon')
c.set('daemon', 'WaylandEnable', 'false')
with p.open('w') as f: c.write(f)
PY
# This ends graphical sessions: save work first. In a nonpersistent live session,
# restarting GDM keeps the temporary setting, whereas rebooting may discard it.
sudo systemctl restart gdm3
```

If it still loops, inspect `sudo journalctl -b -u gdm3 -u gdm --no-pager -n 80` and
`sudo journalctl -b -k -p warning --no-pager -n 60`. A display loop cannot be diagnosed
from the splash progress bar alone. Nested-container tests do not reproduce real
GDM/PAM or hardware display restarts.

## Live account label and splash indicator

New images ship `/etc/live/config.conf.d/10-vesper.conf` with
`LIVE_USER_FULLNAME="Vesper Live User"`. Debian live-config reads this before
creating the temporary account; the login remains `vesper` and its live password
is unchanged. Installed users keep the name/password selected during installation.
This setting does not retroactively rename an existing user.

On an already-running **live session only**, the account label can be corrected:

```sh
sudo usermod --comment 'Vesper Live User' vesper
```

GDM may cache the previous label until the next login-manager/session refresh.
Do not restart GDM while you have unsaved work. A nonpersistent live session loses
this change after reboot; use the new image for the permanent image-level fix.

Plymouth now uses a small moving segment, not a percentage-completion bar. It runs
until the normal display-manager handoff and never delays boot to fill a bar. Thus
there is no claim of being stuck at 20%, nor a fabricated 100% completion. Password
and boot-question prompts remain. This is an indicator/identity correction, NOT
proof that display flicker or the GPU mode-switch black interval is eliminated.

## Wi-Fi and Bluetooth quick access

The GNOME 43 Quick Settings menu includes **Wi-Fi Settings** and **Bluetooth
Settings** shortcuts, which open the real GNOME settings panels. These shortcuts
are not radio on/off switches and do not claim hardware is connected. GNOME's own
Wi-Fi and Bluetooth controls appear when supported hardware is detected.
VirtualBox NAT normally presents a wired Ethernet adapter to the guest; a Wi-Fi
radio is not exposed by NAT. Bluetooth typically requires supported USB controller
passthrough. A physical PC needs compatible, unblocked hardware and firmware.
The existing NetworkManager, BlueZ and common Wi-Fi firmware packages are retained.
Existing user extension preferences can override the system default; enable
`vesper-connectivity@vesper` with GNOME Extensions if necessary. This extension
is specific to GNOME 43; the nested desktop test is not a hardware connectivity test.

### Overview search performance

The automatic responsiveness profile also sets
`org.gnome.desktop.search-providers disable-external` to true. GNOME Overview
will not query external application search providers, so some search results are
unavailable; apps still open normally and built-in search remains. Its previous
user preference is backed up separately and restored with the existing `restore`
command. Existing low-profile users pick up the new setting once at next login;
users who selected restore are not silently switched back. No services, network,
updates or security features are disabled. This is a workload reduction, not a
measured speed guarantee; hardware and VM graphics acceleration affect results.

## 4 GB / HDD Chromium responsiveness

The new Debian Chromium setup applies system-managed policies: **High Efficiency /
Memory Saver is on**, the newest supported Chromium receives the maximum savings
level (inactive tabs reload when selected again), and background Chromium processes
are disabled after the last window closes. The policies are version-gated and do not
weaken Chromium's renderer sandbox or impose arbitrary process limits.

The live ISO root filesystem is now SquashFS/LZ4 rather than XZ, for quicker
CPU-limited decompression at the cost of a larger image. This speeds reads in live
mode; it does not change the filesystem format of an installed system. The low-memory
helper uses **LZ4 zram with a 50% logical-size cap and priority 100** plus
`vm.swappiness=100`, so compressed RAM swap is preferred over lower-priority HDD
swap during pressure. The cap is a maximum, not memory reserved at boot. Original
zram/sysctl files are backed up at `/var/lib/vesper/performance-backups`; the helper
can restore them using `sudo /usr/share/vesper/setup-low-memory.sh restore`. Reboot
after applying/restoring to load the zram/sysctl settings. Existing user data and
Chromium profiles are not deleted.

CI validates the managed policy against the installed Bookworm Chromium version and
launches an X11 Chromium window under a 4 GiB cgroup limit. This checks startup/render
under a memory cap, not responsiveness on any specific 4 GB CPU/GPU/HDD or complex
website. Memory Saver may reload background tabs; keep fewer tabs open. If Chromium
still becomes unresponsive, collect `free -h`, `swapon --show`, `zramctl`, and
`journalctl -k -b | grep -Ei 'oom|out of memory|killed process'` before changing
GPU settings; browser stalls may be graphics or storage I/O rather than RAM.

### Aggressive responsiveness default

Per the request to prioritize speed over visual effects, the GNOME profile now applies
on every new account regardless of detected RAM. It removes animation, file thumbnail
work and external Overview search. This can make the interface feel less polished and
limits Overview results; `vesper-performance.sh restore` reverses only the backed-up
user settings. This is a responsiveness trade-off, not a guarantee against slow CPU,
GPU, storage or VirtualBox configuration.
