import QtQuick 2.15
Rectangle {
    id: root
    property int stage: 0
    color: "#070b14"
    Image {
        anchors.fill: parent
        source: "file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg"
        sourceSize.width: root.width; sourceSize.height: root.height
        fillMode: Image.PreserveAspectCrop
    }
    Column {
        anchors.centerIn: parent; spacing: 20
        Image { anchors.horizontalCenter: parent.horizontalCenter; source: "file:///usr/share/icons/hicolor/scalable/apps/vesper-logo.svg"; width: 96; height: 96 }
        Text { anchors.horizontalCenter: parent.horizontalCenter; text: "Vesper OS"; color: "#edf1ff"; font.pixelSize: 28 }
        Rectangle {
            width: 180; height: 3; radius: 2; color: "#303c55"
            Rectangle { width: parent.width * Math.min(1, root.stage / 6); height: 3; radius: 2; color: "#8b9fff" }
        }
    }
}
