from pathlib import Path
import subprocess
config = Path('os-builder/config/live/10-vesper.conf')
value = subprocess.check_output(['bash', '-c', '. "$1"; printf "%s" "$LIVE_USER_FULLNAME"', 'test', str(config)], text=True)
assert value == 'Vesper Live User'
builder = Path('os-builder/build-iso.sh').read_text()
assert '/etc/live/config.conf.d' in builder and 'config/live/10-vesper.conf' in builder
splash = Path('os-builder/config/plymouth/vesper.script').read_text()
assert 'SetBootProgressFunction' not in splash
assert 'SetRefreshFunction' in splash
assert 'SetDisplayPasswordFunction' in splash
assert 'SetDisplayQuestionFunction' in splash
assert 'bar.Scale(48, 4)' in splash
assert 'sleep' not in splash
assert 'chpasswd' not in config.read_text()
print('Live display-name configuration and non-percentage splash structure checks passed.')
