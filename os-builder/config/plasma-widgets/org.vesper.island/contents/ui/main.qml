import QtQuick 2.15
import QtQuick.Layouts 1.15
import QtQuick.Controls 2.15 as Controls
import org.kde.plasma.core 2.0 as PlasmaCore
import org.kde.plasma.components 3.0 as PC
import org.kde.plasma.plasmoid 2.0

Item {
    Plasmoid.preferredRepresentation: Plasmoid.fullRepresentation
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    Plasmoid.fullRepresentation: Item {
    id: root
    Layout.fillWidth: true
    Layout.minimumWidth: 500
    Layout.preferredWidth: 1200
    Layout.minimumHeight: 44
    property date now: new Date()
    Timer { interval: 10000; running: root.visible; repeat: true; onTriggered: root.now = new Date() }
    PlasmaCore.DataSource {
        id: runner; engine: "executable"
        onNewData: { if (data["exit code"] !== 0) console.warn("Vesper action: " + data.stderr); disconnectSource(sourceName) }
    }
    function run(command) { runner.connectSource(command) }
    component Pill: Rectangle {
        radius: height / 2; height: 36; anchors.verticalCenter: parent.verticalCenter
        color: "#e6101420"; border.color: "#50465068"; border.width: 1
        Rectangle { anchors { left: parent.left; right: parent.right; top: parent.top; margins: 13 } height: 1; color: "#405e6a85" }
    }
    Pill {
        width: 104; anchors.left: parent.left; anchors.leftMargin: 8
        Row { anchors.centerIn: parent; spacing: 10
            PlasmaCore.IconItem { source: "vesper-logo"; width: 20; height: 20; anchors.verticalCenter: parent.verticalCenter }
            Text { text: "Vesper"; color: "#eef0fa"; font.family: "Inter"; font.pixelSize: 12; font.weight: Font.DemiBold }
        }
        MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: root.run("qdbus org.kde.krunner /App display") }
        Accessible.name: "Vesper application search"
    }
    Pill {
        width: 205; anchors.horizontalCenter: parent.horizontalCenter
        Text { anchors.centerIn: parent; text: Qt.formatTime(root.now,"HH:mm") + "  ·  " + Qt.formatDate(root.now,"ddd, MMM d") + "   ⌕"; color: "#dde1ed"; font.pixelSize: 12; font.family: "Inter" }
        MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: root.run("qdbus org.kde.krunner /App display") }
        Accessible.name: "Clock and application search"
    }
    Pill {
        width: 192; anchors.right: parent.right; anchors.rightMargin: 8
        Row { anchors.centerIn: parent; spacing: 2
            Repeater {
                model: [
                    {icon:"folder-downloads-symbolic", name:"Downloads", command:"dolphin --select \"$HOME/Downloads\""},
                    {icon:"system-lock-screen", name:"Lock screen", command:"qdbus org.freedesktop.ScreenSaver /ScreenSaver Lock"},
                    {icon:"weather-clear-night", name:"Appearance settings", command:"systemsettings5 kcm_colors"},
                    {icon:"network-wireless", name:"Network settings", command:"systemsettings5 kcm_networkmanagement"},
                    {icon:"configure", name:"System settings", command:"systemsettings5"}
                ]
                delegate: PC.ToolButton {
                    width: 32; height: 30
                    icon.name: modelData.icon
                    Accessible.name: modelData.name
                    Controls.ToolTip.text: modelData.name
                    Controls.ToolTip.visible: hovered
                    onClicked: root.run(modelData.command)
                }
            }
        }
    }
}
}
