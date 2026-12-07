#!/usr/bin/env bash
# Integration test in a disposable Debian container, never a desktop launcher.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3
bash os-builder/config/setup-chromium.sh
RESULTS=/workspace/browser-test-results
mkdir -p "$RESULTS"
chromium --version | tee "$RESULTS/version.txt"
grep -q 'Exec=/usr/bin/chromium' /etc/skel/Desktop/chromium.desktop
grep -q 'x-scheme-handler/https=chromium.desktop;' /etc/xdg/mimeapps.list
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
printf '::notice title=Native Chromium::PASS: Debian package installed, native launcher and HTTPS default verified; real Chromium rendered HTML and executed JavaScript.\n'
