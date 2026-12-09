#!/usr/bin/env python3
"""Backed-up Vesper boot configuration; never restarts display manager or installs GRUB."""
import argparse
import datetime
import json
import os
from pathlib import Path
import shutil
import subprocess


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--assets', type=Path, default=Path('/usr/share/vesper/boot-assets'))
    parser.add_argument('--desktop', choices=['gnome', 'plasma'], default='gnome')
    parser.add_argument('--root', type=Path, default=Path('/'), help='Fixture/staging root; no system commands when not /')
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument('--apply', action='store_true')
    action.add_argument('--restore', type=Path, help='Backup directory printed by --apply')
    parser.add_argument('--refresh', action='store_true', help='Rebuild initramfs and existing installed GRUB config; never grub-install')
    args = parser.parse_args()
    root = args.root.resolve()
    real = root == Path('/')
    if real and os.geteuid() != 0:
        parser.error('Use sudo for system configuration.')
    def target(path):
        return root / path.lstrip('/')
    if args.restore:
        backup = args.restore.resolve()
        manifest = json.loads((backup / 'manifest.json').read_text())
        for path in reversed(manifest['paths']):
            dest = target(path)
            if dest.is_symlink() or dest.is_file():
                dest.unlink()
            old = backup / 'files' / path.lstrip('/')
            if old.exists() or old.is_symlink():
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(old, dest, follow_symlinks=False)
        if real:
            for path in manifest['diversions']:
                # Backup above already restored the original, so remove the diversion
                # without --rename and remove its duplicate saved file afterward.
                subprocess.run(['dpkg-divert', '--local', '--remove', '--divert', path + '.vesper-debian', path], check=True)
                target(path + '.vesper-debian').unlink(missing_ok=True)
        print('Restored configuration from', backup)
    else:
        assets = args.assets.resolve()
        required = ['os-release', 'plymouth/vesper.script', 'boot/99-vesper.cfg']
        if args.desktop == 'plasma': required += ['sddm/vesper/Main.qml', 'look-and-feel/metadata.desktop']
        for needed in required:
            if not (assets / needed).is_file():
                parser.error('Missing asset: ' + needed)
        # Refuse another distributor's existing diversion rather than taking it over.
        diversions = []
        if real:
            for path in ['/etc/os-release', '/etc/issue', '/etc/issue.net']:
                existing = subprocess.check_output(['dpkg-divert', '--list', path], text=True).strip()
                if existing and f'{path}.vesper-debian' not in existing:
                    parser.error('Existing third-party diversion: ' + existing)
                if not existing:
                    diversions.append(path)
        stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
        backup = target('/var/lib/vesper/branding-backups') / stamp
        backup.mkdir(parents=True)
        manifest = {'paths': [], 'diversions': []}
        def save_manifest():
            (backup/'manifest.json').write_text(json.dumps(manifest, indent=2))
        def save(path):
            if path in manifest['paths']: return
            dest = target(path)
            old = backup / 'files' / path.lstrip('/')
            if dest.exists() or dest.is_symlink():
                old.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(dest, old, follow_symlinks=False)
            manifest['paths'].append(path)
            save_manifest()
        def write(path, content):
            save(path)
            dest = target(path)
            dest.parent.mkdir(parents=True, exist_ok=True)
            if dest.is_symlink(): dest.unlink()
            dest.write_bytes(content)
        print('Backup:', backup, flush=True)
        for path in diversions:
            save(path)
            # Essential base-files identity must never briefly disappear.
            original = target(path)
            diverted = target(path + '.vesper-debian')
            if diverted.exists() or diverted.is_symlink():
                raise RuntimeError('Refusing to overwrite unregistered diversion backup: ' + str(diverted))
            if original.exists() or original.is_symlink():
                shutil.copy2(original, diverted, follow_symlinks=False)
            subprocess.run(['dpkg-divert', '--local', '--add', '--no-rename', '--divert', path + '.vesper-debian', path], check=True)
            manifest['diversions'].append(path); save_manifest()
        trees = [('plymouth', '/usr/share/plymouth/themes/vesper'), ('boot', '/usr/share/vesper/boot')]
        if args.desktop == 'plasma':
            trees += [('sddm/vesper', '/usr/share/sddm/themes/vesper'), ('look-and-feel', '/usr/share/plasma/look-and-feel/org.vesper.desktop')]
        for source, destination in trees:
            for file in sorted((assets/source).rglob('*')):
                if file.is_file(): write(destination + '/' + str(file.relative_to(assets/source)), file.read_bytes())
        write('/etc/os-release', (assets/'os-release').read_bytes())
        write('/etc/issue', b'Vesper OS 1.0 Twilight \\n \\l\n')
        write('/etc/issue.net', b'Vesper OS 1.0 Twilight\n')
        write('/etc/default/grub.d/99-vesper.cfg', (assets/'boot/99-vesper.cfg').read_bytes())
        write('/etc/plymouth/plymouthd.conf', b'[Daemon]\nTheme=vesper\nShowDelay=0\nDeviceTimeout=8\n')
        if args.desktop == 'plasma':
            write('/etc/sddm.conf.d/99-vesper-theme.conf', b'[Theme]\nCurrent=vesper\nCursorTheme=breeze_cursors\n[General]\nNumlock=none\n')
            write('/etc/xdg/ksplashrc', b'[KSplash]\nTheme=org.vesper.desktop\nEngine=KSplashQML\n')
            # Config defaults for NEW users, not an overwrite of an existing user's config.
            defaults = target('/etc/xdg/kdeglobals')
            original = defaults.read_text() if defaults.exists() else ''
            import configparser
            cfg = configparser.ConfigParser(interpolation=None, strict=False)
            cfg.optionxform = str
            cfg.read_string(original)
            if not cfg.has_section('KDE'): cfg.add_section('KDE')
            cfg.set('KDE', 'LookAndFeelPackage', 'org.vesper.desktop')
            from io import StringIO
            output = StringIO(); cfg.write(output)
            write('/etc/xdg/kdeglobals', output.getvalue().encode())
        print('Configuration installed. No services restarted. Backup:', backup)
    if args.refresh:
        if not real:
            parser.error('--refresh only works on the real system, not a fixture root')
        subprocess.run(['update-initramfs', '-u', '-k', 'all'], check=True)
        if Path('/boot/grub/grub.cfg').exists():
            subprocess.run(['update-grub'], check=True)
        else:
            print('No installed GRUB config: skipped update-grub (normal in live image builds).')
    else:
        print('Run with --refresh on the real system to regenerate initramfs and installed GRUB.')


if __name__ == '__main__':
    main()
