"""Check the reversible zram/sysctl policy using an isolated fake root."""
import os
from pathlib import Path
import subprocess
import tempfile
builder = Path('os-builder/build-iso.sh').read_text()
assert 'setup-low-memory.sh apply' in builder
assert 'PERCENT=25' not in builder
script = Path('os-builder/config/setup-low-memory.sh').resolve()
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    zr = root/'etc/default/zramswap'
    zr.parent.mkdir(parents=True)
    zr.write_text('ALGO=zstd\nPERCENT=20\nPRIORITY=50\n')
    sys = root/'etc/sysctl.d/90-vesper-low-memory.conf'
    sys.parent.mkdir(parents=True, exist_ok=True)
    sys.write_text('vm.swappiness = 30\n')
    env = dict(os.environ, VESPER_SYSTEM_ROOT=str(root))
    def run(mode): subprocess.run([str(script), mode], env=env, check=True, capture_output=True, text=True)
    run('apply')
    assert zr.read_text() == 'ALGO=lz4\nPERCENT=50\nPRIORITY=100\n'
    assert 'vm.swappiness = 100' in sys.read_text()
    state = root/'var/lib/vesper/performance-backups/low-memory-active'
    first = state.read_text()
    run('apply')
    assert state.read_text() == first
    run('restore')
    assert zr.read_text() == 'ALGO=zstd\nPERCENT=20\nPRIORITY=50\n'
    assert sys.read_text() == 'vm.swappiness = 30\n'
# Existing files that were absent before Vesper are removed on restore.
with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    env = dict(os.environ, VESPER_SYSTEM_ROOT=str(root))
    subprocess.run([str(script), 'apply'], env=env, check=True, capture_output=True, text=True)
    assert (root/'etc/default/zramswap').exists()
    subprocess.run([str(script), 'restore'], env=env, check=True, capture_output=True, text=True)
    assert not (root/'etc/default/zramswap').exists()
    assert not (root/'etc/sysctl.d/90-vesper-low-memory.conf').exists()
print('Low-memory zram/sysctl apply, idempotence, backup and restore passed.')
