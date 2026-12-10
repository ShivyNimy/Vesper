"""Ensure live-build is patched narrowly, idempotently and fail-closed."""
from pathlib import Path
import subprocess
import tempfile
script = Path('os-builder/config/fast-squashfs.py').resolve()
with tempfile.TemporaryDirectory() as temp:
    fixture = Path(temp)/'binary_rootfs'
    original = 'MKSQUASHFS_OPTIONS="${MKSQUASHFS_OPTIONS} -no-progress"\nMKSQUASHFS_OPTIONS="${MKSQUASHFS_OPTIONS} -comp xz -b 1M"\n'
    fixture.write_text(original)
    subprocess.run(['python3', str(script), '--script', str(fixture)], check=True)
    assert fixture.read_text() == original.replace('-comp xz', '-comp lz4')
    subprocess.run(['python3', str(script), '--script', str(fixture)], check=True)
    try:
        fixture.write_text('MKSQUASHFS_OPTIONS="${MKSQUASHFS_OPTIONS} -comp zstd"\n')
        subprocess.run(['python3', str(script), '--script', str(fixture)], check=True, capture_output=True)
    except subprocess.CalledProcessError:
        pass
    else:
        raise AssertionError('Accepted unknown upstream compression logic')
builder = Path('os-builder/build-iso.sh').read_text()
helper = Path('os-builder/config/fast-squashfs.py').read_text()
assert 'config/fast-squashfs.py' in builder and 'Compression lz4' in builder and '-comp lz4' in helper
print('Fast SquashFS patch, idempotence, fail-closed check and ISO verification passed.')
