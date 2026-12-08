import QtQuick 2.15
import QtQuick.Layouts 1.15
import QtQuick.Controls 2.15 as Controls
import org.kde.plasma.core 2.0 as PlasmaCore
import org.kde.plasma.plasmoid 2.0
import org.kde.taskmanager 0.1 as TaskManager

Item {
    Plasmoid.preferredRepresentation: Plasmoid.fullRepresentation
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    Plasmoid.fullRepresentation: Item {
    id: root
    Layout.fillWidth: true
    Layout.minimumWidth: 360
    Layout.preferredWidth: 720
    Layout.minimumHeight: 92
    // Respect Plasma's animation-speed/reduced-animation preference.
    property bool motion: PlasmaCore.Units.longDuration > 0 && !plasmoid.configuration.ReducedMotion
    readonly property int duration: motion ? plasmoid.configuration.AnimationDuration : 0
    property real pointerX: -1000
    property bool hovering: false
    readonly property real slot: Math.min(62, (width - 36) / Math.max(1, tasks.count + 1))
    readonly property real iconSize: Math.min(48, slot - 10)
    TaskManager.TasksModel {
        id: tasks
        groupMode: TaskManager.TasksModel.GroupDisabled
        sortMode: TaskManager.TasksModel.SortManual
        separateLaunchers: false
        launchInPlace: true
        launcherList: [
            "applications:vesper-store.desktop",
            "applications:org.kde.dolphin.desktop",
            "applications:org.kde.konsole.desktop",
            "applications:org.kde.kate.desktop",
            "applications:org.kde.kcalc.desktop",
            "applications:org.kde.plasma-systemmonitor.desktop",
            "applications:systemsettings.desktop",
            "applications:chromium.desktop",
            "applications:vesper-install-file.desktop"
        ]
    }
    PlasmaCore.DataSource { id: runner; engine: "executable"; onNewData: disconnectSource(sourceName) }
    Rectangle {
        id: glass
        anchors.horizontalCenter: parent.horizontalCenter; anchors.bottom: parent.bottom; anchors.bottomMargin: 3
        width: Math.min(root.width - 4, row.width + 26); height: 70; radius: plasmoid.configuration.CornerRadius
        opacity: plasmoid.configuration.GlassOpacity
        gradient: Gradient { GradientStop { position: 0; color: "#ee202635" } GradientStop { position: 1; color: "#ee0d111e" } }
        border.width: 1; border.color: "#667c849d"
        Rectangle { anchors { left: parent.left; right: parent.right; top: parent.top; margins: 20 } height: 1; color: "#607f879e" }
    }
    Row {
        id: row
        anchors.horizontalCenter: parent.horizontalCenter; anchors.bottom: parent.bottom; anchors.bottomMargin: 13
        spacing: 0
        Item {
            width: root.slot; height: 52
            Rectangle {
                anchors.centerIn: parent; width: root.iconSize; height: width; radius: 13
                gradient: Gradient { GradientStop { position: 0; color: "#35415e" } GradientStop { position: 1; color: "#162036" } }
                Grid { anchors.centerIn: parent; columns: 3; spacing: 4
                    Repeater { model: ["#818cf8","#38bdf8","#fb7185","#34d399","#fbbf24","#a78bfa","#60a5fa","#e2e8f0","#fb923c"]
                        Rectangle { width: 6; height: 6; radius: 2; color: modelData }
                    }
                }
                scale: launchMouse.containsMouse && root.motion ? 1.14 : 1
                Behavior on scale { NumberAnimation { duration: root.duration; easing.type: Easing.OutCubic } }
                MouseArea { id: launchMouse; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: runner.connectSource("qdbus org.kde.krunner /App display") }
                Accessible.name: "Search installed applications"; Accessible.role: Accessible.Button
                Accessible.onPressAction: runner.connectSource("qdbus org.kde.krunner /App display")
            }
        }
        Repeater {
            model: tasks
            delegate: Item {
                id: tile
                width: root.slot; height: 52
                property var taskIndex: tasks.makeModelIndex(index)
                property string launcher: String(model.LauncherUrlWithoutIcon || "")
                property string label: model.display || model.AppName || "Application"
                property bool active: model.IsActive === true
                property bool running: model.IsWindow === true
                property real distance: Math.abs(root.pointerX - (tile.x + row.x + width/2))
                property real zoom: root.motion && root.hovering ? 1 + plasmoid.configuration.Magnification * Math.exp(-distance * distance / 4500) : 1
                property color tint: launcher.indexOf("vesper-store") >= 0 ? "#517fff" : launcher.indexOf("dolphin") >= 0 ? "#299ec5" : launcher.indexOf("kate") >= 0 ? "#e6af45" : launcher.indexOf("chromium") >= 0 ? "#3b72bf" : launcher.indexOf("install-file") >= 0 ? "#d98829" : "#333f5b"
                function activate() {
                    if (model.IsLauncher === true) tasks.requestNewInstance(taskIndex);
                    else if (tile.active) tasks.requestToggleMinimized(taskIndex);
                    else tasks.requestActivate(taskIndex);
                }
                Rectangle {
                    id: icon
                    anchors.horizontalCenter: parent.horizontalCenter
                    y: 2 - (tile.zoom - 1) * 28
                    width: root.iconSize; height: width; radius: Math.round(width * 0.27)
                    scale: tile.zoom * (mouse.pressed ? 0.92 : 1)
                    gradient: Gradient { GradientStop { position: 0; color: Qt.lighter(tile.tint, 1.4) } GradientStop { position: 1; color: tile.tint } }
                    border.color: "#306e80a0"
                    Behavior on scale { NumberAnimation { duration: root.duration; easing.type: Easing.OutCubic } }
                    Behavior on y { NumberAnimation { duration: root.duration; easing.type: Easing.OutCubic } }
                    PlasmaCore.IconItem { anchors.centerIn: parent; width: parent.width * 0.7; height: width; source: model.decoration; visible: tile.launcher.indexOf("vesper-store") < 0; active: mouse.containsMouse }
                    Text { anchors.centerIn: parent; text: "V"; visible: tile.launcher.indexOf("vesper-store") >= 0; color: "#eef4ff"; font.family: "Inter"; font.pixelSize: parent.width * 0.72; font.weight: Font.Bold }
                }
                Rectangle { anchors.horizontalCenter: parent.horizontalCenter; anchors.bottom: parent.bottom; anchors.bottomMargin: -7; width: tile.active ? 15 : 5; height: 3; radius: 2; color: tile.active ? plasmoid.configuration.AccentColor : "#acb4c8"; visible: tile.running
                    Behavior on width { NumberAnimation { duration: root.duration; easing.type: Easing.OutCubic } }
                    Behavior on color { ColorAnimation { duration: root.duration } }
                }
                MouseArea {
                    id: mouse; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                    onEntered: { root.hovering = true; root.pointerX = tile.x + row.x + mouseX }
                    onPositionChanged: { root.hovering = true; root.pointerX = tile.x + row.x + mouseX }
                    onExited: root.hovering = false
                    onClicked: tile.activate()
                }
                Controls.ToolTip.visible: mouse.containsMouse
                Controls.ToolTip.text: tile.label
                Controls.ToolTip.delay: 350
                Accessible.name: tile.label; Accessible.role: Accessible.Button
                Accessible.onPressAction: tile.activate()
            }
        }
    }
}
}
