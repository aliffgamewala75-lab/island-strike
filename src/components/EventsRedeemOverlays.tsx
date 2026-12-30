import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Clock,
  Coins,
  Gift,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { RARITY_COLORS } from '../game/catalog';
import {
  ACHIEVEMENTS,
  DAILY_MISSIONS,
  EXCHANGE_OFFERS,
  FREE_REWARD_TRACK,
  TOKEN_META,
  WEEKLY_LOGIN_REWARDS,
  WEEKLY_MISSIONS,
  todayKey,
} from '../game/economyCatalog';
import {
  AchievementDef,
  DailyMissionDef,
  ExchangeOfferDef,
  PlayerSave,
  TokenKey,
} from '../game/types';

function useCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const d = new Date(now);
  const nextMid = new Date(d);
  nextMid.setUTCHours(24, 0, 0, 0);
  const secDay = Math.max(0, Math.floor((nextMid.getTime() - now) / 1000));
  const h = Math.floor(secDay / 3600);
  const m = Math.floor((secDay % 3600) / 60);
  const s = secDay % 60;
  const dailyStr = `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  const daysLeft = 7 - d.getUTCDay();
  const weeklyStr = `${daysLeft}d ${String(h).padStart(2, '0')}h`;
  return { dailyStr, weeklyStr };
}

function getMissionProgress(save: PlayerSave, m: DailyMissionDef): number {
  if (m.period === 'daily') {
    switch (m.metric) {
      case 'matches': return save.dailyStats.matches;
      case 'kills': return save.dailyStats.kills;
      case 'survival': return save.dailyStats.survivalSec;
      case 'loot': return save.dailyStats.loot;
      case 'wins': return save.dailyStats.wins;
      default: return 0;
    }
  }
  switch (m.metric) {
    case 'matches': return save.weeklyStats.matches;
    case 'kills': return save.weeklyStats.kills;
    case 'br_wins': return save.weeklyStats.brWins;
    case 'cs_matches': return save.weeklyStats.csMatches;
    case 'rank_rp': return save.rankPoints;
    default: return 0;
  }
}

function getAchievementProgress(save: PlayerSave, a: AchievementDef): number {
  switch (a.metric) {
    case 'kills': return save.totalKills;
    case 'wins': return save.wins;
    case 'headshots': return save.totalHeadshots;
    case 'gloo': return save.totalGlooWalls;
    case 'level': return save.level;
    case 'skins': return save.unlockedSkins.length;
    case 'matches': return save.matchesPlayed;
    default: return 0;
  }
}

interface EventsOverlayProps {
  save: PlayerSave;
  initialTab?: 'daily' | 'weekly' | 'login' | 'achievements' | 'track' | 'exchange';
  onClose: () => void;
  onClaimDailyLogin: () => void;
  onClaimWeeklyLogin: () => void;
  onClaimMission: (m: DailyMissionDef) => void;
  onClaimAchievement: (a: AchievementDef) => void;
  onClaimRewardTrack: (step: number) => void;
  onExchangeOffer: (offer: ExchangeOfferDef) => string | null;
}

export const EventsOverlay: React.FC<EventsOverlayProps> = ({
  save,
  initialTab = 'daily',
  onClose,
  onClaimDailyLogin,
  onClaimWeeklyLogin,
  onClaimMission,
  onClaimAchievement,
  onClaimRewardTrack,
  onExchangeOffer,
}) => {
  const [tab, setTab] = useState(initialTab);
  const [msg, setMsg] = useState<string | null>(null);
  const { dailyStr, weeklyStr } = useCountdown();
  const today = todayKey();
  const dailyClaimed = save.dailyLoginClaimedDay === today;
  const weeklyClaimedToday = save.weeklyLoginLastDay === today;

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'daily', label: 'Daily Missions' },
    { id: 'weekly', label: 'Weekly Missions' },
    { id: 'login', label: 'Login Rewards' },
    { id: 'track', label: 'Reward Track' },
    { id: 'achievements', label: 'Achievements' },
    { id: 'exchange', label: 'Event Shop' },
  ];

  const renderMissions = (list: DailyMissionDef[]) => (
    <div className="space-y-2.5">
      {list.map((m) => {
        const prog = getMissionProgress(save, m);
        const pct = Math.min(100, Math.round((prog / m.target) * 100));
        const claimed =
          m.period === 'daily'
            ? save.claimedDailyMissions.includes(m.id)
            : save.claimedWeeklyMissions.includes(m.id);
        const ready = prog >= m.target && !claimed;

        return (
          <div
            key={m.id}
            className="border border-white/12 bg-slate-900/85 p-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex-1 min-w-[200px]">
              <div className="font-display text-lg font-bold uppercase text-white leading-tight">
                {m.title}
              </div>
              <div className="mt-1.5 h-2 w-full max-w-sm bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${ready ? 'bg-emerald-400' : 'bg-amber-500'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-mono-hud text-slate-400">
                <span>
                  {Math.min(prog, m.target)} / {m.target}
                </span>
                <span className="text-amber-300">+{m.goldReward} Gold</span>
                <span className="text-sky-300">+{m.xpReward} XP</span>
                <span className="text-orange-300">+{m.eventTokens} Tokens</span>
                {m.ticketReward ? <span className="text-emerald-300">+{m.ticketReward} Ticket</span> : null}
              </div>
            </div>

            {claimed ? (
              <span className="inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold uppercase text-emerald-300">
                <Check size={13} /> Claimed
              </span>
            ) : (
              <button
                onClick={() => onClaimMission(m)}
                disabled={!ready}
                className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  ready
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {ready ? 'Claim' : 'In Progress'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/94 text-slate-100">
      <div className="flex items-center justify-between border-b border-white/15 bg-slate-950 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <CalendarCheck size={20} className="text-amber-400" />
          <div>
            <div className="font-display text-xl font-bold uppercase tracking-wider text-white leading-none">
              EVENTS &amp; MISSIONS
            </div>
            <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-400 mt-0.5 font-mono-hud">
              <span className="flex items-center gap-1"><Clock size={10} /> Daily Reset: {dailyStr}</span>
              <span>Weekly Reset: {weeklyStr}</span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="border border-white/20 bg-slate-900 hover:bg-slate-800 p-1.5">
          <X size={18} />
        </button>
      </div>

      <div className="flex overflow-x-auto border-b border-white/10 bg-slate-950 px-3 py-1.5 gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setMsg(null);
            }}
            className={`whitespace-nowrap px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
              tab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 max-w-5xl w-full mx-auto">
        {msg && (
          <div className="mb-3 border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200">
            {msg}
          </div>
        )}

        {tab === 'daily' && renderMissions(DAILY_MISSIONS)}
        {tab === 'weekly' && renderMissions(WEEKLY_MISSIONS)}

        {tab === 'login' && (
          <div className="space-y-5">
            <div className="border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-display text-2xl font-bold uppercase text-white">Daily Check-In Bonus</div>
                <div className="text-xs text-amber-200">Claim +200 Gold, +60 XP &amp; +10 Event Tokens once per day.</div>
              </div>
              <button
                onClick={onClaimDailyLogin}
                disabled={dailyClaimed}
                className="bg-amber-500 hover:bg-amber-400 disabled:bg-emerald-700/60 disabled:text-emerald-100 px-5 py-2 text-xs font-bold uppercase tracking-wider text-slate-950"
              >
                {dailyClaimed ? 'Claimed Today' : 'Claim Daily'}
              </button>
            </div>

            <div>
              <h3 className="font-display text-xl font-bold uppercase text-white mb-2.5">7-Day Weekly Login Streak</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {WEEKLY_LOGIN_REWARDS.map((r) => {
                  const done = r.day <= save.weeklyLoginDay;
                  const isNext = r.day === save.weeklyLoginDay + 1 && !weeklyClaimedToday;
                  return (
                    <div
                      key={r.day}
                      className={`border p-3 text-center ${
                        done
                          ? 'border-emerald-500/50 bg-emerald-950/30'
                          : isNext
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-white/12 bg-slate-900/75'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{r.label}</div>
                      <div className="my-2 flex justify-center">
                        <Gift size={22} className={done ? 'text-emerald-400' : isNext ? 'text-amber-400' : 'text-slate-500'} />
                      </div>
                      <div className="text-xs font-mono-hud font-bold text-amber-300">+{r.gold}G</div>
                      <div className="text-[10px] font-mono-hud text-slate-300">+{r.tokens} Tok</div>
                      {r.ticket > 0 && <div className="text-[10px] text-emerald-300">+{r.ticket} Ticket</div>}
                      {done && <div className="mt-1 text-[10px] font-bold uppercase text-emerald-300">Claimed</div>}
                    </div>
                  );
                })}
              </div>
              <button
                onClick={onClaimWeeklyLogin}
                disabled={weeklyClaimedToday || save.weeklyLoginDay >= 7}
                className="mt-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 px-6 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-slate-950"
              >
                {save.weeklyLoginDay >= 7
                  ? 'All 7 Days Complete'
                  : weeklyClaimedToday
                  ? 'Come Back Tomorrow'
                  : `Claim Day ${save.weeklyLoginDay + 1} Reward`}
              </button>
            </div>
          </div>
        )}

        {tab === 'track' && (
          <div className="space-y-3">
            <div className="border border-white/15 bg-slate-900/80 p-3 text-xs text-slate-300">
              Total Matches Played: <strong className="text-white font-mono-hud">{save.matchesPlayed}</strong>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {FREE_REWARD_TRACK.map((node) => {
                const claimed = save.rewardTrackClaimed.includes(node.step);
                const ready = save.matchesPlayed >= node.reqMatches && !claimed;
                return (
                  <div
                    key={node.step}
                    className={`border p-4 flex flex-col justify-between ${
                      claimed
                        ? 'border-emerald-500/40 bg-emerald-950/25'
                        : ready
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-white/12 bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        Tier {node.step} · {node.reqMatches} Matches
                      </div>
                      <div className="mt-1 font-display text-2xl font-bold uppercase text-white">{node.label}</div>
                      <div className="text-[11px] font-mono-hud text-amber-300 mt-1">+{node.tokens} Event Tokens</div>
                    </div>
                    <button
                      onClick={() => onClaimRewardTrack(node.step)}
                      disabled={!ready}
                      className="mt-4 w-full py-2 text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950"
                    >
                      {claimed ? 'Claimed' : ready ? 'Claim Reward' : `Need ${node.reqMatches - save.matchesPlayed} More`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'achievements' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((a) => {
              const prog = getAchievementProgress(save, a);
              const claimed = save.claimedAchievements.includes(a.id);
              const ready = prog >= a.target && !claimed;
              return (
                <div key={a.id} className="border border-white/12 bg-slate-900/90 p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
                        <Trophy size={16} className="text-amber-400" />
                        {a.title}
                      </div>
                      <span className="font-mono-hud text-xs text-slate-300">
                        {Math.min(prog, a.target)}/{a.target}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{a.desc}</p>
                    <div className="mt-2 h-1.5 bg-slate-800">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${Math.min(100, (prog / a.target) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="text-[11px] font-mono-hud text-amber-300">
                      +{a.goldReward}G · +{a.xpReward}XP · +{a.tokensReward} Tok
                    </div>
                    <button
                      onClick={() => onClaimAchievement(a)}
                      disabled={!ready}
                      className="px-3 py-1 text-[11px] font-bold uppercase bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950"
                    >
                      {claimed ? 'Done' : ready ? 'Claim' : 'Locked'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'exchange' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TOKEN_META) as TokenKey[]).map((k) => (
                <div
                  key={k}
                  className="border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-mono-hud flex items-center gap-2"
                >
                  <span className="h-2.5 w-2.5" style={{ backgroundColor: TOKEN_META[k].color }} />
                  <span className="text-slate-300">{TOKEN_META[k].label}:</span>
                  <strong className="text-white">{save.tokens[k]}</strong>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {EXCHANGE_OFFERS.map((offer) => {
                const owned = Boolean(offer.skinId && save.unlockedSkins.includes(offer.skinId));
                const bal = save.tokens[offer.tokenType];
                return (
                  <div key={offer.id} className="border border-white/12 bg-slate-900 p-3 flex flex-col justify-between">
                    <div>
                      <div className="h-12 w-full border border-white/10" style={{ backgroundColor: offer.color }} />
                      <div
                        className="mt-2 text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: RARITY_COLORS[offer.rarity] }}
                      >
                        {offer.rarity}
                      </div>
                      <div className="font-display text-lg font-bold uppercase text-white">{offer.name}</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-hud font-bold" style={{ color: TOKEN_META[offer.tokenType].color }}>
                        {offer.cost} {offer.tokenType.toUpperCase()}
                      </span>
                      <button
                        onClick={() => {
                          const res = onExchangeOffer(offer);
                          if (res) setMsg(res);
                        }}
                        disabled={owned || bal < offer.cost}
                        className="px-3 py-1 text-[11px] font-bold uppercase bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950"
                      >
                        {owned ? 'Owned' : 'Exchange'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface RedeemOverlayProps {
  save: PlayerSave;
  onClose: () => void;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
  onExchangeOffer: (offer: ExchangeOfferDef) => string | null;
}

export const RedeemOverlay: React.FC<RedeemOverlayProps> = ({
  save,
  onClose,
  onRedeemCode,
  onExchangeOffer,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [exchangeMsg, setExchangeMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onRedeemCode(codeInput);
    setStatus(res);
    if (res.ok) setCodeInput('');
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/94 text-slate-100">
      <div className="flex items-center justify-between border-b border-white/15 bg-slate-950 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <KeyRound size={20} className="text-amber-400" />
          <div>
            <div className="font-display text-xl font-bold uppercase tracking-wider text-white leading-none">
              REDEEM &amp; EXCHANGE CENTER
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400">
              Offline Local Code Redemption &amp; Token Exchange
            </div>
          </div>
        </div>
        <button onClick={onClose} className="border border-white/20 bg-slate-900 hover:bg-slate-800 p-1.5">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-6">
        {/* Offline Redeem Code Input */}
        <form onSubmit={handleSubmit} className="border border-amber-500/40 bg-slate-900/90 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
            <ShieldAlert size={14} /> Offline Test Code Redemption
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Enter a locally configured reward code. Try{' '}
            <code className="bg-slate-800 px-1.5 py-0.5 text-amber-200 font-mono-hud">STRIKE-OFFLINE-2026</code>{' '}
            or <code className="bg-slate-800 px-1.5 py-0.5 text-amber-200 font-mono-hud">ISLAND-GOLD-PACK</code>.
            (<code className="bg-slate-800 px-1 text-slate-300 font-mono-hud">EXPIRED-TEST-01</code> tests expiry.)
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="ENTER CODE (E.G. STRIKE-OFFLINE-2026)"
              className="flex-1 min-w-[220px] border border-white/20 bg-slate-950 px-3 py-2.5 text-sm font-mono-hud uppercase text-white placeholder:text-slate-500 focus:border-amber-400 outline-none"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 px-6 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-slate-950"
            >
              Redeem
            </button>
          </div>
          {status && (
            <div
              className={`mt-3 border px-3 py-2 text-xs font-semibold ${
                status.ok
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
              }`}
            >
              {status.message}
            </div>
          )}
          <div className="mt-2 text-[10px] text-slate-500">
            Redeemed codes ({save.redeemedCodes.length}): {save.redeemedCodes.join(', ') || 'None yet'}
          </div>
        </form>

        {/* Token Balances */}
        <div>
          <h3 className="font-display text-xl font-bold uppercase text-white mb-2.5 flex items-center gap-2">
            <RefreshCw size={17} className="text-sky-400" /> Token Balances
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(Object.keys(TOKEN_META) as TokenKey[]).map((k) => (
              <div key={k} className="border border-white/12 bg-slate-900 p-3">
                <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: TOKEN_META[k].color }}>
                  {TOKEN_META[k].label}
                </div>
                <div className="mt-1 font-display text-2xl font-bold font-mono-hud text-white">
                  {save.tokens[k]}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-400 leading-snug">{TOKEN_META[k].desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Exchange Offers */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-xl font-bold uppercase text-white flex items-center gap-2">
              <Ticket size={17} className="text-amber-400" /> Token Exchange Shop
            </h3>
            {exchangeMsg && <span className="text-xs font-semibold text-amber-300">{exchangeMsg}</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {EXCHANGE_OFFERS.map((offer) => {
              const owned = Boolean(offer.skinId && save.unlockedSkins.includes(offer.skinId));
              const bal = save.tokens[offer.tokenType];
              return (
                <div key={offer.id} className="border border-white/12 bg-slate-900 p-3 flex flex-col justify-between">
                  <div>
                    <div className="h-12 w-full border border-white/10" style={{ backgroundColor: offer.color }} />
                    <div className="mt-2 font-display text-lg font-bold uppercase text-white">{offer.name}</div>
                    <div className="text-[10px] uppercase tracking-widest text-slate-400 flex items-center gap-1">
                      <Coins size={10} /> {TOKEN_META[offer.tokenType].label}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-mono-hud text-xs font-bold" style={{ color: TOKEN_META[offer.tokenType].color }}>
                      {offer.cost}
                    </span>
                    <button
                      onClick={() => {
                        const res = onExchangeOffer(offer);
                        if (res) setExchangeMsg(res);
                      }}
                      disabled={owned || bal < offer.cost}
                      className="px-3 py-1 text-[11px] font-bold uppercase bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950"
                    >
                      {owned ? 'Owned' : 'Exchange'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
