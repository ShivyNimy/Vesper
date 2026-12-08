#!/usr/bin/env python3
"""Drive the real interactive installer via PTY, like a user in Konsole.
A pipe is incorrect here: Python input can buffer APT's later response.
"""
import errno
import os
import pty
import select
import sys
import time

pid, fd = pty.fork()
if pid == 0:
    os.execvp('runuser', ['runuser', '-u', 'tester', '--', 'vesper-install-file', sys.argv[1]])
buffer = ''
answered = set()
deadline = time.monotonic() + 180
try:
    while time.monotonic() < deadline:
        if not select.select([fd], [], [], 1)[0]:
            continue
        try:
            data = os.read(fd, 8192)
        except OSError as error:
            if error.errno == errno.EIO:
                break
            raise
        if not data:
            break
        text = data.decode(errors='replace')
        print(text, end='', flush=True)
        buffer += text
        for prompt, answer in [('Type INSTALL to proceed', b'INSTALL\n'), ('Do you want to continue?', b'y\n'), ('Press Enter to close...', b'\n')]:
            if prompt in buffer and prompt not in answered:
                os.write(fd, answer)
                answered.add(prompt)
    else:
        os.kill(pid, 9)
        raise TimeoutError('Interactive install timed out')
finally:
    os.close(fd)
_, status = os.waitpid(pid, 0)
sys.exit(os.waitstatus_to_exitcode(status))
