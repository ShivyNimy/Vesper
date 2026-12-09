import QtQuick 2.15
import QtQuick.Layouts 1.15
import QtQuick.Controls 2.15
ColumnLayout {
    property alias cfg_Magnification: zoom.value
    property alias cfg_AnimationDuration: speed.value
    property alias cfg_ReducedMotion: reduced.checked
    property alias cfg_GlassOpacity: glass.value
    property alias cfg_AccentColor: accent.text
    property alias cfg_CornerRadius: radius.value
    Label { text: "Make the dock yours"; font.pixelSize: 22 }
    Label { text: "Changes are saved when you press Apply." }
    CheckBox { id: reduced; text: "Reduced motion (disable magnification and transitions)" }
    Label { text: "Hover magnification: " + Math.round(zoom.value * 100) + "%" }
    Slider { id: zoom; from: 0; to: 0.35; stepSize: 0.01; enabled: !reduced.checked; Layout.fillWidth: true }
    Label { text: "Transition duration (milliseconds)" }
    SpinBox { id: speed; from: 80; to: 400; stepSize: 20; enabled: !reduced.checked }
    Label { text: "Glass opacity: " + Math.round(glass.value * 100) + "%" }
    Slider { id: glass; from: 0.4; to: 1; stepSize: 0.05; Layout.fillWidth: true }
    Label { text: "Active window accent (#RRGGBB)" }
    TextField { id: accent; validator: RegExpValidator { regExp: /#[0-9a-fA-F]{6}/ }; maximumLength: 7 }
    Label { text: "Corner radius" }
    SpinBox { id: radius; from: 8; to: 35 }
}
