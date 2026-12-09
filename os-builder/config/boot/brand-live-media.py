#!/usr/bin/env python3
"""Final binary hook: preserve live-build kernel paths, replace boot menu artwork/labels."""
from pathlib import Path
import shutil
import sys


def brand(root):
    assets = root/'boot/grub/vesper'
    if not (assets/'live.cfg').is_file():
        raise RuntimeError('Missing Vesper live boot assets')
    # EFI GRUB config is finalized here, after live-build has generated its defaults.
    grub = root/'boot/grub/grub.cfg'
    shutil.copyfile(assets/'live.cfg', grub)
    for directory in [root/'isolinux', root/'syslinux']:
        if not directory.exists(): continue
        for cfg in directory.rglob('*.cfg'):
            lines = []
            for line in cfg.read_text().splitlines():
                if line.lstrip().lower().startswith(('menu ', 'label ', 'say ')):
                    line = line.replace('Debian GNU/Linux', 'Vesper OS').replace('Debian', 'Vesper OS')
                if line.lstrip().lower().startswith('menu background '):
                    # Known local path, no dependence on Debian artwork filename.
                    line = 'menu background vesper-splash.png'
                lines.append(line)
            cfg.write_text('\n'.join(lines) + '\n')
        shutil.copyfile(assets/'syslinux-splash.png', directory/'vesper-splash.png')
    print('Vesper BIOS/EFI live boot menus branded; generated kernel/initrd paths preserved.')


if __name__ == '__main__':
    brand(Path(sys.argv[1]))
