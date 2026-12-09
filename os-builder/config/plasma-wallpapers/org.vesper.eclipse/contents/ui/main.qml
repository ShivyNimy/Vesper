import QtQuick 2.15
import org.kde.plasma.core 2.0 as PlasmaCore
Item {
    id: root
    Image { anchors.fill: parent; source: wallpaper.configuration.Image; fillMode: Image.PreserveAspectCrop; asynchronous: true; sourceSize.width: Math.max(1, root.width); sourceSize.height: Math.max(1, root.height) }
    Rectangle { anchors.fill: parent; color: "black"; opacity: wallpaper.configuration.DimAmount }
    property date now: new Date()
    Timer { interval: 10000; running: root.visible; repeat: true; onTriggered: root.now = new Date() }
    PlasmaCore.DataSource {
        id: runner; engine: "executable"
        onNewData: { if (data["exit code"] !== 0) console.warn("Vesper Store: " + data.stderr); disconnectSource(sourceName) }
    }
    Column {
        anchors.horizontalCenter: parent.horizontalCenter; y: Math.max(48, parent.height * wallpaper.configuration.ClockPosition); spacing: 8
        Text { anchors.horizontalCenter: parent.horizontalCenter; visible: wallpaper.configuration.ShowClock; text: Qt.formatTime(root.now, wallpaper.configuration.Use24Hour ? "HH:mm" : "h:mm AP"); font.family: "Inter"; font.weight: Font.Light; font.pixelSize: wallpaper.configuration.ClockSize; color: "#f0f1f8" }
        Text { anchors.horizontalCenter: parent.horizontalCenter; visible: wallpaper.configuration.ShowClock; text: Qt.formatDate(root.now,"dddd, MMMM d").toUpperCase(); font.family: "Inter"; font.pixelSize: 12; font.weight: Font.DemiBold; font.letterSpacing: 2; color: "#929caf" }
        Item { width: 1; height: 3 }
        Rectangle {
            visible: wallpaper.configuration.ShowStore
            anchors.horizontalCenter: parent.horizontalCenter; width: 174; height: 36; radius: 18
            color: mouse.containsMouse ? "#d02c3957" : "#b0162033"; border.color: "#60546783"
            Behavior on color { ColorAnimation { duration: PlasmaCore.Units.longDuration > 0 ? 140 : 0 } }
            Row { anchors.centerIn: parent; spacing: 8
                PlasmaCore.IconItem { source: "applications-internet"; width: 16; height: 16; colorGroup: PlasmaCore.Theme.ComplementaryColorGroup }
                Text { text: "Open Vesper Store"; color: "#e5e9f3"; font.family: "Inter"; font.pixelSize: 12; font.weight: Font.DemiBold }
            }
            MouseArea { id: mouse; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: runner.connectSource("vesper-store") }
            Accessible.name: "Open Vesper Store"; Accessible.role: Accessible.Button
            Accessible.onPressAction: runner.connectSource("vesper-store")
        }
    }
}
