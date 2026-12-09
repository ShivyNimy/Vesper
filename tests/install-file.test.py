import importlib.machinery
import tempfile
from pathlib import Path
from unittest.mock import patch

installer = importlib.machinery.SourceFileLoader('installer', 'os-builder/cli/vesper-install-file').load_module()
with tempfile.TemporaryDirectory() as folder:
    for ext, program in [('exe','wine'),('msi','wine'),('apk','waydroid'),('flatpakref','flatpak'),('flatpak','flatpak'),('AppImage',None)]:
        path = Path(folder) / ('space ; $(touch BAD).' + ext)
        path.touch()
        command, warning = installer.plan(path)
        assert warning
        if program:
            assert command[0] == program
            assert command[-1] == str(path)
        else:
            assert command is None
    for name in ['RobloxPlayerInstaller.exe', 'ROBLOX.msi']:
        path = Path(folder) / name
        path.touch()
        try: installer.plan(path)
        except ValueError as error: assert 'not supported through Wine' in str(error)
        else: raise AssertionError('unsupported Roblox Wine route accepted')
    deb = Path(folder)/'app.deb'
    deb.touch()
    with patch.object(installer.subprocess, 'check_output', side_effect=['amd64\n','amd64\n']):
        assert installer.plan(deb)[0] == ['sudo','apt-get','install','--',str(deb)]
    with patch.object(installer.subprocess, 'check_output', side_effect=['arm64\n','amd64\n']):
        try: installer.plan(deb)
        except ValueError: pass
        else: raise AssertionError('wrong architecture accepted')
    for ext in ['dmg','xapk','sh']:
        path=Path(folder)/('app.'+ext); path.touch()
        try: installer.plan(path)
        except ValueError: pass
        else: raise AssertionError('unsupported installer accepted')
    with patch.object(installer.os, 'geteuid', return_value=1000), patch.object(installer.sys, 'argv', ['installer',str(deb)]), patch.object(installer, 'plan', return_value=(['fake-install',str(deb)],'warning')), patch.object(installer.shutil, 'which', return_value='/fake-install'), patch('builtins.input', return_value=''), patch.object(installer.subprocess, 'run') as run:
        installer.main()
        run.assert_not_called()
print('Installer routing, literal file arguments, architecture rejection, unsupported formats and cancellation passed.')
