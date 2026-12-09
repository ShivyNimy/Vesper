#!/usr/bin/env python3
"""Offline command reference. Copies text only; never executes commands."""
import sys
import os
import shlex
import subprocess
import threading

COMMANDS = [
    ('Diagnostics', 'Full hardware report', 'vesper-diagnostics --graphics', 'Read-only report of CPU, RAM, swap, disk and graphics. Review before sharing; no upload. GPU probing may take a few seconds.'),
    ('Diagnostics', 'Quick performance report', 'vesper-diagnostics', 'Local report without initializing the graphics probe.'),
    ('Diagnostics', 'Memory usage', 'free -h', 'Shows RAM and swap. Available memory is more useful than free memory alone.'),
    ('Diagnostics', 'Compressed RAM swap', 'zramctl', 'Shows zram usage. Empty output means no active zram device.'),
    ('Diagnostics', 'Swap usage', 'swapon --show', 'Shows active disk swap and compressed swap; read-only.'),
    ('Diagnostics', 'Live task monitor', 'htop', 'Inspect CPU and RAM usage. Press Q to quit; do not kill unfamiliar processes.'),
    ('Desktop', 'Low-memory profile', '/usr/share/vesper/vesper-performance.sh low', 'Changes desktop settings for 4 GB/HDD PCs. Backs up settings; log out and in afterward. Do not use sudo.'),
    ('Desktop', 'Restore saved performance settings', '/usr/share/vesper/vesper-performance.sh restore', 'Restores backed-up files, potentially overwriting later changes to those settings. Log out and in afterward.'),
    ('Desktop', 'Restore Vesper appearance', '/usr/share/vesper/vesper-macos-theme.sh --ask', 'Asks before replacing panels and wallpaper. Backs up existing configuration. Run without sudo.'),
    ('Apps', 'Browse Linux software', 'plasma-discover', 'Opens the Debian/Flathub software catalog. Availability does not guarantee hardware compatibility.'),
    ('Apps', 'Install a downloaded file', 'vesper-install-file', 'Opens a file picker, then asks for confirmation. Only install files from publishers you trust.'),
    ('Apps', 'List installed Flatpak apps', 'flatpak list --app', 'Shows application IDs to use when troubleshooting. Read-only.'),
    ('Apps', 'Update Flatpak apps', 'flatpak update', 'Downloads and installs updates after confirmation. Requires internet and free disk space.'),
    ('Roblox / Sober', 'Install experimental Sober', 'flatpak install flathub org.vinegarhq.Sober', 'Downloads software and asks for confirmation. Requires configured Flathub, x86-64/SSE4.1 and supported graphics. Not official Roblox Linux support.'),
    ('Roblox / Sober', 'Launch Sober with error output', 'flatpak run org.vinegarhq.Sober', 'Requires Sober installed. Keep Terminal open to capture errors. Gameplay is not guaranteed, especially in virtual machines. Close heavy apps on 4 GB PCs.'),
    ('System updates', 'Refresh Debian package list', 'sudo apt update', 'Administrator approval and internet required. Refreshes package information; does not upgrade installed apps.'),
    ('System updates', 'Upgrade Debian packages', 'sudo apt upgrade', 'Run after refreshing package lists. Review the proposed changes before confirming. Keep power connected; a reboot may be needed.'),
]


def discover_commands(path=None):
    """Inspect PATH entries, never execute discovered programs or source shell rc files."""
    found = {}
    warnings = []
    for directory in dict.fromkeys((os.environ.get('PATH', '') if path is None else path).split(os.pathsep)):
        directory = os.path.abspath(directory or '.')
        try:
            with os.scandir(directory) as entries:
                for entry in entries:
                    try:
                        if entry.is_file() and os.access(entry.path, os.X_OK):
                            found.setdefault(entry.name, []).append(entry.path)
                    except OSError:
                        continue
        except OSError:
            warnings.append('Could not read PATH directory: ' + directory)
    catalog = []
    for name, paths in sorted(found.items(), key=lambda item: item[0].casefold()):
        catalog.append(('Installed executable', name, shlex.quote(name),
                        'PATH locations (first wins): ' + ' | '.join(paths) +
                        '. Arguments and permissions vary; presence does not guarantee compatibility. '
                        'Read local documentation with: man -- ' + shlex.quote(name) +
                        '. A manual may not be installed. Review before running; some commands modify or delete data.'))
    # Fixed system shell and fixed code, with no profile, rc, BASH_ENV or user functions.
    try:
        proc = subprocess.run(['/bin/bash', '--noprofile', '--norc', '-c', 'compgen -b'],
                              env={'PATH': '/usr/bin:/bin', 'LC_ALL': 'C'},
                              capture_output=True, text=True, timeout=5, check=True)
        for name in sorted(set(proc.stdout.splitlines())):
            catalog.append(('Bash built-in', name, shlex.quote(name),
                            'Built into Bash; other shells may differ. Read usage in Bash with: help -- ' +
                            shlex.quote(name) + '. Built-ins can override executables with the same name. '
                            'Arguments may change files or shell state.'))
    except (OSError, subprocess.SubprocessError):
        warnings.append('Bash built-ins could not be listed.')
    return catalog, warnings


def search(query, entries=None):
    return [entry for entry in (COMMANDS if entries is None else entries)
            if query.casefold() in ' '.join(entry).casefold()]


def main():
    if '--list' in sys.argv or '--all' in sys.argv:
        entries, warnings = discover_commands() if '--all' in sys.argv else (COMMANDS, [])
        for warning in warnings:
            print(warning, file=sys.stderr)
        for category, title, command, detail in entries:
            print(f'{category} / {title}\n  {command}\n  {detail}\n')
        return
    import gi
    gi.require_version('Gtk', '4.0')
    gi.require_version('Adw', '1')
    from gi.repository import Gtk, Adw, Gdk, GLib

    class App(Adw.Application):
        def __init__(self):
            super().__init__(application_id='org.vesperos.Commands')

        def do_activate(self):
            if self.get_active_window():
                self.get_active_window().present()
                return
            win = Adw.ApplicationWindow(application=self, title='Vesper Commands', default_width=800, default_height=640)
            root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
            win.set_content(root)
            header = Adw.HeaderBar()
            header.set_title_widget(Adw.WindowTitle(title='Vesper Commands', subtitle='Installed commands & terminal guide'))
            root.append(header)
            root.append(Gtk.Label(label='Find a command → Copy → paste into Terminal → review → press Enter.', wrap=True))
            root.append(Gtk.Label(label='Nothing runs automatically. Read the notes before using commands that change your system.', wrap=True))
            root.append(Gtk.Label(label='Inventory: current PATH + Bash built-ins. Session aliases/functions, uninstalled tools and every possible argument combination are not enumerated.', wrap=True))
            controls = Gtk.Box(spacing=8, margin_start=16, margin_end=16)
            scope = Gtk.DropDown.new_from_strings(['Installed commands', 'Bash built-ins', 'Guided examples'])
            controls.append(scope)
            refresh = Gtk.Button(label='Refresh inventory')
            controls.append(refresh)
            root.append(controls)
            inventory = []
            page = [0]
            page_size = 40
            entry = Gtk.SearchEntry(placeholder_text='Search diagnostics, memory, Sober, updates…', margin_start=16, margin_end=16)
            root.append(entry)
            scroll = Gtk.ScrolledWindow(vexpand=True)
            root.append(scroll)
            cards = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12, margin_start=16, margin_end=16, margin_bottom=16)
            scroll.set_child(cards)
            status = Gtk.Label(label='Ready · no internet needed to browse this guide', wrap=True, margin_bottom=10)
            root.append(status)
            navigation = Gtk.Box(spacing=8, halign=Gtk.Align.CENTER, margin_bottom=12)
            previous = Gtk.Button(label='Previous')
            next_page = Gtk.Button(label='Next')
            counter = Gtk.Label()
            navigation.append(previous); navigation.append(counter); navigation.append(next_page)
            root.append(navigation)

            def copy(_button, command):
                display = Gdk.Display.get_default()
                if display:
                    display.get_clipboard().set(command)
                    status.set_text('Copied. Paste into Terminal and review before pressing Enter.')

            def render(*_args):
                while cards.get_first_child():
                    cards.remove(cards.get_first_child())
                selected = scope.get_selected()
                source = COMMANDS if selected == 2 else [item for item in inventory if item[0] == ('Bash built-in' if selected == 1 else 'Installed executable')]
                results = search(entry.get_text().strip(), source)
                page[0] = min(page[0], max(0, (len(results) - 1) // page_size))
                previous.set_sensitive(page[0] > 0)
                next_page.set_sensitive((page[0] + 1) * page_size < len(results))
                counter.set_text(f'{len(results)} matches · Page {page[0] + 1} of {max(1, (len(results) + page_size - 1) // page_size)}')
                if not results:
                    cards.append(Gtk.Label(label='No matching commands. Try “memory” or “apps”.'))
                for category, title, command, detail in results[page[0] * page_size:(page[0] + 1) * page_size]:
                    card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8, margin_top=4)
                    card.add_css_class('card')
                    content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8, margin_start=16, margin_end=16, margin_top=14, margin_bottom=14)
                    card.append(content)
                    heading = Gtk.Label(label=f'{category} · {title}', xalign=0, wrap=True)
                    heading.add_css_class('heading')
                    content.append(heading)
                    code = Gtk.Label(label=command, xalign=0, selectable=True, wrap=True)
                    code.add_css_class('monospace')
                    content.append(code)
                    content.append(Gtk.Label(label=detail, xalign=0, wrap=True))
                    button = Gtk.Button(label='Copy command', halign=Gtk.Align.START)
                    button.connect('clicked', copy, command)
                    content.append(button)
                    cards.append(card)
            def reset(*_args):
                page[0] = 0
                render()

            def turn(_button, delta):
                page[0] += delta
                render()

            def rescan(*_args):
                refresh.set_sensitive(False)
                status.set_text('Scanning executable names only; no discovered programs are run…')
                def worker():
                    entries, warnings = discover_commands()
                    def finish():
                        inventory[:] = entries
                        refresh.set_sensitive(True)
                        status.set_text('Inventory refreshed. ' + ('; '.join(warnings) if warnings else 'No discovered programs were executed.'))
                        reset()
                        return False
                    GLib.idle_add(finish)
                threading.Thread(target=worker, daemon=True).start()

            entry.connect('search-changed', reset)
            scope.connect('notify::selected', reset)
            refresh.connect('clicked', rescan)
            previous.connect('clicked', turn, -1)
            next_page.connect('clicked', turn, 1)
            render()
            win.present()
            rescan()

    App().run(sys.argv)


if __name__ == '__main__':
    main()
