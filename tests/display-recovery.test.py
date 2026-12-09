import importlib.machinery
from pathlib import Path
import tempfile
module = importlib.machinery.SourceFileLoader('display', 'os-builder/cli/vesper-display-recovery').load_module()
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    try: module.apply(root)
    except ValueError: pass
    else: raise AssertionError('Accepted missing Xorg session')
    sessions = root/'usr/share/xsessions'; sessions.mkdir(parents=True)
    (sessions/'gnome.desktop').touch()
    conf = root/'etc/gdm3/daemon.conf'; conf.parent.mkdir(parents=True)
    original = '[daemon]\nAutomaticLoginEnable=false\n[security]\nDisallowTCP=true\n'
    conf.write_text(original)
    module.apply(root)
    assert 'WaylandEnable = false' in conf.read_text()
    assert 'AutomaticLoginEnable = false' in conf.read_text()
    assert 'DisallowTCP = true' in conf.read_text()
    backups = list((root/'var/lib/vesper/display-backups').iterdir())
    module.apply(root)
    assert len(list((root/'var/lib/vesper/display-backups').iterdir())) == 1
    module.restore(root, backups[0])
    assert conf.read_text() == original
print('Xorg recovery validation, preservation, idempotence and restore passed.')
