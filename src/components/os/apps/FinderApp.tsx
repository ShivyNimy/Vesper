import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  FileArchive,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Monitor,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createDirectory,
  deleteNode,
  formatBytesFromContent,
  getNode,
  setFileContent,
  type FsNode,
} from '../../../data/virtualFs';

interface FinderAppProps {
  isDark: boolean;
  accentHex: string;
  fs: FsNode;
  initialPath?: string;
  onUpdateFs: (next: FsNode) => void;
  onOpenInNotes: (filePath: string) => void;
  onApplyWallpaper: (imageUrl: string) => void;
}

const SIDEBAR_FAVORITES = [
  { label: 'Desktop', path: '/home/vesper/Desktop', icon: Monitor },
  { label: 'Documents', path: '/home/vesper/Documents', icon: FileText },
  { label: 'Downloads', path: '/home/vesper/Downloads', icon: Download },
  { label: 'Pictures', path: '/home/vesper/Pictures', icon: ImageIcon },
  { label: 'Projects', path: '/home/vesper/Projects', icon: Code2 },
  { label: 'vesper', path: '/home/vesper', icon: Home },
];

const SIDEBAR_LOCATIONS = [
  { label: 'Vesper HD (/)', path: '/', icon: HardDrive },
  { label: 'Config (/etc)', path: '/etc', icon: HardDrive },
  { label: 'Runtimes (/opt)', path: '/opt', icon: HardDrive },
  { label: 'Logs (/var/log)', path: '/var/log', icon: HardDrive },
];

export function FinderApp({
  isDark,
  accentHex,
  fs,
  initialPath,
  onUpdateFs,
  onOpenInNotes,
  onApplyWallpaper,
}: FinderAppProps) {
  const [history, setHistory] = useState<string[]>([initialPath || '/home/vesper/Desktop']);
  const [histIdx, setHistIdx] = useState(0);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState<'folder' | 'file' | null>(null);
  const [newName, setNewName] = useState('');

  const currentPath = history[histIdx] || '/home/vesper';

  useEffect(() => {
    if (initialPath && initialPath !== currentPath) {
      navigate(initialPath);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPath]);

  const navigate = (path: string) => {
    const next = history.slice(0, histIdx + 1);
    next.push(path);
    setHistory(next);
    setHistIdx(next.length - 1);
    setSelectedName(null);
    setSearch('');
  };

  const currentDir = getNode(fs, currentPath);

  const items = useMemo(() => {
    if (!currentDir || currentDir.type !== 'dir' || !currentDir.children) return [];
    const q = search.trim().toLowerCase();
    return Object.values(currentDir.children)
      .filter((c) => (!q ? !c.name.startsWith('.') : c.name.toLowerCase().includes(q)))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  }, [currentDir, search]);

  const selectedNode = useMemo(
    () => items.find((i) => i.name === selectedName) ?? null,
    [items, selectedName]
  );

  const selectedFullPath = selectedNode
    ? currentPath === '/'
      ? `/${selectedNode.name}`
      : `${currentPath}/${selectedNode.name}`
    : null;

  const handleCreate = () => {
    const clean = newName.trim().replace(/\//g, '');
    if (!clean) {
      setCreating(null);
      return;
    }
    const target = currentPath === '/' ? `/${clean}` : `${currentPath}/${clean}`;
    if (creating === 'folder') {
      onUpdateFs(createDirectory(fs, target));
    } else {
      onUpdateFs(setFileContent(fs, target, `# ${clean}\n\nCreated in Vesper Finder.\n`));
    }
    setSelectedName(clean);
    setNewName('');
    setCreating(null);
  };

  const handleDelete = () => {
    if (!selectedFullPath) return;
    const next = deleteNode(fs, selectedFullPath);
    if (next) {
      onUpdateFs(next);
      setSelectedName(null);
    }
  };

  const renderFileIcon = (node: FsNode, size = 40) => {
    if (node.type === 'dir') {
      return (
        <div
          style={{ width: size, height: Math.round(size * 0.82) }}
          className="rounded-lg bg-gradient-to-b from-[#5ac8fa] to-[#0a84ff] shadow-md flex items-center justify-center text-white/90 relative"
        >
          <div className="absolute -top-1 left-0 w-[42%] h-2 rounded-t-md bg-[#70d0ff]" />
          <Folder className="w-4 h-4 opacity-35" />
        </div>
      );
    }
    if (node.kind === 'image' && node.imageUrl) {
      return (
        <img
          src={node.imageUrl}
          alt={node.name}
          style={{ width: size, height: Math.round(size * 0.72) }}
          className="rounded-md object-cover shadow ring-1 ring-white/20"
        />
      );
    }
    if (node.kind === 'binary') {
      return <FileArchive style={{ width: size * 0.85, height: size * 0.85 }} className="text-amber-400" />;
    }
    if (node.kind === 'script') {
      return <Code2 style={{ width: size * 0.85, height: size * 0.85 }} className="text-emerald-400" />;
    }
    return <FileText style={{ width: size * 0.85, height: size * 0.85 }} className="text-sky-300" />;
  };

  const sidebarBg = isDark ? 'bg-[#0e111c]/65 border-white/[0.08]' : 'bg-slate-100/80 border-slate-900/[0.08]';
  const borderCol = isDark ? 'border-white/[0.08]' : 'border-slate-900/[0.08]';

  return (
    <div className="flex flex-col sm:flex-row flex-1 min-h-0 select-none">
      {/* Sidebar (hidden on narrow phone screens; full sidebar on tablet/desktop) */}
      <aside className={`hidden sm:block w-[180px] shrink-0 border-r p-2.5 space-y-4 overflow-y-auto mac-scroll ${sidebarBg}`}>
        <div>
          <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-45">Favorites</div>
          {SIDEBAR_FAVORITES.map(({ label, path, icon: Icon }) => {
            const active = currentPath === path;
            return (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                style={active ? { backgroundColor: `${accentHex}28` } : undefined}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer ${
                  active ? '' : isDark ? 'text-white/75 hover:bg-white/[0.07]' : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-45">Locations</div>
          {SIDEBAR_LOCATIONS.map(({ label, path, icon: Icon }) => {
            const active = currentPath === path;
            return (
              <button
                key={path}
                type="button"
                onClick={() => navigate(path)}
                style={active ? { backgroundColor: `${accentHex}28` } : undefined}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer ${
                  active ? '' : isDark ? 'text-white/75 hover:bg-white/[0.07]' : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5 opacity-70 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Toolbar */}
        <div className={`h-11 shrink-0 border-b px-3 flex items-center gap-2 ${borderCol}`}>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={histIdx === 0}
              onClick={() => setHistIdx((i) => Math.max(0, i - 1))}
              className="p-1 rounded-md disabled:opacity-25 hover:bg-current/10 cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={histIdx >= history.length - 1}
              onClick={() => setHistIdx((i) => Math.min(history.length - 1, i + 1))}
              className="p-1 rounded-md disabled:opacity-25 hover:bg-current/10 cursor-pointer"
              aria-label="Forward"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs font-semibold truncate font-mono opacity-80">{currentPath}</div>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCreating('folder');
                setNewName('Untitled Folder');
              }}
              title="New Folder"
              className={`p-1.5 rounded-md cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200'}`}
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating('file');
                setNewName('note.txt');
              }}
              title="New Text File"
              className={`p-1.5 rounded-md cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200'}`}
            >
              <FilePlus className="w-3.5 h-3.5" />
            </button>
            {selectedFullPath && (
              <button
                type="button"
                onClick={handleDelete}
                title="Delete selected item"
                className="p-1.5 rounded-md hover:bg-rose-500/20 text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <div className={`flex items-center rounded-lg p-0.5 border ${borderCol}`}>
              <button
                type="button"
                onClick={() => setView('grid')}
                className={`p-1 rounded cursor-pointer ${view === 'grid' ? 'bg-current/15' : 'opacity-50'}`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={`p-1 rounded cursor-pointer ${view === 'list' ? 'bg-current/15' : 'opacity-50'}`}
                aria-label="List view"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              className={`hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] w-36 ${
                isDark ? 'bg-white/[0.06] border-white/10' : 'bg-white/80 border-slate-300'
              }`}
            >
              <Search className="w-3 h-3 opacity-50" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter"
                className="w-full bg-transparent outline-none"
              />
            </div>
          </div>
        </div>

        {/* Inline create dialog */}
        {creating && (
          <div className={`px-3 py-2 border-b flex items-center gap-2 text-xs ${borderCol} bg-[#0a84ff]/10`}>
            <span className="font-semibold">New {creating}:</span>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
                if (e.key === 'Escape') setCreating(null);
              }}
              className={`px-2 py-1 rounded-md border outline-none flex-1 max-w-xs ${
                isDark ? 'bg-black/30 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
        <button
          type="button"
          onClick={handleCreate}
          style={{ backgroundColor: accentHex }}
          className="px-2.5 py-1 rounded-md text-white font-semibold cursor-pointer"
        >
          Create
        </button>
            <button
              type="button"
              onClick={() => setCreating(null)}
              className="px-2 py-1 opacity-65 hover:opacity-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {/* File area + Inspector Preview */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div
            onClick={() => setSelectedName(null)}
            className="flex-1 min-w-0 overflow-y-auto mac-scroll p-4"
          >
            {items.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs opacity-45">
                This folder is empty
              </div>
            ) : view === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {items.map((node) => {
                  const selected = node.name === selectedName;
                  const fullPath = currentPath === '/' ? `/${node.name}` : `${currentPath}/${node.name}`;
                  return (
                    <button
                      key={node.name}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedName(node.name);
                      }}
                      onDoubleClick={() => {
                        if (node.type === 'dir') navigate(fullPath);
                        else if (node.kind !== 'image' && node.kind !== 'binary') onOpenInNotes(fullPath);
                      }}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl transition cursor-pointer ${
                        selected
                          ? isDark
                            ? 'bg-white/15 ring-1 ring-white/25'
                            : 'bg-sky-500/15 ring-1 ring-sky-500/40'
                          : isDark
                          ? 'hover:bg-white/[0.06]'
                          : 'hover:bg-slate-200/60'
                      }`}
                    >
                      <div className="h-12 flex items-center justify-center">{renderFileIcon(node, 46)}</div>
                      <span
                        style={selected ? { backgroundColor: accentHex } : undefined}
                        className={`text-[11.5px] font-medium text-center break-all line-clamp-2 px-1.5 py-0.5 rounded-md ${
                          selected ? 'text-white' : ''
                        }`}
                      >
                        {node.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className={`border-b text-[10.5px] opacity-50 ${borderCol}`}>
                    <th className="pb-2 font-semibold">Name</th>
                    <th className="pb-2 font-semibold">Date Modified</th>
                    <th className="pb-2 font-semibold text-right">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((node) => {
                    const selected = node.name === selectedName;
                    const fullPath = currentPath === '/' ? `/${node.name}` : `${currentPath}/${node.name}`;
                    return (
                      <tr
                        key={node.name}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedName(node.name);
                        }}
                        onDoubleClick={() => {
                          if (node.type === 'dir') navigate(fullPath);
                          else if (node.kind !== 'image' && node.kind !== 'binary') onOpenInNotes(fullPath);
                        }}
                        style={selected ? { backgroundColor: accentHex } : undefined}
                        className={`cursor-pointer ${
                          selected
                            ? 'text-white'
                            : isDark
                            ? 'hover:bg-white/[0.06]'
                            : 'hover:bg-slate-200/60'
                        }`}
                      >
                        <td className="py-1.5 px-2 rounded-l-lg flex items-center gap-2.5 font-medium">
                          {renderFileIcon(node, 20)}
                          <span className="truncate">{node.name}</span>
                        </td>
                        <td className="py-1.5 opacity-70 tabular-nums">{node.modified}</td>
                        <td className="py-1.5 px-2 rounded-r-lg text-right opacity-70 tabular-nums">
                          {formatBytesFromContent(node)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Right QuickLook Preview Pane */}
          {selectedNode && selectedFullPath && (
            <div
              className={`hidden md:flex w-[225px] shrink-0 border-l p-3.5 flex-col gap-3 overflow-y-auto mac-scroll ${
                isDark ? 'bg-white/[0.025] border-white/[0.08]' : 'bg-white/55 border-slate-900/[0.08]'
              }`}
            >
              <div className="flex flex-col items-center text-center gap-2 pt-2">
                {selectedNode.kind === 'image' && selectedNode.imageUrl ? (
                  <img
                    src={selectedNode.imageUrl}
                    alt={selectedNode.name}
                    className="w-full aspect-[16/10] object-cover rounded-lg shadow"
                  />
                ) : (
                  renderFileIcon(selectedNode, 56)
                )}
                <div className="text-xs font-semibold break-all">{selectedNode.name}</div>
                <div className="text-[10.5px] opacity-55">
                  {selectedNode.type === 'dir' ? 'Folder' : selectedNode.kind?.toUpperCase() || 'FILE'} ·{' '}
                  {formatBytesFromContent(selectedNode)}
                </div>
              </div>

              {selectedNode.kind === 'image' && selectedNode.imageUrl && (
                <button
                  type="button"
                  onClick={() => onApplyWallpaper(selectedNode.imageUrl!)}
                  style={{ backgroundColor: accentHex }}
                  className="w-full py-1.5 rounded-full text-white text-[11px] font-semibold hover:brightness-110 cursor-pointer"
                >
                  Set as Wallpaper
                </button>
              )}

              {selectedNode.type === 'file' && selectedNode.content && selectedNode.kind !== 'binary' && (
                <>
                  <pre
                    className={`flex-1 max-h-56 overflow-y-auto mac-scroll rounded-lg p-2.5 text-[10px] leading-relaxed font-mono whitespace-pre-wrap break-words select-text ${
                      isDark ? 'bg-black/35 text-slate-300' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {selectedNode.content}
                  </pre>
                  <button
                    type="button"
                    onClick={() => onOpenInNotes(selectedFullPath)}
                    className={`w-full py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      isDark ? 'bg-white/12 hover:bg-white/20' : 'bg-slate-200 hover:bg-slate-300'
                    }`}
                  >
                    <Pencil className="w-3 h-3" /> Edit in Notes
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div
          className={`h-6 shrink-0 border-t px-3 flex items-center justify-between text-[10.5px] opacity-55 ${borderCol}`}
        >
          <span>
            {items.length} item{items.length === 1 ? '' : 's'}
          </span>
          <span>220 GB available on Vesper HD</span>
        </div>
      </div>
    </div>
  );
}
