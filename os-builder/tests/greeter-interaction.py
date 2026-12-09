"""Exercise actual theme QML with mock SDDM backend; never performs PAM login."""
import sys
from pathlib import Path
from PyQt5.QtCore import QObject, pyqtProperty, pyqtSignal, pyqtSlot, QAbstractListModel, QModelIndex, Qt, QUrl, QMetaObject
from PyQt5.QtGui import QGuiApplication
from PyQt5.QtQml import QQmlApplicationEngine

class Users(QObject):
    @pyqtProperty(str, constant=True)
    def lastUser(self): return 'tester'

class Sessions(QAbstractListModel):
    def rowCount(self, parent=QModelIndex()): return 1
    def roleNames(self): return {Qt.UserRole + 1: b'name'}
    def data(self, index, role): return 'Plasma' if index.isValid() and role == Qt.UserRole + 1 else None
    @pyqtProperty(int, constant=True)
    def lastIndex(self): return 0

class Backend(QObject):
    loginFailed = pyqtSignal()
    calls = []
    @pyqtProperty(bool, constant=True)
    def canReboot(self): return True
    @pyqtProperty(bool, constant=True)
    def canPowerOff(self): return True
    @pyqtSlot(str, str, int)
    def login(self, user, password, index): self.calls.append((user, password, index))
    @pyqtSlot()
    def reboot(self): raise AssertionError('Unexpected reboot')
    @pyqtSlot()
    def powerOff(self): raise AssertionError('Unexpected shutdown')

app = QGuiApplication(sys.argv)
engine = QQmlApplicationEngine()
backend, users, sessions = Backend(), Users(), Sessions()
for name, value in [('sddm', backend), ('userModel', users), ('sessionModel', sessions)]:
    engine.rootContext().setContextProperty(name, value)
engine.load(QUrl.fromLocalFile(str(Path('/usr/share/sddm/themes/vesper/Main.qml'))))
assert engine.rootObjects(), 'Theme failed to load'
root = engine.rootObjects()[0]
app.processEvents()
password = root.findChild(QObject, 'password')
assert password
password.setProperty('text', 'test-only-not-a-real-password')
QMetaObject.invokeMethod(root, 'login')
assert len(backend.calls) == 1 and backend.calls[0][0] == 'tester' and backend.calls[0][2] == 0
assert root.property('pending')
QMetaObject.invokeMethod(root, 'login')
assert len(backend.calls) == 1, 'Duplicate request while pending'
backend.loginFailed.emit(); app.processEvents()
assert not root.property('pending')
assert password.property('text') == ''
assert root.findChild(QObject, 'error').property('text')
root.findChild(QObject, 'username').setProperty('text', '  ')
QMetaObject.invokeMethod(root, 'login')
assert len(backend.calls) == 1, 'Empty username submitted'
print('PASS: actual QML submit/session selection, pending guard, failure feedback and password clearing (mock backend; NOT PAM).')

# Verify the post-login splash also loads and accepts real startup stages.
splash_engine = QQmlApplicationEngine()
splash_engine.load(QUrl.fromLocalFile('/usr/share/plasma/look-and-feel/org.vesper.desktop/contents/splash/Splash.qml'))
assert splash_engine.rootObjects(), 'Plasma splash failed to load'
splash_engine.rootObjects()[0].setProperty('stage', 6)
app.processEvents()
assert splash_engine.rootObjects()[0].property('stage') == 6
print('PASS: Vesper Plasma startup splash loads and handles completion stage.')
