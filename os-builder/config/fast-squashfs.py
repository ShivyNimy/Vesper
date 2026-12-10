#!/usr/bin/env python3
"""Switch Debian live-build's live rootfs SquashFS compressor from XZ to LZ4.

The package does not expose this rootfs setting through `lb config`; its separate
`--compression` option applies to tarballs. Fail closed if upstream changes the
expected rootfs builder line so a build cannot silently ship the slower format.
"""
from pathlib import Path
import argparse
import os
import re
import tempfile

NEEDLE = 'MKSQUASHFS_OPTIONS="${MKSQUASHFS_OPTIONS} -comp xz"'
REPLACEMENT = 'MKSQUASHFS_OPTIONS="${MKSQUASHFS_OPTIONS} -comp lz4"'


def patch(path: Path) -> bool:
    text = path.read_text()
    if text.count(REPLACEMENT) == 1 and NEEDLE not in text:
        print(f'Live rootfs builder already uses LZ4: {path}')
        return False
    if text.count(NEEDLE) != 1:
        raise RuntimeError(f'Expected exactly one live-build XZ rootfs compression line in {path}; refusing to patch.')
    updated = text.replace(NEEDLE, REPLACEMENT, 1)
    mode = path.stat().st_mode & 0o777
    fd, temp_name = tempfile.mkstemp(prefix=path.name+'.', dir=path.parent)
    try:
        with os.fdopen(fd, 'w') as out:
            out.write(updated)
        os.chmod(temp_name, mode)
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name): os.unlink(temp_name)
    print(f'Live ISO SquashFS compression: LZ4 (faster decompression, larger image): {path}')
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--script', type=Path, help='Patch a specific live-build binary_rootfs script (used in tests).')
    args = parser.parse_args()
    if args.script:
        patch(args.script)
        return
    candidates = [
        # Debian live-build's Makefile copies scripts/* directly to /usr/lib/live,
        # so scripts/build/binary_rootfs becomes /usr/lib/live/build/binary_rootfs.
        Path('/usr/lib/live/build/binary_rootfs'),
        Path('/usr/share/live/build/scripts/build/binary_rootfs'),
        Path('/usr/lib/live/scripts/build/binary_rootfs'),
    ]
    found = [p for p in candidates if p.is_file()]
    if len(found) != 1:
        raise SystemExit(f'Expected one Debian live-build binary_rootfs script, found {found!r}')
    patch(found[0])


if __name__ == '__main__':
    try: main()
    except (OSError, RuntimeError) as error: raise SystemExit(str(error))
