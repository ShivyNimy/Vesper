"""Regression checks for native Store without requiring a graphical session."""
import ast
from pathlib import Path
from unittest.mock import Mock, patch

source = Path('os-builder/vesper-store/vesper-store.py').read_text()
tree = ast.parse(source)
window = next(n for n in ast.walk(tree) if isinstance(n, ast.ClassDef) and n.name == 'VesperStoreWindow')
methods = {n.name: n for n in window.body if isinstance(n, ast.FunctionDef)}
init = ast.get_source_segment(source, methods['__init__'])
assert init.index('self.grid =') < init.index('sidebar.select_row(')
assert init.index('self.status_bar =') < init.index('sidebar.select_row(')
# Exercise the actual Open handler, not a duplicate implementation.
module = ast.Module(body=[methods['on_install_clicked']], type_ignores=[])
import subprocess
namespace = {'subprocess': subprocess}
exec(compile(ast.fix_missing_locations(module), '<store-handler>', 'exec'), namespace)
window_mock = Mock()
button = Mock()
button.get_label.return_value = 'Open'
with patch.object(subprocess, 'Popen') as launch:
    namespace['on_install_clicked'](window_mock, None, {'install_ref': 'org.example.App'}, button)
    launch.assert_called_once_with(['flatpak', 'run', 'org.example.App'])
    button.set_sensitive.assert_not_called()
print('Store startup selection ordering and Open action regression checks passed.')
