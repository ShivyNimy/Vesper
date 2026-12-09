#!/usr/bin/env python3
"""Vesper Store — curated native Linux downloads, available through a browser."""

import json
import os
import shutil
import subprocess
import sys
import threading
import urllib.parse
import urllib.request
from pathlib import Path

APP_ID = "org.vesperos.Store"
CATALOG_CANDIDATES = [
    Path("/usr/share/vesper-store/catalog.json"),
    Path(__file__).resolve().parent / "catalog.json",
]


def load_catalog():
    for path in CATALOG_CANDIDATES:
        if path.exists():
            with path.open("r", encoding="utf-8") as fh:
                return [app for app in json.load(fh)
                        if app.get('layer') == 'linux' and app.get('backend') == 'flatpak' and app.get('download_url')]
    return []


def live_search_upstream(query: str):
    """Search only the curated catalog; never reintroduce unsupported platforms."""
    return [a for a in load_catalog() if query.lower() in
            f"{a['name']} {a['id']} {a['tagline']}".lower()]


def run_install_command(app_entry, on_done):
    backend = app_entry["backend"]
    ref = app_entry["install_ref"]

    if backend in ("flatpak", "proton") and shutil.which("flatpak"):
        cmd = ["flatpak", "install", "-y", "--noninteractive", "flathub", ref]
    elif backend == "apt" and shutil.which("pkexec"):
        cmd = ["pkexec", "apt-get", "install", "-y", ref]
    elif backend == "fdroid" and shutil.which("vesper-pkg"):
        cmd = ["vesper-pkg", "install", f"fdroid:{ref}"]
    elif backend == "waydroid" and shutil.which("waydroid"):
        cmd = ["waydroid", "app", "intent", "android.intent.action.VIEW", f"market://details?id={ref}"]
    elif backend in ("bottles", "wine", "winget") and shutil.which("flatpak"):
        cmd = ["flatpak", "run", "com.usebottles.bottles"]
    else:
        on_done(False, f"Backend '{backend}' missing. Run: sudo vesper-pkg setup-stores")
        return

    def worker():
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
            if proc.returncode == 0:
                on_done(True, f"Completed {backend} action for {app_entry['name']}.")
            else:
                msg = (proc.stderr or proc.stdout or f"Exit code {proc.returncode}").strip()
                on_done(False, msg[:240])
        except OSError as exc:
            on_done(False, str(exc))

    threading.Thread(target=worker, daemon=True).start()


def launch_gtk_app():
    import gi

    gi.require_version("Gtk", "4.0")
    gi.require_version("Adw", "1")
    from gi.repository import Adw, GLib, Gtk

    class VesperStoreWindow(Adw.ApplicationWindow):
        def __init__(self, app):
            super().__init__(application=app, title="Vesper Store", default_width=1100, default_height=720)
            self.catalog = load_catalog()
            self.live_results = []
            self.active_layer = "all"
            self.query = ""

            root = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
            self.set_content(root)

            header = Adw.HeaderBar()
            header.set_title_widget(
                Adw.WindowTitle(title="Vesper Store", subtitle="Curated Linux downloads • Flathub")
            )

            live_btn = Gtk.Button(label="Search Linux Apps")
            live_btn.connect("clicked", self.on_live_search_clicked)
            header.pack_end(live_btn)
            native_btn = Gtk.Button(label="All Linux Apps")
            native_btn.connect("clicked", self.on_native_store)
            header.pack_start(native_btn)

            self.search_entry = Gtk.SearchEntry(placeholder_text="Search curated Linux apps...")
            self.search_entry.connect("search-changed", self.on_search_changed)
            self.search_entry.connect("activate", lambda _e: self.on_live_search_clicked(None))
            header.pack_end(self.search_entry)
            root.append(header)

            split = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL)
            split.set_vexpand(True)
            root.append(split)

            sidebar_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
            sidebar_box.set_size_request(230, -1)

            sidebar = Gtk.ListBox()
            sidebar.add_css_class("navigation-sidebar")
            for key, label in [
                ("all", f"Linux apps ({len(self.catalog)})"),
                ("linux", "Linux Native"),
            ]:
                row = Gtk.ListBoxRow()
                row._layer_key = key
                lbl = Gtk.Label(label=label, xalign=0, margin_start=12, margin_end=12, margin_top=10, margin_bottom=10)
                row.set_child(lbl)
                sidebar.append(row)
            sidebar.connect("row-selected", self.on_layer_selected)
            sidebar_box.append(sidebar)

            split.append(sidebar_box)

            scroll = Gtk.ScrolledWindow(hexpand=True, vexpand=True)
            self.grid = Gtk.FlowBox(
                valign=Gtk.Align.START,
                max_children_per_line=3,
                min_children_per_line=1,
                selection_mode=Gtk.SelectionMode.NONE,
                column_spacing=14,
                row_spacing=14,
                margin_start=20,
                margin_end=20,
                margin_top=20,
                margin_bottom=20,
            )
            scroll.set_child(self.grid)
            split.append(scroll)

            self.status_bar = Gtk.Label(
                label=f"{len(self.catalog)} optional Linux apps. Check hardware requirements; not individually tested on Vesper.",
                xalign=0, margin_start=14, margin_end=14, margin_top=6, margin_bottom=6,
            )
            self.status_bar.add_css_class("dim-label")
            root.append(self.status_bar)
            self.sidebar = sidebar
            sidebar.select_row(sidebar.get_row_at_index(0))

        def on_native_store(self, _btn):
            if not shutil.which("gnome-software"):
                self.status_bar.set_text("Native catalog missing. Install gnome-software and gnome-software-plugin-flatpak using Debian APT; do not add Kali repositories.")
                return
            try:
                subprocess.Popen(["gnome-software"])
                self.status_bar.set_text("Opened Debian/Flathub software catalog. Availability is not a compatibility guarantee.")
            except OSError as error:
                self.status_bar.set_text(str(error))

        def on_layer_selected(self, _listbox, row):
            if row is not None:
                self.active_layer = row._layer_key
                self.render_apps()

        def on_search_changed(self, entry):
            self.query = entry.get_text().strip().lower()
            if self.active_layer != "live":
                self.render_apps()

        def on_live_search_clicked(self, _btn):
            self.query = self.search_entry.get_text().strip().lower()
            self.active_layer = "all"
            self.sidebar.select_row(self.sidebar.get_row_at_index(0))
            self.render_apps()
            self.status_bar.set_text(f"Searching {len(self.catalog)} curated Linux apps. Check each download page for requirements.")

        def render_apps(self):
            child = self.grid.get_first_child()
            while child is not None:
                nxt = child.get_next_sibling()
                self.grid.remove(child)
                child = nxt

            items = self.live_results if self.active_layer == "live" else self.catalog
            for item in items:
                if self.active_layer not in ("all", "live") and item["layer"] != self.active_layer:
                    continue
                if self.active_layer != "live" and self.query and self.query not in (
                    f"{item['name']} {item['tagline']} {item['category']} {item['developer']} {item['id']}".lower()
                ):
                    continue
                card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
                card.set_size_request(250, 132)
                card.add_css_class("card")

                inner = Gtk.Box(
                    orientation=Gtk.Orientation.VERTICAL, spacing=6,
                    margin_start=14, margin_end=14, margin_top=12, margin_bottom=12,
                )
                title = Gtk.Label(label=item["name"], xalign=0)
                title.add_css_class("title-4")
                meta = Gtk.Label(label=f"{item['source_label']} • {item['size']}", xalign=0)
                meta.add_css_class("caption")
                meta.add_css_class("dim-label")
                desc = Gtk.Label(label=item["tagline"], xalign=0, wrap=True, max_width_chars=30)
                btn = Gtk.Button(label="Get")
                btn.add_css_class("pill")
                btn.add_css_class("suggested-action")
                btn.set_halign(Gtk.Align.START)
                btn.connect("clicked", self.on_install_clicked, item, btn)

                inner.append(title)
                inner.append(meta)
                inner.append(desc)
                download = Gtk.LinkButton(uri=item['download_url'], label="Linux download page")
                inner.append(download)
                inner.append(btn)
                card.append(inner)
                self.grid.append(card)

        def on_install_clicked(self, _btn, item, btn_widget):
            if btn_widget.get_label() == "Open":
                try:
                    subprocess.Popen(["flatpak", "run", item["install_ref"]])
                    self.status_bar.set_text("Launch requested; if the app closes, run flatpak run " + item["install_ref"] + " in Terminal to capture the error.")
                except OSError as error:
                    self.status_bar.set_text(str(error))
                return
            btn_widget.set_sensitive(False)
            btn_widget.set_label("Working...")
            self.status_bar.set_text(f"Installing {item['name']} via {item['backend']}...")

            def finish(ok, message):
                def update_ui():
                    btn_widget.set_sensitive(True)
                    btn_widget.set_label("Open" if ok else "Retry")
                    self.status_bar.set_text(message)
                    return False

                GLib.idle_add(update_ui)

            run_install_command(item, finish)

    class VesperStoreApp(Adw.Application):
        def __init__(self):
            super().__init__(application_id=APP_ID)

        def do_activate(self):
            win = VesperStoreWindow(self)
            win.present()

    sys.exit(VesperStoreApp().run(sys.argv))


def launch_cli_fallback(args):
    catalog = load_catalog()
    print(f"Vesper Store 2.0 (CLI — {len(catalog)} curated Linux apps)")
    print("=" * 74)
    if len(args) >= 2 and args[0] == "search":
        q = args[1]
        if "--live" in args:
            for item in live_search_upstream(q):
                print(f"[{item['source_label']:<12}] {item['name']:<26} ({item['id']}) — {item['tagline']}")
            return
        ql = q.lower()
        for item in catalog:
            if ql in f"{item['name']} {item['id']} {item['tagline']} {item['category']}".lower():
                print(f"[{item['layer'].upper():7}] {item['name']:<24} ({item['size']:>6}) — {item['tagline']}")
        return

    for item in catalog:
        print(f"[{item['layer'].upper():7}] {item['name']:<24} ({item['size']:>6}) — {item['tagline']}")
    print("\nOpen an app download_url in your browser, or install its Linux Flatpak through Vesper Store.")


if __name__ == "__main__":
    cli_args = [a for a in sys.argv[1:] if a != "--cli"]
    if os.environ.get("VESPER_STORE_CLI") == "1" or "--cli" in sys.argv:
        launch_cli_fallback(cli_args)
        sys.exit(0)
    try:
        launch_gtk_app()
    except ImportError:
        launch_cli_fallback(cli_args)
