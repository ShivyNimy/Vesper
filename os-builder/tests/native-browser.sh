#!/usr/bin/env bash
# Integration test in a disposable Debian container, never a desktop launcher.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3 xvfb xauth
bash os-builder/config/setup-chromium.sh
RESULTS=/workspace/browser-test-results
mkdir -p "$RESULTS"
chromium --version | tee "$RESULTS/version.txt"
grep -q 'Exec=/usr/bin/chromium' /etc/skel/Desktop/chromium.desktop
grep -q 'x-scheme-handler/https=chromium.desktop;' /etc/xdg/mimeapps.list
python3 - <<'PY'
import json, re, subprocess
from pathlib import Path
version = subprocess.check_output(['chromium', '--version'], text=True)
major = int(re.search(r'Chromium\s+(\d+)', version).group(1))
policy = json.loads(Path('/etc/chromium/policies/managed/vesper-low-memory.json').read_text())
assert policy['HighEfficiencyModeEnabled'] is True
assert policy['BackgroundModeEnabled'] is False
assert ('MemorySaverModeSavings' in policy) == (major >= 126)
if major >= 126:
    assert policy['MemorySaverModeSavings'] == 2
print(f'Chromium {major} low-memory policy verified: {policy}')
PY
cat > /tmp/browser-test.html <<'HTML'
<!doctype html><title>Vesper Chromium test</title>
<body style="background:#101524;color:white;font:24px sans-serif;padding:60px">
<h1>Chromium is running on Debian</h1><p id="proof">Waiting for JavaScript</p>
<script>document.getElementById('proof').textContent = 'VESPER_NATIVE_BROWSER_PASS';</script>
</body>
HTML
# Docker's root/no-user-namespace CI environment needs --no-sandbox. This flag
# is NOT added to the real desktop launcher; installed users retain sandboxing.
timeout 45 chromium --headless --no-sandbox --disable-dev-shm-usage \
  --dump-dom file:///tmp/browser-test.html > "$RESULTS/page.html" 2> "$RESULTS/stderr.log"
grep -q '<p id="proof">VESPER_NATIVE_BROWSER_PASS</p>' "$RESULTS/page.html"
timeout 45 chromium --headless --no-sandbox --disable-dev-shm-usage \
  --screenshot="$RESULTS/chromium.png" --window-size=1100,700 \
  file:///tmp/browser-test.html >> "$RESULTS/stderr.log" 2>&1
test -s "$RESULTS/chromium.png"
python3 os-builder/tests/chromium-smoke-4gb.py
printf '::notice title=Native Chromium::PASS: Chromium package, managed low-memory policy, HTML/JS rendering, and X11 GUI startup under 4 GiB verified.\n'
