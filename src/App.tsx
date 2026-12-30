import { useEffect, useRef, useState } from 'react';
import { Bell, RotateCcw, X } from 'lucide-react';
import { AdvancedOverlays } from './components/AdvancedOverlays';
import { CraftlandEditor } from './components/CraftlandEditor';
import { CustomHudEditor } from './components/CustomHudEditor';
import { DiamondStoreModal } from './components/DiamondStoreModal';
import { EventsOverlay, RedeemOverlay } from './components/EventsRedeemOverlays';
import { GameplayHUD } from './components/GameplayHUD';
import { LobbyOverlays } from './components/LobbyOverlays';
import { LuckRoyaleOverlay } from './components/LuckRoyaleOverlay';
import { MobileControls } from './components/MobileControls';
import { ProfileOverlay, SettingsOverlay } from './components/ProfileSettingsOverlays';
import { StoreOverlay } from './components/StoreOverlay';
import { DEFAULT_HONOR_STATE, HONOR_CONFIG } from './game/advancedCatalog';
import {
  DEFAULT_SAVE,
  EMOTES,
  LEVEL_MILESTONES,
  LOCAL_EVENTS,
  MAP_DICT,
  MAX_LEVEL,
  MISSIONS,
  MODE_INFO,
  SKINS,
  getRankInfo,
  loadPlayerSave,
  savePlayerSave,
  xpRequiredForLevel,
} from './game/catalog';
import {
  FADED_WHEEL_COSTS,
  FADED_WHEEL_POOL,
  FREE_REWARD_TRACK,
  GOLD_ROYALE_PITY_MAX,
  GOLD_ROYALE_POOL,
  GOLD_ROYALE_SPIN_COST,
  LOCAL_REDEEM_CODES,
  WEEKLY_LOGIN_REWARDS,
  currentWeekKey,
  todayKey,
} from './game/economyCatalog';
import { IslandStrikeEngine, MatchEndPayload } from './game/engine';
import {
  AchievementDef,
  BotDifficulty,
  CraftlandMap,
  CustomMapPreset,
  CustomRoomConfig,
  DailyMissionDef,
  EmoteId,
  ExchangeOfferDef,
  GameMode,
  GameSettings,
  HudSnapshot,
  LoadoutSelection,
  MapId,
  MinimapSnapshot,
  PlayerSave,
  RoyaleRewardDef,
  ScreenId,
  SkinItem,
  StoreItemDef,
  TrainingZone,
} from './game/types';

function applyXpGain(prev: PlayerSave, xpGain: number): { level: number; xp: number; leveledUpTo: number | null } {
  let lvl = Math.min(MAX_LEVEL, Math.max(1, prev.level));
  let xp = prev.xp + Math.max(0, Math.round(xpGain));
  let leveledUpTo: number | null = null;
  while (lvl < MAX_LEVEL && xp >= xpRequiredForLevel(lvl)) {
    xp -= xpRequiredForLevel(lvl);
    lvl++;
    leveledUpTo = lvl;
  }
  if (lvl >= MAX_LEVEL) {
    xp = Math.min(xp, xpRequiredForLevel(MAX_LEVEL));
  }
  return { level: lvl, xp, leveledUpTo };
}

function appendHistory(prev: PlayerSave, source: string, detail: string) {
  return [
    { id: `rh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, timestamp: Date.now(), source, detail },
    ...prev.rewardHistory,
  ].slice(0, 40);
}

function weightedPick(pool: RoyaleRewardDef[]): RoyaleRewardDef {
  const total = pool.reduce((sum, r) => sum + r.weight, 0);
  let roll = Math.random() * total;
  for (const r of pool) {
    roll -= r.weight;
    if (roll <= 0) return r;
  }
  return pool[pool.length - 1];
}

function equipSkinPatch(skin: SkinItem): Partial<LoadoutSelection> {
  if (skin.slot === 'weapon') return { weaponSkinId: skin.id };
  if (skin.slot === 'outfit' || skin.slot === 'bundle') return { outfitSkinId: skin.id };
  if (skin.slot === 'headgear') return { headgearSkinId: skin.id };
  if (skin.slot === 'mask') return { maskSkinId: skin.id };
  if (skin.slot === 'backpack') return { backpackSkinId: skin.id };
  if (skin.slot === 'shoes') return { shoesSkinId: skin.id };
  if (skin.slot === 'parachute') return { parachuteSkinId: skin.id };
  if (skin.slot === 'gloo_wall') return { glooSkinId: skin.id };
  if (skin.slot === 'banner') return { bannerId: skin.id };
  if (skin.slot === 'avatar') return { avatarId: skin.id };
  return { petSkinId: skin.id };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IslandStrikeEngine | null>(null);

  const [save, setSave] = useState<PlayerSave>(() => loadPlayerSave());
  const [screen, setScreen] = useState<ScreenId>('startup');
  const [selectedMode, setSelectedMode] = useState<GameMode>('br_solo');
  const [selectedMap, setSelectedMap] = useState<MapId>(
    () => loadPlayerSave().lastSelectedMap ?? 'solara'
  );
  const [difficulty, setDifficulty] = useState<BotDifficulty>('normal');
  const [activePresetId, setActivePresetId] = useState<string | null>(
    () => loadPlayerSave().customPresets[0]?.id ?? null
  );
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [paused, setPaused] = useState(false);
  const [showSupplyPicker, setShowSupplyPicker] = useState(false);
  const [showVending, setShowVending] = useState(false);
  const [showBackpack, setShowBackpack] = useState(false);
  const [showHudEditor, setShowHudEditor] = useState(false);
  const [matchLoading, setMatchLoading] = useState<{
    mapId: MapId;
    mode: GameMode;
    pct: number;
    stage: string;
  } | null>(null);
  const [diamondModalOpen, setDiamondModalOpen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const pushToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3400);
  };

  const updateSave = (updater: (prev: PlayerSave) => PlayerSave) => {
    setSave((prev) => {
      const raw = updater(prev);
      // Enforce Diamond Store Coming Soon invariant: Diamonds remain strictly 0
      const next: PlayerSave = { ...raw, diamonds: 0 };
      savePlayerSave(next);
      engineRef.current?.setPlayerProfile(next.level, next.rankPoints);
      return next;
    });
  };

  useEffect(() => {
    setIsTouchDevice(
      typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0)
    );
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const initialSave = loadPlayerSave();

    const engine = new IslandStrikeEngine(
      el,
      initialSave.loadout,
      initialSave.settings,
      initialSave.playerName,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onMinimapUpdate: (mm) => setMinimap(mm),
        onMatchEnd: (res: MatchEndPayload) => handleMatchEnd(res),
        onSupplyStation: () => setShowSupplyPicker(true),
        onVendingOpen: () => setShowVending(true),
      }
    );
    engine.setPlayerProfile(initialSave.level, initialSave.rankPoints);
    engine.setSelectedMap(initialSave.lastSelectedMap ?? 'solara');
    engineRef.current = engine;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setShowVending(false);
        setPaused((prev) => {
          const next = !prev;
          engine.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      window.removeEventListener('keydown', handleEsc);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMatchEnd = (res: MatchEndPayload) => {
    setShowVending(false);
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, res.xpEarned);
      const isCsRanked = res.mode === 'cs_ranked';
      const isCs = res.mode === 'clash_squad' || res.mode === 'cs_ranked';
      const isBr = !isCs && res.mode !== 'training' && res.mode !== 'lone_wolf_1v1' && res.mode !== 'lone_wolf_2v2';
      const oldRp = isCsRanked ? prev.csRankPoints : prev.rankPoints;
      const newRp = Math.max(0, oldRp + res.rankDelta);
      const oldRank = getRankInfo(oldRp);
      const newRank = getRankInfo(newRp);

      if (xpRes.leveledUpTo) {
        pushToast(`Level Up! Reached Level ${xpRes.leveledUpTo}`);
      } else if (newRank.divisionLabel !== oldRank.divisionLabel) {
        pushToast(
          newRp > oldRp
            ? `Promoted to ${newRank.divisionLabel}!`
            : `Moved to ${newRank.divisionLabel}`
        );
      }

      const today = todayKey();
      const wk = currentWeekKey();
      const baseDaily =
        prev.dailyStats.date === today
          ? prev.dailyStats
          : { date: today, matches: 0, kills: 0, survivalSec: 0, loot: 0, wins: 0 };
      const baseWeekly =
        prev.weeklyStats.weekKey === wk
          ? prev.weeklyStats
          : { weekKey: wk, matches: 0, kills: 0, brWins: 0, csMatches: 0 };

      const nextMail = [...prev.mail];
      if (xpRes.leveledUpTo) {
        nextMail.unshift({
          id: `mail_lv_${xpRes.leveledUpTo}_${Date.now()}`,
          title: `Level ${xpRes.leveledUpTo} Reached`,
          body: `Congratulations! Bonus Gold for advancing to operator Level ${xpRes.leveledUpTo}.`,
          gold: 200,
          gems: 0,
          xp: 0,
          claimed: false,
          timestamp: Date.now(),
        });
      }

      const entry = {
        id: `m_${Date.now()}`,
        timestamp: Date.now(),
        mode: res.mode,
        mapId: res.mapId,
        result: res.result,
        placement: res.placement,
        totalParticipants: res.totalParticipants,
        kills: res.kills,
        damage: res.damage,
        survivalSec: res.survivalSec,
        xpEarned: res.xpEarned,
        coinsEarned: res.coinsEarned,
        gemsEarned: 0,
        rankDelta: res.rankDelta,
      };

      const rankTokBonus = res.isRanked ? 10 : 0;
      const guildTokBonus = res.mode === 'br_squad' || res.mode === 'br_ranked_squad' ? 8 : 0;

      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + res.coinsEarned,
        rankPoints: isCsRanked ? prev.rankPoints : newRp,
        csRankPoints: isCsRanked ? newRp : prev.csRankPoints,
        matchesPlayed: prev.matchesPlayed + 1,
        wins: prev.wins + (res.result === 'victory' ? 1 : 0),
        totalKills: prev.totalKills + res.kills,
        totalHeadshots: prev.totalHeadshots + res.headshots,
        totalDamage: prev.totalDamage + res.damage,
        totalGlooWalls: prev.totalGlooWalls + res.glooPlaced,
        totalSurvivalSec: prev.totalSurvivalSec + res.survivalSec,
        totalLootCollected: prev.totalLootCollected + (res.lootCollected ?? 0),
        bestPlacement: Math.min(prev.bestPlacement, res.placement),
        tokens: {
          ...prev.tokens,
          rank: prev.tokens.rank + rankTokBonus,
          guild: prev.tokens.guild + guildTokBonus,
        },
        dailyStats: {
          ...baseDaily,
          matches: baseDaily.matches + 1,
          kills: baseDaily.kills + res.kills,
          survivalSec: baseDaily.survivalSec + res.survivalSec,
          loot: baseDaily.loot + (res.lootCollected ?? 0),
          wins: baseDaily.wins + (res.result === 'victory' ? 1 : 0),
        },
        weeklyStats: {
          ...baseWeekly,
          matches: baseWeekly.matches + 1,
          kills: baseWeekly.kills + res.kills,
          brWins: baseWeekly.brWins + (isBr && res.result === 'victory' ? 1 : 0),
          csMatches: baseWeekly.csMatches + (isCs ? 1 : 0),
        },
        rewardHistory: appendHistory(
          prev,
          res.result === 'victory' ? 'BOOYAH Victory' : 'Match Complete',
          `+${res.coinsEarned} Gold · +${res.xpEarned} XP`
        ),
        matchHistory: [entry, ...prev.matchHistory].slice(0, 30),
        mail: nextMail.slice(0, 20),
        honor: (() => {
          const h = prev.honor ?? DEFAULT_HONOR_STATE;
          const nextScore = Math.min(100, h.score + HONOR_CONFIG.matchCompleteGain);
          return {
            ...h,
            score: nextScore,
            history: [
              {
                id: `hon_mc_${Date.now()}`,
                timestamp: Date.now(),
                delta: HONOR_CONFIG.matchCompleteGain,
                reason: `Completed ${MODE_INFO[res.mode]?.short ?? res.mode} match`,
                scoreAfter: nextScore,
              },
              ...h.history,
            ].slice(0, 30),
          };
        })(),
      };
    });
  };

  const loadingTimerRef = useRef<number | null>(null);

  const syncAdvancedToEngine = (
    currentSave: PlayerSave,
    roomOverride?: CustomRoomConfig | null,
    craftlandOverride?: CraftlandMap | null
  ) => {
    const petId = currentSave.activeAdvPet ?? 'waggor_bot';
    const petLevel = currentSave.petProgress?.[petId]?.level ?? 1;
    engineRef.current?.setAdvancedConfig({
      equippedSkills: currentSave.equippedSkills,
      activeAdvPet: petId,
      petLevel,
      evoLevels: currentSave.evoLevels,
      matchLoadout: currentSave.matchLoadout,
      customRoom: roomOverride !== undefined ? roomOverride : null,
      craftlandMap: craftlandOverride !== undefined ? craftlandOverride : null,
    });
  };

  useEffect(() => {
    syncAdvancedToEngine(save);
  }, [
    save.equippedSkills,
    save.activeAdvPet,
    save.petProgress,
    save.evoLevels,
    save.matchLoadout,
  ]);

  const handleStartMatch = (
    overrideMode?: GameMode,
    overridePreset?: CustomMapPreset | null,
    customRoomOverride?: CustomRoomConfig | null,
    trainingZoneOverride?: TrainingZone | null
  ) => {
    const mode = overrideMode ?? selectedMode;
    const honorScore = save.honor?.score ?? 100;
    if (mode === 'cs_ranked' && honorScore < HONOR_CONFIG.csRankedMin) {
      pushToast(`CS Ranked locked — need Honor ${HONOR_CONFIG.csRankedMin}+ (current ${honorScore})`);
      setScreen('honor');
      return;
    }
    if (
      (mode === 'br_ranked_solo' || mode === 'br_ranked_duo' || mode === 'br_ranked_squad') &&
      honorScore < HONOR_CONFIG.brRankedMin
    ) {
      pushToast(`BR Ranked locked — need Honor ${HONOR_CONFIG.brRankedMin}+ (current ${honorScore})`);
      setScreen('honor');
      return;
    }
    const preset =
      overridePreset !== undefined
        ? overridePreset
        : mode === 'custom'
        ? save.customPresets.find((p) => p.id === activePresetId) ??
          save.customPresets[0] ??
          null
        : null;
    const rawMap: MapId = customRoomOverride
      ? customRoomOverride.mapId
      : preset
      ? preset.baseMapId
      : selectedMap;
    const targetMap: MapId =
      rawMap && MAP_DICT[rawMap] && !MAP_DICT[rawMap].comingSoon ? rawMap : 'solara';
    const mapMeta = MAP_DICT[targetMap];
    const craftlandMap =
      customRoomOverride?.craftlandMapId
        ? save.craftlandMaps?.find((m) => m.id === customRoomOverride.craftlandMapId) ?? null
        : null;

    if (loadingTimerRef.current) {
      window.clearInterval(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }

    setPaused(false);
    setShowSupplyPicker(false);
    setShowVending(false);
    setShowBackpack(false);
    setSelectedMode(mode);
    setMatchLoading({
      mapId: targetMap,
      mode,
      pct: 12,
      stage: `Loading ${mapMeta?.name ?? targetMap} terrain & PBR textures...`,
    });

    let started = false;
    let pct = 12;
    loadingTimerRef.current = window.setInterval(() => {
      pct = Math.min(100, pct + 18);
      if (pct >= 48 && !started) {
        started = true;
        engineRef.current?.setPlayerProfile(save.level, save.rankPoints);
        engineRef.current?.setSelectedMap(targetMap);
        syncAdvancedToEngine(save, customRoomOverride ?? null, craftlandMap);
        engineRef.current?.startMatch(
          mode,
          targetMap,
          customRoomOverride?.botDifficulty ?? difficulty,
          preset
        );
        if (trainingZoneOverride && mode === 'training') {
          engineRef.current?.setTrainingZone(trainingZoneOverride);
        }
      }
      const stage =
        pct < 42
          ? `Loading ${mapMeta?.name ?? targetMap} terrain & PBR textures...`
          : pct < 75
          ? 'Spawning POIs, vehicles, loot & transport plane...'
          : pct < 100
          ? 'Deploying AI bots & safe zone...'
          : 'Ready for drop!';
      setMatchLoading({ mapId: targetMap, mode, pct, stage });
      if (pct >= 100) {
        if (loadingTimerRef.current) {
          window.clearInterval(loadingTimerRef.current);
          loadingTimerRef.current = null;
        }
        window.setTimeout(() => {
          setMatchLoading(null);
          setScreen('playing');
        }, 220);
      }
    }, 115);
  };

  useEffect(() => {
    return () => {
      if (loadingTimerRef.current) window.clearInterval(loadingTimerRef.current);
    };
  }, []);

  const handleReturnLobby = () => {
    if (
      hud &&
      hud.phase !== 'victory' &&
      hud.phase !== 'defeat' &&
      hud.mode !== 'training' &&
      hud.mode !== 'custom'
    ) {
      updateSave((prev) => {
        const h = prev.honor ?? DEFAULT_HONOR_STATE;
        const nextScore = Math.max(0, h.score + HONOR_CONFIG.leaveEarlyPenalty);
        return {
          ...prev,
          honor: {
            ...h,
            score: nextScore,
            history: [
              {
                id: `hon_leave_${Date.now()}`,
                timestamp: Date.now(),
                delta: HONOR_CONFIG.leaveEarlyPenalty,
                reason: `Left ${MODE_INFO[hud.mode]?.short ?? hud.mode} match early`,
                scoreAfter: nextScore,
              },
              ...h.history,
            ].slice(0, 30),
          },
        };
      });
      pushToast(`Honor Score ${HONOR_CONFIG.leaveEarlyPenalty} (left match early)`);
    }
    setPaused(false);
    setShowSupplyPicker(false);
    setShowVending(false);
    setShowBackpack(false);
    setHud(null);
    setScreen('lobby');
    engineRef.current?.enterLobby();
  };

  const handlePauseToggle = () => {
    setPaused((prev) => {
      const next = !prev;
      engineRef.current?.setPaused(next);
      return next;
    });
  };

  const handleUpdateLoadout = (patch: Partial<LoadoutSelection>) => {
    updateSave((prev) => {
      const nextLoadout = { ...prev.loadout, ...patch };
      engineRef.current?.updateLoadout(nextLoadout);
      return { ...prev, loadout: nextLoadout };
    });
  };

  const handleBuySkin = (skin: SkinItem) => {
    const curr = skin.currency ?? 'gold';
    if (curr === 'gems') {
      setDiamondModalOpen(true);
      return;
    }
    if (save.coins < skin.cost) return;
    updateSave((prev) => {
      const unlocked = prev.unlockedSkins.includes(skin.id)
        ? prev.unlockedSkins
        : [...prev.unlockedSkins, skin.id];
      const l = { ...prev.loadout, ...equipSkinPatch(skin) };
      engineRef.current?.updateLoadout(l);
      return {
        ...prev,
        coins: prev.coins - skin.cost,
        unlockedSkins: unlocked,
        loadout: l,
        rewardHistory: appendHistory(prev, 'Store Purchase', skin.name),
      };
    });
    pushToast(`Unlocked ${skin.name}`);
  };

  const handleBuyStoreItem = (item: StoreItemDef): string | null => {
    if (item.currency === 'diamond') {
      setDiamondModalOpen(true);
      return null;
    }
    if (save.coins < item.price) return 'Not enough Gold coins.';

    if (item.isCrate) {
      const min = item.crateGoldMin ?? 200;
      const max = item.crateGoldMax ?? 600;
      const wonGold = Math.round(min + Math.random() * (max - min));
      const tokType = item.id.includes('armory') ? 'weapon' : 'event';
      const tokAmt = 15 + Math.floor(Math.random() * 16);
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - item.price + wonGold,
        tokens: { ...prev.tokens, [tokType]: prev.tokens[tokType] + tokAmt },
        rewardHistory: appendHistory(prev, item.name, `+${wonGold} Gold, +${tokAmt} ${tokType} Tokens`),
      }));
      return `Opened ${item.name}! Received +${wonGold} Gold & +${tokAmt} ${tokType} Tokens.`;
    }

    if (item.grantsTicket === 'gold_royale') {
      updateSave((prev) => ({
        ...prev,
        coins: prev.coins - item.price,
        goldRoyaleTickets: prev.goldRoyaleTickets + 1,
        rewardHistory: appendHistory(prev, 'Store', '1x Gold Royale Ticket'),
      }));
      return 'Purchased 1x Gold Royale Ticket!';
    }

    updateSave((prev) => {
      const next: PlayerSave = { ...prev, coins: prev.coins - item.price };
      if (item.grantsSkinId && !next.unlockedSkins.includes(item.grantsSkinId)) {
        next.unlockedSkins = [...next.unlockedSkins, item.grantsSkinId];
      }
      if (item.grantsCharacterId && !next.unlockedCharacters.includes(item.grantsCharacterId)) {
        next.unlockedCharacters = [...next.unlockedCharacters, item.grantsCharacterId];
      }
      if (item.grantsPetId && !next.unlockedPets.includes(item.grantsPetId)) {
        next.unlockedPets = [...next.unlockedPets, item.grantsPetId];
      }
      if (item.grantsEmoteId && !next.unlockedEmotes.includes(item.grantsEmoteId)) {
        next.unlockedEmotes = [...next.unlockedEmotes, item.grantsEmoteId];
      }
      next.rewardHistory = appendHistory(prev, 'Store', `Purchased ${item.name}`);
      return next;
    });
    return `Purchased ${item.name}! Added to your inventory.`;
  };

  const handleEquipStoreItem = (item: StoreItemDef) => {
    if (item.grantsCharacterId) {
      handleUpdateLoadout({ characterId: item.grantsCharacterId });
    } else if (item.grantsPetId) {
      handleUpdateLoadout({ petId: item.grantsPetId });
    } else if (item.grantsSkinId) {
      const skin = SKINS.find((s) => s.id === item.grantsSkinId);
      if (skin) handleUpdateLoadout(equipSkinPatch(skin));
    }
  };

  const handleToggleWishlist = (itemId: string) => {
    updateSave((prev) => ({
      ...prev,
      wishlist: prev.wishlist.includes(itemId)
        ? prev.wishlist.filter((id) => id !== itemId)
        : [...prev.wishlist, itemId],
    }));
  };

  const grantRoyaleReward = (
    prev: PlayerSave,
    reward: RoyaleRewardDef,
    source: string
  ): { next: PlayerSave; duplicate: boolean } => {
    let duplicate = false;
    const next: PlayerSave = { ...prev };
    if (reward.kind === 'skin' && reward.skinId) {
      if (prev.unlockedSkins.includes(reward.skinId)) {
        duplicate = true;
        next.tokens = { ...prev.tokens, duplicate: prev.tokens.duplicate + 20 };
      } else {
        next.unlockedSkins = [...prev.unlockedSkins, reward.skinId];
      }
    } else if (reward.kind === 'emote' && reward.emoteId) {
      if (prev.unlockedEmotes.includes(reward.emoteId)) {
        duplicate = true;
        next.tokens = { ...prev.tokens, duplicate: prev.tokens.duplicate + 20 };
      } else {
        next.unlockedEmotes = [...prev.unlockedEmotes, reward.emoteId];
      }
    } else if (reward.kind === 'gold') {
      next.coins = next.coins + (reward.amount ?? 250);
    } else if (reward.kind === 'ticket') {
      next.goldRoyaleTickets = next.goldRoyaleTickets + (reward.amount ?? 1);
    } else if (reward.kind === 'tokens' && reward.tokenType) {
      next.tokens = {
        ...next.tokens,
        [reward.tokenType]: next.tokens[reward.tokenType] + (reward.amount ?? 20),
      };
    }
    next.rewardHistory = appendHistory(
      prev,
      source,
      duplicate ? `${reward.name} (Duplicate -> +20 Tokens)` : reward.name
    );
    return { next, duplicate };
  };

  const handleSpinGoldRoyale = (
    useTicket: boolean
  ): { reward: RoyaleRewardDef; duplicate: boolean } | { error: string } => {
    if (useTicket && save.goldRoyaleTickets < 1) return { error: 'No Gold Royale Tickets left.' };
    if (!useTicket && save.coins < GOLD_ROYALE_SPIN_COST) return { error: 'Not enough Gold coins.' };

    const pityHit = save.luckRoyale.goldPity + 1 >= GOLD_ROYALE_PITY_MAX;
    const pool = pityHit
      ? GOLD_ROYALE_POOL.filter((r) => r.rarity === 'epic' || r.rarity === 'legendary')
      : GOLD_ROYALE_POOL;
    const picked = weightedPick(pool);
    let duplicate = false;

    updateSave((prev) => {
      const deducted: PlayerSave = {
        ...prev,
        coins: useTicket ? prev.coins : prev.coins - GOLD_ROYALE_SPIN_COST,
        goldRoyaleTickets: useTicket ? prev.goldRoyaleTickets - 1 : prev.goldRoyaleTickets,
        luckRoyale: {
          ...prev.luckRoyale,
          goldSpins: prev.luckRoyale.goldSpins + 1,
          goldPity: pityHit || picked.rarity === 'legendary' || picked.rarity === 'epic' ? 0 : prev.luckRoyale.goldPity + 1,
        },
      };
      const res = grantRoyaleReward(deducted, picked, 'Gold Royale');
      duplicate = res.duplicate;
      return res.next;
    });
    return { reward: picked, duplicate };
  };

  const handleToggleFadedRemove = (rewardId: string) => {
    updateSave((prev) => {
      const rem = prev.luckRoyale.fadedRemoved;
      if (rem.includes(rewardId)) {
        return { ...prev, luckRoyale: { ...prev.luckRoyale, fadedRemoved: rem.filter((id) => id !== rewardId) } };
      }
      if (rem.length >= 2) return prev;
      return { ...prev, luckRoyale: { ...prev.luckRoyale, fadedRemoved: [...rem, rewardId] } };
    });
  };

  const handleResetFadedWheel = () => {
    updateSave((prev) => ({
      ...prev,
      luckRoyale: { ...prev.luckRoyale, fadedRemoved: [], fadedWon: [], fadedSpins: 0 },
    }));
  };

  const handleSpinFadedWheel = (): { reward: RoyaleRewardDef; duplicate: boolean } | { error: string } => {
    const { fadedRemoved, fadedWon } = save.luckRoyale;
    if (fadedRemoved.length < 2) return { error: 'Select 2 items to remove first.' };
    const remaining = FADED_WHEEL_POOL.filter((r) => !fadedRemoved.includes(r.id) && !fadedWon.includes(r.id));
    if (remaining.length === 0) return { error: 'All Faded Wheel rewards have been claimed.' };
    const cost = FADED_WHEEL_COSTS[Math.min(fadedWon.length, FADED_WHEEL_COSTS.length - 1)] ?? 900;
    if (save.coins < cost) return { error: `Need ${cost} Gold to spin.` };
    const picked = weightedPick(remaining);
    let duplicate = false;
    updateSave((prev) => {
      const deducted: PlayerSave = {
        ...prev,
        coins: prev.coins - cost,
        luckRoyale: {
          ...prev.luckRoyale,
          fadedWon: [...prev.luckRoyale.fadedWon, picked.id],
          fadedSpins: prev.luckRoyale.fadedSpins + 1,
        },
      };
      const res = grantRoyaleReward(deducted, picked, 'Faded Wheel');
      duplicate = res.duplicate;
      return res.next;
    });
    return { reward: picked, duplicate };
  };

  const handleClaimDailyLogin = () => {
    const today = todayKey();
    if (save.dailyLoginClaimedDay === today) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, 60);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + 200,
        dailyLoginClaimedDay: today,
        tokens: { ...prev.tokens, event: prev.tokens.event + 10 },
        rewardHistory: appendHistory(prev, 'Daily Login', '+200 Gold, +60 XP, +10 Event Tokens'),
      };
    });
    pushToast('Claimed Daily Check-In (+200 Gold)');
  };

  const handleClaimWeeklyLogin = () => {
    const today = todayKey();
    if (save.weeklyLoginLastDay === today || save.weeklyLoginDay >= 7) return;
    const nextDay = save.weeklyLoginDay + 1;
    const r = WEEKLY_LOGIN_REWARDS.find((w) => w.day === nextDay);
    if (!r) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, r.xp);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + r.gold,
        goldRoyaleTickets: prev.goldRoyaleTickets + r.ticket,
        weeklyLoginDay: nextDay,
        weeklyLoginLastDay: today,
        tokens: { ...prev.tokens, event: prev.tokens.event + r.tokens, guild: prev.tokens.guild + 5 },
        rewardHistory: appendHistory(prev, `Weekly Day ${nextDay}`, `+${r.gold} Gold, +${r.tokens} Tokens`),
      };
    });
    pushToast(`Claimed Day ${nextDay} Login Reward!`);
  };

  const handleClaimNewMission = (m: DailyMissionDef) => {
    const isDaily = m.period === 'daily';
    if (isDaily ? save.claimedDailyMissions.includes(m.id) : save.claimedWeeklyMissions.includes(m.id)) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, m.xpReward);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + m.goldReward,
        goldRoyaleTickets: prev.goldRoyaleTickets + (m.ticketReward ?? 0),
        tokens: { ...prev.tokens, event: prev.tokens.event + m.eventTokens },
        claimedDailyMissions: isDaily ? [...prev.claimedDailyMissions, m.id] : prev.claimedDailyMissions,
        claimedWeeklyMissions: !isDaily ? [...prev.claimedWeeklyMissions, m.id] : prev.claimedWeeklyMissions,
        rewardHistory: appendHistory(prev, 'Mission', `${m.title} (+${m.goldReward} Gold)`),
      };
    });
    pushToast(`Claimed ${m.title}!`);
  };

  const handleClaimAchievement = (a: AchievementDef) => {
    if (save.claimedAchievements.includes(a.id)) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, a.xpReward);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + a.goldReward,
        tokens: { ...prev.tokens, event: prev.tokens.event + a.tokensReward },
        claimedAchievements: [...prev.claimedAchievements, a.id],
        rewardHistory: appendHistory(prev, 'Achievement', `${a.title} (+${a.goldReward} Gold)`),
      };
    });
    pushToast(`Achievement claimed: ${a.title}`);
  };

  const handleClaimRewardTrack = (step: number) => {
    if (save.rewardTrackClaimed.includes(step)) return;
    const node = FREE_REWARD_TRACK.find((n) => n.step === step);
    if (!node || save.matchesPlayed < node.reqMatches) return;
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + node.gold,
      goldRoyaleTickets: prev.goldRoyaleTickets + node.ticket,
      tokens: { ...prev.tokens, event: prev.tokens.event + node.tokens },
      rewardTrackClaimed: [...prev.rewardTrackClaimed, step],
      rewardHistory: appendHistory(prev, 'Reward Track', `Tier ${step}: ${node.label}`),
    }));
    pushToast(`Claimed Reward Track Tier ${step}!`);
  };

  const handleExchangeOffer = (offer: ExchangeOfferDef): string | null => {
    if (save.tokens[offer.tokenType] < offer.cost) return 'Not enough tokens.';
    if (offer.skinId && save.unlockedSkins.includes(offer.skinId)) return 'Already owned.';
    updateSave((prev) => ({
      ...prev,
      tokens: { ...prev.tokens, [offer.tokenType]: prev.tokens[offer.tokenType] - offer.cost },
      coins: offer.kind === 'gold' ? prev.coins + (offer.amount ?? 400) : prev.coins,
      goldRoyaleTickets: offer.kind === 'ticket' ? prev.goldRoyaleTickets + (offer.amount ?? 1) : prev.goldRoyaleTickets,
      unlockedSkins: offer.skinId ? [...prev.unlockedSkins, offer.skinId] : prev.unlockedSkins,
      rewardHistory: appendHistory(prev, 'Token Exchange', offer.name),
    }));
    return `Exchanged ${offer.name}!`;
  };

  const handleRedeemCode = (rawCode: string): { ok: boolean; message: string } => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, message: 'Please enter a redeem code.' };
    if (save.redeemedCodes.includes(code)) {
      return { ok: false, message: 'This code has already been redeemed on this device.' };
    }
    const def = LOCAL_REDEEM_CODES.find((c) => c.code === code);
    if (!def) return { ok: false, message: 'Invalid code. Check spelling and try again.' };
    if (def.expiresAt < todayKey()) {
      return { ok: false, message: `This code expired on ${def.expiresAt}.` };
    }
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, def.xp);
      const nextTokens = { ...prev.tokens };
      if (def.tokens) {
        for (const [k, v] of Object.entries(def.tokens)) {
          const tk = k as keyof PlayerSave['tokens'];
          nextTokens[tk] += v ?? 0;
        }
      }
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + def.gold,
        goldRoyaleTickets: prev.goldRoyaleTickets + (def.goldTickets ?? 0),
        tokens: nextTokens,
        redeemedCodes: [...prev.redeemedCodes, code],
        rewardHistory: appendHistory(prev, 'Redeem Code', `${def.label} (+${def.gold} Gold)`),
      };
    });
    return {
      ok: true,
      message: `Success! Redeemed "${def.label}": +${def.gold} Gold, +${def.xp} XP${def.goldTickets ? `, +${def.goldTickets} Tickets` : ''}.`,
    };
  };

  const handleBuyEmote = (emoteId: EmoteId) => {
    const em = EMOTES.find((e) => e.id === emoteId);
    if (!em || save.coins < em.cost || save.unlockedEmotes.includes(emoteId)) return;
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - em.cost,
      unlockedEmotes: [...prev.unlockedEmotes, emoteId],
    }));
    pushToast(`Unlocked ${em.name}`);
  };

  const handleClaimMission = (missionId: string) => {
    const ms = MISSIONS.find((m) => m.id === missionId);
    if (!ms || save.claimedMissions.includes(missionId)) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, ms.xpReward);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + ms.goldReward,
        claimedMissions: [...prev.claimedMissions, missionId],
      };
    });
    pushToast(`Claimed ${ms.title}`);
  };

  const handleClaimEvent = (eventId: string) => {
    const ev = LOCAL_EVENTS.find((e) => e.id === eventId);
    if (!ev || save.claimedEvents.includes(eventId)) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, ev.xp);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + ev.gold,
        claimedEvents: [...prev.claimedEvents, eventId],
      };
    });
    pushToast(`Claimed ${ev.title}`);
  };

  const handleClaimMail = (mailId: string) => {
    const mail = save.mail.find((m) => m.id === mailId);
    if (!mail || mail.claimed) return;
    updateSave((prev) => {
      const xpRes = applyXpGain(prev, mail.xp);
      return {
        ...prev,
        level: xpRes.level,
        xp: xpRes.xp,
        coins: prev.coins + mail.gold,
        mail: prev.mail.map((m) => (m.id === mailId ? { ...m, claimed: true } : m)),
      };
    });
    pushToast('Claimed mail reward');
  };

  const handleClaimMilestone = (level: number) => {
    const ms = LEVEL_MILESTONES.find((m) => m.level === level);
    if (!ms || save.level < level || save.claimedMilestones.includes(level)) return;
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + ms.gold,
      claimedMilestones: [...prev.claimedMilestones, level],
    }));
    pushToast(`Claimed Level ${level} milestone!`);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    updateSave((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      engineRef.current?.updateSettings(nextSettings, prev.playerName);
      return { ...prev, settings: nextSettings };
    });
  };

  const handleUpdateName = (name: string) => {
    updateSave((prev) => {
      engineRef.current?.updateSettings(prev.settings, name);
      return { ...prev, playerName: name };
    });
  };

  const handleResetSave = () => {
    const fresh = structuredClone(DEFAULT_SAVE);
    fresh.diamonds = 0;
    savePlayerSave(fresh);
    setSave(fresh);
    engineRef.current?.updateLoadout(fresh.loadout);
    engineRef.current?.updateSettings(fresh.settings, fresh.playerName);
    engineRef.current?.setPlayerProfile(fresh.level, fresh.rankPoints);
    pushToast('Local save reset');
  };

  const handleSelectMap = (mapId: MapId) => {
    if (MAP_DICT[mapId]?.comingSoon) return;
    setSelectedMap(mapId);
    engineRef.current?.setSelectedMap(mapId);
    updateSave((prev) => ({ ...prev, lastSelectedMap: mapId }));
  };

  const showTouchControls =
    screen === 'playing' &&
    hud !== null &&
    !paused &&
    !showSupplyPicker &&
    !showVending &&
    !showBackpack &&
    !showHudEditor &&
    hud.phase !== 'buy_phase' &&
    hud.phase !== 'weapon_pick' &&
    hud.phase !== 'victory' &&
    hud.phase !== 'defeat' &&
    (save.settings.touchControlsMode === 'always' ||
      (save.settings.touchControlsMode === 'auto' && isTouchDevice));

  const isAdvancedScreen =
    screen === 'skills' ||
    screen === 'pets' ||
    screen === 'guild' ||
    screen === 'custom' ||
    screen === 'training_hub' ||
    screen === 'evo_weapons' ||
    screen === 'emotes' ||
    screen === 'loadout' ||
    screen === 'honor';

  const isCustomOverlay =
    screen === 'store' ||
    screen === 'luck_royale' ||
    screen === 'redeem' ||
    screen === 'events' ||
    screen === 'missions' ||
    screen === 'profile' ||
    screen === 'settings' ||
    screen === 'notifications' ||
    screen === 'craftland' ||
    isAdvancedScreen;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0f14] text-slate-100">
      {/* Persistent isolated 3D WebGL Canvas */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {/* Toast notification banner */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-4 z-[130] -translate-x-1/2">
          <div className="tac-panel-strong rounded-lg border-amber-400/70 px-5 py-2 font-display text-sm font-bold text-amber-300 shadow-2xl">
            {toast}
          </div>
        </div>
      )}

      {/* Actual Map Match Loading Screen */}
      {matchLoading && (() => {
        const mInfo = MAP_DICT[matchLoading.mapId] ?? MAP_DICT.solara;
        const modeLabel = MODE_INFO[matchLoading.mode]?.label ?? matchLoading.mode;
        return (
          <div className="fixed inset-0 z-[120] flex flex-col justify-between overflow-hidden bg-slate-950 text-white">
            {mInfo.previewImage && (
              <img
                src={mInfo.previewImage}
                alt={mInfo.name}
                className="absolute inset-0 h-full w-full object-cover scale-105 opacity-70 transition-transform duration-700"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-slate-950/75" />

            <div className="relative z-10 flex items-center justify-between p-5 sm:p-7">
              <div className="font-mono-hud text-xs uppercase tracking-[0.22em] text-amber-300">
                ISLAND STRIKE · {modeLabel}
              </div>
              <div className="border border-white/25 bg-slate-950/75 px-3 py-1 font-mono-hud text-[11px] uppercase text-slate-200">
                {mInfo.subtitle}
              </div>
            </div>

            <div className="relative z-10 p-5 sm:p-8 max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Deploying To
              </div>
              <h2 className="mt-0.5 font-display text-4xl sm:text-6xl font-black uppercase tracking-tight leading-none text-white drop-shadow-2xl">
                {mInfo.name}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-200 drop-shadow">
                {mInfo.description}
              </p>

              <div className="mt-5 w-full max-w-md">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-200 font-medium">{matchLoading.stage}</span>
                  <span className="font-mono-hud font-bold text-amber-300">
                    {matchLoading.pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded bg-slate-900/90 border border-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-150"
                    style={{ width: `${matchLoading.pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Landscape hint on narrow portrait mobile screens */}
      <div className="portrait-hint hidden fixed inset-0 z-50 flex-col items-center justify-center bg-[#0b0f14] p-6 text-center">
        <RotateCcw className="h-10 w-10 text-amber-400 mb-3" />
        <h2 className="font-display text-2xl font-bold">Rotate to Landscape</h2>
        <p className="mt-2 text-xs text-slate-400 max-w-xs">
          ISLAND STRIKE is designed for landscape mobile gameplay.
        </p>
      </div>

      {/* Existing Lobby & Meta Screens */}
      {screen !== 'playing' && !isCustomOverlay && !matchLoading && (
        <LobbyOverlays
          screen={screen}
          save={save}
          selectedMode={selectedMode}
          selectedMap={selectedMap}
          difficulty={difficulty}
          activePresetId={activePresetId}
          onNavigate={setScreen}
          onSelectMode={setSelectedMode}
          onSelectMap={handleSelectMap}
          onSelectDifficulty={setDifficulty}
          onSelectPreset={(p) => setActivePresetId(p?.id ?? null)}
          onStartMatch={handleStartMatch}
          onUpdateLoadout={handleUpdateLoadout}
          onBuySkin={handleBuySkin}
          onBuyEmote={handleBuyEmote}
          onPlayEmote={(em) => engineRef.current?.setLobbyEmote(em)}
          onClaimMission={handleClaimMission}
          onClaimEvent={handleClaimEvent}
          onClaimMail={handleClaimMail}
          onClaimMilestone={handleClaimMilestone}
          onUpdateSettings={handleUpdateSettings}
          onUpdateName={handleUpdateName}
          onSavePreset={(preset) => {
            updateSave((prev) => ({
              ...prev,
              customPresets: [preset, ...prev.customPresets],
            }));
            setActivePresetId(preset.id);
          }}
          onDeletePreset={(id) => {
            updateSave((prev) => ({
              ...prev,
              customPresets: prev.customPresets.filter((p) => p.id !== id),
            }));
          }}
          onResetSave={handleResetSave}
          onOpenDiamondStore={() => setDiamondModalOpen(true)}
          onMarkNotificationsRead={() =>
            updateSave((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) => ({ ...n, read: true })),
            }))
          }
        />
      )}

      {/* New Dedicated Economy, Store, Luck Royale, Events, Redeem, Profile & Settings Screens */}
      {screen === 'store' && (
        <StoreOverlay
          save={save}
          onClose={() => setScreen('lobby')}
          onOpenDiamondStore={() => setDiamondModalOpen(true)}
          onOpenRedeem={() => setScreen('redeem')}
          onBuyStoreItem={handleBuyStoreItem}
          onEquipItem={handleEquipStoreItem}
          onToggleWishlist={handleToggleWishlist}
          onPreviewLoadout={handleUpdateLoadout}
        />
      )}

      {screen === 'luck_royale' && (
        <LuckRoyaleOverlay
          save={save}
          onClose={() => setScreen('lobby')}
          onOpenDiamondStore={() => setDiamondModalOpen(true)}
          onSpinGoldRoyale={handleSpinGoldRoyale}
          onToggleFadedRemove={handleToggleFadedRemove}
          onResetFadedWheel={handleResetFadedWheel}
          onSpinFadedWheel={handleSpinFadedWheel}
        />
      )}

      {(screen === 'events' || screen === 'missions') && (
        <EventsOverlay
          save={save}
          initialTab={screen === 'missions' ? 'daily' : 'login'}
          onClose={() => setScreen('lobby')}
          onClaimDailyLogin={handleClaimDailyLogin}
          onClaimWeeklyLogin={handleClaimWeeklyLogin}
          onClaimMission={handleClaimNewMission}
          onClaimAchievement={handleClaimAchievement}
          onClaimRewardTrack={handleClaimRewardTrack}
          onExchangeOffer={handleExchangeOffer}
        />
      )}

      {screen === 'redeem' && (
        <RedeemOverlay
          save={save}
          onClose={() => setScreen('lobby')}
          onRedeemCode={handleRedeemCode}
          onExchangeOffer={handleExchangeOffer}
        />
      )}

      {screen === 'profile' && (
        <ProfileOverlay
          save={save}
          onClose={() => setScreen('lobby')}
          onUpdateProfile={(patch) => {
            updateSave((prev) => {
              const nextName = patch.playerName ?? prev.playerName;
              if (patch.playerName) engineRef.current?.updateSettings(prev.settings, nextName);
              return { ...prev, playerName: nextName, bio: patch.bio ?? prev.bio };
            });
          }}
          onUpdateLoadout={handleUpdateLoadout}
          onToggleWishlist={handleToggleWishlist}
        />
      )}

      {screen === 'settings' && !showHudEditor && (
        <SettingsOverlay
          save={save}
          onClose={() => setScreen('lobby')}
          onUpdateSettings={handleUpdateSettings}
          onResetSave={handleResetSave}
          onOpenCustomHud={() => setShowHudEditor(true)}
        />
      )}

      {showHudEditor && (
        <CustomHudEditor
          initialLayout={save.settings.hudLayout}
          initialPreset={save.settings.hudPreset}
          onClose={() => setShowHudEditor(false)}
          onSave={(hudLayout, hudPreset) => {
            handleUpdateSettings({ hudLayout, hudPreset });
          }}
        />
      )}

      {screen === 'notifications' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md border border-white/15 bg-slate-950 p-5 text-slate-100">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-white">
                <Bell size={18} className="text-sky-400" />
                Notifications
              </div>
              <button onClick={() => setScreen('lobby')} className="p-1.5 hover:bg-white/10">
                <X size={18} />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto">
              {save.notifications.map((n) => (
                <div key={n.id} className="border border-white/10 bg-slate-900 p-3">
                  <div className="font-display text-base font-bold uppercase text-amber-300">{n.title}</div>
                  <p className="text-xs text-slate-300 mt-0.5">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Advanced Gameplay Screens (Skills, Pets, Guild, Custom Room, Training Hub, Evo Weapons, Emotes, Loadout, Honor) */}
      {isAdvancedScreen && (
        <AdvancedOverlays
          screen={screen}
          save={save}
          onClose={() => setScreen('lobby')}
          onUpdateSave={updateSave}
          onLaunchCustomRoom={(cfg) => handleStartMatch('custom', null, cfg)}
          onLaunchTrainingZone={(zone) => handleStartMatch('training', null, null, zone)}
        />
      )}

      {/* Craftland Custom Map Builder */}
      {screen === 'craftland' && (
        <CraftlandEditor
          maps={save.craftlandMaps ?? []}
          onSaveMaps={(maps) => updateSave((prev) => ({ ...prev, craftlandMaps: maps }))}
          onPlayMap={(m) => {
            const roomCfg: CustomRoomConfig = {
              name: m.name,
              format: '1v1',
              mapId: m.theme === 'desert' ? 'redstone' : m.theme === 'snow' ? 'frostpeak' : m.theme === 'valley' ? 'ironbridge' : 'solara',
              mode: 'lone_wolf_1v1',
              unlimitedAmmo: m.unlimitedAmmo,
              unlimitedGloo: true,
              customHp: m.maxHp,
              noFallDamage: true,
              weaponRestriction: 'all',
              oneTapMode: m.oneTap,
              botDifficulty: difficulty,
              craftlandMapId: m.id,
            };
            handleStartMatch('custom', null, roomCfg);
          }}
          onClose={() => setScreen('lobby')}
        />
      )}

      {/* Diamond Store — Coming Soon Popup (never credits or deducts Diamonds!) */}
      <DiamondStoreModal open={diamondModalOpen} onClose={() => setDiamondModalOpen(false)} />

      {/* Active Gameplay HUD */}
      {screen === 'playing' && hud && (
        <GameplayHUD
          hud={hud}
          minimap={minimap}
          paused={paused}
          showSupplyPicker={showSupplyPicker}
          onCloseSupplyPicker={() => setShowSupplyPicker(false)}
          showVending={showVending}
          onCloseVending={() => setShowVending(false)}
          showBackpack={showBackpack}
          onToggleBackpack={() => setShowBackpack((b) => !b)}
          onBuyVending={(item) => {
            const res = engineRef.current?.buyVendingItem(item);
            if (res?.ok) pushToast(res.message);
            return res;
          }}
          onAttachScope={(slot, scope) => engineRef.current?.attachScope(slot, scope)}
          onRemoveScope={(slot) => engineRef.current?.removeScope(slot)}
          onAttachSilencer={(slot) => engineRef.current?.attachSilencer(slot)}
          onAttachExtendedMag={(slot) => engineRef.current?.attachExtendedMag(slot)}
          onUseSuperMedkit={() => engineRef.current?.useSuperMedkit()}
          onUseInhaler={() => engineRef.current?.useInhaler()}
          onUseRepairKit={() => engineRef.current?.useRepairKit()}
          onUseGlooChip={() => engineRef.current?.useGlooChip()}
          onUsePortal={() => engineRef.current?.usePortal()}
          onPauseToggle={handlePauseToggle}
          onReturnLobby={handleReturnLobby}
          onRestartMatch={() => handleStartMatch()}
          onJumpPlane={() => engineRef.current?.jumpFromPlane()}
          onDeployChute={() => engineRef.current?.deployParachute()}
          onSelectSlot={(s) => engineRef.current?.selectSlot(s)}
          onReload={() => engineRef.current?.triggerReload()}
          onGloo={() => engineRef.current?.toggleGlooWall()}
          onGrenade={() => engineRef.current?.throwProjectile('grenade')}
          onSmoke={() => engineRef.current?.throwProjectile('smoke')}
          onMedkit={() => engineRef.current?.useMedkit()}
          onAbility={() => engineRef.current?.activateAbility()}
          onInteract={() => engineRef.current?.interactOrVehicle()}
          onBuyItem={(kind, wid, cost) =>
            engineRef.current?.buyClashSquadItem(kind, wid, cost)
          }
          onSkipBuy={() => engineRef.current?.skipBuyPhase()}
          onPickWeapon={(wid) => engineRef.current?.pickLoneWolfWeapon(wid)}
          onDeployBonfire={() => engineRef.current?.deployBonfire()}
          onDeployLaunchPad={(mini) => engineRef.current?.deployLaunchPad(mini)}
          onSetTrainingZone={(zone) => engineRef.current?.setTrainingZone(zone)}
          onPlayMatchEmote={(em) => engineRef.current?.playMatchEmote(em)}
          emoteWheel={save.equippedEmotes ?? ['wave', 'salute', 'victory', 'shuffle_dance']}
        />
      )}

      {/* Mobile Touch Controls */}
      {hud && (
        <MobileControls
          hud={hud}
          layout={save.settings.hudLayout}
          visible={showTouchControls}
          hudOpacity={save.settings.hudOpacity}
          leftFireMode={save.settings.leftFireButton}
          onMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onLook={(dx, dy) => engineRef.current?.applyLookDelta(dx, dy)}
          onFire={(firing) => engineRef.current?.setTouchFire(firing)}
          onAds={() => engineRef.current?.setADS(!hud.isADS)}
          onJump={() => engineRef.current?.triggerJump()}
          onCrouch={() => engineRef.current?.toggleCrouch()}
          onProne={() => engineRef.current?.toggleProne()}
          onReload={() => engineRef.current?.triggerReload()}
          onGloo={() => engineRef.current?.quickDeployGloo()}
          onGrenade={() => engineRef.current?.throwProjectile('grenade')}
          onSprint={() => engineRef.current?.toggleSprintLock()}
          onMedkit={() => engineRef.current?.useMedkit()}
          onInteract={() => engineRef.current?.interactOrVehicle()}
          onBackpack={() => setShowBackpack((b) => !b)}
          onVehicleExit={() => engineRef.current?.interactOrVehicle()}
          onVehicleControl={(throttle, steer, brake, handbrake) =>
            engineRef.current?.setVehicleControl(throttle, steer, brake, handbrake)
          }
          onAbility={() => engineRef.current?.activateAbility()}
          onEject={() => engineRef.current?.jumpFromPlane()}
          onChute={() => engineRef.current?.deployParachute()}
        />
      )}
    </div>
  );
}
