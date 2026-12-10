#!/usr/bin/env python3
"""Boot the actual amd64 ISO, launch Chromium as the live desktop user, OCR proof.
Requires qemu-system-x86_64 and tesseract. No guest sandbox bypass is used.
"""
import glob
import os
import re
from pathlib import Path
import socket
import subprocess
import time

out = Path('vm-browser-results').resolve()
out.mkdir(exist_ok=True)
isos = glob.glob('iso-test/*.iso')
assert len(isos) == 1, f'Expected one ISO, got {isos}'
monitor = out / 'monitor.sock'
monitor.unlink(missing_ok=True)
accel = 'kvm' if os.access('/dev/kvm', os.R_OK | os.W_OK) else 'tcg'
log = (out / 'qemu.log').open('w')
proc = subprocess.Popen([
    'qemu-system-x86_64', '-accel', accel, '-m', '4096', '-smp', '2',
    '-cdrom', isos[0], '-boot', 'd', '-display', 'none', '-vga', 'std',
    '-monitor', f'unix:{monitor},server=on,wait=off',
    '-serial', f'file:{out / "serial.log"}', '-no-reboot',
], stdout=log, stderr=subprocess.STDOUT)

def hmp(command):
    with socket.socket(socket.AF_UNIX) as sock:
        sock.settimeout(4)
        sock.connect(str(monitor))
        sock.recv(4096)
        sock.sendall((command + '\n').encode())
        time.sleep(0.1)
        return sock.recv(4096)

def screenshot(name):
    image = out / f'{name}.ppm'
    hmp(f'screendump {image}')
    text = subprocess.check_output(['tesseract', str(image), 'stdout'], stderr=subprocess.DEVNULL).decode()
    (out / f'{name}.txt').write_text(text)
    return text

special = {' ': 'spc', '-': 'minus', ':': 'shift-semicolon', '/': 'slash',
           ',': 'comma', '<': 'shift-comma', '>': 'shift-dot', '"': 'shift-apostrophe',
           '.': 'dot'}
def type_command(text):
    for ch in text:
        key = special.get(ch, 'shift-' + ch.lower() if ch.isupper() else ch)
        hmp('sendkey ' + key)
    hmp('sendkey ret')

try:
    # Wait for the live desktop, not just successful QEMU process creation.
    desktop = False
    selected_boot = False
    login_attempts = 0
    manual_login_started = False
    last_boot_text = ''
    for attempt in range(24):
        time.sleep(20)
        assert proc.poll() is None, 'QEMU exited before the desktop appeared'
        text = screenshot('boot')
        last_boot_text = text
        print(f'Boot sample {attempt}: {text[:500]!r}', flush=True)
        if not selected_boot and ('Press ENTER to boot' in text or 'Boot menu' in text):
            hmp('sendkey ret')
            selected_boot = True
            continue
        lower_text = text.lower()
        # GNOME Shell's top bar identifies the actual session; the branded
        # "Welcome to Vesper OS" text alone is also shown on the GDM greeter.
        if any(marker in lower_text for marker in
               ('activities', 'chromium', 'install vesper', 'vesper store')):
            desktop = True
            break
        if login_attempts < 2 and not manual_login_started and 'not listed' in lower_text:
            # GDM can hide the sole live account behind its manual-login prompt.
            manual_login_started = True
            hmp('sendkey ret')
            time.sleep(4)
            type_command('vesper')
            time.sleep(5)
            type_command('live')
            login_attempts += 1
            print('GDM manual-login prompt detected; submitted the disposable live-session credentials.', flush=True)
            continue
        if login_attempts < 2 and any(name in lower_text for name in
                                      ('vesper live user', 'debian live user', 'password')):
            # GDM is intentionally not autologged-in. This is a disposable test VM;
            # enter the standard live-session password only when its greeter is visible.
            if 'password' not in lower_text:
                hmp('sendkey ret')
                time.sleep(5)
            type_command('live')
            login_attempts += 1
            print(f'GDM account/password prompt detected; login attempt {login_attempts} submitted.', flush=True)
            continue
    if not desktop:
        safe_text = last_boot_text.replace('%', '%25').replace('\r', ' ').replace('\n', ' | ')[:700]
        print('::error title=QEMU live-boot OCR::' + safe_text, flush=True)
        raise AssertionError('Live desktop not detected within 8 minutes; inspect boot.ppm')
    # The live GNOME session opens in Activities overview. Launch Terminal
    # through its app search rather than relying on an unbound Ctrl+Alt+T.
    if 'type to search' not in lower_text:
        hmp('sendkey meta_l')
        time.sleep(3)
    type_command('Terminal')
    time.sleep(8)
    terminal_text = screenshot('terminal')
    print(f'Terminal launch sample: {terminal_text[:500]!r}', flush=True)
    type_command('chromium --no-first-run --new-window "data:text/html,<h1>VESPERBROWSEROK</h1>"')
    for attempt in range(12):
        time.sleep(10)
        text = screenshot('browser')
        print(f'Browser sample {attempt}: {text[:500]!r}', flush=True)
        # Dismiss first-run wallet creation in this disposable VM only. Keep
        # wallet support enabled in the shipped OS; never weaken password storage.
        if 'Wallet' in text or 'kdewallet' in text:
            hmp('sendkey esc')
            continue
        # Require a rendered standalone heading, not the command echoed in Konsole.
        if re.search(r'^\s*VESPERBROWSEROK\s*$', text, re.MULTILINE):
            print('::notice title=VM browser test::PASS: booted ISO into live desktop and Chromium rendered the test page as the live user.')
            break
    else:
        raise AssertionError('Chromium page not detected; inspect browser.ppm')
finally:
    proc.terminate()
    try:
        proc.wait(timeout=10)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()
    log.close()
