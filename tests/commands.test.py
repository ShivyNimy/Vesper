import importlib.util
import ast
spec = importlib.util.spec_from_file_location('commands', 'os-builder/vesper-commands/vesper-commands.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
assert len(module.COMMANDS) == 17
assert len({c[2] for c in module.COMMANDS}) == 17
assert module.search('GRAPHICS')
assert not module.search('no-such-command-xyz')
assert any(c[2] == 'vesper-diagnostics --graphics' for c in module.search('diagnostics'))
assert all(all(c) for c in module.COMMANDS)
tree = ast.parse(open('os-builder/vesper-commands/vesper-commands.py').read())
assert not any(isinstance(n, ast.Import) and any(a.name in ('subprocess', 'os') for a in n.names) for n in ast.walk(tree))
print('Command catalog, search and copy-only implementation checks passed.')
