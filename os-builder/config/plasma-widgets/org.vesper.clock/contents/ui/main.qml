import QtQuick 2.15
import QtQuick.Layouts 1.15
import org.kde.plasma.core 2.0 as PlasmaCore
import org.kde.plasma.plasmoid 2.0

Item {
    Plasmoid.preferredRepresentation: Plasmoid.fullRepresentation
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    Plasmoid.fullRepresentation: Item {
    id: root
    Layout.minimumWidth: 320
    Layout.minimumHeight: 220
    Layout.preferredWidth: 400
    Layout.preferredHeight: 240
    property date now: new Date()
    Timer { interval: 10000; running: root.visible; repeat: true; onTriggered: root.now = new Date() }
    PlasmaCore.DataSource {
        id: runner; engine: "executable"
        onNewData: { if (data["exit code"] !== 0) console.warn("Vesper Store: " + data.stderr); disconnectSource(sourceName) }
    }
    Column {
        anchors.centerIn: parent; spacing: 8
        Text { anchors.horizontalCenter: parent.horizontalCenter; text: Qt.formatTime(root.now,"HH:mm"); font.family: "Inter"; font.weight: Font.Light; font.pixelSize: 94; color: "#f0f1f8" }
        Text { anchors.horizontalCenter: parent.horizontalCenter; text: Qt.formatDate(root.now,"dddd, MMMM d").toUpperCase(); font.family: "Inter"; font.pixelSize: 12; font.weight: Font.DemiBold; font.letterSpacing: 2; color: "#929caf" }
        Item { width: 1; height: 3 }
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter; width: 174; height: 36; radius: 18
            color: mouse.containsMouse ? "#d02c3957" : "#b0162033"; border.color: "#60546783"
            Behavior on color { ColorAnimation { duration: 140 } }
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
}
