import { useState } from 'react';
import {
  Backpack,
  Pause,
  Play,
  Shield,
  Skull,
  Crosshair,
  Plane,
  AlertTriangle,
  Car,
  HeartPulse,
  Users,
  ShoppingBag,
  RotateCw,
  Wrench,
  Trophy,
  Home,
  Coins,
  Gift,
  Zap,
  ShieldAlert,
  Maximize2,
  X,
  Eye,
  Radio,
  Sparkles,
} from 'lucide-react';
import {
  MAP_DICT,
  MODE_INFO,
  RARITY_COLORS,
  REMOVABLE_SCOPE_TYPES,
  SCOPE_LABELS,
  VENDING_SHOP_ITEMS,
  WEAPON_MAP,
  WEAPONS,
  getWeaponScopeInfo,
} from '../game/catalog';
import {
  EmoteId,
  HudSnapshot,
  MinimapSnapshot,
  RemovableScopeType,
  TrainingZone,
  VendingCategory,
  VendingItemDef,
} from '../game/types';
import { ADVANCED_EMOTES } from '../game/advancedCatalog';
import { Minimap } from './Minimap';

interface GameplayHUDProps {
  hud: HudSnapshot;
  minimap: MinimapSnapshot | null;
  paused: boolean;
  showSupplyPicker: boolean;
  onCloseSupplyPicker: () => void;
  showVending: boolean;
  onCloseVending: () => void;
  showBackpack: boolean;
  onToggleBackpack: () => void;
  onBuyVending: (item: VendingItemDef) => { ok: boolean; message: string } | undefined;
  onAttachScope: (slot: number, scope: RemovableScopeType) => { ok: boolean; message: string } | undefined;
  onRemoveScope: (slot: number) => { ok: boolean; message: string } | undefined;
  onAttachSilencer: (slot: number) => { ok: boolean; message: string } | undefined;
  onAttachExtendedMag: (slot: number) => { ok: boolean; message: string } | undefined;
  onUseSuperMedkit: () => void;
  onUseInhaler: () => void;
  onUseRepairKit: () => void;
  onUseGlooChip: () => void;
  onUsePortal: () => void;
  onPauseToggle: () => void;
  onReturnLobby: () => void;
  onRestartMatch: () => void;
  onJumpPlane: () => void;
  onDeployChute: () => void;
  onSelectSlot: (slot: number) => void;
  onReload: () => void;
  onGloo: () => void;
  onGrenade: () => void;
  onSmoke: () => void;
  onMedkit: () => void;
  onAbility: () => void;
  onInteract: () => void;
  onBuyItem: (kind: string, weaponId?: string, cost?: number) => void;
  onSkipBuy: () => void;
  onPickWeapon: (weaponId: string) => void;
  onDeployBonfire?: () => void;
  onDeployLaunchPad?: (mini: boolean) => void;
  onSetTrainingZone?: (zone: TrainingZone) => void;
  onPlayMatchEmote?: (emote: EmoteId) => void;
  emoteWheel?: EmoteId[];
}

const CS_SHOP_WEAPONS = [
  'mp40',
  'ump',
  'm1014',
  'm1887',
  'm4a1',
  'ak47',
  'scar',
  'sks',
  'awm',
  'm249',
  'deagle',
  'mgl140',
];

export function GameplayHUD({
  hud,
  minimap,
  paused,
  showSupplyPicker,
  onCloseSupplyPicker,
  showVending,
  onCloseVending,
  showBackpack,
  onToggleBackpack,
  onBuyVending,
  onAttachScope,
  onRemoveScope,
  onAttachSilencer,
  onAttachExtendedMag,
  onUseSuperMedkit,
  onUseInhaler,
  onUseRepairKit,
  onUseGlooChip,
  onUsePortal,
  onPauseToggle,
  onReturnLobby,
  onRestartMatch,
  onJumpPlane,
  onDeployChute,
  onSelectSlot,
  onReload,
  onGloo,
  onGrenade,
  onSmoke,
  onMedkit,
  onAbility,
  onInteract,
  onBuyItem,
  onSkipBuy,
  onPickWeapon,
  onDeployBonfire,
  onDeployLaunchPad,
  onSetTrainingZone,
  onPlayMatchEmote,
  emoteWheel = ['wave', 'salute', 'victory', 'shuffle_dance'],
}: GameplayHUDProps) {
  const [mapExpanded, setMapExpanded] = useState(false);
  const [vendingTab, setVendingTab] = useState<VendingCategory>('weapons');
  const [vendingFeedback, setVendingFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [bpFeedback, setBpFeedback] = useState<string | null>(null);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const activeWeapon = hud.weapons[hud.activeSlot];
  const activeDef = activeWeapon ? WEAPON_MAP[activeWeapon.weaponId] : null;
  const activeScopeMeta = activeWeapon ? getWeaponScopeInfo(activeWeapon.weaponId) : null;
  const isArena =
    hud.mode === 'clash_squad' ||
    hud.mode === 'cs_ranked' ||
    hud.mode === 'lone_wolf_1v1' ||
    hud.mode === 'lone_wolf_2v2' ||
    hud.mode === 'training';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const epPct = Math.max(0, Math.min(100, (hud.ep / Math.max(1, hud.maxEp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100));
  const vestDurPct =
    hud.vestMaxDurability > 0
      ? Math.max(0, Math.min(100, (hud.vestDurability / hud.vestMaxDurability) * 100))
      : 0;
  const helmDurPct =
    hud.helmetMaxDurability > 0
      ? Math.max(0, Math.min(100, (hud.helmetDurability / hud.helmetMaxDurability) * 100))
      : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between safe-pad text-slate-100">
      {/* Damage red vignette */}
      {hud.damageFlashTimer > 0 && (
        <div
          className="pointer-events-none fixed inset-0 border-[10px] border-red-500/55"
          style={{
            boxShadow: 'inset 0 0 85px rgba(239,68,68,0.45)',
          }}
        />
      )}

      {/* Color-coded Floating Damage Numbers: Red (headshot), Yellow (armor), White (normal) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {hud.floatingDamages.map((fd) => {
          const hitType = fd.hitType ?? (fd.headshot ? 'headshot' : 'normal');
          const cls =
            hitType === 'headshot'
              ? 'text-2xl font-black text-red-500 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]'
              : hitType === 'armor'
              ? 'text-base font-extrabold text-yellow-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]'
              : 'text-sm font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]';
          return (
            <div
              key={fd.id}
              style={{
                left: `${fd.x}%`,
                top: `${fd.y}%`,
                opacity: Math.max(0, Math.min(1, fd.life * 1.6)),
              }}
              className={`font-display absolute -translate-x-1/2 -translate-y-1/2 tabular-nums ${cls}`}
            >
              {fd.value}
            </div>
          );
        })}
      </div>

      {/* REALISTIC FIRST-PERSON SCOPE RETICLE OVERLAYS */}
      {hud.phase === 'combat' && hud.isADS && !hud.vehicle && !paused && !showSupplyPicker && hud.activeScope !== 'none' && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {/* 8x Sniper Scope: Full dark vignette circular lens + mil-dot crosshairs */}
          {hud.activeScope === '8x' && (
            <>
              <div
                className="fixed inset-0"
                style={{
                  background:
                    'radial-gradient(circle at center, transparent 30%, rgba(2,6,23,0.92) 42%, #000 52%)',
                }}
              />
              <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[62vmin] w-[62vmin] rounded-full border-2 border-slate-500/70 shadow-2xl">
                <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-black/90" />
                <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-black/90" />
                {/* Mil-dot range ticks */}
                {[-30, -20, -10, 10, 20, 30].map((pct) => (
                  <div
                    key={`tx_${pct}`}
                    className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-black/90"
                    style={{ left: `${50 + pct}%` }}
                  />
                ))}
                {[-30, -20, -10, 10, 20, 30].map((pct) => (
                  <div
                    key={`ty_${pct}`}
                    className="absolute left-1/2 w-2.5 h-px -translate-x-1/2 bg-black/90"
                    style={{ top: `${50 + pct}%` }}
                  />
                ))}
                <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444]" />
              </div>
              <div className="fixed left-1/2 top-[12%] -translate-x-1/2 rounded bg-black/80 border border-amber-400/50 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold tracking-widest text-amber-300">
                8X SNIPER
              </div>
            </>
          )}

          {/* 4x Tactical Scope: Rangefinder chevron reticle */}
          {hud.activeScope === '4x' && (
            <>
              <div
                className="fixed inset-0"
                style={{
                  background:
                    'radial-gradient(circle at center, transparent 36%, rgba(2,6,23,0.78) 54%, rgba(0,0,0,0.92) 72%)',
                }}
              />
              <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[54vmin] w-[54vmin] rounded-full border-2 border-slate-300/45">
                <div className="absolute left-0 top-1/2 h-px w-[42%] -translate-y-1/2 bg-emerald-300/80" />
                <div className="absolute right-0 top-1/2 h-px w-[42%] -translate-y-1/2 bg-emerald-300/80" />
                <div className="absolute left-1/2 bottom-0 w-px h-[42%] -translate-x-1/2 bg-emerald-300/80" />
                <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border-t-2 border-l-2 border-red-400" />
                <div className="absolute left-1/2 top-[56%] h-px w-6 -translate-x-1/2 bg-emerald-300/80" />
                <div className="absolute left-1/2 top-[62%] h-px w-4 -translate-x-1/2 bg-emerald-300/70" />
              </div>
              <div className="fixed left-1/2 top-[15%] -translate-x-1/2 rounded bg-black/75 border border-emerald-400/50 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold tracking-widest text-emerald-300">
                4X SCOPE
              </div>
            </>
          )}

          {/* 2x Scope: Clean tactical ring */}
          {hud.activeScope === '2x' && (
            <>
              <div
                className="fixed inset-0"
                style={{
                  background:
                    'radial-gradient(circle at center, transparent 42%, rgba(2,6,23,0.48) 68%, rgba(0,0,0,0.72) 100%)',
                }}
              />
              <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[42vmin] w-[42vmin] rounded-full border border-white/45">
                <div className="absolute left-4 top-1/2 h-px w-[28%] -translate-y-1/2 bg-white/80" />
                <div className="absolute right-4 top-1/2 h-px w-[28%] -translate-y-1/2 bg-white/80" />
                <div className="absolute left-1/2 top-4 w-px h-[28%] -translate-x-1/2 bg-white/80" />
                <div className="absolute left-1/2 bottom-4 w-px h-[28%] -translate-x-1/2 bg-white/80" />
                <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400" />
              </div>
              <div className="fixed left-1/2 top-[18%] -translate-x-1/2 rounded bg-black/70 border border-amber-300/40 px-2 py-0.5 font-mono-hud text-[10px] font-bold tracking-widest text-amber-200">
                2X SCOPE
              </div>
            </>
          )}

          {/* Red Dot Sight */}
          {hud.activeScope === 'red_dot' && (
            <>
              <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-28 w-28 rounded-full border border-white/30 bg-black/10">
                <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
              </div>
              <div className="fixed left-1/2 top-[24%] -translate-x-1/2 rounded bg-black/60 px-2 py-0.5 font-mono-hud text-[9px] font-bold tracking-widest text-red-300">
                RED DOT
              </div>
            </>
          )}

          {/* Thermal Scope: Dark blue-green mask + LOS-ONLY glowing enemy heat boxes */}
          {hud.activeScope === 'thermal' && (
            <>
              <div
                className="fixed inset-0"
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(6,78,59,0.16) 36%, rgba(2,18,32,0.88) 54%, #020617 68%)',
                }}
              />
              {/* Visible Enemy Heat Signatures (STRICT line of sight enforced by engine!) */}
              {hud.thermalTargets.map((t) => (
                <div
                  key={t.id}
                  style={{ left: `${t.x}%`, top: `${t.y}%` }}
                  className="fixed -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                >
                  <div className="h-9 w-6 rounded-sm border-2 border-orange-400 bg-gradient-to-b from-red-500/75 via-orange-500/70 to-amber-300/60 shadow-[0_0_18px_rgba(249,115,22,0.95)]" />
                  <span className="mt-0.5 rounded bg-black/75 px-1 font-mono-hud text-[9px] font-bold text-orange-300">
                    {t.dist}m
                  </span>
                </div>
              ))}
              <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[54vmin] w-[54vmin] rounded-full border-2 border-cyan-400/60">
                <div className="absolute left-0 top-1/2 h-px w-[40%] -translate-y-1/2 bg-cyan-300/75" />
                <div className="absolute right-0 top-1/2 h-px w-[40%] -translate-y-1/2 bg-cyan-300/75" />
                <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
              </div>
              <div className="fixed left-1/2 top-[15%] -translate-x-1/2 rounded bg-slate-950/85 border border-orange-400/60 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold tracking-widest text-orange-300 flex items-center gap-1">
                <Eye className="h-3 w-3" />
                <span>THERMAL · LOS</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* Center dynamic hip-fire crosshair + hitmarker */}
      {hud.phase === 'combat' && !hud.vehicle && !paused && !showSupplyPicker && (!hud.isADS || hud.activeScope === 'none') && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative h-12 w-12">
            {/* Cross ticks */}
            <div
              className="absolute left-1/2 top-1/2 h-2 w-0.5 -translate-x-1/2 bg-white/90"
              style={{ transform: `translate(-50%, -${hud.spreadPx}px)` }}
            />
            <div
              className="absolute left-1/2 top-1/2 h-2 w-0.5 -translate-x-1/2 bg-white/90"
              style={{ transform: `translate(-50%, ${hud.spreadPx - 8}px)` }}
            />
            <div
              className="absolute left-1/2 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-white/90"
              style={{ transform: `translate(-${hud.spreadPx}px, -50%)` }}
            />
            <div
              className="absolute left-1/2 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-white/90"
              style={{ transform: `translate(${hud.spreadPx - 8}px, -50%)` }}
            />
            <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400" />
            {hud.hitMarkerTimer > 0 && (
              <div
                className={`absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 ${
                  hud.hitMarkerHeadshot
                    ? 'border-red-500'
                    : hud.lastHitArmor
                    ? 'border-yellow-300'
                    : 'border-white'
                }`}
                style={{
                  borderTopColor: 'transparent',
                  borderBottomColor: 'transparent',
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-left: Expandable Minimap + squad teammates */}
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={() => setMapExpanded((v) => !v)}
            className="pointer-events-auto relative rounded-md border border-white/25 bg-slate-950/65 p-0.5 hover:border-amber-400"
            aria-label="Toggle expanded minimap"
          >
            <Minimap data={minimap} size={114} />
            <span className="absolute right-1 bottom-1 rounded bg-black/70 p-0.5 text-white/80">
              <Maximize2 className="h-2.5 w-2.5" />
            </span>
          </button>
          <div className="flex flex-col gap-1">
            {!isArena && (
              <div className="tac-panel rounded-md px-2.5 py-1 text-xs">
                <div className="flex items-center gap-2 font-mono-hud">
                  <span className="text-sky-300">
                    Z{hud.zoneStage} {hud.zoneShrinking ? 'Shrink' : 'Next'}
                  </span>
                  <span className="text-white">{hud.zoneTimer}s</span>
                </div>
                {hud.outsideZone && (
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                    <AlertTriangle className="h-3 w-3" />
                    <span>Outside Zone · -{hud.zoneDamagePerSec}/s</span>
                  </div>
                )}
              </div>
            )}
            {hud.squad.length > 0 && (
              <div className="tac-panel rounded-md px-2 py-1.5 text-[11px] space-y-1">
                {hud.squad.map((m) => (
                  <div key={m.id} className="flex items-center gap-2">
                    <span className={m.alive ? (m.knocked ? 'text-amber-400' : 'text-sky-300') : 'text-slate-500 line-through'}>
                      {m.name}
                    </span>
                    <div className="h-1.5 w-12 overflow-hidden rounded bg-slate-800">
                      <div
                        className={`h-full ${m.knocked ? 'bg-amber-400' : 'bg-sky-400'}`}
                        style={{ width: `${(m.hp / m.maxHp) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Top-center: Round scoreboard (Clash Squad / CS Ranked / Lone Wolf) or Training stats */}
        {(hud.mode === 'clash_squad' ||
          hud.mode === 'cs_ranked' ||
          hud.mode === 'lone_wolf_1v1' ||
          hud.mode === 'lone_wolf_2v2') && (
          <div className="tac-panel-strong flex items-center gap-4 rounded-lg px-4 py-1.5">
            <div className="text-center">
              <div className="text-[10px] text-sky-300">Team</div>
              <div className="font-display text-2xl font-bold leading-none tabular-nums text-sky-300">
                {hud.teamScore}
              </div>
            </div>
            <div className="text-center text-xs text-slate-300">
              <div className="font-display font-semibold">R{hud.roundNumber}</div>
              <div className="font-mono-hud text-amber-300">{hud.roundTimer}s</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-rose-400">Enemy</div>
              <div className="font-display text-2xl font-bold leading-none tabular-nums text-rose-400">
                {hud.enemyScore}
              </div>
            </div>
          </div>
        )}

        {hud.mode === 'training' && (
          <div className="pointer-events-auto tac-panel flex flex-wrap items-center gap-2 rounded-lg px-3 py-1.5 text-xs">
            <span className="font-bold text-amber-300">Training</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-hud text-amber-200">Hits {hud.trainingHits}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-hud text-sky-300">Dmg {hud.trainingScore}</span>
            <span className="text-slate-500">·</span>
            <span className="font-mono-hud text-emerald-300">
              Acc {hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0}%
            </span>
            {onSetTrainingZone && (
              <div className="ml-1 flex items-center gap-1 border-l border-white/15 pl-2">
                {(
                  [
                    ['target_range', 'Target'],
                    ['combat_zone', 'Combat'],
                    ['social_zone', 'Social'],
                  ] as Array<[TrainingZone, string]>
                ).map(([zId, label]) => (
                  <button
                    key={zId}
                    type="button"
                    onClick={() => onSetTrainingZone(zId)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      hud.trainingZone === zId
                        ? 'bg-amber-400 text-black'
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Top-right: Alive / Kills / Kill feed / Pause */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            {!isArena && (
              <div className="tac-panel flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-hud text-xs">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                <span>{hud.aliveCount}</span>
                <span className="text-slate-500">/{hud.totalCount}</span>
              </div>
            )}
            {!isArena && (
              <div className="tac-panel flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-hud text-xs text-amber-300" title="In-Match Coins (Vending Machines only)">
                <Coins className="h-3.5 w-3.5" />
                <span>{hud.matchCoins}</span>
              </div>
            )}
            <div className="tac-panel flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono-hud text-xs">
              <Skull className="h-3.5 w-3.5 text-rose-400" />
              <span>{hud.kills}</span>
            </div>
            <div className="hidden sm:flex tac-panel items-center rounded-md px-2 py-1 font-mono-hud text-[10px] uppercase text-slate-300">
              {hud.activeBotDiff}
            </div>
            <button
              type="button"
              onClick={onPauseToggle}
              className="pointer-events-auto tac-panel tac-btn flex h-8 w-8 items-center justify-center rounded-md text-slate-100 hover:border-amber-400"
              aria-label="Pause"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Kill feed */}
          {hud.killFeed.length > 0 && (
            <div className="flex flex-col items-end gap-0.5 text-[11px]">
              {hud.killFeed.slice(0, 3).map((kf) => (
                <div
                  key={kf.id}
                  className={`rounded px-2 py-0.5 ${
                    kf.isPlayerInvolved
                      ? 'bg-amber-500/25 border border-amber-400/50 text-amber-100'
                      : 'bg-slate-950/75 text-slate-300'
                  }`}
                >
                  <span className="font-semibold">{kf.killer}</span>
                  <span className="mx-1 text-slate-400">{kf.weapon}{kf.headshot ? ' HS' : ''}</span>
                  <span className="text-rose-300">{kf.victim}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Red Zone Bombardment Warning */}
      {hud.redZoneActive && !isArena && (
        <div className="pointer-events-none fixed left-1/2 top-24 -translate-x-1/2">
          <div
            className={`flex items-center gap-2 border px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${
              hud.insideRedZone
                ? 'border-rose-400 bg-rose-950/90 text-rose-200'
                : 'border-amber-500/60 bg-slate-950/85 text-amber-300'
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            <span>
              {hud.insideRedZone ? 'INSIDE RED ZONE — TAKE COVER!' : 'Red Zone Bombardment Active'}
            </span>
          </div>
        </div>
      )}

      {/* Notice banner */}
      {hud.noticeText && (
        <div className="pointer-events-none fixed left-1/2 top-16 -translate-x-1/2">
          <div className="tac-panel rounded-md px-4 py-1.5 text-xs font-medium text-amber-200">
            {hud.noticeText}
          </div>
        </div>
      )}

      {/* AIRPLANE & PARACHUTE CONTROLS */}
      {(hud.canJumpFromPlane || hud.canDeployParachute || hud.phase === 'parachute') && (
        <div className="pointer-events-none fixed left-1/2 bottom-28 -translate-x-1/2 flex flex-col items-center gap-2">
          <div className="tac-panel rounded-md px-3.5 py-1 font-mono-hud text-xs text-slate-200">
            {hud.phase === 'airplane'
              ? `Flight Path · ${Math.round(hud.planeProgress * 100)}%`
              : `Altitude · ${hud.altitude}m`}
          </div>
          {hud.canJumpFromPlane && (
            <button
              type="button"
              onClick={onJumpPlane}
              className="pointer-events-auto tac-btn flex items-center gap-2 rounded-lg bg-amber-500 px-8 py-3 font-display text-lg font-bold text-slate-950 shadow-xl hover:bg-amber-400"
            >
              <Plane className="h-5 w-5" />
              <span>Jump</span>
            </button>
          )}
          {hud.canDeployParachute && (
            <button
              type="button"
              onClick={onDeployChute}
              className="pointer-events-auto tac-btn flex items-center gap-2 rounded-lg bg-sky-500 px-7 py-2.5 font-display text-base font-bold text-slate-950 shadow-xl hover:bg-sky-400"
            >
              <Crosshair className="h-4 w-4" />
              <span>Open Parachute</span>
            </button>
          )}
        </div>
      )}

      {/* Nearby contextual interact button */}
      {hud.nearbyPrompt && hud.phase === 'combat' && !paused && (
        <div className="pointer-events-none fixed left-1/2 bottom-36 -translate-x-1/2">
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto tac-panel-strong tac-btn flex items-center gap-2 rounded-lg border-amber-400/70 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
          >
            {hud.nearbyPrompt.kind === 'vehicle' && <Car className="h-4 w-4" />}
            {(hud.nearbyPrompt.kind === 'revive' || hud.nearbyPrompt.kind === 'revival') && (
              <HeartPulse className="h-4 w-4 text-emerald-400" />
            )}
            {hud.nearbyPrompt.kind === 'supply' && <Wrench className="h-4 w-4 text-amber-400" />}
            {hud.nearbyPrompt.kind === 'vending' && <ShoppingBag className="h-4 w-4 text-sky-400" />}
            {(hud.nearbyPrompt.kind === 'airdrop' || hud.nearbyPrompt.kind === 'arsenal') && (
              <Gift className="h-4 w-4 text-amber-300" />
            )}
            {(hud.nearbyPrompt.kind === 'zipline' || hud.nearbyPrompt.kind === 'launchpad') && (
              <Zap className="h-4 w-4 text-amber-400" />
            )}
            <span>{hud.nearbyPrompt.label} (E)</span>
          </button>
        </div>
      )}

      {/* Upgraded Futuristic Vending Machine Shop Modal (FF Coins) */}
      {showVending && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-3"
          onClick={() => {
            setVendingFeedback(null);
            onCloseVending();
          }}
        >
          <div
            className="tac-panel-strong flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-sky-400/70 bg-slate-950/95 shadow-[0_0_36px_rgba(14,165,233,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-sky-400/30 bg-gradient-to-r from-sky-950/90 to-slate-900/90 px-4 py-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-sky-400" />
                  <span>Vending Machine</span>
                </h2>
                <div className="text-[10px] uppercase tracking-widest text-sky-300">
                  FF Coins Shop · Match Supply Kiosk
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-950/50 px-2.5 py-1 font-mono-hud text-sm sm:text-base font-bold text-amber-300">
                  <Coins className="h-4 w-4" />
                  <span>{hud.matchCoins} FF</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setVendingFeedback(null);
                    onCloseVending();
                  }}
                  className="rounded bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-white/10 bg-slate-900/70 px-3 py-2">
              {([
                { id: 'weapons', label: 'Weapons & Mods' },
                { id: 'armor', label: 'Armor & Heal' },
                { id: 'utility', label: 'Gloo & Grenades' },
                { id: 'tactical', label: 'Tactical' },
                { id: 'revive', label: 'Revive Card' },
              ] as { id: VendingCategory; label: string }[]).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setVendingTab(t.id);
                    setVendingFeedback(null);
                  }}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    vendingTab === t.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {vendingFeedback && (
              <div
                className={`mx-3 mt-2 rounded border px-3 py-1.5 text-xs font-semibold ${
                  vendingFeedback.ok
                    ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200'
                    : 'border-rose-400/50 bg-rose-950/60 text-rose-200'
                }`}
              >
                {vendingFeedback.msg}
              </div>
            )}

            {/* Item Grid */}
            <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto p-3">
              {VENDING_SHOP_ITEMS.filter((it) => it.category === vendingTab).map((it) => {
                const isRevive = it.kind === 'revive_card';
                const reviveBlocked = isRevive && !hud.canReviveInMode;
                const noDeadMate = isRevive && hud.canReviveInMode && !hud.hasEliminatedTeammate;
                const cantAfford = hud.matchCoins < it.cost;
                const disabled = reviveBlocked || noDeadMate;

                return (
                  <div
                    key={it.id}
                    className={`flex flex-col justify-between rounded-lg border p-3 transition ${
                      reviveBlocked
                        ? 'border-slate-700 bg-slate-900/50 opacity-70'
                        : cantAfford
                        ? 'border-slate-700/80 bg-slate-900/80'
                        : 'border-sky-400/35 bg-slate-900/90 hover:border-sky-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm font-bold text-white">
                            {it.name}
                          </span>
                          {it.badge && (
                            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono-hud text-[9px] font-bold text-sky-300">
                              {it.badge}
                            </span>
                          )}
                        </div>
                        <span className="flex items-center gap-1 font-mono-hud text-xs font-bold text-amber-300">
                          <Coins className="h-3.5 w-3.5" />
                          {it.cost}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-300">
                        {it.description}
                      </p>
                      {reviveBlocked && (
                        <div className="mt-1.5 rounded bg-rose-950/60 border border-rose-500/40 px-2 py-1 text-[10px] font-semibold text-rose-300">
                          Unavailable in Solo / Non-Revival mode. Switch to Duo or Squad.
                        </div>
                      )}
                      {noDeadMate && (
                        <div className="mt-1.5 rounded bg-slate-800/80 px-2 py-1 text-[10px] font-semibold text-slate-300">
                          No eliminated teammate right now.
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (cantAfford) {
                          setVendingFeedback({ ok: false, msg: 'Not Enough FF Coins' });
                          return;
                        }
                        const res = onBuyVending(it);
                        if (res) {
                          setVendingFeedback({ ok: res.ok, msg: res.message });
                        }
                      }}
                      className={`mt-2.5 w-full rounded-md py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                        disabled
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : cantAfford
                          ? 'bg-slate-800 text-rose-300 border border-rose-500/40 hover:bg-rose-950/50'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {disabled
                        ? 'Unavailable'
                        : cantAfford
                        ? 'Not Enough FF Coins'
                        : `Buy · ${it.cost} FF`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Expanded Tactical Minimap Overlay */}
      {mapExpanded && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setMapExpanded(false)}
        >
          <div
            className="tac-panel-strong rounded-xl border border-amber-400/50 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase text-white">
              <span>{MAP_DICT[hud.mapId].name} Tactical Map</span>
              <button
                type="button"
                onClick={() => setMapExpanded(false)}
                className="rounded bg-slate-800 p-1 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Minimap data={minimap} size={256} />
          </div>
        </div>
      )}

      {/* Backpack & Scope Attachment Modal */}
      {showBackpack && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-3"
          onClick={() => {
            setBpFeedback(null);
            onToggleBackpack();
          }}
        >
          <div
            className="tac-panel-strong max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-white/25 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-2">
              <div className="flex items-center gap-2 font-display text-lg font-bold uppercase text-white">
                <Backpack className="h-5 w-5 text-amber-400" />
                <span>Backpack Lv.{hud.backpackLevel}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 font-mono-hud text-xs font-bold text-amber-300">
                  <Coins className="h-3.5 w-3.5" />
                  {hud.matchCoins} FF
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBpFeedback(null);
                    onToggleBackpack();
                  }}
                  className="rounded bg-slate-800 p-1 text-slate-300 hover:bg-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {bpFeedback && (
              <div className="mt-2 rounded border border-amber-400/40 bg-amber-950/50 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                {bpFeedback}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-white/15 bg-slate-900/80 p-2">
                <div className="flex justify-between font-semibold text-white">
                  <span>Vest Lv.{hud.vestLevel}</span>
                  <span className="font-mono-hud text-amber-300">
                    {hud.vestDurability}/{hud.vestMaxDurability}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                  <div className="h-full bg-sky-400" style={{ width: `${vestDurPct}%` }} />
                </div>
              </div>
              <div className="rounded border border-white/15 bg-slate-900/80 p-2">
                <div className="flex justify-between font-semibold text-white">
                  <span>Helmet Lv.{hud.helmetLevel}</span>
                  <span className="font-mono-hud text-amber-300">
                    {hud.helmetDurability}/{hud.helmetMaxDurability}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                  <div className="h-full bg-amber-400" style={{ width: `${helmDurPct}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-slate-400">Equipped Weapons</div>
              {hud.weapons.map((w, idx) => {
                if (!w) return null;
                const wd = WEAPON_MAP[w.weaponId];
                const sc = w.scope && w.scope !== 'none' ? SCOPE_LABELS[w.scope] : 'No Scope';
                return (
                  <button
                    key={`bp_${w.weaponId}_${idx}`}
                    type="button"
                    onClick={() => onSelectSlot(idx)}
                    className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 text-xs ${
                      idx === hud.activeSlot
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-white/10 bg-slate-900/70 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span style={{ color: RARITY_COLORS[w.rarity] }}>●</span>
                      <span className="font-semibold truncate">{wd?.name ?? w.weaponId}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono-hud text-[9px] text-sky-300">
                        {sc}
                      </span>
                      {w.silenced && (
                        <span className="rounded bg-emerald-900/80 px-1 py-0.5 font-mono-hud text-[9px] text-emerald-300">
                          SIL
                        </span>
                      )}
                      {w.extendedMag && (
                        <span className="rounded bg-amber-900/80 px-1 py-0.5 font-mono-hud text-[9px] text-amber-300">
                          EXT
                        </span>
                      )}
                    </div>
                    <span className="font-mono-hud text-slate-300 shrink-0">
                      {wd?.category === 'melee' ? 'MELEE' : `${w.ammoInMag}/${w.reserveAmmo}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scope & Weapon Attachments Menu */}
            {activeWeapon && activeDef && (
              <div className="mt-3 rounded-lg border border-sky-400/35 bg-slate-900/85 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    Attachments · {activeDef.name}
                  </span>
                  <span className="font-mono-hud text-[10px] text-slate-300">
                    {hud.activeScopeBuiltin ? 'Built-in Optic' : SCOPE_LABELS[hud.activeScope]}
                  </span>
                </div>

                {!activeScopeMeta?.supportsRemovable ? (
                  <div className="mt-2 rounded border border-slate-700 bg-slate-950/70 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300">
                    {activeScopeMeta?.builtin
                      ? `Built-in ${SCOPE_LABELS[activeScopeMeta.builtin]} (cannot be removed)`
                      : 'Scope Not Supported on this weapon'}
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {REMOVABLE_SCOPE_TYPES.map((sc) => {
                      const count = hud.scopeInventory[sc] ?? 0;
                      const isEquipped = hud.activeScope === sc;
                      return (
                        <button
                          key={sc}
                          type="button"
                          disabled={count <= 0 && !isEquipped}
                          onClick={() => {
                            if (isEquipped) {
                              const r = onRemoveScope(hud.activeSlot);
                              if (r) setBpFeedback(r.message);
                            } else {
                              const r = onAttachScope(hud.activeSlot, sc);
                              if (r) setBpFeedback(r.message);
                            }
                          }}
                          className={`rounded border px-2 py-1.5 text-center text-[10px] font-bold transition ${
                            isEquipped
                              ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                              : count > 0
                              ? 'border-sky-400/50 bg-slate-800 text-white hover:bg-sky-500 hover:text-slate-950'
                              : 'border-slate-700/70 bg-slate-950/60 text-slate-500'
                          }`}
                        >
                          <div>{SCOPE_LABELS[sc]}</div>
                          <div className="font-mono-hud text-[9px]">
                            {isEquipped ? 'EQUIPPED (Tap Remove)' : `Owned: ${count}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    disabled={hud.silencers <= 0 || Boolean(activeWeapon.silenced)}
                    onClick={() => {
                      const r = onAttachSilencer(hud.activeSlot);
                      if (r) setBpFeedback(r.message);
                    }}
                    className="flex-1 rounded border border-emerald-400/40 bg-slate-800/80 py-1 text-[10px] font-bold text-emerald-300 disabled:opacity-40"
                  >
                    {activeWeapon.silenced ? 'Silenced' : `Attach Silencer (${hud.silencers})`}
                  </button>
                  <button
                    type="button"
                    disabled={hud.extendedMags <= 0 || Boolean(activeWeapon.extendedMag)}
                    onClick={() => {
                      const r = onAttachExtendedMag(hud.activeSlot);
                      if (r) setBpFeedback(r.message);
                    }}
                    className="flex-1 rounded border border-amber-400/40 bg-slate-800/80 py-1 text-[10px] font-bold text-amber-300 disabled:opacity-40"
                  >
                    {activeWeapon.extendedMag ? 'Ext Mag Active' : `Attach Ext Mag (${hud.extendedMags})`}
                  </button>
                </div>
              </div>
            )}

            {/* Consumables & Tactical Gadgets */}
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
              <button
                type="button"
                disabled={hud.medkits <= 0}
                onClick={onMedkit}
                className="rounded border border-white/10 bg-slate-900/70 p-2 hover:border-emerald-400 disabled:opacity-45"
              >
                <div className="text-slate-400">Medkits</div>
                <div className="font-mono-hud font-bold text-emerald-300">{hud.medkits}</div>
              </button>
              <button
                type="button"
                disabled={hud.superMedkits <= 0}
                onClick={onUseSuperMedkit}
                className="rounded border border-emerald-400/30 bg-slate-900/70 p-2 hover:border-emerald-400 disabled:opacity-45"
              >
                <div className="text-slate-400">Super Med</div>
                <div className="font-mono-hud font-bold text-emerald-300">{hud.superMedkits}</div>
              </button>
              <button
                type="button"
                disabled={hud.inhalers <= 0}
                onClick={onUseInhaler}
                className="rounded border border-amber-400/30 bg-slate-900/70 p-2 hover:border-amber-400 disabled:opacity-45"
              >
                <div className="text-slate-400">Inhalers</div>
                <div className="font-mono-hud font-bold text-amber-300">{hud.inhalers}</div>
              </button>
              <button
                type="button"
                disabled={hud.repairKits <= 0}
                onClick={onUseRepairKit}
                className="rounded border border-sky-400/30 bg-slate-900/70 p-2 hover:border-sky-400 disabled:opacity-45"
              >
                <div className="text-slate-400">Repair Kit</div>
                <div className="font-mono-hud font-bold text-sky-300">{hud.repairKits}</div>
              </button>
              <button
                type="button"
                disabled={hud.glooChips <= 0}
                onClick={onUseGlooChip}
                className="rounded border border-sky-400/30 bg-slate-900/70 p-2 hover:border-sky-400 disabled:opacity-45"
              >
                <div className="text-slate-400">Gloo Chip</div>
                <div className="font-mono-hud font-bold text-sky-300">{hud.glooChips}</div>
              </button>
              <button
                type="button"
                disabled={hud.portalCharges <= 0}
                onClick={() => {
                  onUsePortal();
                  onToggleBackpack();
                }}
                className="rounded border border-cyan-400/40 bg-slate-900/70 p-2 hover:border-cyan-400 disabled:opacity-45"
              >
                <div className="text-slate-400">Portal</div>
                <div className="font-mono-hud font-bold text-cyan-300">{hud.portalCharges}</div>
              </button>
            </div>

            {(hud.uavTimer > 0 || hud.droneTimer > 0) && (
              <div className="mt-2 flex items-center justify-center gap-3 rounded bg-sky-950/60 border border-sky-400/40 py-1 text-[10px] font-mono-hud font-bold text-sky-300">
                {hud.uavTimer > 0 && (
                  <span className="flex items-center gap-1">
                    <Radio className="h-3 w-3" /> UAV {hud.uavTimer}s
                  </span>
                )}
                {hud.droneTimer > 0 && (
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> DRONE {hud.droneTimer}s
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reload / Heal progress bar */}
      {(hud.isReloading || hud.isHealing) && (
        <div className="pointer-events-none fixed left-1/2 top-[58%] -translate-x-1/2 w-40">
          <div className="text-center text-[11px] font-semibold text-amber-200 mb-1">
            {hud.isReloading ? 'Reloading...' : 'Healing...'}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded bg-slate-900">
            <div
              className={`h-full ${hud.isReloading ? 'bg-amber-400' : 'bg-emerald-400'}`}
              style={{ width: `${(hud.isReloading ? hud.reloadProgress : hud.healProgress) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Round end banner */}
      {hud.phase === 'round_end' && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="tac-panel-strong rounded-xl px-10 py-6 text-center">
            <div
              className={`font-display text-4xl font-bold tracking-wide ${
                hud.roundWinner === 'team' ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {hud.roundMessage}
            </div>
            <div className="mt-1 text-sm text-slate-300 font-mono-hud">
              {hud.teamScore} - {hud.enemyScore}
            </div>
          </div>
        </div>
      )}

      {/* Rectangular Right-Side Weapon Switching Bar */}
      {hud.phase === 'combat' && !paused && !hud.vehicle && (
        <div className="pointer-events-auto fixed right-2.5 top-28 z-10 flex flex-col gap-1">
          {hud.weapons.map((w, idx) => {
            if (!w) return null;
            const wd = WEAPON_MAP[w.weaponId];
            const selected = idx === hud.activeSlot;
            const slotLabel = idx === 0 ? 'PRI' : idx === 1 ? 'SEC' : idx === 2 ? 'PST' : 'MEL';
            return (
              <button
                key={`rbar_${w.weaponId}_${idx}`}
                type="button"
                onClick={() => onSelectSlot(idx)}
                className={`flex w-28 sm:w-32 items-center justify-between rounded border px-2 py-1.5 text-left transition ${
                  selected
                    ? 'border-amber-400 bg-slate-950/90 text-white shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                    : 'border-white/20 bg-slate-950/65 text-slate-300 hover:border-white/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[9px] font-bold uppercase text-slate-400">
                    <span style={{ color: RARITY_COLORS[w.rarity] }}>●</span>
                    <span>{slotLabel}</span>
                  </div>
                  <div className="truncate font-display text-[11px] font-bold leading-tight">
                    {wd?.name ?? w.weaponId}
                  </div>
                </div>
                <div className="font-mono-hud text-[11px] font-bold text-amber-200 pl-1">
                  {wd?.category === 'melee' ? '—' : w.ammoInMag}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* BOTTOM HUD */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-left: Vehicle card OR HP/EP/Armor bars + Quick utilities */}
        <div className="flex flex-col gap-1.5 ml-0 md:ml-36">
          {/* Horizontal EP + HP + Armor Durability bar */}
          <div className="tac-panel w-60 rounded-lg px-3 py-2">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <div className="flex items-center gap-2 font-mono-hud text-slate-200">
                <span>
                  V{hud.vestLevel}
                  <span className="ml-1 inline-block h-1 w-7 overflow-hidden rounded bg-slate-700 align-middle">
                    <span className="block h-full bg-sky-400" style={{ width: `${vestDurPct}%` }} />
                  </span>
                </span>
                <span>
                  H{hud.helmetLevel}
                  <span className="ml-1 inline-block h-1 w-7 overflow-hidden rounded bg-slate-700 align-middle">
                    <span className="block h-full bg-amber-400" style={{ width: `${helmDurPct}%` }} />
                  </span>
                </span>
              </div>
              <span className="font-mono-hud font-bold text-white">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>

            {hud.shield > 0 && (
              <div className="mb-1 h-1 w-full overflow-hidden rounded bg-slate-800">
                <div className="h-full bg-sky-400" style={{ width: `${shieldPct}%` }} />
              </div>
            )}

            {/* EP (Energy Points) horizontal bar */}
            <div className="mb-1 flex items-center gap-1.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${epPct}%` }}
                />
              </div>
              <span className="font-mono-hud text-[9px] text-amber-300 w-7 text-right">
                {hud.ep}
              </span>
            </div>

            {/* HP horizontal bar */}
            <div className="h-2.5 w-full overflow-hidden rounded bg-slate-800">
              <div
                className={`h-full transition-all ${
                  hpPct < 30 ? 'bg-red-500' : hud.outsideZone ? 'bg-amber-400' : 'bg-slate-100'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Desktop quick utility buttons */}
          <div className="hidden md:flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={onGloo}
              className={`tac-panel tac-btn flex items-center gap-1 rounded px-2 py-1 text-[11px] ${
                hud.glooPreviewActive ? 'border-sky-400 text-sky-300' : 'text-slate-200'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-sky-400" />
              <span>Gloo (Q)</span>
              <span className="font-mono-hud">{hud.glooWalls}</span>
            </button>
            <button type="button" onClick={onMedkit} className="tac-panel tac-btn flex items-center gap-1 rounded px-2 py-1 text-[11px]">
              <HeartPulse className="h-3.5 w-3.5 text-emerald-400" />
              <span>Heal (H)</span>
              <span className="font-mono-hud">{hud.medkits + hud.firstAids}</span>
            </button>
            <button type="button" onClick={onGrenade} className="tac-panel tac-btn rounded px-2 py-1 text-[11px]">
              Frag (V) <span className="font-mono-hud">{hud.grenades}</span>
            </button>
            <button type="button" onClick={onSmoke} className="tac-panel tac-btn rounded px-2 py-1 text-[11px]">
              Smoke (B) <span className="font-mono-hud">{hud.smokes}</span>
            </button>
            <button type="button" onClick={onToggleBackpack} className="tac-panel tac-btn flex items-center gap-1 rounded px-2 py-1 text-[11px]">
              <Backpack className="h-3.5 w-3.5 text-amber-300" />
              <span>Bag</span>
            </button>
            <button
              type="button"
              onClick={onAbility}
              disabled={hud.abilityCooldown > 0}
              className="tac-panel tac-btn rounded px-2 py-1 text-[11px] text-amber-300 disabled:text-slate-500"
            >
              {hud.activeSkillName} (X) {hud.abilityCooldown > 0 ? `${hud.abilityCooldown}s` : 'Ready'}
            </button>
            {onDeployBonfire && hud.bonfireCharges > 0 && (
              <button
                type="button"
                onClick={onDeployBonfire}
                className="tac-panel tac-btn rounded border-orange-400/40 px-2 py-1 text-[11px] text-orange-300"
              >
                Bonfire ({hud.bonfireCharges})
              </button>
            )}
            {onDeployLaunchPad && hud.launchPadCharges > 0 && (
              <button
                type="button"
                onClick={() => onDeployLaunchPad(false)}
                className="tac-panel tac-btn rounded border-cyan-400/40 px-2 py-1 text-[11px] text-cyan-300"
              >
                Pad ({hud.launchPadCharges})
              </button>
            )}
            {onDeployLaunchPad && hud.miniLaunchPadCharges > 0 && (
              <button
                type="button"
                onClick={() => onDeployLaunchPad(true)}
                className="tac-panel tac-btn rounded border-sky-400/40 px-2 py-1 text-[11px] text-sky-300"
              >
                MiniPad ({hud.miniLaunchPadCharges})
              </button>
            )}
            {onPlayMatchEmote && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setEmoteOpen((v) => !v)}
                  className="tac-panel tac-btn rounded px-2 py-1 text-[11px] text-fuchsia-300"
                >
                  Emote
                </button>
                {emoteOpen && (
                  <div className="absolute bottom-9 left-0 z-50 flex flex-wrap gap-1 rounded-lg border border-white/20 bg-slate-950/95 p-1.5 w-[210px] shadow-xl">
                    {emoteWheel.map((emId) => {
                      const def = ADVANCED_EMOTES.find((e) => e.id === emId);
                      return (
                        <button
                          key={emId}
                          type="button"
                          onClick={() => {
                            onPlayMatchEmote(emId);
                            setEmoteOpen(false);
                          }}
                          className="rounded bg-white/10 px-2 py-1 text-[10px] font-bold text-white hover:bg-amber-400 hover:text-black"
                        >
                          {def?.name ?? emId}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {/* Compact Status Chips: Gloo Maker, Pet, Camo, One-Tap, Evo */}
            <div className="tac-panel flex items-center gap-1.5 rounded px-2 py-1 text-[10px] text-sky-200">
              <span>Maker</span>
              <span className="font-mono-hud text-sky-300">{Math.round(hud.glooMakerCharge)}%</span>
              {hud.glooMakerCharges > 0 && (
                <span className="font-mono-hud text-amber-300">+{hud.glooMakerCharges}</span>
              )}
            </div>
            <div className="tac-panel flex items-center gap-1 rounded px-2 py-1 text-[10px] text-emerald-200">
              <span>{hud.activePetName}</span>
              {hud.petAbilityCooldown > 0 && (
                <span className="font-mono-hud text-white/60">{Math.ceil(hud.petAbilityCooldown)}s</span>
              )}
            </div>
            {hud.camouflageActive && (
              <div className="rounded bg-teal-500/30 border border-teal-300 px-2 py-1 text-[10px] font-black text-teal-200">
                CLOAKED
              </div>
            )}
            {hud.oneTapActive && (
              <div className="rounded bg-rose-500/30 border border-rose-400 px-2 py-1 text-[10px] font-black text-rose-200">
                ONE-TAP
              </div>
            )}
            {hud.evoWeaponLevel > 1 && hud.evoWeaponName && (
              <div className="rounded bg-amber-500/25 border border-amber-400/60 px-2 py-1 text-[10px] font-black text-amber-200">
                {hud.evoWeaponName} Lv.{hud.evoWeaponLevel}
              </div>
            )}
            {hud.activeEmote && (
              <div className="rounded bg-fuchsia-500/30 border border-fuchsia-300 px-2 py-1 text-[10px] font-black text-fuchsia-100">
                {ADVANCED_EMOTES.find((e) => e.id === hud.activeEmote)?.name ?? hud.activeEmote}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-right quick ammo readout (desktop) */}
        <div className="pointer-events-auto hidden md:flex items-center gap-1.5 mr-2">
          {activeDef && activeDef.category !== 'melee' && activeWeapon && (
            <div className="tac-panel rounded-lg px-3 py-1.5 font-mono-hud text-sm font-bold text-white">
              {activeWeapon.ammoInMag}
              <span className="text-[11px] font-normal text-slate-400">
                /{activeWeapon.reserveAmmo}
              </span>
            </div>
          )}
          {activeDef && activeDef.category !== 'melee' && (
            <button
              type="button"
              onClick={onReload}
              className="tac-panel tac-btn flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:border-amber-400"
              aria-label="Reload"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* CLASH SQUAD BUY PHASE SHOP */}
      {hud.phase === 'buy_phase' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
          <div className="tac-panel-strong w-full max-w-2xl rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-amber-400" />
                <h2 className="font-display text-xl font-bold">Armory · Round {hud.roundNumber}</h2>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono-hud text-lg font-bold text-amber-400">${hud.csCurrency}</span>
                <span className="font-mono-hud text-sm text-slate-300">{hud.roundTimer}s</span>
                <button
                  type="button"
                  onClick={onSkipBuy}
                  className="tac-btn rounded-md bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Ready
                </button>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2.5 max-h-60 overflow-y-auto hud-scroll">
              {CS_SHOP_WEAPONS.map((wid) => {
                const w = WEAPON_MAP[wid];
                const canAfford = hud.csCurrency >= w.price;
                return (
                  <button
                    key={wid}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyItem('weapon', wid, w.price)}
                    className="tac-panel tac-btn rounded-lg p-2.5 text-left hover:border-amber-400 disabled:opacity-40"
                  >
                    <div className="font-display text-sm font-semibold text-white">{w.name}</div>
                    <div className="text-[11px] text-slate-400">{w.category.toUpperCase()} · Dmg {w.damage}</div>
                    <div className="mt-1 font-mono-hud text-xs font-bold text-amber-400">${w.price}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-700/70 pt-3">
              {[
                { label: 'Vest Upgrade', kind: 'vest', cost: 450 },
                { label: 'Helmet Upgrade', kind: 'helmet', cost: 350 },
                { label: '2x Gloo Walls', kind: 'gloo', cost: 300 },
                { label: 'Medkit', kind: 'medkit', cost: 200 },
                { label: 'Frag Grenade', kind: 'grenade', cost: 250 },
              ].map((s) => (
                <button
                  key={s.kind}
                  type="button"
                  disabled={hud.csCurrency < s.cost}
                  onClick={() => onBuyItem(s.kind, undefined, s.cost)}
                  className="tac-panel tac-btn rounded-md px-3 py-1.5 text-xs hover:border-amber-400 disabled:opacity-40"
                >
                  {s.label} · <span className="font-mono-hud text-amber-400">${s.cost}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LONE WOLF / TRAINING WEAPON PICKER */}
      {(hud.loneWolfPickWeapon || showSupplyPicker) && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
          <div className="tac-panel-strong w-full max-w-xl rounded-xl p-5">
            <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
              <h2 className="font-display text-xl font-bold">
                {showSupplyPicker ? 'Armory Weapon Selector' : `Select Duel Weapon · ${hud.roundTimer}s`}
              </h2>
              {showSupplyPicker && (
                <button
                  type="button"
                  onClick={onCloseSupplyPicker}
                  className="tac-btn rounded bg-slate-700 px-3 py-1 text-xs"
                >
                  Close
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto hud-scroll">
              {WEAPONS.filter((w) => w.category !== 'melee').map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    onPickWeapon(w.id);
                    onCloseSupplyPicker();
                  }}
                  className="tac-panel tac-btn rounded-lg p-2.5 text-left hover:border-amber-400"
                >
                  <div className="font-display text-sm font-semibold">{w.name}</div>
                  <div className="text-[11px] text-slate-400">
                    Dmg {w.damage} · Mag {w.magSize}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MENU */}
      {paused && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="tac-panel-strong w-full max-w-xs rounded-xl p-6 text-center">
            <h2 className="font-display text-2xl font-bold">Paused</h2>
            <p className="mt-1 text-xs text-slate-400">
              {MODE_INFO[hud.mode].label} · {MAP_DICT[hud.mapId].name}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onPauseToggle}
                className="tac-btn flex items-center justify-center gap-2 rounded-lg bg-amber-500 py-2.5 font-display font-bold text-slate-950 hover:bg-amber-400"
              >
                <Play className="h-4 w-4" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={onRestartMatch}
                className="tac-panel tac-btn rounded-lg py-2.5 text-sm font-semibold hover:border-amber-400"
              >
                Restart Match
              </button>
              <button
                type="button"
                onClick={onReturnLobby}
                className="tac-panel tac-btn flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold text-rose-300 hover:border-rose-400"
              >
                <Home className="h-4 w-4" />
                <span>Return to Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY ("BOOYAH!") / DEFEAT RESULTS SCREEN */}
      {(hud.phase === 'victory' || hud.phase === 'defeat') && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="tac-panel-strong w-full max-w-md rounded-xl p-6 text-center">
            <div className="flex justify-center mb-2">
              {hud.phase === 'victory' ? (
                <Trophy className="h-12 w-12 text-amber-400" />
              ) : (
                <Skull className="h-12 w-12 text-rose-400" />
              )}
            </div>
            <h2
              className={`font-display text-5xl font-bold tracking-wider ${
                hud.phase === 'victory' ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {hud.phase === 'victory' ? 'BOOYAH!' : 'ELIMINATED'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {MODE_INFO[hud.mode].label} · {MAP_DICT[hud.mapId].name} · Rank #{hud.placement}/{hud.totalCount}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 text-center border-y border-slate-700/70 py-3">
              <div>
                <div className="text-[11px] text-slate-400">Kills</div>
                <div className="font-mono-hud text-xl font-bold">{hud.kills}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Damage</div>
                <div className="font-mono-hud text-xl font-bold">{hud.damageDealt}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Survival</div>
                <div className="font-mono-hud text-xl font-bold">{hud.survivalSec}s</div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap justify-center gap-3 font-mono-hud text-xs">
              <span className="text-sky-300">+{hud.xpEarned} XP</span>
              <span className="text-amber-400">+{hud.coinsEarned} Gold</span>
              {hud.gemsEarned > 0 && (
                <span className="text-cyan-300">+{hud.gemsEarned} Gems</span>
              )}
              <span className={hud.rankDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                Local RP {hud.rankDelta >= 0 ? '+' : ''}
                {hud.rankDelta}
              </span>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={onReturnLobby}
                className="tac-panel tac-btn flex-1 rounded-lg py-2.5 text-sm font-semibold hover:border-amber-400"
              >
                Lobby
              </button>
              <button
                type="button"
                onClick={onRestartMatch}
                className="tac-btn flex-1 rounded-lg bg-amber-500 py-2.5 font-display text-base font-bold text-slate-950 hover:bg-amber-400"
              >
                Play Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
