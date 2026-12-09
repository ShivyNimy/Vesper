#!/usr/bin/env python3
"""Offline command reference. Copies text only; never executes commands."""
import sys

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


def search(query):
    return [entry for entry in COMMANDS if query.casefold() in ' '.join(entry).casefold()]


def main():
    if '--list' in sys.argv:
        for category, title, command, detail in COMMANDS:
            print(f'{category} / {title}\n  {command}\n  {detail}\n')
        return
    import gi
    gi.require_version('Gtk', '4.0')
    gi.require_version('Adw', '1')
    from gi.repository import Gtk, Adw, Gdk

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
            header.set_title_widget(Adw.WindowTitle(title='Vesper Commands', subtitle='Offline terminal guide'))
            root.append(header)
            root.append(Gtk.Label(label='Find a command → Copy → paste into Terminal → review → press Enter.', wrap=True))
            root.append(Gtk.Label(label='Nothing runs automatically. Read the notes before using commands that change your system.', wrap=True))
            entry = Gtk.SearchEntry(placeholder_text='Search diagnostics, memory, Sober, updates…', margin_start=16, margin_end=16)
            root.append(entry)
            scroll = Gtk.ScrolledWindow(vexpand=True)
            root.append(scroll)
            cards = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12, margin_start=16, margin_end=16, margin_bottom=16)
            scroll.set_child(cards)
            status = Gtk.Label(label='Ready · no internet needed to browse this guide', wrap=True, margin_bottom=10)
            root.append(status)

            def copy(_button, command):
                display = Gdk.Display.get_default()
                if display:
                    display.get_clipboard().set(command)
                    status.set_text('Copied. Paste into Terminal and review before pressing Enter.')

            def render(*_args):
                while cards.get_first_child():
                    cards.remove(cards.get_first_child())
                results = search(entry.get_text().strip())
                if not results:
                    cards.append(Gtk.Label(label='No matching commands. Try “memory” or “apps”.'))
                for category, title, command, detail in results:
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
            entry.connect('search-changed', render)
            render()
            win.present()

    App().run(sys.argv)


if __name__ == '__main__':
    main()
