/* GNOME 43: these are settings shortcuts, not fake radio switches. */
const {GObject} = imports.gi;
const Main = imports.ui.main;
const QuickSettings = imports.ui.quickSettings;
const Util = imports.misc.util;

const Indicator = GObject.registerClass(class Indicator extends QuickSettings.SystemIndicator {
    _init() {
        super._init();
        for (const [label, icon, panel] of [
            ['Wi-Fi Settings', 'network-wireless-symbolic', 'wifi'],
            ['Bluetooth Settings', 'bluetooth-symbolic', 'bluetooth'],
        ]) {
            const item = new QuickSettings.QuickToggle({
                label, icon_name: icon, toggle_mode: false,
            });
            item.connect('clicked', () => {
                Main.panel.statusArea.quickSettings.menu.close();
                Util.spawn(['gnome-control-center', panel]);
            });
            this.quickSettingsItems.push(item);
        }
    }
});
let indicator;
function init() {}
function enable() {
    indicator = new Indicator();
    for (const item of indicator.quickSettingsItems)
        Main.panel.statusArea.quickSettings.menu.addItem(item);
}
function disable() {
    for (const item of indicator.quickSettingsItems) item.destroy();
    indicator.destroy();
    indicator = null;
}
