import React, { useEffect, useMemo, useState } from 'react';
import { FilePlus, Save, Trash2 } from 'lucide-react';
import { deleteNode, getNode, setFileContent, type FsNode } from '../../../data/virtualFs';

interface NotesAppProps {
  isDark: boolean;
  fs: FsNode;
  initialFilePath?: string;
  onUpdateFs: (next: FsNode) => void;
}

export function NotesApp({ isDark, fs, initialFilePath, onUpdateFs }: NotesAppProps) {
  const docPaths = useMemo(() => {
    const out: string[] = [];
    for (const folder of ['/home/vesper/Documents', '/home/vesper/Desktop', '/home/vesper/Projects']) {
      const dir = getNode(fs, folder);
      if (dir?.type === 'dir' && dir.children) {
        for (const child of Object.values(dir.children)) {
          if (child.type === 'file' && child.kind !== 'image' && child.kind !== 'binary') {
            out.push(`${folder}/${child.name}`);
          }
        }
      }
    }
    if (initialFilePath && !out.includes(initialFilePath)) {
      const n = getNode(fs, initialFilePath);
      if (n?.type === 'file') out.unshift(initialFilePath);
    }
    return out;
  }, [fs, initialFilePath]);

  const [activePath, setActivePath] = useState<string>(
    initialFilePath || docPaths[0] || '/home/vesper/Documents/Untitled.md'
  );
  const [draft, setDraft] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (initialFilePath) setActivePath(initialFilePath);
  }, [initialFilePath]);

  useEffect(() => {
    const node = getNode(fs, activePath);
    setDraft(node?.type === 'file' ? node.content ?? '' : '');
  }, [activePath, fs]);

  const handleSave = () => {
    onUpdateFs(setFileContent(fs, activePath, draft));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1200);
  };

  const handleNewNote = () => {
    const name = `Note-${Math.floor(Math.random() * 900 + 100)}.md`;
    const path = `/home/vesper/Documents/${name}`;
    onUpdateFs(setFileContent(fs, path, `# New Note\n\nStart writing...\n`, 'markdown'));
    setActivePath(path);
  };

  const handleDelete = () => {
    const next = deleteNode(fs, activePath);
    if (next) {
      onUpdateFs(next);
      const remaining = docPaths.filter((p) => p !== activePath);
      if (remaining[0]) setActivePath(remaining[0]);
    }
  };

  const borderCol = isDark ? 'border-white/[0.08]' : 'border-slate-900/[0.08]';

  return (
    <div className="flex flex-col sm:flex-row flex-1 min-h-0">
      <aside
        className={`w-full sm:w-[210px] max-h-36 sm:max-h-none shrink-0 border-b sm:border-b-0 sm:border-r flex flex-col select-none ${
          isDark ? 'bg-[#0e111c]/65 border-white/[0.08]' : 'bg-amber-50/40 border-slate-900/[0.08]'
        }`}
      >
        <div className={`h-10 px-3 border-b flex items-center justify-between ${borderCol}`}>
          <span className="text-[11px] font-semibold uppercase tracking-wider opacity-55">Notes &amp; Files</span>
          <button
            type="button"
            onClick={handleNewNote}
            title="Create new note"
            className={`p-1 rounded-md cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200'}`}
          >
            <FilePlus className="w-3.5 h-3.5 text-amber-400" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto mac-scroll p-2 space-y-1">
          {docPaths.map((p) => {
            const name = p.split('/').pop() || p;
            const node = getNode(fs, p);
            const active = p === activePath;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setActivePath(p)}
                className={`w-full text-left px-2.5 py-2 rounded-lg transition cursor-pointer ${
                  active
                    ? 'bg-amber-400/20 border border-amber-400/35'
                    : isDark
                    ? 'hover:bg-white/[0.06]'
                    : 'hover:bg-slate-200/60'
                }`}
              >
                <div className="text-xs font-semibold truncate">{name}</div>
                <div className="text-[10px] opacity-50 truncate mt-0.5">
                  {(node?.content ?? '').split('\n').find((l) => l.trim()) || 'Empty file'}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className={`h-10 px-4 border-b flex items-center justify-between gap-2 text-xs ${borderCol}`}>
          <span className="font-mono text-[11px] opacity-60 truncate">{activePath}</span>
          <div className="flex items-center gap-1.5">
            {savedNotice && <span className="text-[11px] text-emerald-400 font-medium">Saved ✓</span>}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 font-semibold text-[11px] hover:brightness-110 cursor-pointer"
            >
              <Save className="w-3 h-3" /> Save
            </button>
            <button
              type="button"
              onClick={handleDelete}
              title="Delete note"
              className="p-1.5 rounded-md hover:bg-rose-500/20 text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
              e.preventDefault();
              handleSave();
            }
          }}
          spellCheck={false}
          className={`flex-1 w-full resize-none bg-transparent p-5 text-[13.5px] leading-relaxed outline-none mac-scroll ${
            activePath.endsWith('.sh') || activePath.endsWith('.py') || activePath.endsWith('.conf')
              ? 'font-mono text-[12.5px]'
              : ''
          }`}
        />
      </div>
    </div>
  );
}
