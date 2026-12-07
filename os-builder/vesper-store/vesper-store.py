#!/usr/bin/env python3
"""
Vesper Store 2.0 — Native Linux Unified Software Center (GTK4 / Libadwaita)
Combines:
  • Verified curated catalog (catalog.json)
  • Live upstream search: Flathub API v2 (~2,800+ Linux apps), Debian APT (~64,000+ pkgs),
    F-Droid API (~4,000+ Android FOSS APKs), and Windows WinGet API (winget.run)
  • One-click gateway to the FULL Google Play Store (~1.58M–3.95M apps) via Waydroid + Aurora Store
  • One-click gateway to Windows / Microsoft Store via Bottles (Wine/DXVK) + local .exe/.msi/.apk installer
"""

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
                return json.load(fh)
    return []


def live_search_upstream(query: str):
    """Query real upstream registries concurrently (best-effort, skips offline sources)."""
    results = []
    lock = threading.Lock()

    def add(items):
        with lock:
            results.extend(items)

    def fetch_flathub():
        try:
            req = urllib.request.Request(
                "https://flathub.org/api/v2/search",
                data=json.dumps({"query": query, "hits_per_page": 12}).encode("utf-8"),
                headers={"Content-Type": "application/json", "User-Agent": "VesperStore/2.0"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=7) as r:
                data = json.load(r)
            out = []
            for h in data.get("hits", []):
                aid = h.get("app_id", "")
                if not aid:
                    continue
                out.append({
                    "slug": aid,
                    "id": aid,
                    "name": h.get("name", aid),
                    "developer": h.get("developer_name", "Flathub"),
                    "layer": "linux",
                    "source_label": "Flathub Live",
                    "backend": "flatpak",
                    "install_ref": aid,
                    "category": "Live",
                    "size": "Flatpak",
                    "rating": 4.8,
                    "tagline": h.get("summary", "Linux Flatpak application"),
                })
            add(out)
        except Exception:
            pass

    def fetch_fdroid():
        try:
            q = urllib.parse.quote(query)
            req = urllib.request.Request(
                f"https://search.f-droid.org/api/search_apps?q={q}",
                headers={"User-Agent": "VesperStore/2.0"},
            )
            with urllib.request.urlopen(req, timeout=7) as r:
                data = json.load(r)
            out = []
            for a in data.get("apps", [])[:12]:
                pkg = a.get("url", "").rstrip("/").split("/")[-1]
                if not pkg:
                    continue
                out.append({
                    "slug": pkg,
                    "id": pkg,
                    "name": a.get("name", pkg),
                    "developer": "F-Droid FOSS",
                    "layer": "android",
                    "source_label": "F-Droid Live",
                    "backend": "fdroid",
                    "install_ref": pkg,
                    "category": "Live",
                    "size": "APK",
                    "rating": 4.7,
                    "tagline": a.get("summary", "Open-source Android app"),
                })
            add(out)
        except Exception:
            pass

    def fetch_winget():
        try:
            q = urllib.parse.quote(query)
            req = urllib.request.Request(
                f"https://api.winget.run/v2/packages?query={q}&take=12",
                headers={"User-Agent": "VesperStore/2.0"},
            )
            with urllib.request.urlopen(req, timeout=7) as r:
                data = json.load(r)
            out = []
            for p in data.get("Packages", []):
                pid = p.get("Id", "")
                latest = p.get("Latest", {})
                if not pid:
                    continue
                out.append({
                    "slug": pid,
                    "id": pid,
                    "name": latest.get("Name", pid),
                    "developer": latest.get("Publisher", "WinGet"),
                    "layer": "windows",
                    "source_label": "WinGet Live",
                    "backend": "winget",
                    "install_ref": pid,
                    "category": "Live",
                    "size": "Win32",
                    "rating": 4.6,
                    "tagline": (latest.get("Description") or "Windows desktop package")[:110],
                })
            add(out)
        except Exception:
            pass

    def fetch_apt():
        if not shutil.which("apt-cache"):
            return
        try:
            proc = subprocess.run(
                ["apt-cache", "search", query],
                capture_output=True, text=True, timeout=5, check=False,
            )
            out = []
            for line in proc.stdout.splitlines()[:10]:
                if " - " in line:
                    pkg, desc = line.split(" - ", 1)
                    out.append({
                        "slug": pkg.strip(),
                        "id": pkg.strip(),
                        "name": pkg.strip(),
                        "developer": "Debian APT",
                        "layer": "linux",
                        "source_label": "APT Repo",
                        "backend": "apt",
                        "install_ref": pkg.strip(),
                        "category": "Live",
                        "size": "DEB",
                        "rating": 4.7,
                        "tagline": desc.strip()[:110],
                    })
            add(out)
        except Exception:
            pass

    threads = [
        threading.Thread(target=fn, daemon=True)
        for fn in (fetch_flathub, fetch_fdroid, fetch_winget, fetch_apt)
    ]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=8)
    return results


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
                Adw.WindowTitle(title="Vesper Store", subtitle="Flathub • APT • WinGet/Wine • Play Store/Waydroid")
            )

            live_btn = Gtk.Button(label="Search Live Stores")
            live_btn.connect("clicked", self.on_live_search_clicked)
            header.pack_end(live_btn)

            self.search_entry = Gtk.SearchEntry(placeholder_text="Search verified or millions of live apps...")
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
                ("all", f"Verified ({len(self.catalog)})"),
                ("linux", "Linux Native"),
                ("windows", "Windows / MS Store"),
                ("android", "Android / Play Store"),
                ("live", "Live Upstream Results"),
            ]:
                row = Gtk.ListBoxRow()
                row._layer_key = key
                lbl = Gtk.Label(label=label, xalign=0, margin_start=12, margin_end=12, margin_top=10, margin_bottom=10)
                row.set_child(lbl)
                sidebar.append(row)
            sidebar.connect("row-selected", self.on_layer_selected)
            sidebar.select_row(sidebar.get_row_at_index(0))
            sidebar_box.append(sidebar)

            # Direct full-store gateway buttons
            gateways = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6, margin_start=12, margin_end=12, margin_bottom=12)
            play_btn = Gtk.Button(label="Open Full Play Store (Aurora)")
            play_btn.connect("clicked", self.on_open_aurora)
            win_btn = Gtk.Button(label="Open Bottles (EXE / MSI)")
            win_btn.connect("clicked", self.on_open_bottles)
            gateways.append(play_btn)
            gateways.append(win_btn)
            sidebar_box.append(gateways)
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
                label=f"Ready — {len(self.catalog)} verified apps + live Flathub/APT/F-Droid/WinGet & Aurora Play Store bridge",
                xalign=0, margin_start=14, margin_end=14, margin_top=6, margin_bottom=6,
            )
            self.status_bar.add_css_class("dim-label")
            root.append(self.status_bar)
            self.sidebar = sidebar
            self.render_apps()

        def on_open_aurora(self, _btn):
            if shutil.which("waydroid"):
                subprocess.Popen(["waydroid", "app", "launch", "com.aurora.store"])
                self.status_bar.set_text("Launched Aurora Store inside Waydroid (full live Google Play catalog).")
            else:
                self.status_bar.set_text("Run 'sudo vesper-pkg setup-stores android && sudo vesper-pkg setup-stores aurora' first.")

        def on_open_bottles(self, _btn):
            if shutil.which("flatpak"):
                subprocess.Popen(["flatpak", "run", "com.usebottles.bottles"])
                self.status_bar.set_text("Launched Bottles for Windows .exe / .msi / DXVK apps.")
            else:
                self.status_bar.set_text("Run 'sudo vesper-pkg setup-stores windows' first.")

        def on_layer_selected(self, _listbox, row):
            if row is not None:
                self.active_layer = row._layer_key
                self.render_apps()

        def on_search_changed(self, entry):
            self.query = entry.get_text().strip().lower()
            if self.active_layer != "live":
                self.render_apps()

        def on_live_search_clicked(self, _btn):
            q = self.search_entry.get_text().strip()
            if not q:
                self.status_bar.set_text("Type an app name first to search Flathub, APT, F-Droid & WinGet live.")
                return
            self.status_bar.set_text(f"Searching Flathub, APT, F-Droid & WinGet live for '{q}'...")

            def worker():
                hits = live_search_upstream(q)

                def done():
                    self.live_results = hits
                    self.active_layer = "live"
                    self.sidebar.select_row(self.sidebar.get_row_at_index(4))
                    self.render_apps()
                    self.status_bar.set_text(f"Found {len(hits)} live upstream packages for '{q}'.")
                    return False

                GLib.idle_add(done)

            threading.Thread(target=worker, daemon=True).start()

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
                inner.append(btn)
                card.append(inner)
                self.grid.append(card)

        def on_install_clicked(self, _btn, item, btn_widget):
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
    print(f"Vesper Store 2.0 (CLI — {len(catalog)} verified apps + live upstream search)")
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
    print("\nFor live millions-of-apps access: vesper-pkg search <q> --source=all  |  vesper-pkg play <q>")


if __name__ == "__main__":
    cli_args = [a for a in sys.argv[1:] if a != "--cli"]
    if os.environ.get("VESPER_STORE_CLI") == "1" or "--cli" in sys.argv:
        launch_cli_fallback(cli_args)
        sys.exit(0)
    try:
        launch_gtk_app()
    except ImportError:
        launch_cli_fallback(cli_args)
