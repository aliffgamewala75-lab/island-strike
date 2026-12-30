import { useEffect, useState } from 'react';
import {
  Play,
  Settings,
  User,
  Users,
  PawPrint,
  Shirt,
  Crosshair,
  Map as MapIcon,
  Wrench,
  ChevronLeft,
  Coins,
  Gem,
  Trophy,
  Check,
  Lock,
  Trash2,
  Plus,
  Mail,
  Sparkles,
  Target,
  Calendar,
  Medal,
  Palette,
  Award,
  Smile,
  Swords,
  Bell,
  ShoppingBag,
  Dices,
  KeyRound,
} from 'lucide-react';
import { DiamondIcon } from './DiamondStoreModal';
import {
  BOT_DIFFICULTY_ORDER,
  CHARACTERS,
  EMOTES,
  LEVEL_MILESTONES,
  LOCAL_EVENTS,
  MAPS,
  MAP_DICT,
  MAX_LEVEL,
  MISSIONS,
  MODE_INFO,
  PETS,
  RANKED_UNLOCK_LEVEL,
  RANK_STAGES,
  RARITY_COLORS,
  SIMULATED_GM_LEADERBOARD,
  SKINS,
  WEAPONS,
  WEAPON_CATEGORY_LABELS,
  getRankInfo,
  getScaledBotDifficulty,
  xpRequiredForLevel,
} from '../game/catalog';
import {
  BotDifficulty,
  CosmeticSlot,
  CustomMapPreset,
  EmoteId,
  GameMode,
  GameSettings,
  GraphicsQuality,
  LoadoutSelection,
  MapId,
  PlayerSave,
  ScreenId,
  SkinItem,
  WeaponCategory,
} from '../game/types';

interface LobbyOverlaysProps {
  screen: ScreenId;
  save: PlayerSave;
  selectedMode: GameMode;
  selectedMap: MapId;
  difficulty: BotDifficulty;
  activePresetId: string | null;
  onNavigate: (s: ScreenId) => void;
  onSelectMode: (m: GameMode) => void;
  onSelectMap: (id: MapId) => void;
  onSelectDifficulty: (d: BotDifficulty) => void;
  onSelectPreset: (preset: CustomMapPreset | null) => void;
  onStartMatch: (overrideMode?: GameMode, overridePreset?: CustomMapPreset | null) => void;
  onUpdateLoadout: (patch: Partial<LoadoutSelection>) => void;
  onBuySkin: (skin: SkinItem) => void;
  onBuyEmote: (emoteId: EmoteId) => void;
  onPlayEmote: (emoteId: EmoteId) => void;
  onClaimMission: (missionId: string) => void;
  onClaimEvent: (eventId: string) => void;
  onClaimMail: (mailId: string) => void;
  onClaimMilestone: (level: number) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateName: (name: string) => void;
  onSavePreset: (preset: CustomMapPreset) => void;
  onDeletePreset: (id: string) => void;
  onResetSave: () => void;
  onOpenDiamondStore: () => void;
  onMarkNotificationsRead: () => void;
}

const VAULT_SLOTS: { slot: CosmeticSlot; label: string }[] = [
  { slot: 'outfit', label: 'Outfits' },
  { slot: 'bundle', label: 'Bundles' },
  { slot: 'headgear', label: 'Helmets' },
  { slot: 'mask', label: 'Masks' },
  { slot: 'backpack', label: 'Backpacks' },
  { slot: 'shoes', label: 'Shoes' },
  { slot: 'parachute', label: 'Parachutes' },
  { slot: 'gloo_wall', label: 'Gloo Walls' },
  { slot: 'pet', label: 'Pet Skins' },
  { slot: 'banner', label: 'Banners' },
  { slot: 'avatar', label: 'Avatars' },
];

const WEAPON_CATS: WeaponCategory[] = [
  'ar',
  'smg',
  'shotgun',
  'sniper',
  'lmg',
  'pistol',
  'special',
  'melee',
];

function isSkinEquipped(loadout: LoadoutSelection, skin: SkinItem): boolean {
  switch (skin.slot) {
    case 'weapon':
      return loadout.weaponSkinId === skin.id;
    case 'outfit':
    case 'bundle':
      return loadout.outfitSkinId === skin.id;
    case 'headgear':
      return loadout.headgearSkinId === skin.id;
    case 'mask':
      return loadout.maskSkinId === skin.id;
    case 'backpack':
      return loadout.backpackSkinId === skin.id;
    case 'shoes':
      return loadout.shoesSkinId === skin.id;
    case 'parachute':
      return loadout.parachuteSkinId === skin.id;
    case 'gloo_wall':
      return loadout.glooSkinId === skin.id;
    case 'pet':
      return loadout.petSkinId === skin.id;
    case 'banner':
      return loadout.bannerId === skin.id;
    case 'avatar':
      return loadout.avatarId === skin.id;
    default:
      return false;
  }
}

function getEquipPatch(skin: SkinItem): Partial<LoadoutSelection> {
  switch (skin.slot) {
    case 'weapon':
      return { weaponSkinId: skin.id };
    case 'outfit':
    case 'bundle':
      return { outfitSkinId: skin.id };
    case 'headgear':
      return { headgearSkinId: skin.id };
    case 'mask':
      return { maskSkinId: skin.id };
    case 'backpack':
      return { backpackSkinId: skin.id };
    case 'shoes':
      return { shoesSkinId: skin.id };
    case 'parachute':
      return { parachuteSkinId: skin.id };
    case 'gloo_wall':
      return { glooSkinId: skin.id };
    case 'pet':
      return { petSkinId: skin.id };
    case 'banner':
      return { bannerId: skin.id };
    case 'avatar':
      return { avatarId: skin.id };
    default:
      return {};
  }
}

function getMissionProgress(save: PlayerSave, metric: string): number {
  switch (metric) {
    case 'kills':
      return save.totalKills;
    case 'matches':
      return save.matchesPlayed;
    case 'wins':
      return save.wins;
    case 'damage':
      return save.totalDamage;
    case 'headshots':
      return save.totalHeadshots;
    case 'gloo':
      return save.totalGlooWalls;
    default:
      return 0;
  }
}

export function LobbyOverlays({
  screen,
  save,
  selectedMode,
  selectedMap,
  difficulty,
  activePresetId,
  onNavigate,
  onSelectMode,
  onSelectMap,
  onSelectDifficulty,
  onSelectPreset,
  onStartMatch,
  onUpdateLoadout,
  onBuySkin,
  onBuyEmote,
  onPlayEmote,
  onClaimMission,
  onClaimEvent,
  onClaimMail,
  onClaimMilestone,
  onUpdateSettings,
  onUpdateName,
  onSavePreset,
  onDeletePreset,
  onResetSave,
  onOpenDiamondStore,
  onMarkNotificationsRead,
}: LobbyOverlaysProps) {
  const [loadingPct, setLoadingPct] = useState(0);
  const [vaultSlot, setVaultSlot] = useState<CosmeticSlot>('outfit');
  const [weaponCat, setWeaponCat] = useState<WeaponCategory>('ar');
  const [activeEmoteMenu, setActiveEmoteMenu] = useState(false);

  // Custom preset form state
  const [cpName, setCpName] = useState('Coastal Rush');
  const [cpMap, setCpMap] = useState<MapId>('solara');
  const [cpBots, setCpBots] = useState(24);
  const [cpDiff, setCpDiff] = useState<BotDifficulty>('normal');
  const [cpZone, setCpZone] = useState(1.3);
  const [cpWeapon, setCpWeapon] = useState('m4a1');
  const [cpLowG, setCpLowG] = useState(false);

  useEffect(() => {
    if (screen !== 'loading') return;
    setLoadingPct(0);
    const id = window.setInterval(() => {
      setLoadingPct((p) => {
        if (p >= 100) {
          window.clearInterval(id);
          onNavigate('lobby');
          return 100;
        }
        return p + 14;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [screen, onNavigate]);

  const brRank = getRankInfo(save.rankPoints);
  const csRank = getRankInfo(save.csRankPoints);
  const xpReq = xpRequiredForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / Math.max(1, xpReq)) * 100));
  const rankedUnlocked = save.level >= RANKED_UNLOCK_LEVEL;
  const unreadMail = save.mail.filter((m) => !m.claimed).length;
  const bannerSkin = SKINS.find((s) => s.id === save.loadout.bannerId) ?? SKINS.find((s) => s.slot === 'banner')!;
  const avatarSkin = SKINS.find((s) => s.id === save.loadout.avatarId) ?? SKINS.find((s) => s.slot === 'avatar')!;
  const autoBotDiff = getScaledBotDifficulty(save.level, save.rankPoints);
  const modeInfo = MODE_INFO[selectedMode] ?? MODE_INFO.br_solo;
  const mapDef = MAP_DICT[selectedMap] ?? MAP_DICT.solara;
  const isBrRankedGroup =
    selectedMode === 'br_ranked_solo' ||
    selectedMode === 'br_ranked_duo' ||
    selectedMode === 'br_ranked_squad';
  const isBrGroup =
    selectedMode === 'br_solo' ||
    selectedMode === 'br_duo' ||
    selectedMode === 'br_squad' ||
    isBrRankedGroup;

  // --- STARTUP SPLASH ---
  if (screen === 'startup') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 bg-gradient-to-t from-[#0b0f14]/90 via-transparent to-[#0b0f14]/55">
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span className="font-mono-hud tracking-widest uppercase text-amber-400">
            Offline 3D Survival Shooter
          </span>
          <span className="font-mono-hud text-slate-400">
            59 Weapons · 10 Rank Stages · Level 1–100
          </span>
        </div>

        <div className="flex flex-col items-start gap-4 max-w-xl">
          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight leading-none text-white drop-shadow-2xl">
            ISLAND <span className="text-amber-400">STRIKE</span>
          </h1>
          <p className="text-sm text-slate-200 max-w-md drop-shadow">
            Sculpted 3D operators, realistic foliage and PBR islands, 59 weapons, Gloo Walls,
            drivable vehicles, and progressive AI bots built for offline landscape mobile play.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('loading')}
            className="pointer-events-auto tac-btn flex items-center gap-3 rounded-lg bg-amber-500 px-10 py-3.5 font-display text-xl font-bold text-slate-950 shadow-2xl hover:bg-amber-400"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>ENTER LOBBY</span>
          </button>
        </div>
      </div>
    );
  }

  // --- LOADING SCREEN ---
  if (screen === 'loading') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0b0f14] p-6">
        <h2 className="font-display text-4xl font-bold tracking-wide text-white">
          ISLAND <span className="text-amber-400">STRIKE</span>
        </h2>
        <p className="mt-2 text-xs text-slate-400">
          Loading realistic PBR textures, sculpted operator, and 59-weapon armory...
        </p>
        <div className="mt-6 h-2 w-72 overflow-hidden rounded bg-slate-800">
          <div
            className="h-full bg-amber-400 transition-all duration-75"
            style={{ width: `${Math.min(100, loadingPct)}%` }}
          />
        </div>
        <div className="mt-2 font-mono-hud text-xs text-amber-300">
          {Math.min(100, loadingPct)}%
        </div>
      </div>
    );
  }

  // --- FREE FIRE-INSPIRED MAIN 3D LOBBY ---
  if (screen === 'lobby') {
    const squadValue =
      selectedMode === 'br_duo' || selectedMode === 'br_ranked_duo'
        ? 'duo'
        : selectedMode === 'br_squad' || selectedMode === 'br_ranked_squad'
        ? 'squad'
        : 'solo';

    const setSquadSize = (sz: 'solo' | 'duo' | 'squad') => {
      if (isBrRankedGroup) {
        onSelectMode(
          sz === 'duo'
            ? 'br_ranked_duo'
            : sz === 'squad'
            ? 'br_ranked_squad'
            : 'br_ranked_solo'
        );
      } else {
        onSelectMode(
          sz === 'duo' ? 'br_duo' : sz === 'squad' ? 'br_squad' : 'br_solo'
        );
      }
    };

    const quickModeRight: { label: string; mode?: GameMode; nav?: ScreenId; locked?: boolean; badge?: string }[] = [
      { label: 'BR Classic', mode: 'br_solo' },
      { label: 'BR Ranked', mode: 'br_ranked_solo', locked: !rankedUnlocked, badge: rankedUnlocked ? brRank.divisionLabel : `Lv.${RANKED_UNLOCK_LEVEL}` },
      { label: 'Clash Squad', mode: 'clash_squad' },
      { label: 'CS Ranked', mode: 'cs_ranked', locked: !rankedUnlocked, badge: rankedUnlocked ? csRank.divisionLabel : `Lv.${RANKED_UNLOCK_LEVEL}` },
      { label: 'Lone Wolf', mode: 'lone_wolf_1v1' },
      { label: 'Training', mode: 'training' },
      { label: 'Custom Room', nav: 'custom' },
      { label: 'All Modes', nav: 'modes' },
    ];

    return (
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden safe-pad">
        {/* TOP BAR: Banner/Avatar, Level+XP, Rank, Gold, Gems, Mail, Settings */}
        <div className="absolute inset-x-2.5 top-2 sm:inset-x-3 sm:top-2.5 z-20 flex items-start justify-between gap-2">
          {/* Player Identity Card */}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="pointer-events-auto tac-panel-strong tac-btn flex items-center gap-2 rounded-lg p-1 sm:p-1.5 pr-2.5 sm:pr-3 text-left overflow-hidden relative shrink-0"
            style={{
              borderColor: bannerSkin.accentColor + '55',
              background: `linear-gradient(120deg, ${bannerSkin.primaryColor}ee 0%, #0f172aee 100%)`,
            }}
          >
            <div
              className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-md border font-display text-base sm:text-lg font-bold text-white"
              style={{
                backgroundColor: avatarSkin.primaryColor,
                borderColor: avatarSkin.accentColor,
              }}
            >
              {save.playerName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-[96px] sm:min-w-[116px]">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs sm:text-sm font-bold text-white leading-tight truncate max-w-[80px] sm:max-w-[90px]">
                  {save.playerName}
                </span>
                <span className="font-mono-hud text-[9px] sm:text-[10px] text-amber-300">
                  Lv.{save.level}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[9px] sm:text-[10px]">
                <span style={{ color: brRank.color }} className="font-semibold">
                  {brRank.divisionLabel}
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono-hud text-slate-300">{save.rankPoints} RP</span>
              </div>
              <div className="mt-0.5 sm:mt-1 h-1 w-full overflow-hidden rounded bg-slate-800/90">
                <div className="h-full bg-amber-400" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </button>

          {/* Right Top Resources & Controls */}
          <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="pointer-events-auto tac-panel tac-btn flex items-center gap-1 rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-[11px] hover:border-amber-400"
              title="Local Offline Leaderboard"
            >
              <Award className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline font-semibold">Ranks</span>
            </button>
            <div className="tac-panel flex items-center gap-1 rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 font-mono-hud text-[11px] sm:text-xs text-amber-300">
              <Coins className="h-3.5 w-3.5" />
              <span>{save.coins.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={onOpenDiamondStore}
              aria-label="Open Diamond Store Coming Soon"
              className="pointer-events-auto tac-panel tac-btn flex items-center gap-1 rounded-md border-sky-400/55 bg-sky-950/60 hover:bg-sky-900/70 px-2 py-1 sm:px-2.5 sm:py-1.5 font-mono-hud text-[11px] sm:text-xs text-sky-200"
            >
              <DiamondIcon size={14} />
              <span className="font-bold text-white">{save.diamonds}</span>
              <span className="ml-0.5 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-sm bg-sky-500 text-slate-950 font-black leading-none text-[10px]">
                +
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onMarkNotificationsRead();
                onNavigate('notifications');
              }}
              className="pointer-events-auto relative tac-panel tac-btn flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md hover:border-amber-400"
              aria-label="Notifications"
            >
              <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-200" />
              {save.notifications.filter((n) => !n.read).length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sky-500 px-1 font-mono-hud text-[9px] font-bold text-slate-950">
                  {save.notifications.filter((n) => !n.read).length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mail')}
              className="pointer-events-auto relative tac-panel tac-btn flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md hover:border-amber-400"
              aria-label="Mail"
            >
              <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-200" />
              {unreadMail > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono-hud text-[9px] font-bold text-slate-950">
                  {unreadMail}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="pointer-events-auto tac-panel tac-btn flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md hover:border-amber-400"
              aria-label="Settings"
            >
              <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-200" />
            </button>
          </div>
        </div>

        {/* LEFT TACTICAL MENU (Independently scrollable so it never pushes START off-screen) */}
        <div className="pointer-events-auto absolute left-2.5 sm:left-3 top-[58px] sm:top-[68px] bottom-[56px] sm:bottom-[64px] w-[112px] sm:w-[132px] overflow-y-auto flex flex-col gap-1 pr-0.5 z-20">
          {[
            { id: 'store' as ScreenId, label: 'Store', icon: ShoppingBag },
            { id: 'luck_royale' as ScreenId, label: 'Luck Royale', icon: Dices },
            { id: 'skills' as ScreenId, label: 'Skills', icon: Sparkles },
            { id: 'characters' as ScreenId, label: 'Characters', icon: Users },
            { id: 'pets' as ScreenId, label: 'Pets', icon: PawPrint },
            { id: 'evo_weapons' as ScreenId, label: 'Evo Guns', icon: Award },
            { id: 'loadout' as ScreenId, label: 'Loadout', icon: Medal },
            { id: 'emotes' as ScreenId, label: 'Emotes', icon: Smile },
            { id: 'guild' as ScreenId, label: 'Guild', icon: Swords },
            { id: 'craftland' as ScreenId, label: 'Craftland', icon: Wrench },
            { id: 'training_hub' as ScreenId, label: 'Training', icon: Target },
            { id: 'vault' as ScreenId, label: 'Vault', icon: Shirt },
            { id: 'armory' as ScreenId, label: 'Armory', icon: Crosshair },
            { id: 'events' as ScreenId, label: 'Events', icon: Calendar },
            { id: 'missions' as ScreenId, label: 'Missions', icon: Target },
            { id: 'honor' as ScreenId, label: 'Honor', icon: Trophy },
            { id: 'redeem' as ScreenId, label: 'Redeem', icon: KeyRound },
            { id: 'profile' as ScreenId, label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`tac-panel tac-btn shrink-0 flex items-center gap-1.5 sm:gap-2 rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-[11px] font-semibold hover:border-amber-400 ${
                  item.id === 'store' || item.id === 'luck_royale'
                    ? 'border-amber-400/50 text-amber-200'
                    : 'text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* RIGHT MODE MENU (Independently scrollable, stops safely above pinned START button!) */}
        <div className="pointer-events-auto absolute right-2.5 sm:right-3 top-[58px] sm:top-[68px] bottom-[114px] sm:bottom-[152px] w-[124px] sm:w-[152px] overflow-y-auto flex flex-col gap-1 pl-0.5 z-20">
          {quickModeRight.map((item) => {
            const isActive = item.mode && selectedMode === item.mode;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.nav) {
                    onNavigate(item.nav);
                  } else if (item.mode) {
                    if (item.locked) return;
                    onSelectMode(item.mode);
                  }
                }}
                className={`tac-btn shrink-0 flex items-center justify-between gap-1 rounded-md px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-[11px] font-semibold border ${
                  isActive
                    ? 'tac-panel-strong border-amber-400 text-amber-300'
                    : 'tac-panel border-slate-500/30 text-slate-100 hover:border-amber-400'
                } ${item.locked ? 'opacity-65' : ''}`}
              >
                <span className="truncate flex items-center gap-1">
                  {item.locked && <Lock className="h-3 w-3 text-slate-400" />}
                  {item.label}
                </span>
                {item.badge && (
                  <span className="font-mono-hud text-[8px] sm:text-[9px] text-amber-300 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* BOTTOM-LEFT: Playable Lobby Emotes */}
        <div className="pointer-events-auto fixed left-2.5 sm:left-3 bottom-2.5 sm:bottom-3 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveEmoteMenu((v) => !v)}
            className={`tac-panel tac-btn flex items-center gap-1.5 rounded-md px-2.5 py-2 text-[11px] sm:text-xs font-semibold ${
              activeEmoteMenu ? 'border-amber-400 text-amber-300' : 'text-slate-100'
            }`}
          >
            <Smile className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
            <span>Emotes</span>
          </button>
          <div className="hidden lg:flex items-center gap-1">
            {EMOTES.filter((e) => save.unlockedEmotes.includes(e.id)).map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => onPlayEmote(e.id)}
                className="tac-panel tac-btn rounded-md px-2.5 py-2 text-[11px] font-medium hover:border-amber-400"
              >
                {e.name}
              </button>
            ))}
          </div>
          {activeEmoteMenu && (
            <div className="tac-panel-strong absolute bottom-11 left-0 flex flex-wrap gap-1.5 rounded-lg p-2 min-w-[210px] z-40">
              {EMOTES.map((e) => {
                const owned = save.unlockedEmotes.includes(e.id);
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      if (owned) onPlayEmote(e.id);
                      else onNavigate('collection');
                      setActiveEmoteMenu(false);
                    }}
                    className="tac-panel tac-btn rounded px-2.5 py-1.5 text-[11px] hover:border-amber-400"
                  >
                    {e.name} {!owned && '· Locked'}
                  </button>
                );
              })}
            </div>
          )}
          <span className="hidden xl:inline text-[10px] text-slate-400 ml-1">
            Drag to rotate · Offline AI ({save.settings.autoScaleDifficulty ? autoBotDiff : difficulty})
          </span>
        </div>

        {/* COMPACT SELECT MAP STRIP (Positioned cleanly above bottom bar on taller viewports; compact card always visible bottom-right above START) */}
        <div className="pointer-events-auto hidden md:flex fixed right-2.5 sm:right-3 bottom-[74px] sm:bottom-[76px] z-20 flex-col gap-1 w-[460px] lg:w-[540px]">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <MapIcon className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-display text-[11px] font-bold uppercase tracking-widest text-white drop-shadow">
                SELECT MAP
              </span>
              <span className="text-[10px] font-semibold text-amber-300 drop-shadow">
                · {mapDef.name}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('maps')}
              className="text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:text-amber-300 drop-shadow"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {MAPS.map((m) => {
              const isSelected = selectedMap === m.id;
              const isDisabled = Boolean(m.comingSoon);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (!isDisabled) onSelectMap(m.id);
                  }}
                  className={`group relative overflow-hidden rounded-md border text-left transition-all duration-150 ${
                    isSelected
                      ? 'border-amber-400 bg-slate-950/90 shadow-[0_0_12px_rgba(245,158,11,0.45)] ring-1 ring-amber-400/70'
                      : isDisabled
                      ? 'border-slate-700/80 bg-slate-950/75 opacity-60 cursor-not-allowed'
                      : 'border-white/25 bg-slate-950/75 hover:border-amber-300/80'
                  }`}
                >
                  <div className="relative h-10 lg:h-12 w-full overflow-hidden bg-slate-900">
                    {m.previewImage ? (
                      <img
                        src={m.previewImage}
                        alt={m.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="h-full w-full"
                        style={{
                          background: `linear-gradient(135deg, ${m.groundBase}, ${m.waterColor})`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                    {isSelected && (
                      <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-amber-500 text-slate-950 shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                    {isDisabled && (
                      <span className="absolute inset-0 flex items-center justify-center bg-slate-950/65 text-[8px] font-black uppercase tracking-wider text-amber-300">
                        Soon
                      </span>
                    )}
                  </div>
                  <div className="px-1.5 py-0.5 flex items-center justify-between gap-1">
                    <span
                      className={`font-display text-[10px] font-bold leading-tight truncate ${
                        isSelected ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {m.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-sm px-1 py-0.5 text-[7px] font-black uppercase ${
                        isDisabled
                          ? 'bg-slate-800 text-slate-400'
                          : isSelected
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/15 text-white'
                      }`}
                    >
                      {isSelected ? 'ON' : 'SET'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PERMANENTLY PINNED BOTTOM-RIGHT LAUNCH BAR (Always visible whether Mobile View is ON or OFF!) */}
        <div className="pointer-events-auto fixed right-2.5 sm:right-3 bottom-2.5 sm:bottom-3 z-40 flex flex-col items-end gap-1.5">
          {/* On compact mobile screens where the 4-card strip hides, show a direct Selected Map switcher right above START */}
          <button
            type="button"
            onClick={() => onNavigate('maps')}
            className="md:hidden tac-panel tac-btn flex items-center gap-1.5 rounded-md border-amber-400/60 px-2 py-1 text-left hover:border-amber-400"
          >
            {mapDef.previewImage && (
              <img
                src={mapDef.previewImage}
                alt={mapDef.name}
                className="h-6 w-9 rounded object-cover border border-white/20 shrink-0"
              />
            )}
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1 text-[8px] font-bold uppercase text-amber-300">
                <MapIcon className="h-2.5 w-2.5" />
                <span>SELECT MAP</span>
              </div>
              <div className="font-display text-[11px] font-bold text-white truncate max-w-[96px]">
                {mapDef.name}
              </div>
            </div>
          </button>

          <div className="flex items-end gap-1.5 sm:gap-2">
            {/* Desktop/Tablet Selected Map button */}
            <button
              type="button"
              onClick={() => onNavigate('maps')}
              className="hidden md:flex tac-panel tac-btn items-center gap-2 rounded-lg border-amber-400/50 px-2.5 py-1.5 text-left hover:border-amber-400"
            >
              {mapDef.previewImage && (
                <img
                  src={mapDef.previewImage}
                  alt={mapDef.name}
                  className="h-8 w-12 rounded object-cover border border-white/20 shrink-0"
                />
              )}
              <div className="min-w-[84px]">
                <div className="flex items-center gap-1 text-[9px] font-bold uppercase text-amber-300">
                  <MapIcon className="h-2.5 w-2.5" />
                  <span>Map</span>
                </div>
                <div className="font-display text-xs sm:text-sm font-bold text-white leading-tight truncate max-w-[100px]">
                  {mapDef.name}
                </div>
              </div>
            </button>

            {/* Solo / Duo / Squad toggle when in Battle Royale */}
            {isBrGroup && (
              <div className="tac-panel flex rounded-lg p-0.5 text-[10px] sm:text-[11px] font-semibold">
                {(['solo', 'duo', 'squad'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSquadSize(sz)}
                    className={`rounded px-1.5 sm:px-2.5 py-1.5 uppercase transition-colors ${
                      squadValue === sz
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            )}

            {/* Mode + Selected Map indicator + ALWAYS-VISIBLE START button */}
            <button
              type="button"
              onClick={() => onStartMatch()}
              data-testid="lobby-start-button"
              className="tac-btn flex items-center gap-2 sm:gap-3 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-5 sm:px-9 py-2 sm:py-2.5 font-display text-lg sm:text-2xl font-black tracking-wider text-slate-950 shadow-[0_6px_24px_rgba(245,158,11,0.5)] border border-amber-300 hover:from-amber-400 hover:to-orange-400 active:scale-[0.98] transition-all shrink-0"
            >
              <div className="text-left leading-none">
                <div className="text-[8px] sm:text-[9px] font-sans font-extrabold uppercase tracking-wider text-slate-950/85 truncate max-w-[115px] sm:max-w-[160px]">
                  {modeInfo.short} · {mapDef.name}
                </div>
                <div>START</div>
              </div>
              <Play className="h-5 w-5 sm:h-6 sm:w-6 fill-current shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Shared sub-panel header
  const SubHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <div className="flex items-center justify-between border-b border-slate-700/70 pb-3 mb-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('lobby')}
          className="tac-panel tac-btn flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold hover:border-amber-400"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Lobby</span>
        </button>
        <div>
          <h2 className="font-display text-2xl font-bold leading-none text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 font-mono-hud text-xs">
        <span className="tac-panel flex items-center gap-1 rounded px-2 py-1 text-amber-300">
          <Coins className="h-3.5 w-3.5" /> {save.coins}
        </span>
        <span className="tac-panel flex items-center gap-1 rounded px-2 py-1 text-cyan-300">
          <Gem className="h-3.5 w-3.5" /> {save.gems}
        </span>
      </div>
    </div>
  );

  // --- ALL MODES PANEL ---
  if (screen === 'modes') {
    const modeList: GameMode[] = [
      'br_solo', 'br_duo', 'br_squad',
      'br_ranked_solo', 'br_ranked_duo', 'br_ranked_squad',
      'clash_squad', 'cs_ranked',
      'lone_wolf_1v1', 'lone_wolf_2v2',
      'training', 'custom',
    ];
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Game Modes" subtitle="Offline matches powered by 8-tier progressive AI bots" />
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-400 mr-1">Bot Tier:</span>
              {BOT_DIFFICULTY_ORDER.map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={save.settings.autoScaleDifficulty}
                  onClick={() => onSelectDifficulty(d)}
                  className={`rounded px-2 py-1 text-[11px] font-semibold uppercase border ${
                    (save.settings.autoScaleDifficulty ? autoBotDiff : difficulty) === d
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'tac-panel border-slate-700 text-slate-300'
                  } disabled:opacity-65`}
                >
                  {d}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={save.settings.autoScaleDifficulty}
                onChange={(e) => onUpdateSettings({ autoScaleDifficulty: e.target.checked })}
                className="accent-amber-500"
              />
              <span>Auto-Scale ({autoBotDiff})</span>
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto hud-scroll pr-1">
            {modeList.map((m) => {
              const info = MODE_INFO[m];
              const locked = Boolean(info.ranked && !rankedUnlocked);
              const selected = selectedMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    if (m === 'custom') onNavigate('custom');
                    else {
                      onSelectMode(m);
                      onNavigate('lobby');
                    }
                  }}
                  className={`tac-btn rounded-lg p-3 text-left border ${
                    selected
                      ? 'tac-panel-strong border-amber-400'
                      : 'tac-panel border-slate-700 hover:border-amber-400/70'
                  } disabled:opacity-50`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-white">
                      {info.label}
                    </span>
                    {locked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    ) : info.ranked ? (
                      <Swords className="h-3.5 w-3.5 text-amber-400" />
                    ) : null}
                  </div>
                  <div className="text-[10px] text-amber-300 font-mono-hud mt-0.5">
                    {locked ? `Unlocks at Level ${RANKED_UNLOCK_LEVEL}` : info.players}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{info.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- MAPS PANEL ---
  if (screen === 'maps') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/86 p-4">
        <div className="tac-panel-strong w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl p-5">
          <SubHeader
            title="SELECT MAP"
            subtitle={`Selected: ${mapDef.name} (${mapDef.subtitle}) · Saved locally on device`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 overflow-y-auto hud-scroll pr-1">
            {MAPS.map((m) => {
              const active = selectedMap === m.id;
              const disabled = Boolean(m.comingSoon);
              return (
                <div
                  key={m.id}
                  className={`group overflow-hidden rounded-xl border transition-all ${
                    active
                      ? 'border-amber-400 bg-slate-900/95 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                      : 'tac-panel border-slate-700 hover:border-amber-400/70'
                  } ${disabled ? 'opacity-65' : ''}`}
                >
                  <div className="relative h-36 w-full overflow-hidden bg-slate-900">
                    {m.previewImage ? (
                      <img
                        src={m.previewImage}
                        alt={m.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="h-full w-full"
                        style={{
                          background: `linear-gradient(135deg, ${m.groundBase}, ${m.waterColor})`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/35" />
                    <div className="absolute left-3 top-2.5 flex items-center gap-1.5">
                      <span className="rounded bg-slate-950/80 border border-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        {m.subtitle}
                      </span>
                    </div>
                    {active && (
                      <span className="absolute right-3 top-2.5 flex items-center gap-1 rounded bg-amber-500 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950 shadow">
                        <Check className="h-3 w-3 stroke-[3]" />
                        Selected
                      </span>
                    )}
                    {disabled && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/65">
                        <span className="border border-amber-400/60 bg-slate-950/90 px-3 py-1 font-display text-sm font-bold uppercase tracking-wider text-amber-300">
                          Coming Soon
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-bold text-white leading-tight">
                        {m.name}
                      </h3>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          if (!disabled) {
                            onSelectMap(m.id);
                            onNavigate('lobby');
                          }
                        }}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-black uppercase tracking-wider transition ${
                          disabled
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : active
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/15 text-white hover:bg-amber-500 hover:text-slate-950'
                        }`}
                      >
                        {disabled ? 'Coming Soon' : active ? 'Selected' : 'Select'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">{m.description}</p>
                    <div className="mt-2.5 flex flex-wrap gap-1 text-[10px] text-slate-300">
                      {m.pois.map((p) => (
                        <span
                          key={p.id}
                          className="rounded border border-white/10 bg-slate-950/80 px-1.5 py-0.5"
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- ARMORY (ALL 59 WEAPONS WITH LIVE 3D PREVIEW) ---
  if (screen === 'armory') {
    const filtered = WEAPONS.filter((w) => w.category === weaponCat);
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-end bg-transparent p-3 sm:p-5 pointer-events-none">
        <div className="pointer-events-auto tac-panel-strong w-full max-w-2xl max-h-[92vh] flex flex-col rounded-xl p-4">
          <SubHeader
            title={`Armory · ${WEAPONS.length} Weapons`}
            subtitle="Click any weapon to preview it live in your 3D operator's hands"
          />
          <div className="flex flex-wrap gap-1.5 mb-3">
            {WEAPON_CATS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setWeaponCat(cat)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold border ${
                  weaponCat === cat
                    ? 'bg-amber-500 border-amber-400 text-slate-950'
                    : 'tac-panel border-slate-700 text-slate-300 hover:border-amber-400'
                }`}
              >
                {WEAPON_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto hud-scroll pr-1">
            {filtered.map((w) => {
              const equipped = save.loadout.lobbyWeaponId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onUpdateLoadout({ lobbyWeaponId: w.id })}
                  className={`tac-btn rounded-lg p-3 text-left border ${
                    equipped ? 'border-amber-400 bg-amber-500/15' : 'tac-panel border-slate-700 hover:border-amber-400/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-display text-base font-bold text-white">{w.name}</div>
                    {equipped && <Check className="h-4 w-4 text-amber-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{w.description}</p>
                  <div className="mt-2 grid grid-cols-4 gap-1 font-mono-hud text-[10px] text-slate-300">
                    <div>DMG {w.damage}{w.pellets > 1 ? `x${w.pellets}` : ''}</div>
                    <div>ROF {w.fireRate}</div>
                    <div>MAG {w.magSize}</div>
                    <div>RNG {w.range}m</div>
                  </div>
                  {(w.explosive || w.dual || w.healsAlly) && (
                    <div className="mt-1 text-[10px] font-semibold text-amber-300">
                      {w.explosive ? 'Explosive Splash' : w.dual ? 'Dual Wield' : 'Heals Allies'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- WEAPON SKINS (LIVE 3D PREVIEW) ---
  if (screen === 'weapon_skins') {
    const skins = SKINS.filter((s) => s.slot === 'weapon');
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-end bg-transparent p-3 sm:p-5 pointer-events-none">
        <div className="pointer-events-auto tac-panel-strong w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Weapon Skins" subtitle="Applied across all 59 weapons in lobby and gameplay" />
          <div className="grid grid-cols-1 gap-2.5 overflow-y-auto hud-scroll">
            {skins.map((skin) => {
              const owned = save.unlockedSkins.includes(skin.id);
              const equipped = isSkinEquipped(save.loadout, skin);
              const curr = skin.currency ?? 'gold';
              const canAfford = curr === 'gems' ? save.gems >= skin.cost : save.coins >= skin.cost;
              return (
                <div
                  key={skin.id}
                  className={`tac-panel rounded-lg p-3 border flex items-center justify-between gap-3 ${
                    equipped ? 'border-amber-400' : 'border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-md border border-slate-600" style={{ background: `linear-gradient(135deg, ${skin.primaryColor}, ${skin.accentColor})` }} />
                    <div>
                      <div className="font-display text-base font-bold text-white" style={{ color: RARITY_COLORS[skin.rarity] }}>
                        {skin.name}
                      </div>
                      <div className="text-[11px] text-slate-400">{skin.description}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => (owned ? onUpdateLoadout(getEquipPatch(skin)) : onBuySkin(skin))}
                    className={`tac-btn rounded-md px-3 py-1.5 text-xs font-bold shrink-0 ${
                      equipped
                        ? 'bg-emerald-600 text-white'
                        : owned
                        ? 'bg-slate-700 text-white hover:bg-slate-600'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40'
                    }`}
                  >
                    {equipped ? 'Equipped' : owned ? 'Equip' : `${skin.cost} ${curr === 'gems' ? 'Gems' : 'Gold'}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- CHARACTERS ---
  if (screen === 'characters') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-end bg-transparent p-3 sm:p-5 pointer-events-none">
        <div className="pointer-events-auto tac-panel-strong w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Characters" subtitle="Select your sculpted 3D operator and active tactical ability" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto hud-scroll">
            {CHARACTERS.map((c) => {
              const selected = save.loadout.characterId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onUpdateLoadout({ characterId: c.id })}
                  className={`tac-btn rounded-lg p-3 text-left border ${
                    selected ? 'border-amber-400 bg-amber-500/15' : 'tac-panel border-slate-700 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-white">{c.name}</span>
                    {selected && <Check className="h-4 w-4 text-amber-400" />}
                  </div>
                  <div className="text-[11px] font-semibold" style={{ color: c.secondaryColor }}>
                    {c.title} · {c.abilityName}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{c.abilityDesc}</p>
                  <div className="mt-1 font-mono-hud text-[10px] text-slate-400">
                    Duration {c.abilityDuration}s · Cooldown {c.abilityCooldown}s
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- PETS ---
  if (screen === 'pets') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-end bg-transparent p-3 sm:p-5 pointer-events-none">
        <div className="pointer-events-auto tac-panel-strong w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Companion Pets" subtitle="Follows beside you in the lobby and during matches" />
          <div className="grid grid-cols-1 gap-2.5 overflow-y-auto hud-scroll">
            {PETS.map((pet) => {
              const selected = save.loadout.petId === pet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  onClick={() => onUpdateLoadout({ petId: pet.id })}
                  className={`tac-btn rounded-lg p-3.5 text-left border flex items-center justify-between ${
                    selected ? 'border-amber-400 bg-amber-500/15' : 'tac-panel border-slate-700 hover:border-amber-400'
                  }`}
                >
                  <div>
                    <div className="font-display text-lg font-bold text-white">{pet.name}</div>
                    <div className="text-xs font-semibold text-amber-300">{pet.perkTitle}</div>
                    <div className="text-[11px] text-slate-300">{pet.perkDesc}</div>
                  </div>
                  {selected && <Check className="h-5 w-5 text-amber-400" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- VAULT & CUSTOMIZATION ---
  if (screen === 'vault') {
    const items = SKINS.filter((s) => s.slot === vaultSlot);
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-end bg-transparent p-3 sm:p-5 pointer-events-none">
        <div className="pointer-events-auto tac-panel-strong w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Vault & Customization" subtitle="Outfits, bundles, helmets, masks, shoes, backpacks, parachutes & banners" />
          <div className="flex flex-wrap gap-1.5 mb-3">
            {VAULT_SLOTS.map((vs) => (
              <button
                key={vs.slot}
                type="button"
                onClick={() => setVaultSlot(vs.slot)}
                className={`rounded px-2.5 py-1 text-[11px] font-semibold border ${
                  vaultSlot === vs.slot
                    ? 'bg-amber-500 border-amber-400 text-slate-950'
                    : 'tac-panel border-slate-700 text-slate-300'
                }`}
              >
                {vs.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto hud-scroll">
            {items.map((skin) => {
              const owned = save.unlockedSkins.includes(skin.id);
              const equipped = isSkinEquipped(save.loadout, skin);
              const curr = skin.currency ?? 'gold';
              const canAfford = curr === 'gems' ? save.gems >= skin.cost : save.coins >= skin.cost;
              return (
                <div
                  key={skin.id}
                  className={`tac-panel rounded-lg p-3 border flex flex-col justify-between gap-2 ${
                    equipped ? 'border-amber-400' : 'border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-9 w-9 rounded border border-slate-600 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${skin.primaryColor}, ${skin.accentColor})` }}
                    />
                    <div>
                      <div className="font-display text-sm font-bold" style={{ color: RARITY_COLORS[skin.rarity] }}>
                        {skin.name}
                      </div>
                      <div className="text-[10px] text-slate-400">{skin.description}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => (owned ? onUpdateLoadout(getEquipPatch(skin)) : onBuySkin(skin))}
                    className={`tac-btn rounded py-1.5 text-xs font-bold ${
                      equipped
                        ? 'bg-emerald-600 text-white'
                        : owned
                        ? 'bg-slate-700 text-white hover:bg-slate-600'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40'
                    }`}
                  >
                    {equipped ? 'Equipped' : owned ? 'Equip' : `Unlock · ${skin.cost} ${curr === 'gems' ? 'Gems' : 'Gold'}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- COLLECTION (Emotes, Parachutes, Gloo Walls, Banners) ---
  if (screen === 'collection') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl p-5 overflow-y-auto hud-scroll">
          <SubHeader title="Collection" subtitle="Unlock emotes and review your equipped cosmetics" />
          <h3 className="font-display text-lg font-bold text-amber-300 mb-2">Lobby Emotes</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
            {EMOTES.map((em) => {
              const owned = save.unlockedEmotes.includes(em.id);
              const canAfford = save.coins >= em.cost;
              return (
                <div key={em.id} className="tac-panel rounded-lg p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-bold text-white">{em.name}</div>
                    <p className="text-[11px] text-slate-400">{em.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => {
                      if (owned) {
                        onPlayEmote(em.id);
                        onNavigate('lobby');
                      } else {
                        onBuyEmote(em.id);
                      }
                    }}
                    className={`tac-btn rounded py-1.5 text-xs font-bold ${
                      owned ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-amber-500 text-slate-950 disabled:opacity-40'
                    }`}
                  >
                    {owned ? 'Preview in Lobby' : `${em.cost} Gold`}
                  </button>
                </div>
              );
            })}
          </div>
          <h3 className="font-display text-lg font-bold text-amber-300 mb-2">Unlocked Items</h3>
          <div className="text-xs text-slate-300">
            Owned Cosmetics: <span className="font-mono-hud text-amber-300">{save.unlockedSkins.length}/{SKINS.length}</span> ·
            Unlocked Emotes: <span className="font-mono-hud text-amber-300">{save.unlockedEmotes.length}/{EMOTES.length}</span> ·
            Weapons Available: <span className="font-mono-hud text-amber-300">{WEAPONS.length}</span>
          </div>
        </div>
      </div>
    );
  }

  // --- MISSIONS ---
  if (screen === 'missions') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Missions" subtitle="Complete offline combat milestones to earn Gold, Gems & XP" />
          <div className="space-y-2.5 overflow-y-auto hud-scroll">
            {MISSIONS.map((ms) => {
              const prog = Math.min(ms.target, getMissionProgress(save, ms.metric));
              const done = prog >= ms.target;
              const claimed = save.claimedMissions.includes(ms.id);
              return (
                <div key={ms.id} className="tac-panel rounded-lg p-3.5 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="font-display text-base font-bold text-white">{ms.title}</div>
                    <div className="text-[11px] text-slate-400 font-mono-hud">
                      {prog}/{ms.target} · +{ms.goldReward} Gold · +{ms.gemsReward} Gems · +{ms.xpReward} XP
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                      <div className="h-full bg-amber-400" style={{ width: `${(prog / ms.target) * 100}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!done || claimed}
                    onClick={() => onClaimMission(ms.id)}
                    className={`tac-btn rounded-md px-4 py-2 text-xs font-bold ${
                      claimed
                        ? 'bg-emerald-700/60 text-emerald-200'
                        : done
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {claimed ? 'Claimed' : done ? 'Claim' : 'In Progress'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- EVENTS ---
  if (screen === 'events') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Local Events" subtitle="Offline bonus events stored on your device" />
          <div className="space-y-3 overflow-y-auto hud-scroll">
            {LOCAL_EVENTS.map((ev) => {
              const claimed = save.claimedEvents.includes(ev.id);
              return (
                <div key={ev.id} className="tac-panel rounded-lg p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-display text-lg font-bold text-white">{ev.title}</div>
                    <p className="text-xs text-slate-400">{ev.desc}</p>
                    <div className="mt-1 font-mono-hud text-[11px] text-amber-300">
                      +{ev.gold} Gold · +{ev.gems} Gems · +{ev.xp} XP
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={claimed}
                    onClick={() => onClaimEvent(ev.id)}
                    className={`tac-btn rounded-md px-4 py-2 text-xs font-bold ${
                      claimed ? 'bg-emerald-700/60 text-emerald-200' : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    }`}
                  >
                    {claimed ? 'Claimed' : 'Claim'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // --- MAIL / NOTIFICATIONS ---
  if (screen === 'mail') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl p-5">
          <SubHeader title="Inbox" subtitle="Local reward deliveries and level-up notifications" />
          <div className="space-y-2.5 overflow-y-auto hud-scroll">
            {save.mail.map((m) => (
              <div key={m.id} className="tac-panel rounded-lg p-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-display text-base font-bold text-white">{m.title}</div>
                  <p className="text-xs text-slate-400">{m.body}</p>
                  <div className="mt-1 font-mono-hud text-[11px] text-amber-300">
                    +{m.gold} Gold · +{m.gems} Gems · +{m.xp} XP
                  </div>
                </div>
                <button
                  type="button"
                  disabled={m.claimed}
                  onClick={() => onClaimMail(m.id)}
                  className={`tac-btn rounded-md px-4 py-2 text-xs font-bold shrink-0 ${
                    m.claimed ? 'bg-slate-800 text-slate-400' : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  {m.claimed ? 'Claimed' : 'Claim'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- RANK & SIMULATED LOCAL GRANDMASTER LEADERBOARD ---
  if (screen === 'leaderboard') {
    const mergedBoard = [
      ...SIMULATED_GM_LEADERBOARD.map((r) => ({ ...r, isPlayer: false })),
      { name: save.playerName, rp: save.rankPoints, kills: save.totalKills, wins: save.wins, isPlayer: true },
    ].sort((a, b) => b.rp - a.rp);

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl p-5 overflow-y-auto hud-scroll">
          <SubHeader
            title="Rank Stages & Local Leaderboard"
            subtitle="Simulated offline Grandmaster standings — not live online multiplayer"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 10-Stage Rank Ladder */}
            <div>
              <h3 className="font-display text-base font-bold text-amber-300 mb-2">10-Stage Rank Ladder</h3>
              <div className="space-y-1.5">
                {RANK_STAGES.map((st) => {
                  const isCurrent = brRank.stageName === st.stageName;
                  return (
                    <div
                      key={st.stageName}
                      className={`tac-panel rounded-md px-3 py-1.5 flex items-center justify-between text-xs border ${
                        isCurrent ? 'border-amber-400 bg-amber-500/15' : 'border-slate-700/60'
                      }`}
                    >
                      <span className="font-display font-bold" style={{ color: st.color }}>
                        {st.stageName} ({st.divisions[0]}–{st.divisions[st.divisions.length - 1]})
                      </span>
                      <span className="font-mono-hud text-slate-400">{st.minRp}+ RP</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Simulated Local Offline Grandmaster Standings */}
            <div>
              <h3 className="font-display text-base font-bold text-amber-300 mb-2">
                Grandmaster Standings (Simulated Local)
              </h3>
              <div className="space-y-1">
                {mergedBoard.map((row, idx) => (
                  <div
                    key={`${row.name}_${idx}`}
                    className={`tac-panel rounded-md px-3 py-1.5 flex items-center justify-between text-xs border ${
                      row.isPlayer ? 'border-amber-400 bg-amber-500/15' : 'border-slate-700/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono-hud text-slate-400 w-5">#{idx + 1}</span>
                      <span className={row.isPlayer ? 'font-bold text-amber-300' : 'text-white'}>
                        {row.name}
                      </span>
                    </div>
                    <div className="font-mono-hud text-slate-300">
                      {row.rp} RP · {row.wins}W · {row.kills}K
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- CUSTOM MATCHES ---
  if (screen === 'custom') {
    const createPreset = () => {
      const preset: CustomMapPreset = {
        id: `cp_${Date.now()}`,
        name: cpName.trim() || 'Custom Match',
        baseMapId: cpMap,
        botCount: cpBots,
        difficulty: cpDiff,
        zoneSpeedMult: cpZone,
        startingWeaponId: cpWeapon,
        glooWallsStart: 6,
        lowGravity: cpLowG,
        fastAbilities: true,
      };
      onSavePreset(preset);
    };

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl p-5 overflow-y-auto hud-scroll">
          <SubHeader title="Custom Matches" subtitle="Save and launch offline custom rule presets" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-amber-300">Saved Presets</div>
              {save.customPresets.map((p) => (
                <div
                  key={p.id}
                  className={`tac-panel rounded-lg p-3 border ${
                    activePresetId === p.id ? 'border-amber-400' : 'border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold text-white">{p.name}</span>
                    <button
                      type="button"
                      onClick={() => onDeletePreset(p.id)}
                      className="text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono-hud">
                    {MAP_DICT[p.baseMapId]?.name} · {p.botCount} bots · {p.difficulty} · {p.startingWeaponId}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPreset(p);
                      onStartMatch('custom', p);
                    }}
                    className="mt-2 w-full tac-btn rounded bg-amber-500 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Launch Match
                  </button>
                </div>
              ))}
            </div>

            <div className="tac-panel rounded-lg p-3.5 space-y-2.5 text-xs">
              <div className="font-display text-base font-bold text-white flex items-center gap-1.5">
                <Wrench className="h-4 w-4 text-amber-400" />
                <span>Create Preset</span>
              </div>
              <input
                value={cpName}
                onChange={(e) => setCpName(e.target.value)}
                placeholder="Preset Name"
                className="w-full rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cpMap}
                  onChange={(e) => setCpMap(e.target.value as MapId)}
                  className="rounded bg-slate-900 border border-slate-700 px-2 py-1.5"
                >
                  {MAPS.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <select
                  value={cpDiff}
                  onChange={(e) => setCpDiff(e.target.value as BotDifficulty)}
                  className="rounded bg-slate-900 border border-slate-700 px-2 py-1.5 uppercase"
                >
                  {BOT_DIFFICULTY_ORDER.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cpWeapon}
                  onChange={(e) => setCpWeapon(e.target.value)}
                  className="rounded bg-slate-900 border border-slate-700 px-2 py-1.5"
                >
                  {WEAPONS.filter((w) => w.category !== 'melee').map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={8}
                  max={49}
                  value={cpBots}
                  onChange={(e) => setCpBots(Number(e.target.value))}
                  className="rounded bg-slate-900 border border-slate-700 px-2 py-1.5"
                />
              </div>
              <div className="flex items-center justify-between">
                <span>Zone Speed ({cpZone}x)</span>
                <input
                  type="range"
                  min={0.8}
                  max={2.4}
                  step={0.1}
                  value={cpZone}
                  onChange={(e) => setCpZone(Number(e.target.value))}
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={cpLowG} onChange={(e) => setCpLowG(e.target.checked)} />
                <span>Low Gravity</span>
              </label>
              <button
                type="button"
                onClick={createPreset}
                className="w-full tac-btn flex items-center justify-center gap-1 rounded bg-slate-700 py-2 font-semibold hover:bg-slate-600"
              >
                <Plus className="h-4 w-4" />
                <span>Save Preset</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- PROFILE (Level 1-100 Milestones, BR & CS Rank, History) ---
  if (screen === 'profile') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
        <div className="tac-panel-strong w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl p-5 overflow-y-auto hud-scroll">
          <SubHeader title="Operator Profile" subtitle={`Level ${save.level} / ${MAX_LEVEL} · Local Offline Progress`} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            <div className="tac-panel rounded-lg p-3">
              <div className="text-[11px] text-slate-400">Operator Name</div>
              <input
                value={save.playerName}
                onChange={(e) => onUpdateName(e.target.value.slice(0, 16))}
                className="mt-1 w-full rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-sm font-bold text-white"
              />
              <div className="mt-2 font-mono-hud text-[11px] text-amber-300">
                Level {save.level} · {save.xp}/{xpReq} XP
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                <div className="h-full bg-amber-400" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
            <div className="tac-panel rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Medal className="h-3.5 w-3.5 text-amber-400" />
                <span>BR Ranked (Local Offline)</span>
              </div>
              <div className="mt-1 font-display text-xl font-bold" style={{ color: brRank.color }}>
                {brRank.divisionLabel}
              </div>
              <div className="font-mono-hud text-[11px] text-slate-300">{save.rankPoints} RP</div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                <div className="h-full" style={{ width: `${brRank.progress * 100}%`, backgroundColor: brRank.color }} />
              </div>
            </div>
            <div className="tac-panel rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Trophy className="h-3.5 w-3.5 text-sky-400" />
                <span>CS Ranked (Local Offline)</span>
              </div>
              <div className="mt-1 font-display text-xl font-bold" style={{ color: csRank.color }}>
                {csRank.divisionLabel}
              </div>
              <div className="font-mono-hud text-[11px] text-slate-300">{save.csRankPoints} RP</div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                <div className="h-full" style={{ width: `${csRank.progress * 100}%`, backgroundColor: csRank.color }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center mb-4">
            {[
              ['Matches', save.matchesPlayed],
              ['BOOYAH', save.wins],
              ['Kills', save.totalKills],
              ['Headshots', save.totalHeadshots],
              ['Gloo Walls', save.totalGlooWalls],
              ['Best #', save.bestPlacement],
            ].map(([lbl, val]) => (
              <div key={String(lbl)} className="tac-panel rounded-md py-2">
                <div className="text-[10px] text-slate-400">{lbl}</div>
                <div className="font-mono-hud text-base font-bold text-white">{val}</div>
              </div>
            ))}
          </div>

          <h3 className="font-display text-base font-bold text-amber-300 mb-2">Level 1–100 Milestone Rewards</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
            {LEVEL_MILESTONES.map((ms) => {
              const reached = save.level >= ms.level;
              const claimed = save.claimedMilestones.includes(ms.level);
              return (
                <div key={ms.level} className="tac-panel rounded-md p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-mono-hud font-bold text-white">Lv.{ms.level}</div>
                    <div className="text-[10px] text-slate-400">{ms.rewardLabel}</div>
                    <div className="font-mono-hud text-[10px] text-amber-300">
                      +{ms.gold}G · +{ms.gems} Gem
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!reached || claimed}
                    onClick={() => onClaimMilestone(ms.level)}
                    className={`tac-btn rounded px-2.5 py-1 text-[10px] font-bold ${
                      claimed
                        ? 'bg-emerald-700/60 text-emerald-200'
                        : reached
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {claimed ? 'Done' : reached ? 'Claim' : 'Lock'}
                  </button>
                </div>
              );
            })}
          </div>

          <h3 className="font-display text-base font-bold text-amber-300 mb-2">Recent Matches</h3>
          {save.matchHistory.length === 0 ? (
            <p className="text-xs text-slate-400">No matches recorded yet.</p>
          ) : (
            <div className="space-y-1.5">
              {save.matchHistory.slice(0, 8).map((mh) => (
                <div key={mh.id} className="tac-panel rounded px-3 py-1.5 flex items-center justify-between text-xs font-mono-hud">
                  <span className={mh.result === 'victory' ? 'text-amber-400 font-bold' : 'text-rose-400'}>
                    {mh.result === 'victory' ? 'BOOYAH!' : `#${mh.placement}`}
                  </span>
                  <span className="text-slate-300">{MODE_INFO[mh.mode]?.short} · {MAP_DICT[mh.mapId]?.name}</span>
                  <span className="text-slate-400">{mh.kills}K · {mh.damage} DMG</span>
                  <span className={mh.rankDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {mh.rankDelta >= 0 ? '+' : ''}{mh.rankDelta} RP
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- SETTINGS (Low / Medium / High / Ultra) ---
  const graphicsTiers: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-4">
      <div className="tac-panel-strong w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl p-5 overflow-y-auto hud-scroll">
        <SubHeader title="Settings" subtitle="Tune graphics, FPS, audio, controls & difficulty for Android" />
        <div className="space-y-3.5 text-xs">
          <div>
            <div className="text-slate-300 mb-1.5 font-semibold">Graphics Quality</div>
            <div className="grid grid-cols-4 gap-2">
              {graphicsTiers.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({ graphics: q })}
                  className={`tac-btn rounded py-2 uppercase font-bold border ${
                    save.settings.graphics === q
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'tac-panel border-slate-700 text-slate-300'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-slate-300 mb-1 font-semibold">FPS Cap</div>
              <div className="flex gap-2">
                {([30, 60] as const).map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => onUpdateSettings({ fpsCap: fps })}
                    className={`flex-1 rounded py-1.5 font-mono-hud font-bold border ${
                      save.settings.fpsCap === fps
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'tac-panel border-slate-700'
                    }`}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-slate-300 mb-1 font-semibold">Shadows</div>
              <div className="flex gap-1.5">
                {(['off', 'low', 'high'] as const).map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => onUpdateSettings({ shadowQuality: sq })}
                    className={`flex-1 rounded py-1.5 uppercase font-bold border ${
                      save.settings.shadowQuality === sq
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'tac-panel border-slate-700'
                    }`}
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between">
              <span>Look Sensitivity ({save.settings.sensitivity.toFixed(1)}x)</span>
              <input
                type="range" min={0.4} max={2.0} step={0.1}
                value={save.settings.sensitivity}
                onChange={(e) => onUpdateSettings({ sensitivity: Number(e.target.value) })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>SFX Volume ({Math.round(save.settings.sfxVolume * 100)}%)</span>
              <input
                type="range" min={0} max={1} step={0.05}
                value={save.settings.sfxVolume}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>BR AI Opponents ({save.settings.brBotCount + 1} total)</span>
              <input
                type="range" min={12} max={49} step={1}
                value={save.settings.brBotCount}
                onChange={(e) => onUpdateSettings({ brBotCount: Number(e.target.value) })}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer pt-1">
              <span>Auto-Pickup Loot</span>
              <input
                type="checkbox"
                checked={save.settings.autoPickup}
                onChange={(e) => onUpdateSettings({ autoPickup: e.target.checked })}
                className="accent-amber-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Auto-Scale Bot Difficulty by Level & Rank</span>
              <input
                type="checkbox"
                checked={save.settings.autoScaleDifficulty}
                onChange={(e) => onUpdateSettings({ autoScaleDifficulty: e.target.checked })}
                className="accent-amber-500"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-slate-700/70 flex justify-between items-center">
            <span className="text-[11px] text-slate-400">Capacitor config included for APK/AAB export</span>
            <button
              type="button"
              onClick={onResetSave}
              className="tac-btn rounded border border-rose-500/50 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              Reset Local Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
