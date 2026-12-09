from pathlib import Path
import subprocess
import tempfile
packages = {line.strip() for line in Path('os-builder/config/packages.list.chroot').read_text().splitlines() if line.strip() and not line.startswith('#')}
assert {'gnome-shell', 'gnome-session', 'gdm3', 'nautilus', 'gnome-software', 'gnome-shell-extension-dashtodock'} <= packages
assert not {'plasma-desktop', 'plasma-workspace-wayland', 'kwin-wayland', 'sddm', 'dolphin', 'plasma-discover'} & packages
builder = Path('os-builder/build-iso.sh').read_text()
assert 'vesper-macos-theme.sh' not in builder
assert 'systemctl enable gdm3' in builder
assert '--desktop gnome' in builder
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['python3','os-builder/config/apply-boot-branding.py','--root',tmp,'--assets','os-builder/config','--apply','--desktop','gnome'],check=True)
    root = Path(tmp)
    assert (root/'etc/os-release').exists()
    assert not (root/'etc/xdg/kdeglobals').exists()
    assert not (root/'etc/sddm.conf.d').exists()
    assert not (root/'usr/share/plasma').exists()
print('GNOME package selection, builder routing and KDE-free boot configuration passed.')
