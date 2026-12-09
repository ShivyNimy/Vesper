import importlib.machinery
module = importlib.machinery.SourceFileLoader('diagnostics', 'os-builder/cli/vesper-diagnostics').load_module()
assert module.cpu_support('flags : sse sse4_1 sse4_2\n')
assert not module.cpu_support('flags : sse sse2\n')
assert not module.cpu_support('Features : neon asimd\n')
assert not module.cpu_support('flags : sse4_1\nflags : sse2\n')
assert not module.cpu_support('')
print('CPU preflight tests passed; no hardware or gameplay support inferred.')
