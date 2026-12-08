// Native Vesper components; called inside the logged-in Plasma 5.27 session.
var oldPanels = panels();
var screens = desktops();
if (screens.length === 0) throw new Error('No Plasma desktop is ready');
var available = knownWidgetTypes;
// knownWidgetTypes is supplied by Plasma's scripting engine.
var required = ['org.vesper.island', 'org.vesper.dock', 'org.vesper.clock'];
for (var n = 0; n < required.length; n++) {
    if (available.indexOf(required[n]) < 0) throw new Error('Missing native widget: ' + required[n]);
}
var topBar = new Panel();
topBar.location = 'top';
topBar.height = 48;
topBar.hiding = 'none';
topBar.floating = false;
topBar.addWidget('org.vesper.island');
var dock = new Panel();
dock.location = 'bottom';
dock.height = 94;
dock.floating = false; // Native QML paints its own floating capsule and margins.
dock.alignment = 'center';
dock.hiding = 'dodgewindows';
var geometry = screenGeometry(0);
var dockWidth = Math.min(760, geometry.width - 32);
dock.minimumLength = dockWidth;
dock.maximumLength = dockWidth;
dock.length = dockWidth;
dock.addWidget('org.vesper.dock');
for (var i = 0; i < screens.length; i++) {
    var desktop = screens[i];
    desktop.wallpaperPlugin = 'org.kde.image';
    desktop.currentConfigGroup = ['Wallpaper', 'org.kde.image', 'General'];
    desktop.writeConfig('Image', 'file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg');
    desktop.writeConfig('FillMode', 2);
    // Hide folder-view shortcuts, not files: apps remain in search and Files.
    desktop.currentConfigGroup = ['General'];
    desktop.writeConfig('filterMode', 2);
    desktop.writeConfig('filterPattern', '*');
    desktop.writeConfig('showToolbox', false);
    var widgets = desktop.widgets();
    var clock = null;
    for (var j = 0; j < widgets.length; j++) {
        if (widgets[j].type === 'org.vesper.clock') clock = widgets[j];
    }
    if (!clock) clock = desktop.addWidget('org.vesper.clock');
    var screen = screenGeometry(desktop.screen);
    clock.geometry = new QRectF(Math.max(0, (screen.width - 400) / 2), Math.max(56, screen.height * 0.10), 400, 240);
}
for (var k = 0; k < oldPanels.length; k++) oldPanels[k].remove();
print('VESPER_LAYOUT_APPLIED');
