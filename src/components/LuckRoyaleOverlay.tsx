import React, { useState } from 'react';
import {
  Check,
  Coins,
  Dices,
  Lock,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { RARITY_COLORS } from '../game/catalog';
import {
  DIAMOND_ROYALE_PREVIEW_POOL,
  FADED_WHEEL_COSTS,
  FADED_WHEEL_POOL,
  GOLD_ROYALE_PITY_MAX,
  GOLD_ROYALE_POOL,
  GOLD_ROYALE_SPIN_COST,
} from '../game/economyCatalog';
import { PlayerSave, RoyaleRewardDef } from '../game/types';
import { DiamondIcon } from './DiamondStoreModal';

type RoyaleTab =
  | 'gold'
  | 'faded'
  | 'diamond'
  | 'weapon'
  | 'incubator'
  | 'token_tower'
  | 'selection';

const ROYALE_TABS: { id: RoyaleTab; label: string; goldActive?: boolean }[] = [
  { id: 'gold', label: 'Gold Royale', goldActive: true },
  { id: 'faded', label: 'Faded Wheel', goldActive: true },
  { id: 'diamond', label: 'Diamond Royale' },
  { id: 'weapon', label: 'Weapon Royale' },
  { id: 'incubator', label: 'Incubator' },
  { id: 'token_tower', label: 'Token Tower' },
  { id: 'selection', label: 'Selection Wheel' },
];

interface LuckRoyaleOverlayProps {
  save: PlayerSave;
  onClose: () => void;
  onOpenDiamondStore: () => void;
  onSpinGoldRoyale: (useTicket: boolean) => { reward: RoyaleRewardDef; duplicate: boolean } | { error: string };
  onToggleFadedRemove: (rewardId: string) => void;
  onResetFadedWheel: () => void;
  onSpinFadedWheel: () => { reward: RoyaleRewardDef; duplicate: boolean } | { error: string };
}

export const LuckRoyaleOverlay: React.FC<LuckRoyaleOverlayProps> = ({
  save,
  onClose,
  onOpenDiamondStore,
  onSpinGoldRoyale,
  onToggleFadedRemove,
  onResetFadedWheel,
  onSpinFadedWheel,
}) => {
  const [tab, setTab] = useState<RoyaleTab>('gold');
  const [spinning, setSpinning] = useState(false);
  const [reveal, setReveal] = useState<{ reward: RoyaleRewardDef; duplicate: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const lr = save.luckRoyale;
  const fadedRemoved = lr.fadedRemoved;
  const fadedClaimed = lr.fadedWon;
  const fadedRemaining = FADED_WHEEL_POOL.filter(
    (r) => !fadedRemoved.includes(r.id) && !fadedClaimed.includes(r.id)
  );
  const fadedTotalWeight = fadedRemaining.reduce((acc, r) => acc + r.weight, 0);
  const fadedStep = fadedClaimed.length;
  const fadedNextCost = FADED_WHEEL_COSTS[Math.min(fadedStep, FADED_WHEEL_COSTS.length - 1)] ?? 900;

  const goldTotalWeight = GOLD_ROYALE_POOL.reduce((acc, r) => acc + r.weight, 0);

  const runGoldSpin = (useTicket: boolean) => {
    if (spinning) return;
    setNotice(null);
    setSpinning(true);
    setTimeout(() => {
      const res = onSpinGoldRoyale(useTicket);
      setSpinning(false);
      if ('error' in res) setNotice(res.error);
      else setReveal(res);
    }, 650);
  };

  const runFadedSpin = () => {
    if (spinning) return;
    setNotice(null);
    setSpinning(true);
    setTimeout(() => {
      const res = onSpinFadedWheel();
      setSpinning(false);
      if ('error' in res) setNotice(res.error);
      else setReveal(res);
    }, 650);
  };

  const isComingSoonTab =
    tab === 'diamond' ||
    tab === 'weapon' ||
    tab === 'incubator' ||
    tab === 'token_tower' ||
    tab === 'selection';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/94 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/15 bg-slate-950 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Dices size={20} className="text-amber-400" />
          <div>
            <div className="font-display text-xl font-bold uppercase tracking-wider text-white leading-none">
              LUCK ROYALE
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400">
              Pity-Protected Offline Spin Vault
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold font-mono-hud text-amber-300">
            <Coins size={13} />
            {save.coins.toLocaleString()}
          </div>
          <div className="flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold font-mono-hud text-emerald-300">
            <Ticket size={13} />
            {save.goldRoyaleTickets}
          </div>
          <button
            onClick={onOpenDiamondStore}
            className="flex items-center gap-1.5 border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-xs font-bold font-mono-hud text-sky-200 hover:bg-sky-500/25"
          >
            <DiamondIcon size={14} />
            {save.diamonds}
          </button>
          <button onClick={onClose} className="border border-white/20 bg-slate-900 hover:bg-slate-800 p-1.5">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Royale Tabs */}
        <div className="w-40 sm:w-48 overflow-y-auto border-r border-white/15 bg-slate-950 p-2 space-y-1">
          {ROYALE_TABS.map((rt) => (
            <button
              key={rt.id}
              onClick={() => {
                setTab(rt.id);
                setNotice(null);
              }}
              className={`w-full text-left px-3 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-between transition ${
                tab === rt.id
                  ? rt.goldActive
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <span>{rt.label}</span>
              {!rt.goldActive && <Lock size={12} className="opacity-70" />}
            </button>
          ))}
        </div>

        {/* Main Panel */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {notice && (
            <div className="mb-4 border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
              {notice}
            </div>
          )}

          {tab === 'gold' && (
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-amber-500/35 bg-gradient-to-r from-amber-500/15 to-slate-900 p-4">
                <div>
                  <h2 className="font-display text-3xl font-bold uppercase text-white">GOLD ROYALE</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Use Gold Coins or Gold Royale Tickets. Guaranteed Epic+ reward every{' '}
                    <span className="font-mono-hud text-amber-300">{GOLD_ROYALE_PITY_MAX}</span> spins.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-widest text-slate-400">Pity Progress</div>
                  <div className="font-display text-2xl font-bold text-amber-300 font-mono-hud">
                    {lr.goldPity} / {GOLD_ROYALE_PITY_MAX}
                  </div>
                  <div className="mt-1 h-2 w-40 bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${Math.min(100, (lr.goldPity / GOLD_ROYALE_PITY_MAX) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {GOLD_ROYALE_POOL.map((r) => {
                  const pct = ((r.weight / goldTotalWeight) * 100).toFixed(1);
                  return (
                    <div
                      key={r.id}
                      className={`border p-3 bg-slate-900/90 transition ${
                        spinning ? 'border-amber-400/70 animate-pulse' : 'border-white/15'
                      }`}
                    >
                      <div
                        className="h-14 w-full border border-white/10"
                        style={{ background: `linear-gradient(135deg, ${r.color}, ${r.accent})` }}
                      />
                      <div
                        className="mt-2 text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: RARITY_COLORS[r.rarity] }}
                      >
                        {r.rarity} · {pct}%
                      </div>
                      <div className="font-display text-base font-bold uppercase text-white leading-tight">
                        {r.name}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => runGoldSpin(false)}
                  disabled={spinning || save.coins < GOLD_ROYALE_SPIN_COST}
                  className="bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 px-6 py-3 font-display text-xl font-bold uppercase tracking-wider text-slate-950 flex items-center gap-2 transition"
                >
                  <Coins size={18} />
                  {spinning ? 'Spinning...' : `Spin 1x (${GOLD_ROYALE_SPIN_COST} Gold)`}
                </button>
                <button
                  onClick={() => runGoldSpin(true)}
                  disabled={spinning || save.goldRoyaleTickets < 1}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 px-6 py-3 font-display text-xl font-bold uppercase tracking-wider text-white flex items-center gap-2 transition"
                >
                  <Ticket size={18} />
                  Use Ticket ({save.goldRoyaleTickets})
                </button>
              </div>
              <div className="text-[11px] text-slate-400">
                Duplicate items automatically convert into <strong className="text-rose-300">20 Duplicate Tokens</strong>.
              </div>
            </div>
          )}

          {tab === 'faded' && (
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border border-amber-500/35 bg-gradient-to-r from-amber-500/15 to-slate-900 p-4">
                <div>
                  <h2 className="font-display text-3xl font-bold uppercase text-white">FADED WHEEL</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Select <strong>2 rewards to remove</strong>, then spin non-repeating remaining prizes with Gold.
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-widest text-slate-400">Guaranteed Left</div>
                    <div className="font-display text-2xl font-bold font-mono-hud text-amber-300">
                      {fadedRemaining.length} / {FADED_WHEEL_POOL.length - 2}
                    </div>
                  </div>
                  <button
                    onClick={onResetFadedWheel}
                    className="border border-white/20 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-[11px] font-bold uppercase"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {FADED_WHEEL_POOL.map((r) => {
                  const removed = fadedRemoved.includes(r.id);
                  const claimed = fadedClaimed.includes(r.id);
                  const pct =
                    !removed && !claimed && fadedTotalWeight > 0
                      ? ((r.weight / fadedTotalWeight) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <button
                      key={r.id}
                      onClick={() => !claimed && fadedClaimed.length === 0 && onToggleFadedRemove(r.id)}
                      className={`text-left border p-2.5 transition relative ${
                        claimed
                          ? 'border-emerald-500/50 bg-emerald-950/30 opacity-60'
                          : removed
                          ? 'border-rose-500/60 bg-rose-950/30 opacity-55'
                          : spinning
                          ? 'border-amber-400/70 animate-pulse bg-slate-900'
                          : 'border-white/15 bg-slate-900 hover:border-amber-400/60'
                      }`}
                    >
                      <div
                        className="h-12 w-full border border-white/10"
                        style={{ background: `linear-gradient(135deg, ${r.color}, ${r.accent})` }}
                      />
                      <div
                        className="mt-1.5 text-[9px] font-bold uppercase tracking-widest"
                        style={{ color: RARITY_COLORS[r.rarity] }}
                      >
                        {r.rarity} · {pct}%
                      </div>
                      <div className="font-display text-sm font-bold uppercase text-white leading-tight">
                        {r.name}
                      </div>
                      {removed && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-[10px] font-black uppercase text-rose-300">
                          Removed
                        </div>
                      )}
                      {claimed && (
                        <div className="absolute right-1.5 top-1.5 bg-emerald-600 p-0.5 text-white">
                          <Check size={12} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={runFadedSpin}
                  disabled={
                    spinning ||
                    fadedRemoved.length < 2 ||
                    fadedRemaining.length === 0 ||
                    save.coins < fadedNextCost
                  }
                  className="bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 px-6 py-3 font-display text-xl font-bold uppercase tracking-wider text-slate-950 flex items-center gap-2 transition"
                >
                  <Coins size={18} />
                  {fadedRemoved.length < 2
                    ? `Select ${2 - fadedRemoved.length} to Remove First`
                    : fadedRemaining.length === 0
                    ? 'All Rewards Claimed'
                    : spinning
                    ? 'Spinning...'
                    : `Spin (${fadedNextCost} Gold)`}
                </button>
                <div className="text-[11px] text-slate-400">
                  Spin Costs: {FADED_WHEEL_COSTS.join(' → ')} Gold
                </div>
              </div>
            </div>
          )}

          {isComingSoonTab && (
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="border border-sky-400/40 bg-gradient-to-r from-sky-500/15 to-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 border border-sky-400/50 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300 mb-2">
                    <Lock size={11} /> Coming Soon — Diamonds Required
                  </div>
                  <h2 className="font-display text-3xl font-bold uppercase text-white">
                    {ROYALE_TABS.find((t) => t.id === tab)?.label}
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Preview upcoming rewards below. Diamond spins stay locked until the Diamond Store launches.
                  </p>
                </div>
                <button
                  onClick={onOpenDiamondStore}
                  className="bg-sky-500 hover:bg-sky-400 px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-slate-950 flex items-center gap-2 transition"
                >
                  <DiamondIcon size={18} />
                  Diamond Store
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {DIAMOND_ROYALE_PREVIEW_POOL.map((r) => (
                  <div key={r.id} className="border border-sky-400/20 bg-slate-900/90 p-3">
                    <div
                      className="h-16 w-full border border-white/10"
                      style={{ background: `linear-gradient(135deg, ${r.color}, ${r.accent})` }}
                    />
                    <div
                      className="mt-2 text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: RARITY_COLORS[r.rarity] }}
                    >
                      {r.rarity}
                    </div>
                    <div className="font-display text-base font-bold uppercase text-white leading-tight">
                      {r.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Spin Reward Reveal Popup */}
      {reveal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setReveal(null)}
        >
          <div
            className="w-full max-w-sm border border-amber-400/60 bg-slate-950 p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center mb-3">
              <Sparkles size={28} className="text-amber-400" />
            </div>
            <div
              className="text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ color: RARITY_COLORS[reveal.reward.rarity] }}
            >
              {reveal.reward.rarity} REWARD
            </div>
            <div
              className="mx-auto mt-3 h-24 w-full border border-white/20"
              style={{ background: `linear-gradient(135deg, ${reveal.reward.color}, ${reveal.reward.accent})` }}
            />
            <h3 className="mt-3 font-display text-3xl font-bold uppercase text-white">
              {reveal.reward.name}
            </h3>
            {reveal.duplicate && (
              <p className="mt-1.5 text-xs font-semibold text-rose-300">
                Already owned! Converted to +20 Duplicate Tokens.
              </p>
            )}
            <button
              onClick={() => setReveal(null)}
              className="mt-5 w-full bg-amber-500 hover:bg-amber-400 py-2.5 font-display text-lg font-bold uppercase text-slate-950"
            >
              Claim & Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
