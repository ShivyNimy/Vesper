#!/usr/bin/env python3
"""Launch real Chromium under Xvfb and a CI 4 GiB cgroup limit; confirm its tab via CDP."""
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

result = Path('/workspace/browser-test-results')
result.mkdir(parents=True, exist_ok=True)
page = Path('/tmp/browser-test.html').resolve().as_uri()
profile = tempfile.mkdtemp(prefix='vesper-chromium-4gb-')
log_path = result/'chromium-xvfb-stderr.log'
with log_path.open('w') as log:
    proc = subprocess.Popen([
        'xvfb-run', '-a', '-s', '-screen 0 1280x800x24',
        'chromium', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
        '--disable-dev-shm-usage', f'--user-data-dir={profile}',
        '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=9222',
        '--window-size=1100,700', '--new-window', page,
    ], stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    success = False
    deadline = time.monotonic()+40
    last_error = ''
    try:
        while time.monotonic() < deadline:
            if proc.poll() is not None:
                break
            try:
                with urllib.request.urlopen('http://127.0.0.1:9222/json/list', timeout=2) as response:
                    targets = json.load(response)
                if any(item.get('type') == 'page' and item.get('url') == page and
                       item.get('title') == 'Vesper Chromium test' for item in targets):
                    success = True
                    break
            except (OSError, urllib.error.URLError, json.JSONDecodeError) as error:
                last_error = str(error)
            time.sleep(.5)
    finally:
        try:
            os.killpg(proc.pid, signal.SIGTERM)
            proc.wait(timeout=5)
        except (ProcessLookupError, subprocess.TimeoutExpired):
            try: os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError: pass
    if not success:
        tail = '\n'.join(log_path.read_text(errors='replace').splitlines()[-50:])
        raise SystemExit(f'Chromium did not open/render a visible X11 tab under 4 GiB. Last probe: {last_error}\n{tail}')
print('PASS: Chromium launched as an X11 GUI browser and rendered its tab with a 4 GiB container memory limit.')
