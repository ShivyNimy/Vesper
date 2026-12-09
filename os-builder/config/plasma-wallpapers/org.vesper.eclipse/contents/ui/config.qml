import QtQuick 2.15
import QtQuick.Layouts 1.15
import QtQuick.Controls 2.15
ColumnLayout {
    property alias cfg_Image: image.text
    property alias cfg_ShowClock: clock.checked
    property alias cfg_ShowStore: store.checked
    property alias cfg_ClockSize: size.value
    property alias cfg_ClockPosition: position.value
    property alias cfg_Use24Hour: format.checked
    property alias cfg_DimAmount: dim.value
    Label { text: "Vesper · Ambient Desktop"; font.pixelSize: 22 }
    Label { text: "Wallpaper URL (file:///path/to/image.jpg)" }
    TextField { id: image; Layout.fillWidth: true; placeholderText: "file:///home/you/Pictures/wallpaper.jpg" }
    CheckBox { id: clock; text: "Show clock and date" }
    CheckBox { id: format; text: "24-hour clock" }
    CheckBox { id: store; text: "Show Vesper Store shortcut" }
    Label { text: "Clock size" }
    SpinBox { id: size; from: 48; to: 140 }
    Label { text: "Clock vertical position" }
    Slider { id: position; from: 0.06; to: 0.55; stepSize: 0.01; Layout.fillWidth: true }
    Label { text: "Wallpaper dimming" }
    Slider { id: dim; from: 0; to: 0.65; stepSize: 0.05; Layout.fillWidth: true }
}
