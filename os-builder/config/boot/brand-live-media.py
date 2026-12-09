#!/usr/bin/env python3
"""Final binary hook: preserve live-build kernel paths, replace boot menu artwork/labels."""
from pathlib import Path
import shutil
import sys
import re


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
        # Clone one actual live entry into its existing config; retain kernel/initrd.
        added = False
        for cfg in sorted(directory.rglob('*.cfg')):
            text = cfg.read_text()
            if 'label vesper-xorg-recovery' in text:
                added = True; break
            for block in re.split(r'(?im)(?=^label\s)', text):
                kernel = re.search(r'(?im)^\s*(?:linux|kernel)\s+(.+)$', block)
                append = re.search(r'(?im)^\s*append\s+(.+)$', block)
                if kernel and append and 'boot=live' in append.group(1):
                    args = append.group(1).split()
                    args = [arg for arg in args if arg not in ('quiet', 'splash') and not arg.startswith('vesper.graphics=')]
                    args += ['vesper.graphics=safe', 'plymouth.enable=0']
                    initrd = re.search(r'(?im)^\s*initrd\s+(.+)$', block)
                    entry = '\nlabel vesper-xorg-recovery\n  menu label Vesper display recovery (Xorg, visible messages)\n  kernel ' + kernel.group(1) + '\n'
                    if initrd: entry += '  initrd ' + initrd.group(1) + '\n'
                    entry += '  append ' + ' '.join(args) + '\n'
                    cfg.write_text(text + entry)
                    added = True; break
            if added: break
        if not added:
            raise RuntimeError('Could not find BIOS live entry for display recovery')
        shutil.copyfile(assets/'syslinux-splash.png', directory/'vesper-splash.png')
    print('Vesper BIOS/EFI live boot menus branded; generated kernel/initrd paths preserved.')


if __name__ == '__main__':
    brand(Path(sys.argv[1]))
