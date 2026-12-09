import importlib.util
import ast
spec = importlib.util.spec_from_file_location('commands', 'os-builder/vesper-commands/vesper-commands.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
assert len(module.COMMANDS) == 17
assert len({c[2] for c in module.COMMANDS}) == 17
assert module.search('GRAPHICS')
assert not module.search('no-such-command-xyz')
assert any(c[2] == 'vesper-diagnostics --graphics' for c in module.search('diagnostics'))
assert all(all(c) for c in module.COMMANDS)
# PATH inventory must inspect files without running them, deduplicate names, and
# quote shell metacharacters when copied. Shell startup hooks must not be sourced.
import tempfile
import os
import shlex
from pathlib import Path
from unittest.mock import patch
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    first = root/'first'; second = root/'second'
    first.mkdir(); second.mkdir()
    marker = root/'EXECUTED'
    for directory in (first, second):
        script = directory/'test-tool'
        script.write_text('#!/bin/sh\ntouch ' + str(marker) + '\n')
        script.chmod(0o755)
    odd = first/'tool; echo bad'
    odd.write_text(''); odd.chmod(0o755)
    (first/'not-executable').write_text('')
    (first/'directory').mkdir()
    (first/'broken-link').symlink_to(first/'missing')
    with patch.dict(os.environ, {'BASH_ENV': str(first/'test-tool')}):
        entries, warnings = module.discover_commands(f'{first}:{second}:{first}:{root / "absent"}')
    assert not marker.exists()
    tools = [e for e in entries if e[1] == 'test-tool']
    assert len(tools) == 1 and str(first/'test-tool') in tools[0][3] and str(second/'test-tool') in tools[0][3]
    assert any(e[2] == shlex.quote(odd.name) for e in entries)
    assert not any(e[1] in ('not-executable', 'directory', 'broken-link') for e in entries)
    assert any(e[0] == 'Bash built-in' and e[1] == 'cd' for e in entries)
    assert warnings
print('Catalog, search, PATH discovery, deduplication, quoting and nonexecution tests passed.')
