#!/usr/bin/env bash
# Real installation test in a disposable Debian container; no mocked package manager.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3 sudo dpkg-dev ca-certificates
useradd --create-home --shell /bin/bash tester
printf 'tester ALL=(root) NOPASSWD: /usr/bin/apt-get\n' > /etc/sudoers.d/vesper-test
chmod 440 /etc/sudoers.d/vesper-test
install -m 0755 os-builder/cli/vesper-install-file /usr/local/bin/vesper-install-file
mkdir -p /tmp/fixture/DEBIAN /tmp/fixture/usr/bin /home/tester/Downloads
cat > /tmp/fixture/DEBIAN/control <<'EOF'
Package: vesper-installer-proof
Version: 1.0
Architecture: all
Maintainer: Vesper Test <test@example.invalid>
Depends: hello
Description: Disposable integration test for Vesper local installer
EOF
cat > /tmp/fixture/usr/bin/vesper-installer-proof <<'EOF'
#!/bin/sh
hello >/dev/null || exit 1
printf 'VESPER_INSTALLED_APP_RUNS\n'
EOF
chmod 755 /tmp/fixture/usr/bin/vesper-installer-proof
dpkg-deb --build /tmp/fixture '/home/tester/Downloads/test app.deb'
chown -R tester:tester /home/tester/Downloads
# Cancellation must not invoke the package installer.
printf '\n' | runuser -u tester -- vesper-install-file '/home/tester/Downloads/test app.deb'
! dpkg-query -W -f='${Status}' vesper-installer-proof 2>/dev/null | grep -q 'install ok installed'
# Explicit approval then real APT installation, including dependency resolution.
printf 'INSTALL\ny\n' | runuser -u tester -- vesper-install-file '/home/tester/Downloads/test app.deb'
dpkg-query -W -f='${Status}' vesper-installer-proof | grep -q 'install ok installed'
runuser -u tester -- vesper-installer-proof | grep -qx VESPER_INSTALLED_APP_RUNS
# Corrupt packages and unsupported files must fail, not report success.
printf 'not a package' > /home/tester/Downloads/broken.deb
if printf 'INSTALL\n' | runuser -u tester -- vesper-install-file /home/tester/Downloads/broken.deb; then
    echo 'Corrupt package was accepted' >&2; exit 1
fi
printf 'not a supported installer' > /home/tester/Downloads/unsupported.dmg
if printf 'INSTALL\n' | runuser -u tester -- vesper-install-file /home/tester/Downloads/unsupported.dmg; then
    echo 'Unsupported installer was accepted' >&2; exit 1
fi
# AppImage path tests copying only; this fixture is NOT a real AppImage runtime.
printf '#!/bin/sh\ntouch /home/tester/SHOULD_NOT_RUN\n' > '/home/tester/Downloads/fixture.AppImage'
printf 'INSTALL\n' | runuser -u tester -- vesper-install-file '/home/tester/Downloads/fixture.AppImage'
test -x /home/tester/Applications/fixture.AppImage
test ! -e /home/tester/SHOULD_NOT_RUN
if printf 'INSTALL\n' | runuser -u tester -- vesper-install-file '/home/tester/Downloads/fixture.AppImage'; then
    echo 'Existing application was overwritten' >&2; exit 1
fi
printf '::notice title=Downloaded app integration::PASS: confirmed local DEB installed through real APT, dependency resolved, installed app executed; cancellation, corrupt file, unsupported file, AppImage copy-only and overwrite protection passed.\n'
