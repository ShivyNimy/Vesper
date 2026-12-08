// Runs through org.kde.PlasmaShell.evaluateScript INSIDE the user's session.
// Plasma 5.27 (Debian 12). Existing panel config is backed up by the caller.
var oldPanels = panels();
var screens = desktops();
if (screens.length === 0) throw new Error('No Plasma desktop is ready');

// Create replacements before removing the old panels so a missing widget/API
// cannot leave the user without any launcher.
var topBar = new Panel();
topBar.location = 'top';
topBar.height = 34;
topBar.hiding = 'none';
topBar.floating = true;
var launcher = topBar.addWidget('org.kde.plasma.kickoff');
launcher.currentConfigGroup = ['General'];
launcher.writeConfig('icon', 'start-here-kde');
topBar.addWidget('org.kde.plasma.appmenu');
topBar.addWidget('org.kde.plasma.panelspacer');
topBar.addWidget('org.kde.plasma.systemtray');
var clock = topBar.addWidget('org.kde.plasma.digitalclock');
clock.currentConfigGroup = ['Appearance'];
clock.writeConfig('showDate', true);
clock.writeConfig('dateFormat', 'custom');
clock.writeConfig('customDateFormat', 'ddd, d MMM');
clock.writeConfig('use24hFormat', 2);

var dock = new Panel();
dock.location = 'bottom';
dock.height = 66;
dock.floating = true;
dock.alignment = 'center';
dock.hiding = 'dodgewindows';
// Plasma 5 uses min/max lengths, not Plasma 6's lengthMode="fit".
var geometry = screenGeometry(0);
var dockWidth = Math.min(560, geometry.width - 40);
dock.minimumLength = dockWidth;
dock.maximumLength = dockWidth;
dock.length = dockWidth;
var tasks = dock.addWidget('org.kde.plasma.icontasks');
tasks.currentConfigGroup = ['General'];
tasks.writeConfig('launchers', [
    'applications:org.kde.dolphin.desktop',
    'applications:chromium.desktop',
    'applications:vesper-store.desktop',
    'applications:org.kde.konsole.desktop',
    'applications:org.kde.kate.desktop',
    'applications:systemsettings.desktop'
]);
tasks.writeConfig('showOnlyCurrentDesktop', true);
dock.addWidget('org.kde.plasma.trash');

for (var i = 0; i < screens.length; i++) {
    screens[i].wallpaperPlugin = 'org.kde.image';
    screens[i].currentConfigGroup = ['Wallpaper', 'org.kde.image', 'General'];
    screens[i].writeConfig('Image', 'file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg');
    screens[i].writeConfig('FillMode', 2);
}
for (var j = 0; j < oldPanels.length; j++) oldPanels[j].remove();
print('VESPER_LAYOUT_APPLIED');
