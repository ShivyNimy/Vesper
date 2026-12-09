> **Migration notice:** This document describes the previous Plasma/SDDM build.
> Current builds use GNOME/GDM. Use `docs/GNOME-MIGRATION.md` for current desktop
> and login instructions. BIOS/EFI/Plymouth and identity backup concepts remain;
> do not install SDDM or apply legacy Plasma commands to the new GNOME build.

# Vesper boot chain: changes, tests, commands and recovery

## What was wrong in the repository

This is a source audit, not identification of the exact pixels on your hardware:

1. amd64 live images use **Syslinux for BIOS and GRUB for EFI**. Only a GRUB
   config had been supplied, leaving BIOS live-build defaults/artwork unaddressed.
   Includes copied before generated configs also are not a reliable final override.
2. Plymouth had a Vesper theme, but no explicit zero-delay daemon setting.
3. SDDM had **no Vesper theme** and a live autologin file skipped the login screen.
4. Per-user appearance setup waited **12 seconds** before replacing the desktop.
5. `/etc/os-release` used Twilight as the compatibility codename and had no
   protection against package replacement. Installed GRUB defaults were not branded.

Firmware POST, vendor logos, Secure Boot prompts, emergency messages, third-party
apps, and license/about notices are not replaced. Earliest practical control is
the bootloader; Plymouth cannot render before the kernel supplies a working display.
Existing firmware boot-entry names (such as an EFI entry created by Debian) are
not rewritten with grub-install; changing those is a separate firmware operation.
A completely gapless transition cannot be guaranteed across BIOS/UEFI/GPU drivers.

## Stage-by-stage implementation

- **BIOS live media:** final live-build binary hook retains generated kernel/initrd
  paths and replaces menu labels/background with Vesper artwork. No partial Syslinux
  bootloader template is substituted. **EFI:** that same hook installs the final
  Vesper GRUB menu after defaults are generated.
- **Installed GRUB:** `/etc/default/grub.d/99-vesper.cfg` sets the distributor/theme,
  keeps an accessible five-second menu and recovery entries, and appends `quiet splash`
  without throwing away existing hardware options. No `grub-install` is invoked.
- **Plymouth:** Vesper assets and `Theme=vesper`, `ShowDelay=0` are selected before
  `update-initramfs -u -k all`. Cached small progress frames ease toward actual boot
  progress; no video, overlay daemon or forced boot delay. Password/question callbacks
  remain. Standard Plymouth hooks include the selected theme on future kernel builds.
- **SDDM:** an opaque card over the Vesper wallpaper, logo, editable username,
  password field, session selector, error feedback, restart/shutdown actions. Login
  still goes through SDDM/PAM, never a custom authentication service. No credentials
  are saved by the theme. Existing `/etc/sddm.conf` can override drop-ins; inspect it
  if your old installation still selects another theme. The theme does not change it.
- **Login policy:** new live menus use `live-config.noautologin` and no longer ship
  a Vesper live autologin file. Debian live-config normally supplies live username
  `vesper` and password `live`; **verify this in the final ISO before distributing**.
  Installed users use their own password. Calamares removes only an old Vesper live
  autologin file, backing it up, not arbitrary user display-manager configuration.
- **Plasma startup:** a Vesper KSplash replaces the post-login KDE splash; it uses
  real startup stages and adds no timer/delay.
- **Desktop:** global look-and-feel `org.vesper.desktop` supplies the native layout
  at creation for new profiles. The unconditional 12-second delay is removed.
  Existing users retain their profile; use the backed-up appearance reset explicitly.
- **Identity:** `NAME/PRETTY_NAME/ID/LOGO` identify Vesper; `ID_LIKE=debian` and
  `VERSION_CODENAME=bookworm` preserve Debian 12 compatibility. Twilight is a variant.
  Local dpkg diversions protect `/etc/os-release`, `/etc/issue` and `/etc/issue.net`.
  Original package files remain at `.vesper-debian`; `/usr/lib/os-release` and
  repositories are not altered. Maintainer attribution and licensing remain intact.

## Apply to an existing Debian 12 / Vesper installation

Use the **entire updated builder kit**. These are not commands to run from the web
preview. Do not switch display managers or rebuild a bootloader while doing unrelated
work. Keep a known-good live USB and back up personal files first.

```sh
# Inspect current boot/display configuration before changing anything.
cat /etc/os-release
cat /proc/cmdline
readlink -f /etc/systemd/system/display-manager.service
plymouth-set-default-theme
sudo grep -R -E 'Current=|Autologin|User=' /etc/sddm.conf /etc/sddm.conf.d 2>/dev/null

# From the extracted builder kit; these install required components, not a new GRUB.
sudo apt update
sudo apt install plymouth plymouth-themes sddm qml-module-qtquick-controls2 \
  qml-module-qtquick-layouts libqt5svg5 initramfs-tools
sudo bash update-appearance.sh

# Preview SDDM first in your normal graphical session (not sudo).
sddm-greeter --test-mode --theme ./config/sddm/vesper
# Close test mode; it is not real PAM authentication.

# Copy boot assets, back up config, apply identity/theme and rebuild initramfs.
sudo bash update-boot-branding.sh
```

The updater prints a unique `/var/lib/vesper/branding-backups/TIMESTAMP` directory.
It records files that existed (including symlinks) and new files, and writes a manifest
as changes proceed. It does not restart SDDM, reboot, repartition, install GRUB, or
change authentication. Review warnings/errors; do not reboot after a failed initramfs
rebuild until the cause is fixed. Check disk space with `df -h / /boot`.

### Inspect before reboot

```sh
cat /etc/os-release
cat /etc/plymouth/plymouthd.conf
cat /etc/sddm.conf.d/99-vesper-theme.conf
sudo dpkg-divert --list /etc/os-release
sudo lsinitramfs /boot/initrd.img-$(uname -r) | grep -E 'plymouth/themes/vesper|vesper.script'
sudo grub-script-check /boot/grub/grub.cfg  # installed GRUB systems only
```

Save work, reboot manually, and verify BIOS/EFI menu → splash → real login → desktop.
Test a wrong password and then a correct one, session selection, logout/login,
encrypted-disk prompt if applicable, and a second boot. Validate the new profile
layout separately from an existing customized account.

## Troubleshooting and rollback

- Press **Esc** at Plymouth for messages. For a verbose boot, select the live verbose
  entry or press **E** in GRUB and remove `quiet splash`; add `plymouth.enable=0`.
  The GRUB change applies to that boot only. Recovery entries remain enabled.
- If graphics fail, use the safe-graphics live entry or an appropriate recovery boot.
  Do not disable recovery or logging just to conceal an error message.
- To bypass a broken greeter for repairs, edit GRUB's kernel line and add
  `systemd.unit=multi-user.target`, then log in on the console. Normal PAM login is
  still required. Inspect `journalctl -b -u sddm`.
- From a working session/console, restore the backup (replace TIMESTAMP with the
  actual printed directory; roll back multiple applies in reverse order):

```sh
sudo python3 /usr/share/vesper/apply-boot-branding.py \
  --restore /var/lib/vesper/branding-backups/TIMESTAMP --refresh
```

Restore overwrites subsequent edits to those same files. It restores the original
symlink/file types, removes files newly introduced by that application, and removes
only dpkg diversions created by that application. Then it regenerates initramfs and
installed GRUB. Asset directories may remain empty; they are harmless. User-level
appearance has its separate backups under `~/.local/state/vesper`.

## Validation scope

Local tests: per-file backup, repeated apply, reverse rollback, original symlink
preservation, BIOS kernel/initrd path preservation, EFI config selection, shell syntax.
CI: Debian dpkg diversion and theme selection, GRUB syntax and argument preservation,
actual SDDM greeter under Xvfb, plus QML interaction using a **mock** backend (login
request, pending guard, wrong-password feedback, password clearing). These do not
prove real PAM authentication, firmware behavior, initramfs display, encrypted boot,
Calamares installation, or seamless transitions. Those require the finished ISO in
BIOS and UEFI VMs and on target hardware. Do not describe a green smoke test as full
boot certification. Existing released ISOs do not acquire these changes automatically.
