import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Backpack,
  Bomb,
  Car,
  Check,
  Crosshair,
  Eye,
  EyeOff,
  Footprints,
  Hand,
  HeartPulse,
  MoveDown,
  RotateCcw,
  RotateCw,
  Save,
  Shield,
  Sparkles,
  UserMinus,
  X,
} from 'lucide-react';
import { DEFAULT_HUD_LAYOUT, HUD_LAYOUT_PRESETS } from '../game/catalog';
import { HudButtonLayout, HudControlConfig, HudLayoutPreset } from '../game/types';

interface CustomHudEditorProps {
  initialLayout: HudButtonLayout;
  initialPreset: HudLayoutPreset;
  onSave: (layout: HudButtonLayout, preset: HudLayoutPreset) => void;
  onClose: () => void;
}

const CONTROL_META: Record<
  keyof HudButtonLayout,
  { label: string; basePx: number; icon: React.ComponentType<{ className?: string }> }
> = {
  joystick: { label: 'Joystick', basePx: 260, icon: Footprints },
  fire: { label: 'Fire', basePx: 112, icon: Crosshair },
  leftFire: { label: 'Left Fire', basePx: 92, icon: Crosshair },
  ads: { label: 'Scope / Aim', basePx: 84, icon: Crosshair },
  jump: { label: 'Jump', basePx: 84, icon: ArrowUp },
  crouch: { label: 'Crouch', basePx: 84, icon: UserMinus },
  prone: { label: 'Prone', basePx: 84, icon: MoveDown },
  reload: { label: 'Reload', basePx: 80, icon: RotateCw },
  gloo: { label: 'Gloo Wall', basePx: 88, icon: Shield },
  grenade: { label: 'Grenade', basePx: 82, icon: Bomb },
  sprint: { label: 'Sprint', basePx: 82, icon: Footprints },
  medkit: { label: 'Medkit', basePx: 80, icon: HeartPulse },
  interact: { label: 'Interact', basePx: 82, icon: Hand },
  backpack: { label: 'Backpack', basePx: 82, icon: Backpack },
  vehicle: { label: 'Vehicle', basePx: 82, icon: Car },
  ability: { label: 'Ability', basePx: 84, icon: Sparkles },
};

const CONTROL_KEYS = Object.keys(CONTROL_META) as (keyof HudButtonLayout)[];

function cloneLayout(layout: HudButtonLayout): HudButtonLayout {
  const out = {} as HudButtonLayout;
  for (const k of CONTROL_KEYS) {
    const src = layout[k] ?? DEFAULT_HUD_LAYOUT[k];
    out[k] = {
      x: src.x,
      y: src.y,
      scale: src.scale,
      opacity: src.opacity ?? 0.85,
      visible: src.visible !== false,
    };
  }
  return out;
}

export function CustomHudEditor({
  initialLayout,
  initialPreset,
  onSave,
  onClose,
}: CustomHudEditorProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ key: keyof HudButtonLayout; id: number } | null>(null);

  const [draft, setDraft] = useState<HudButtonLayout>(() => cloneLayout(initialLayout));
  const [preset, setPreset] = useState<HudLayoutPreset>(initialPreset);
  const [selected, setSelected] = useState<keyof HudButtonLayout>('fire');
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const selectedCfg = draft[selected];
  const selectedMeta = CONTROL_META[selected];

  const updateControl = (key: keyof HudButtonLayout, patch: Partial<HudControlConfig>) => {
    setDraft((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
    setPreset('custom');
  };

  const handleApplyPreset = (p: Exclude<HudLayoutPreset, 'custom'>) => {
    setDraft(cloneLayout(HUD_LAYOUT_PRESETS[p]));
    setPreset(p);
  };

  const handlePointerDown = (
    key: keyof HudButtonLayout,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    setSelected(key);
    dragRef.current = { key, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current || dragRef.current.id !== e.pointerId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nx = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const ny = Math.max(9, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    const k = dragRef.current.key;
    setDraft((prev) => ({
      ...prev,
      [k]: { ...prev[k], x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 },
    }));
    setPreset('custom');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current && dragRef.current.id === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleSave = () => {
    onSave(cloneLayout(draft), preset);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2400);
  };

  const handleConfirmReset = () => {
    setDraft(cloneLayout(DEFAULT_HUD_LAYOUT));
    setPreset('4_finger');
    setConfirmReset(false);
  };

  return (
    <div
      ref={canvasRef}
      className="fixed inset-0 z-50 touch-none select-none overflow-hidden bg-slate-950/65 text-slate-100"
    >
      {/* Subtle tactical grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Transparent reference preview for Minimap & Weapon Bar & HP */}
      <div className="pointer-events-none absolute left-3 top-14 flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-white/30 bg-black/30 text-[9px] font-bold uppercase text-white/50">
        Minimap
      </div>
      <div className="pointer-events-none absolute right-3 top-28 flex h-32 w-24 flex-col items-center justify-center gap-1 rounded border border-dashed border-white/30 bg-black/30 text-[9px] font-bold uppercase text-white/50">
        <span>Weapon Bar</span>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-1/2 flex h-7 w-52 -translate-x-1/2 items-center justify-center rounded border border-dashed border-white/30 bg-black/30 text-[9px] font-bold uppercase text-white/50">
        HP / EP Bar
      </div>

      {/* Top editor bar */}
      <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between border-b border-white/15 bg-slate-950/90 px-3 py-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 border border-white/20 bg-slate-900 px-2.5 py-1.5 text-xs font-bold uppercase text-white hover:border-amber-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <div>
            <div className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-white leading-none">
              Custom HUD Editor
            </div>
            <div className="text-[9px] uppercase tracking-widest text-slate-400">
              Drag controls · Select to resize or adjust transparency
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex items-center gap-1.5 border border-white/20 bg-slate-900 px-3 py-1.5 text-xs font-bold uppercase text-slate-200 hover:border-rose-400 hover:text-rose-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 bg-amber-500 px-3.5 py-1.5 text-xs font-black uppercase text-slate-950 shadow-lg hover:bg-amber-400"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Saved Confirmation Banner */}
      {savedBanner && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-40 -translate-x-1/2">
          <div className="flex items-center gap-2 border border-emerald-400 bg-emerald-950/95 px-5 py-2 font-display text-sm font-bold tracking-wider text-emerald-200 shadow-2xl">
            <Check className="h-4 w-4 text-emerald-400" />
            <span>HUD SAVED SUCCESSFULLY!</span>
          </div>
        </div>
      )}

      {/* Draggable HUD controls */}
      {CONTROL_KEYS.map((key) => {
        const cfg = draft[key];
        const meta = CONTROL_META[key];
        const Icon = meta.icon;
        const sizePx = Math.round(meta.basePx * Math.max(0.1, Math.min(1.0, cfg.scale)));
        const isSel = selected === key;
        const isHidden = cfg.visible === false;
        const isJoy = key === 'joystick';

        return (
          <button
            key={key}
            type="button"
            onPointerDown={(e) => handlePointerDown(key, e)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              left: `${cfg.x}%`,
              top: `${cfg.y}%`,
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              opacity: isHidden ? 0.25 : Math.max(0.15, cfg.opacity ?? 0.85),
              transform: 'translate(-50%, -50%)',
              touchAction: 'none',
            }}
            className={`absolute flex flex-col items-center justify-center border-2 text-white shadow-lg ${
              key === 'backpack' ? 'rounded-xl' : 'rounded-full'
            } ${
              isSel
                ? 'z-10 border-amber-400 bg-amber-500/35 ring-2 ring-amber-400/50'
                : 'border-white/50 bg-black/50'
            } ${isHidden ? 'border-dashed' : ''}`}
          >
            {isJoy ? (
              <div className="h-[42%] w-[42%] rounded-full border-2 border-white/70 bg-white/25" />
            ) : (
              <Icon className="h-[44%] w-[44%]" />
            )}
            <span className="pointer-events-none absolute -bottom-4 whitespace-nowrap bg-slate-950/90 px-1 text-[8px] font-bold uppercase text-amber-200">
              {meta.label}
            </span>
          </button>
        );
      })}

      {/* Floating Adjustment Panel for selected button + Preset Switcher */}
      <div className="absolute left-1/2 top-14 z-20 flex w-[92%] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 border border-white/20 bg-slate-950/92 px-3 py-2 shadow-2xl">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs font-bold uppercase text-amber-300">
            {selectedMeta.label}
          </span>
          <button
            type="button"
            onClick={() => updateControl(selected, { visible: selectedCfg.visible === false })}
            className={`flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase ${
              selectedCfg.visible === false
                ? 'border-rose-400/70 bg-rose-950/70 text-rose-200'
                : 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
            }`}
          >
            {selectedCfg.visible === false ? (
              <>
                <EyeOff className="h-3 w-3" /> Hidden
              </>
            ) : (
              <>
                <Eye className="h-3 w-3" /> Visible
              </>
            )}
          </button>
        </div>

        {/* Size 10% - 100% */}
        <div className="flex items-center gap-1.5 text-[10px]">
          <span className="font-bold uppercase text-slate-300">Size</span>
          <input
            type="range"
            min={10}
            max={100}
            step={1}
            value={Math.round(selectedCfg.scale * 100)}
            onChange={(e) =>
              updateControl(selected, { scale: Number(e.target.value) / 100 })
            }
            className="w-24 accent-amber-500"
          />
          <span className="w-8 font-mono-hud font-bold text-amber-300">
            {Math.round(selectedCfg.scale * 100)}%
          </span>
        </div>

        {/* Transparency 0% - 100% */}
        <div className="flex items-center gap-1.5 text-[10px]">
          <span className="font-bold uppercase text-slate-300">Alpha</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round((selectedCfg.opacity ?? 0.85) * 100)}
            onChange={(e) =>
              updateControl(selected, { opacity: Number(e.target.value) / 100 })
            }
            className="w-24 accent-sky-400"
          />
          <span className="w-8 font-mono-hud font-bold text-sky-300">
            {Math.round((selectedCfg.opacity ?? 0.85) * 100)}%
          </span>
        </div>

        {/* Preset switcher */}
        <div className="flex w-full items-center gap-1.5 border-t border-white/10 pt-1.5">
          <span className="text-[10px] font-bold uppercase text-slate-400">Preset:</span>
          {(
            [
              { id: '4_finger', label: '4-Finger Claw' },
              { id: '3_finger', label: '3-Finger' },
              { id: '2_finger', label: '2-Finger' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleApplyPreset(p.id)}
              className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${
                preset === p.id
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-white/20 bg-slate-900 text-slate-300 hover:border-amber-400/60'
              }`}
            >
              {p.label}
            </button>
          ))}
          {preset === 'custom' && (
            <span className="border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-200">
              Custom
            </span>
          )}
        </div>
      </div>

      {/* Inline Reset Confirmation Modal */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xs border border-white/20 bg-slate-950 p-5 text-center shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-2 mb-3">
              <span className="font-display text-lg font-bold uppercase text-white">
                Reset HUD?
              </span>
              <button type="button" onClick={() => setConfirmReset(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Restore all button positions, sizes, and transparency to default 4-Finger Claw?
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 border border-white/20 bg-slate-900 py-2 text-xs font-bold uppercase text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="flex-1 bg-rose-600 py-2 text-xs font-bold uppercase text-white hover:bg-rose-500"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
