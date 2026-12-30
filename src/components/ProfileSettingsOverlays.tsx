import React, { useState } from 'react';
import {
  Crosshair,
  Heart,
  History,
  Settings,
  Sliders,
  ThumbsUp,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  HUD_LAYOUT_PRESETS,
  MODE_INFO,
  RARITY_COLORS,
  SKINS,
  WEAPONS,
  getRankInfo,
  xpRequiredForLevel,
} from '../game/catalog';
import { ACHIEVEMENTS, STORE_ITEMS } from '../game/economyCatalog';
import {
  DisplayQuality,
  GameSettings,
  HudLayoutPreset,
  LoadoutSelection,
  PlayerSave,
} from '../game/types';

interface ProfileOverlayProps {
  save: PlayerSave;
  onClose: () => void;
  onUpdateProfile: (patch: { playerName?: string; bio?: string }) => void;
  onUpdateLoadout: (patch: Partial<LoadoutSelection>) => void;
  onToggleWishlist: (itemId: string) => void;
}

export const ProfileOverlay: React.FC<ProfileOverlayProps> = ({
  save,
  onClose,
  onUpdateProfile,
  onUpdateLoadout,
  onToggleWishlist,
}) => {
  const [tab, setTab] = useState<'overview' | 'history' | 'stats' | 'weapons' | 'achievements' | 'wishlist'>('overview');
  const [nameDraft, setNameDraft] = useState(save.playerName);
  const [bioDraft, setBioDraft] = useState(save.bio);
  const [savedMsg, setSavedMsg] = useState(false);

  const rank = getRankInfo(save.rankPoints);
  const reqXp = xpRequiredForLevel(save.level);
  const kd = save.matchesPlayed > 0 ? (save.totalKills / Math.max(1, save.matchesPlayed - save.wins)).toFixed(2) : '0.00';
  const winRate = save.matchesPlayed > 0 ? Math.round((save.wins / save.matchesPlayed) * 100) : 0;
  const hsRate = save.totalKills > 0 ? Math.round((save.totalHeadshots / save.totalKills) * 100) : 0;

  const avatars = SKINS.filter((s) => s.slot === 'avatar' && save.unlockedSkins.includes(s.id));
  const banners = SKINS.filter((s) => s.slot === 'banner' && save.unlockedSkins.includes(s.id));
  const curAvatar = SKINS.find((s) => s.id === save.loadout.avatarId);
  const curBanner = SKINS.find((s) => s.id === save.loadout.bannerId);
  const wishItems = STORE_ITEMS.filter((i) => save.wishlist.includes(i.id));

  const saveBio = () => {
    onUpdateProfile({ playerName: nameDraft.trim() || save.playerName, bio: bioDraft.trim() });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1800);
  };

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'history', label: 'History' },
    { id: 'stats', label: 'Statistics' },
    { id: 'weapons', label: 'Weapon Collection' },
    { id: 'achievements', label: 'Achievements' },
    { id: 'wishlist', label: `Wishlist (${wishItems.length})` },
  ];

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/94 text-slate-100">
      <div className="flex items-center justify-between border-b border-white/15 bg-slate-950 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <User size={20} className="text-amber-400" />
          <div>
            <div className="font-display text-xl font-bold uppercase tracking-wider text-white leading-none">
              OPERATOR PROFILE
            </div>
            <div className="text-[10px] font-mono-hud uppercase tracking-widest text-slate-400">
              ID: {save.playerId}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="border border-white/20 bg-slate-900 hover:bg-slate-800 p-1.5">
          <X size={18} />
        </button>
      </div>

      {/* Banner Card */}
      <div
        className="border-b border-white/15 px-5 py-4 flex flex-wrap items-center justify-between gap-4"
        style={{
          background: curBanner
            ? `linear-gradient(105deg, ${curBanner.primaryColor} 0%, ${curBanner.accentColor}55 100%)`
            : 'linear-gradient(105deg, #1e293b 0%, #0f172a 100%)',
        }}
      >
        <div className="flex items-center gap-3.5">
          <div
            className="h-14 w-14 border-2 border-amber-400 flex items-center justify-center font-display text-2xl font-bold text-white"
            style={{ backgroundColor: curAvatar?.primaryColor ?? '#334155' }}
          >
            {save.playerName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="font-display text-3xl font-bold uppercase text-white leading-none">{save.playerName}</div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-mono-hud text-slate-200">
              <span>LVL {save.level}</span>
              <span>{save.xp}/{reqXp} XP</span>
              <span style={{ color: rank.color }}>{rank.divisionLabel} ({save.rankPoints} RP)</span>
              <span className="flex items-center gap-1"><ThumbsUp size={12} className="text-amber-300" /> {save.likes}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex overflow-x-auto border-b border-white/10 bg-slate-950 px-3 py-1.5 gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
              tab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 max-w-5xl w-full mx-auto">
        {tab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-white/12 bg-slate-900 p-4 space-y-3">
              <h3 className="font-display text-xl font-bold uppercase text-white">Identity &amp; Bio</h3>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Nickname</label>
                <input
                  value={nameDraft}
                  maxLength={18}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="mt-1 w-full border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Bio</label>
                <textarea
                  value={bioDraft}
                  maxLength={120}
                  rows={2}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="mt-1 w-full border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 outline-none resize-none"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={saveBio}
                  className="bg-amber-500 hover:bg-amber-400 px-4 py-1.5 text-xs font-bold uppercase text-slate-950"
                >
                  Save Profile
                </button>
                {savedMsg && <span className="text-xs text-emerald-300">Saved locally!</span>}
              </div>
            </div>

            <div className="border border-white/12 bg-slate-900 p-4 space-y-3">
              <h3 className="font-display text-xl font-bold uppercase text-white">Showcase &amp; Cosmetics</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Showcase Character</label>
                  <select
                    value={save.loadout.characterId}
                    onChange={(e) => onUpdateLoadout({ characterId: e.target.value })}
                    className="mt-1 w-full border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
                  >
                    {CHARACTERS.filter((c) => save.unlockedCharacters.includes(c.id)).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Showcase Weapon</label>
                  <select
                    value={save.loadout.lobbyWeaponId}
                    onChange={(e) => onUpdateLoadout({ lobbyWeaponId: e.target.value })}
                    className="mt-1 w-full border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
                  >
                    {WEAPONS.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Avatar</label>
                  <select
                    value={save.loadout.avatarId}
                    onChange={(e) => onUpdateLoadout({ avatarId: e.target.value })}
                    className="mt-1 w-full border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
                  >
                    {avatars.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Banner</label>
                  <select
                    value={save.loadout.bannerId}
                    onChange={(e) => onUpdateLoadout({ bannerId: e.target.value })}
                    className="mt-1 w-full border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
                  >
                    {banners.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'stats' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Matches', val: save.matchesPlayed },
              { label: 'BOOYAH Wins', val: save.wins },
              { label: 'Win Rate', val: `${winRate}%` },
              { label: 'K/D Ratio', val: kd },
              { label: 'Eliminations', val: save.totalKills },
              { label: 'Headshots', val: save.totalHeadshots },
              { label: 'HS Rate', val: `${hsRate}%` },
              { label: 'Total Damage', val: save.totalDamage.toLocaleString() },
              { label: 'Gloo Walls', val: save.totalGlooWalls },
              { label: 'Loot Picked', val: save.totalLootCollected },
              { label: 'Best Rank RP', val: save.rankPoints },
              { label: 'Owned Skins', val: save.unlockedSkins.length },
            ].map((s) => (
              <div key={s.label} className="border border-white/12 bg-slate-900 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{s.label}</div>
                <div className="mt-1 font-display text-3xl font-bold font-mono-hud text-white">{s.val}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-2">
            {save.matchHistory.length === 0 ? (
              <div className="border border-white/10 bg-slate-900 p-6 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
                <History size={24} className="text-slate-600" />
                No matches recorded yet. Drop into an island to build your history!
              </div>
            ) : (
              save.matchHistory.map((h) => (
                <div key={h.id} className="border border-white/12 bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className={`font-display text-lg font-bold uppercase mr-2 ${h.result === 'victory' ? 'text-amber-400' : 'text-rose-400'}`}>
                      {h.result === 'victory' ? 'BOOYAH!' : `#${h.placement}/${h.totalParticipants}`}
                    </span>
                    <span className="text-slate-200 font-semibold">{MODE_INFO[h.mode]?.label ?? h.mode}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono-hud text-slate-300">
                    <span>{h.kills} Kills</span>
                    <span>{h.damage} DMG</span>
                    <span className="text-amber-300">+{h.coinsEarned}G</span>
                    <span className={h.rankDelta >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
                      {h.rankDelta >= 0 ? `+${h.rankDelta}` : h.rankDelta} RP
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'weapons' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {WEAPONS.map((w) => {
              const selected = save.loadout.lobbyWeaponId === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => onUpdateLoadout({ lobbyWeaponId: w.id })}
                  className={`text-left border p-2.5 transition ${
                    selected ? 'border-amber-400 bg-amber-500/10' : 'border-white/12 bg-slate-900 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-400">{w.category}</span>
                    <Crosshair size={12} className={selected ? 'text-amber-400' : 'text-slate-600'} />
                  </div>
                  <div className="font-display text-base font-bold uppercase text-white mt-0.5">{w.name}</div>
                  <div className="text-[10px] font-mono-hud text-slate-400 mt-1">
                    DMG {w.damage} · MAG {w.magSize}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'achievements' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ACHIEVEMENTS.map((a) => {
              const done = save.claimedAchievements.includes(a.id);
              return (
                <div key={a.id} className="border border-white/12 bg-slate-900 p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-bold uppercase text-white flex items-center gap-1.5">
                      <Trophy size={14} className={done ? 'text-amber-400' : 'text-slate-500'} />
                      {a.title}
                    </div>
                    <div className="text-[11px] text-slate-400">{a.desc}</div>
                  </div>
                  <span className={`text-[10px] font-bold uppercase ${done ? 'text-emerald-300' : 'text-slate-500'}`}>
                    {done ? 'Claimed' : 'Pending'}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'wishlist' && (
          <div>
            {wishItems.length === 0 ? (
              <div className="border border-white/10 bg-slate-900 p-6 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
                <Heart size={24} className="text-slate-600" />
                Your wishlist is empty. Tap the heart icon on any Store item to bookmark it here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {wishItems.map((it) => (
                  <div key={it.id} className="border border-white/12 bg-slate-900 p-3 flex flex-col justify-between">
                    <div>
                      <div
                        className="h-12 w-full border border-white/10"
                        style={{ background: `linear-gradient(135deg, ${it.primaryColor}, ${it.accentColor})` }}
                      />
                      <div className="mt-2 text-[10px] font-bold uppercase" style={{ color: RARITY_COLORS[it.rarity] }}>
                        {it.rarity}
                      </div>
                      <div className="font-display text-lg font-bold uppercase text-white">{it.name}</div>
                    </div>
                    <button
                      onClick={() => onToggleWishlist(it.id)}
                      className="mt-2 w-full border border-rose-500/40 bg-rose-500/15 py-1 text-[10px] font-bold uppercase text-rose-200"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface SettingsOverlayProps {
  save: PlayerSave;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSave: () => void;
  onOpenCustomHud?: () => void;
}

export const SettingsOverlay: React.FC<SettingsOverlayProps> = ({
  save,
  onClose,
  onUpdateSettings,
  onResetSave,
  onOpenCustomHud,
}) => {
  const [tab, setTab] = useState<'basic' | 'sensitivity' | 'controls' | 'pickup' | 'display' | 'sound' | 'other'>('basic');
  const [confirmReset, setConfirmReset] = useState(false);
  const s = save.settings;

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'basic', label: 'Basic' },
    { id: 'sensitivity', label: 'Sensitivity' },
    { id: 'controls', label: 'Controls' },
    { id: 'pickup', label: 'Auto Pickup' },
    { id: 'display', label: 'Display' },
    { id: 'sound', label: 'Sound' },
    { id: 'other', label: 'Other' },
  ];

  const Slider = ({
    label,
    value,
    min,
    max,
    step = 0.05,
    onChange,
    display,
  }: {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (v: number) => void;
    display?: string;
  }) => (
    <div className="border border-white/10 bg-slate-900/80 p-3">
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="font-semibold text-slate-200">{label}</span>
        <span className="font-mono-hud text-amber-300 font-bold">{display ?? value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-amber-500"
      />
    </div>
  );

  const Toggle = ({
    label,
    checked,
    onChange,
  }: {
    label: string;
    checked: boolean;
    onChange: (v: boolean) => void;
  }) => (
    <button
      onClick={() => onChange(!checked)}
      className="border border-white/10 bg-slate-900/80 p-3 flex items-center justify-between text-left"
    >
      <span className="text-xs font-semibold text-slate-200">{label}</span>
      <span
        className={`px-2.5 py-0.5 text-[10px] font-bold uppercase ${
          checked ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-300'
        }`}
      >
        {checked ? 'ON' : 'OFF'}
      </span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/94 text-slate-100">
      <div className="flex items-center justify-between border-b border-white/15 bg-slate-950 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Settings size={20} className="text-amber-400" />
          <div>
            <div className="font-display text-xl font-bold uppercase tracking-wider text-white leading-none">
              SETTINGS
            </div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400">
              All preferences saved locally on device
            </div>
          </div>
        </div>
        <button onClick={onClose} className="border border-white/20 bg-slate-900 hover:bg-slate-800 p-1.5">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-36 sm:w-44 border-r border-white/15 bg-slate-950 p-2 space-y-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full text-left px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
                tab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-3xl space-y-3">
          {tab === 'basic' && (
            <div className="space-y-3">
              <div className="border border-white/10 bg-slate-900 p-3 flex items-center justify-between">
                <span className="text-xs font-semibold">Language</span>
                <select
                  value={s.language}
                  onChange={(e) => onUpdateSettings({ language: e.target.value as GameSettings['language'] })}
                  className="bg-slate-950 border border-white/15 px-3 py-1.5 text-xs text-white"
                >
                  <option value="English">English</option>
                  <option value="Urdu">Urdu</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Spanish">Spanish</option>
                </select>
              </div>
              <div className="border border-white/10 bg-slate-900 p-3 text-xs text-slate-300 space-y-1">
                <div><strong>Player ID:</strong> <span className="font-mono-hud">{save.playerId}</span></div>
                <div><strong>Storage Mode:</strong> Offline Browser Save (localStorage)</div>
                <div><strong>BR Bot Count:</strong> {s.brBotCount}</div>
              </div>
              <Slider
                label="BR Total Bots"
                value={s.brBotCount}
                min={10}
                max={49}
                step={1}
                display={`${s.brBotCount}`}
                onChange={(v) => onUpdateSettings({ brBotCount: Math.round(v) })}
              />
            </div>
          )}

          {tab === 'sensitivity' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Slider label="General" value={s.sensitivity} min={0.2} max={2.5} onChange={(v) => onUpdateSettings({ sensitivity: v })} />
              <Slider label="Red Dot" value={s.sensRedDot} min={0.2} max={2.5} onChange={(v) => onUpdateSettings({ sensRedDot: v })} />
              <Slider label="2x Scope" value={s.sens2x} min={0.2} max={2.5} onChange={(v) => onUpdateSettings({ sens2x: v })} />
              <Slider label="4x Scope" value={s.sens4x} min={0.2} max={2.5} onChange={(v) => onUpdateSettings({ sens4x: v })} />
              <Slider label="Sniper Scope" value={s.sensSniper} min={0.2} max={2.5} onChange={(v) => onUpdateSettings({ sensSniper: v })} />
              <Slider label="Free Look" value={s.sensFreeLook} min={0.2} max={2.5} onChange={(v) => onUpdateSettings({ sensFreeLook: v })} />
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-3">
              <div className="border border-white/10 bg-slate-900 p-3 flex items-center justify-between">
                <span className="text-xs font-semibold">Aim Precision</span>
                <select
                  value={s.aimPrecision}
                  onChange={(e) => onUpdateSettings({ aimPrecision: e.target.value as GameSettings['aimPrecision'] })}
                  className="bg-slate-950 border border-white/15 px-3 py-1.5 text-xs text-white"
                >
                  <option value="default">Default</option>
                  <option value="precise">Precise on Scope</option>
                  <option value="full_control">Full Control</option>
                </select>
              </div>
              <div className="border border-white/10 bg-slate-900 p-3 flex items-center justify-between">
                <span className="text-xs font-semibold">Left Fire Button</span>
                <select
                  value={s.leftFireButton}
                  onChange={(e) => onUpdateSettings({ leftFireButton: e.target.value as GameSettings['leftFireButton'] })}
                  className="bg-slate-950 border border-white/15 px-3 py-1.5 text-xs text-white"
                >
                  <option value="always">Always</option>
                  <option value="scope_only">Scope Only</option>
                  <option value="off">Off</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Toggle label="Quick Weapon Switch" checked={s.quickWeaponSwitch} onChange={(v) => onUpdateSettings({ quickWeaponSwitch: v })} />
                <Toggle label="Quick Reload" checked={s.quickReload} onChange={(v) => onUpdateSettings({ quickReload: v })} />
                <Slider label="HUD Opacity" value={s.hudOpacity} min={0.4} max={1.0} display={`${Math.round(s.hudOpacity * 100)}%`} onChange={(v) => onUpdateSettings({ hudOpacity: v })} />
                <Slider label="HUD Button Size" value={s.hudButtonScale} min={0.75} max={1.3} display={`${Math.round(s.hudButtonScale * 100)}%`} onChange={(v) => onUpdateSettings({ hudButtonScale: v })} />
              </div>

              <div className="border border-amber-500/35 bg-slate-900 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase text-white">HUD Layout Preset</div>
                    <div className="text-[10px] text-slate-400">
                      Active: {s.hudPreset.replace('_', '-').toUpperCase()}
                    </div>
                  </div>
                  {onOpenCustomHud && (
                    <button
                      type="button"
                      onClick={onOpenCustomHud}
                      className="flex items-center gap-1.5 bg-amber-500 px-3.5 py-2 text-xs font-black uppercase text-slate-950 hover:bg-amber-400"
                    >
                      <Sliders size={14} />
                      <span>Custom HUD</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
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
                      onClick={() =>
                        onUpdateSettings({
                          hudPreset: p.id as HudLayoutPreset,
                          hudLayout: structuredClone(HUD_LAYOUT_PRESETS[p.id]),
                        })
                      }
                      className={`py-2 text-[11px] font-bold uppercase border ${
                        s.hudPreset === p.id
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-white/15 bg-slate-800 text-slate-300 hover:border-amber-400/60'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'pickup' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Toggle label="Master Auto Pickup" checked={s.autoPickup} onChange={(v) => onUpdateSettings({ autoPickup: v })} />
                <Toggle label="Weapons" checked={s.autoPickupWeapons} onChange={(v) => onUpdateSettings({ autoPickupWeapons: v })} />
                <Toggle label="Armor & Helmets" checked={s.autoPickupArmor} onChange={(v) => onUpdateSettings({ autoPickupArmor: v })} />
                <Toggle label="Ammo" checked={s.autoPickupAmmo} onChange={(v) => onUpdateSettings({ autoPickupAmmo: v })} />
                <Toggle label="Medkits" checked={s.autoPickupMedkits} onChange={(v) => onUpdateSettings({ autoPickupMedkits: v })} />
                <Toggle label="Grenades & Smokes" checked={s.autoPickupGrenades} onChange={(v) => onUpdateSettings({ autoPickupGrenades: v })} />
                <Toggle label="Gloo Walls" checked={s.autoPickupGloo} onChange={(v) => onUpdateSettings({ autoPickupGloo: v })} />
              </div>
              <div className="border border-white/10 bg-slate-900 p-3 flex items-center justify-between">
                <span className="text-xs font-semibold">Auto Pickup Speed</span>
                <select
                  value={s.autoPickupSpeed}
                  onChange={(e) => onUpdateSettings({ autoPickupSpeed: e.target.value as 'normal' | 'fast' })}
                  className="bg-slate-950 border border-white/15 px-3 py-1.5 text-xs text-white"
                >
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                </select>
              </div>
            </div>
          )}

          {tab === 'display' && (
            <div className="space-y-3">
              <div className="border border-white/10 bg-slate-900 p-3">
                <div className="text-xs font-semibold mb-2">Display Quality</div>
                <div className="grid grid-cols-4 gap-2">
                  {(['smooth', 'standard', 'ultra', 'max'] as DisplayQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() =>
                        onUpdateSettings({
                          displayQuality: q,
                          graphics: q === 'smooth' ? 'low' : q === 'standard' ? 'medium' : 'ultra',
                        })
                      }
                      className={`py-2 text-xs font-bold uppercase ${
                        s.displayQuality === q ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="border border-white/10 bg-slate-900 p-3">
                  <div className="text-xs font-semibold mb-2">FPS Cap</div>
                  <div className="flex gap-2">
                    {[30, 60].map((fps) => (
                      <button
                        key={fps}
                        onClick={() => onUpdateSettings({ fpsCap: fps as 30 | 60 })}
                        className={`flex-1 py-1.5 text-xs font-bold ${s.fpsCap === fps ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                      >
                        {fps} FPS
                      </button>
                    ))}
                  </div>
                </div>
                <div className="border border-white/10 bg-slate-900 p-3">
                  <div className="text-xs font-semibold mb-2">Shadow Quality</div>
                  <select
                    value={s.shadowQuality}
                    onChange={(e) => onUpdateSettings({ shadowQuality: e.target.value as GameSettings['shadowQuality'] })}
                    className="w-full bg-slate-950 border border-white/15 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="off">Off</option>
                    <option value="low">Low</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="border border-white/10 bg-slate-900 p-3">
                  <div className="text-xs font-semibold mb-2">Texture Quality</div>
                  <select
                    value={s.textureQuality}
                    onChange={(e) => onUpdateSettings({ textureQuality: e.target.value as GameSettings['textureQuality'] })}
                    className="w-full bg-slate-950 border border-white/15 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="low">Low</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {tab === 'sound' && (
            <div className="space-y-3">
              <Slider label="Master SFX Volume" value={s.sfxVolume} min={0} max={1} display={`${Math.round(s.sfxVolume * 100)}%`} onChange={(v) => onUpdateSettings({ sfxVolume: v })} />
              <Slider label="Music Volume" value={s.musicVolume} min={0} max={1} display={`${Math.round(s.musicVolume * 100)}%`} onChange={(v) => onUpdateSettings({ musicVolume: v })} />
              <Slider label="Voice Volume" value={s.voiceVolume} min={0} max={1} display={`${Math.round(s.voiceVolume * 100)}%`} onChange={(v) => onUpdateSettings({ voiceVolume: v })} />
            </div>
          )}

          {tab === 'other' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Toggle label="Vibration Feedback" checked={s.vibration} onChange={(v) => onUpdateSettings({ vibration: v })} />
                <Toggle label="In-App Notifications" checked={s.notificationsEnabled} onChange={(v) => onUpdateSettings({ notificationsEnabled: v })} />
              </div>
              <div className="border border-white/10 bg-slate-900 p-3 text-xs text-slate-400">
                <strong className="text-slate-200">Privacy &amp; Offline Notice:</strong> ISLAND STRIKE stores progress locally in your browser via <code className="font-mono-hud">localStorage</code>. No account data or payment information is collected or sent externally.
              </div>
              <div className="border border-rose-500/40 bg-rose-950/20 p-3 flex items-center justify-between gap-3">
                <div className="text-xs text-rose-200">Reset all local save progress back to defaults?</div>
                {confirmReset ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        onResetSave();
                        setConfirmReset(false);
                      }}
                      className="bg-rose-600 hover:bg-rose-500 px-3 py-1 text-xs font-bold uppercase text-white"
                    >
                      Confirm Reset
                    </button>
                    <button
                      onClick={() => setConfirmReset(false)}
                      className="bg-slate-800 px-3 py-1 text-xs font-bold uppercase text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="border border-rose-500/50 bg-rose-500/20 px-3 py-1 text-xs font-bold uppercase text-rose-200"
                  >
                    Reset Save
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
