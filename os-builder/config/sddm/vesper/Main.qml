import QtQuick 2.15
import QtQuick.Layouts 1.15
import QtQuick.Controls 2.15

Rectangle {
    id: root
    width: 1280; height: 800
    color: "#070b14"
    property bool pending: false
    function login() {
        if (!user.text.trim() || pending || session.currentIndex < 0) return;
        error.text = "";
        pending = true;
        sddm.login(user.text.trim(), password.text, session.currentIndex);
    }
    Image {
        anchors.fill: parent
        source: "file:///usr/share/backgrounds/vesper/obsidian-bloom.jpg"
        sourceSize.width: root.width; sourceSize.height: root.height
        fillMode: Image.PreserveAspectCrop
    }
    Rectangle { anchors.fill: parent; color: "#60070b14" }
    Rectangle {
        anchors.centerIn: parent
        width: Math.min(400, parent.width - 32); height: form.implicitHeight + 48
        radius: 24; color: "#ee111827"; border.color: "#35425c"
        ColumnLayout {
            id: form
            anchors { left: parent.left; right: parent.right; top: parent.top; margins: 24 }
            spacing: 14
            Image { source: "file:///usr/share/icons/hicolor/scalable/apps/vesper-logo.svg"; Layout.alignment: Qt.AlignHCenter; Layout.preferredWidth: 72; Layout.preferredHeight: 72 }
            Label { text: "Vesper OS"; color: "#f0f3ff"; font.pixelSize: 28; Layout.alignment: Qt.AlignHCenter }
            Label { text: "Your space. Welcome back."; color: "#a4afc5"; Layout.alignment: Qt.AlignHCenter }
            TextField {
                id: user; objectName: "username"; Layout.fillWidth: true; placeholderText: "Username"
                text: userModel.lastUser; enabled: !root.pending
                Accessible.name: "Username"; KeyNavigation.tab: password
                onAccepted: password.forceActiveFocus()
            }
            TextField {
                id: password; objectName: "password"; Layout.fillWidth: true; placeholderText: "Password"
                echoMode: TextInput.Password; enabled: !root.pending
                Accessible.name: "Password"; KeyNavigation.tab: session
                onAccepted: root.login()
                Component.onCompleted: forceActiveFocus()
            }
            ComboBox {
                id: session; objectName: "session"; Layout.fillWidth: true; model: sessionModel; textRole: "name"
                currentIndex: sessionModel.lastIndex; enabled: !root.pending
                Accessible.name: "Desktop session"
            }
            Button {
                text: root.pending ? "Signing in…" : "Sign in"; Layout.fillWidth: true
                enabled: !root.pending && user.text.trim().length > 0 && session.currentIndex >= 0
                onClicked: root.login()
            }
            Label { id: error; objectName: "error"; color: "#ffacb9"; wrapMode: Text.WordWrap; Layout.fillWidth: true; visible: text.length > 0 }
            RowLayout {
                Layout.alignment: Qt.AlignHCenter
                Button { text: "Restart"; visible: sddm.canReboot; enabled: !root.pending; onClicked: sddm.reboot() }
                Button { text: "Power off"; visible: sddm.canPowerOff; enabled: !root.pending; onClicked: sddm.powerOff() }
            }
        }
    }
    Connections {
        target: sddm
        function onLoginFailed() {
            root.pending = false;
            password.text = "";
            error.text = "Sign-in failed. Check your username, password and keyboard layout.";
            password.forceActiveFocus();
        }
    }
}
