"""Profile lifecycle with isolated config and mocked Plasma commands."""
import os
from pathlib import Path
import subprocess
import tempfile
with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    config = root / 'config'; config.mkdir()
    (config/'kwinrc').write_text('original settings\n')
    tools = root/'bin'; tools.mkdir()
    for name in ['kwriteconfig5', 'qdbus', 'balooctl']:
        p = tools/name; p.write_text('#!/bin/sh\nexit 0\n'); p.chmod(0o755)
    env = dict(os.environ, XDG_DATA_HOME=str(root/'data'), XDG_CONFIG_HOME=str(config), XDG_STATE_HOME=str(root/'state'), PATH=str(tools)+':'+os.environ['PATH'])
    def run(mode):
        subprocess.run(['bash','os-builder/config/vesper-performance.sh',mode], env=env, check=True)
    run('low')
    (config/'kwinrc').write_text('changed')
    run('low')
    run('restore')
    assert (config/'kwinrc').read_text() == 'original settings\n'
    assert not (config/'baloofilerc').exists()
    run('--auto')
    assert (root/'state/vesper/performance-profile').read_text().strip() == 'restored'
print('Performance backup, repeated application, restore and opt-out tests passed.')
