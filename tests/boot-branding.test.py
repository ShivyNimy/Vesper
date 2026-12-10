from pathlib import Path
import subprocess
import tempfile
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    (root/'etc').mkdir()
    (root/'usr/lib').mkdir(parents=True)
    (root/'usr/lib/os-release').write_text('NAME=Debian\n')
    (root/'etc/os-release').symlink_to('../usr/lib/os-release')
    (root/'etc/issue').write_text('Original banner\n')
    base = ['python3', 'os-builder/config/apply-boot-branding.py', '--root', str(root)]
    subprocess.run(base + ['--assets', 'os-builder/config', '--apply', '--desktop', 'plasma'], check=True)
    first = next((root/'var/lib/vesper/branding-backups').iterdir())
    assert not (root/'etc/os-release').is_symlink()
    assert 'ID_LIKE=debian' in (root/'etc/os-release').read_text()
    assert (root/'usr/lib/os-release').read_text() == 'NAME=Debian\n'
    assert 'ShowDelay=0' in (root/'etc/plymouth/plymouthd.conf').read_text()
    assert 'Current=vesper' in (root/'etc/sddm.conf.d/99-vesper-theme.conf').read_text()
    assert 'GRUB_DISABLE_RECOVERY=false' in (root/'etc/default/grub.d/99-vesper.cfg').read_text()
    subprocess.run(base + ['--assets', 'os-builder/config', '--apply', '--desktop', 'plasma'], check=True)
    backups = sorted((root/'var/lib/vesper/branding-backups').iterdir())
    subprocess.run(base + ['--restore', str(backups[-1])], check=True)
    assert 'Vesper' in (root/'etc/os-release').read_text()
    subprocess.run(base + ['--restore', str(first)], check=True)
    assert (root/'etc/os-release').is_symlink()
    assert (root/'etc/issue').read_text() == 'Original banner\n'
    assert not (root/'etc/sddm.conf.d/99-vesper-theme.conf').exists()
print('Boot config backups, repeat apply, symlink safety and reverse restore passed.')
# Stage 3: final live-media patch retains generated BIOS boot paths and recovery.
import importlib.util
spec = importlib.util.spec_from_file_location('live_branding', 'os-builder/config/boot/brand-live-media.py')
module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp); assets = root/'boot/grub/vesper'; assets.mkdir(parents=True)
    (assets/'live.cfg').write_text('menuentry "Vesper recovery" {}\n')
    (assets/'syslinux-splash.png').write_bytes(b'fixture')
    bios = root/'isolinux'; bios.mkdir()
    (bios/'menu.cfg').write_text('menu title Debian GNU/Linux\nmenu background splash.png\nlabel live\n kernel /live/vmlinuz-6.1\n append boot=live initrd=/live/initrd.img-6.1 quiet splash\n')
    module.brand(root)
    text = (bios/'menu.cfg').read_text()
    assert 'Debian' not in text and '/live/vmlinuz-6.1' in text
    assert 'initrd=/live/initrd.img-6.1' in text
    assert (bios/'vesper-splash.png').exists()
    assert 'label vesper-xorg-recovery' in text
    assert 'vesper.graphics=safe' in text
    module.brand(root)
    assert (bios/'menu.cfg').read_text().count('label vesper-xorg-recovery') == 1
    assert 'Vesper recovery' in (root/'boot/grub/grub.cfg').read_text()
print('Live BIOS/EFI menu fixture checks passed.')
