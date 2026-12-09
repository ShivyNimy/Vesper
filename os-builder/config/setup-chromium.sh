#!/usr/bin/env bash
# Debian uses its native Chromium package (amd64 and arm64).
# Ubuntu uses Flatpak instead of its transitional chromium-browser/Snap package.
set -euo pipefail
. /etc/os-release
apt-get update
if [[ "$ID" == ubuntu ]]; then
    apt-get install -y flatpak ca-certificates
    flatpak remote-add --system --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
    flatpak install --system -y flathub org.chromium.Chromium
    export BROWSER_DESKTOP=org.chromium.Chromium.desktop
else
    apt-get install -y chromium
    export BROWSER_DESKTOP=chromium.desktop
fi
# System defaults apply to live and newly created users. Existing user overrides
# are intentionally respected; change these using the desktop's Default Apps UI.
mkdir -p /etc/xdg
python3 - <<'PY'
import configparser
import os
from pathlib import Path
path = Path('/etc/xdg/mimeapps.list')
config = configparser.ConfigParser(interpolation=None, strict=False)
config.optionxform = str
config.read(path)
if not config.has_section('Default Applications'):
    config.add_section('Default Applications')
for mime in ('text/html', 'x-scheme-handler/http', 'x-scheme-handler/https'):
    config['Default Applications'][mime] = os.environ['BROWSER_DESKTOP'] + ';'
with path.open('w') as f:
    config.write(f, space_around_delimiters=False)
PY
mkdir -p /etc/chromium/policies/recommended /etc/chromium/policies/managed
# On a 4 GB system, discard inactive tabs sooner and avoid retaining browser
# processes after the last window closes. No renderer sandbox/process-limit flags.
if [[ "$BROWSER_DESKTOP" == chromium.desktop ]]; then
python3 - <<'PYCFG'
import json
import re
import subprocess
from pathlib import Path
text = subprocess.check_output(['chromium', '--version'], text=True)
match = re.search(r'Chromium\s+(\d+)', text)
if not match:
    raise SystemExit(f'Could not parse installed Chromium version: {text.strip()}')
major = int(match.group(1))
policies = {
    'HighEfficiencyModeEnabled': True,
    'BackgroundModeEnabled': False,
}
# Chromium introduced the savings-level policy in 126. Keep Bookworm versions
# below that threshold compatible while using its maximum saver on newer builds.
if major >= 126:
    policies['MemorySaverModeSavings'] = 2
Path('/etc/chromium/policies/managed/vesper-low-memory.json').write_text(
    json.dumps(policies, indent=2) + '\n')
print(f'Chromium {major}: enabled memory saver and disabled background mode' +
      (' with maximum savings.' if major >= 126 else '.'))
PYCFG
fi
mkdir -p /etc/chromium/policies/recommended
cat > /etc/chromium/policies/recommended/vesper-search.json <<'JSON'
{
  "DefaultSearchProviderEnabled": true,
  "DefaultSearchProviderName": "Google",
  "DefaultSearchProviderSearchURL": "https://www.google.com/search?q={searchTerms}"
}
JSON

# Put a real native launcher on the live/new user's desktop, not a URL shortcut.
mkdir -p /etc/skel/Desktop
if [[ "$BROWSER_DESKTOP" == chromium.desktop ]]; then
    install -m 0755 /usr/share/applications/chromium.desktop /etc/skel/Desktop/chromium.desktop
else
    install -m 0755 /var/lib/flatpak/exports/share/applications/org.chromium.Chromium.desktop /etc/skel/Desktop/chromium.desktop
fi
