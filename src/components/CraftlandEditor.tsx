import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Download,
  Eraser,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CRAFTLAND_OBJ_CATALOG,
  DEFAULT_CRAFTLAND_MAPS,
  decodeCraftlandCode,
  encodeCraftlandCode,
} from '../game/advancedCatalog';
import { CraftlandMap, CraftlandObjKind } from '../game/types';

interface CraftlandEditorProps {
  maps: CraftlandMap[];
  onSaveMaps: (maps: CraftlandMap[]) => void;
  onPlayMap: (map: CraftlandMap) => void;
  onClose: () => void;
}

const GRID_COORDS = [-16, -12, -8, -4, 0, 4, 8, 12, 16];
const THEMES: Array<{ id: CraftlandMap['theme']; label: string; bg: string; cell: string }> = [
  { id: 'tropical', label: 'Tropical Island', bg: 'bg-[#1a3326]', cell: 'border-emerald-400/20' },
  { id: 'desert', label: 'Desert Ruins', bg: 'bg-[#3d2e1e]', cell: 'border-amber-400/20' },
  { id: 'snow', label: 'Snow Peak', bg: 'bg-[#223447]', cell: 'border-sky-300/20' },
  { id: 'valley', label: 'Green Valley', bg: 'bg-[#1c3222]', cell: 'border-lime-400/25' },
];

export const CraftlandEditor: React.FC<CraftlandEditorProps> = ({
  maps,
  onSaveMaps,
  onPlayMap,
  onClose,
}) => {
  const safeMaps = maps.length > 0 ? maps : DEFAULT_CRAFTLAND_MAPS;
  const [selectedId, setSelectedId] = useState<string>(safeMaps[0].id);
  const [draft, setDraft] = useState<CraftlandMap>(() => structuredClone(safeMaps[0]));
  const [tool, setTool] = useState<CraftlandObjKind | 'erase'>('wall');
  const [codeText, setCodeText] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const objMetaMap = useMemo(() => {
    const m: Record<string, (typeof CRAFTLAND_OBJ_CATALOG)[number]> = {};
    for (const c of CRAFTLAND_OBJ_CATALOG) m[c.kind] = c;
    return m;
  }, []);

  const themeInfo = THEMES.find((t) => t.id === draft.theme) ?? THEMES[0];

  const selectMap = (m: CraftlandMap) => {
    setSelectedId(m.id);
    setDraft(structuredClone(m));
    setCodeText('');
  };

  const handleCellClick = (x: number, z: number) => {
    setDraft((prev) => {
      const existingIdx = prev.objects.findIndex((o) => o.x === x && o.z === z);
      if (tool === 'erase') {
        if (existingIdx < 0) return prev;
        return {
          ...prev,
          objects: prev.objects.filter((_, i) => i !== existingIdx),
        };
      }
      const nextObj = {
        id: `obj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: tool,
        x,
        z,
        rot: 0,
      };
      if (existingIdx >= 0) {
        const copy = [...prev.objects];
        copy[existingIdx] = nextObj;
        return { ...prev, objects: copy };
      }
      return { ...prev, objects: [...prev.objects, nextObj] };
    });
  };

  const handleSave = () => {
    const nextList = safeMaps.some((m) => m.id === draft.id)
      ? safeMaps.map((m) => (m.id === draft.id ? structuredClone(draft) : m))
      : [...safeMaps, structuredClone(draft)];
    onSaveMaps(nextList);
    showToast(`Saved "${draft.name}" locally`);
  };

  const handleNewMap = () => {
    const newMap: CraftlandMap = {
      id: `cl_${Date.now()}`,
      name: `Custom Map ${safeMaps.length + 1}`,
      description: 'Custom arena created in Craftland Builder.',
      theme: 'tropical',
      maxHp: 200,
      unlimitedAmmo: true,
      oneTap: false,
      updatedAt: Date.now(),
      objects: [
        { id: `sp1_${Date.now()}`, kind: 'spawn', x: -12, z: 0, rot: 0 },
        { id: `wp1_${Date.now()}`, kind: 'loot', x: 0, z: 0, rot: 0 },
        { id: `w1_${Date.now()}`, kind: 'wall', x: -4, z: 0, rot: 0 },
        { id: `w2_${Date.now()}`, kind: 'wall', x: 4, z: 0, rot: 0 },
      ],
    };
    const nextList = [...safeMaps, newMap];
    onSaveMaps(nextList);
    selectMap(newMap);
    showToast('Created blank Craftland map');
  };

  const handleDeleteMap = (id: string) => {
    if (safeMaps.length <= 1) {
      showToast('Keep at least 1 Craftland map');
      return;
    }
    const nextList = safeMaps.filter((m) => m.id !== id);
    onSaveMaps(nextList);
    if (selectedId === id) selectMap(nextList[0]);
    showToast('Deleted map');
  };

  const handleExportCode = () => {
    const code = encodeCraftlandCode(draft);
    setCodeText(code);
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast('Map code exported & copied');
  };

  const handleImportCode = () => {
    const decoded = decodeCraftlandCode(codeText);
    if (!decoded) {
      showToast('Invalid map code (must start with IS-)');
      return;
    }
    const nextList = [...safeMaps, decoded];
    onSaveMaps(nextList);
    selectMap(decoded);
    showToast(`Imported "${decoded.name}"`);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#080d14]/96 text-white select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-black/50 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <div>
            <h1 className="text-sm font-black uppercase tracking-widest text-amber-400">
              Craftland Map Builder
            </h1>
            <p className="text-[10px] text-white/60">
              Build arenas, place cover & loot, save locally or share via map code
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {toast && (
            <span className="rounded border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
              {toast}
            </span>
          )}
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded border border-sky-400/40 bg-sky-500/20 px-3 py-1.5 text-xs font-bold uppercase hover:bg-sky-500/35"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            onClick={() => {
              handleSave();
              onPlayMap(draft);
            }}
            className="flex items-center gap-1.5 rounded bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-black shadow-lg hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5 fill-current" /> Play Map
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid min-h-0 flex-1 grid-cols-[220px_1fr_260px] gap-3 p-3">
        {/* Left: Saved Maps & Presets */}
        <div className="flex min-h-0 flex-col rounded-lg border border-white/10 bg-black/40 p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">
              Your Maps ({safeMaps.length})
            </span>
            <button
              onClick={handleNewMap}
              className="flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/35"
            >
              <Plus className="h-3 w-3" /> New
            </button>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {safeMaps.map((m) => (
              <div
                key={m.id}
                onClick={() => selectMap(m)}
                className={`cursor-pointer rounded border p-2 transition ${
                  selectedId === m.id
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-bold">{m.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteMap(m.id);
                    }}
                    className="text-white/40 hover:text-rose-400"
                    title="Delete map"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div className="mt-0.5 text-[10px] text-white/50">
                  {m.theme.toUpperCase()} • {m.objects.length} objs
                </div>
              </div>
            ))}
          </div>

          {/* Code Export/Import */}
          <div className="mt-2 border-t border-white/10 pt-2">
            <span className="text-[10px] font-bold uppercase text-white/60">
              Local Map Code
            </span>
            <textarea
              value={codeText}
              onChange={(e) => setCodeText(e.target.value)}
              placeholder="Paste IS-... code here"
              rows={2}
              className="mt-1 w-full rounded border border-white/15 bg-black/60 p-1.5 font-mono text-[10px] text-amber-200 focus:border-amber-400 focus:outline-none"
            />
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button
                onClick={handleExportCode}
                className="flex items-center justify-center gap-1 rounded border border-white/15 bg-white/10 py-1 text-[10px] font-bold hover:bg-white/20"
              >
                <Download className="h-3 w-3" /> Export
              </button>
              <button
                onClick={handleImportCode}
                className="flex items-center justify-center gap-1 rounded border border-amber-400/40 bg-amber-500/20 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/35"
              >
                <Upload className="h-3 w-3" /> Import
              </button>
            </div>
            {codeText.startsWith('IS-') && (
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(codeText).catch(() => {});
                  showToast('Code copied');
                }}
                className="mt-1 flex w-full items-center justify-center gap-1 rounded border border-white/10 bg-white/5 py-1 text-[10px] text-white/70 hover:bg-white/10"
              >
                <Copy className="h-3 w-3" /> Copy Code
              </button>
            )}
          </div>
        </div>

        {/* Center: Grid Canvas */}
        <div className="flex min-h-0 flex-col items-center justify-center rounded-lg border border-white/10 bg-black/50 p-3">
          <div className="mb-2 flex w-full items-center justify-between text-[11px] text-white/70">
            <span>
              Tool:{' '}
              <strong className="text-amber-300">
                {tool === 'erase' ? 'Erase Object' : objMetaMap[tool]?.label}
              </strong>
            </span>
            <span>Click any cell to place • {draft.objects.length} objects placed</span>
          </div>
          <div
            className={`grid aspect-square h-full max-h-[420px] grid-cols-9 grid-rows-9 gap-1 rounded-lg border-2 border-white/15 p-2 shadow-inner ${themeInfo.bg}`}
          >
            {GRID_COORDS.map((z) =>
              GRID_COORDS.map((x) => {
                const obj = draft.objects.find((o) => o.x === x && o.z === z);
                const meta = obj ? objMetaMap[obj.kind] : null;
                return (
                  <button
                    key={`${x}_${z}`}
                    onClick={() => handleCellClick(x, z)}
                    title={`(${x}, ${z}) ${meta ? meta.label : 'Empty'}`}
                    className={`relative flex items-center justify-center rounded border text-[9px] font-black transition hover:border-amber-400 hover:bg-white/15 ${themeInfo.cell}`}
                  >
                    {meta ? (
                      <span
                        className="flex h-full w-full items-center justify-center rounded text-white shadow"
                        style={{ backgroundColor: meta.color }}
                      >
                        {meta.short}
                      </span>
                    ) : (
                      <span className="text-[7px] text-white/20">
                        {x === 0 && z === 0 ? 'CENTER' : '+'}
                      </span>
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </div>

        {/* Right: Palette & Map Rules */}
        <div className="flex min-h-0 flex-col gap-2.5 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-2.5">
          <div>
            <label className="text-[10px] font-bold uppercase text-white/60">
              Map Name
            </label>
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="mt-1 w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-xs font-bold focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-white/60">
              Theme
            </label>
            <div className="mt-1 grid grid-cols-2 gap-1">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setDraft({ ...draft, theme: t.id })}
                  className={`rounded border px-2 py-1 text-[10px] font-bold ${
                    draft.theme === t.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-white/60">
              Object Palette
            </label>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {CRAFTLAND_OBJ_CATALOG.map((c) => (
                <button
                  key={c.kind}
                  onClick={() => setTool(c.kind)}
                  className={`flex items-center gap-1.5 rounded border px-2 py-1.5 text-[10px] font-bold transition ${
                    tool === c.kind
                      ? 'border-amber-400 bg-amber-500/20 text-white'
                      : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[8px] font-black text-white"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.short}
                  </span>
                  <span className="truncate">{c.label}</span>
                </button>
              ))}
              <button
                onClick={() => setTool('erase')}
                className={`col-span-2 flex items-center justify-center gap-1.5 rounded border py-1.5 text-[10px] font-bold ${
                  tool === 'erase'
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-white/10 bg-white/5 text-white/75 hover:bg-white/10'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" /> Erase Tool
              </button>
            </div>
          </div>

          <div className="border-t border-white/10 pt-2">
            <label className="text-[10px] font-bold uppercase text-white/60">
              Match Rules
            </label>
            <div className="mt-1.5 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span>Player HP</span>
                <div className="flex gap-1">
                  {[100, 200, 500].map((hp) => (
                    <button
                      key={hp}
                      onClick={() => setDraft({ ...draft, maxHp: hp, updatedAt: Date.now() })}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        draft.maxHp === hp
                          ? 'bg-amber-400 text-black'
                          : 'bg-white/10 text-white/70'
                      }`}
                    >
                      {hp}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex cursor-pointer items-center justify-between">
                <span>Unlimited Ammo</span>
                <input
                  type="checkbox"
                  checked={draft.unlimitedAmmo}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      unlimitedAmmo: e.target.checked,
                      updatedAt: Date.now(),
                    })
                  }
                  className="accent-amber-400"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between">
                <span>One-Tap Headshots</span>
                <input
                  type="checkbox"
                  checked={draft.oneTap}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      oneTap: e.target.checked,
                      updatedAt: Date.now(),
                    })
                  }
                  className="accent-amber-400"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
