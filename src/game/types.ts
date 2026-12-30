export type ScreenId =
  | 'startup'
  | 'loading'
  | 'lobby'
  | 'modes'
  | 'maps'
  | 'characters'
  | 'pets'
  | 'vault'
  | 'armory'
  | 'weapon_skins'
  | 'collection'
  | 'missions'
  | 'events'
  | 'mail'
  | 'leaderboard'
  | 'custom'
  | 'profile'
  | 'settings'
  | 'store'
  | 'luck_royale'
  | 'redeem'
  | 'notifications'
  | 'skills'
  | 'guild'
  | 'craftland'
  | 'training_hub'
  | 'evo_weapons'
  | 'emotes'
  | 'loadout'
  | 'honor'
  | 'playing'
  | 'paused'
  | 'results';

export type GameMode =
  | 'br_solo'
  | 'br_duo'
  | 'br_squad'
  | 'br_ranked_solo'
  | 'br_ranked_duo'
  | 'br_ranked_squad'
  | 'clash_squad'
  | 'cs_ranked'
  | 'lone_wolf_1v1'
  | 'lone_wolf_2v2'
  | 'training'
  | 'custom';

export type MapId = 'solara' | 'ironbridge' | 'redstone' | 'frostpeak';

export type BotDifficulty =
  | 'beginner'
  | 'easy'
  | 'normal'
  | 'hard'
  | 'expert'
  | 'elite'
  | 'master'
  | 'grandmaster';

export type BotPersonality =
  | 'aggressive'
  | 'defensive'
  | 'sniper'
  | 'tactical'
  | 'support'
  | 'balanced';

export type WeaponCategory =
  | 'ar'
  | 'smg'
  | 'shotgun'
  | 'sniper'
  | 'lmg'
  | 'pistol'
  | 'special'
  | 'melee';

export type LootRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type AbilityId =
  | 'speed_boost'
  | 'healing_aura'
  | 'energy_shield'
  | 'quick_reload'
  | 'detection_pulse'
  | 'stealth_move';

export type PetId = 'dog' | 'cat' | 'falcon' | 'robot';

export type VehicleType = 'sports' | 'jeep' | 'motorcycle' | 'pickup' | 'military';

export type EmoteId =
  | 'idle'
  | 'wave'
  | 'salute'
  | 'victory'
  | 'inspect'
  | 'shuffle_dance'
  | 'throne_victory'
  | 'chicken_funny'
  | 'fist_greet'
  | 'champion_spin'
  | 'evo_flare';

export type ActiveSkillId =
  | 'speed_surge'
  | 'energy_shield'
  | 'energy_master'
  | 'shadow_dash'
  | 'camouflage';

export type PassiveSkillId =
  | 'swift_runner'
  | 'armor_breaker'
  | 'enemy_tracker'
  | 'quick_healer';

export interface EquippedSkills {
  active: ActiveSkillId;
  passives: PassiveSkillId[]; // max 3
}

export type AdvancedPetId =
  | 'waggor_bot'
  | 'sky_falcon'
  | 'beast_companion'
  | 'healing_otter'
  | 'scout_drone';

export interface PetProgress {
  level: number; // 1..5
  primaryColor?: string;
  accentColor?: string;
}

export interface GuildMember {
  id: string;
  name: string;
  role: 'Leader' | 'Officer' | 'Member';
  level: number;
  activity: number;
  rankLabel: string;
  wins: number;
}

export interface GuildState {
  joined: boolean;
  name: string;
  logo: string;
  level: number;
  activity: number;
  warScore: number;
  warWins: number;
  members: GuildMember[];
  claimedMissions: string[];
  joinedAt: number;
}

export type MatchFormat = 'solo' | 'duo' | 'squad' | '1v1' | '2v2' | '4v4';
export type WeaponRestriction = 'all' | 'shotguns_only' | 'snipers_only' | 'pistols_only' | 'ar_smg';

export interface CustomRoomConfig {
  name: string;
  format: MatchFormat;
  mapId: MapId;
  mode: GameMode;
  unlimitedAmmo: boolean;
  unlimitedGloo: boolean;
  customHp: number; // 100, 200, 500
  noFallDamage: boolean;
  weaponRestriction: WeaponRestriction;
  oneTapMode: boolean;
  botDifficulty: BotDifficulty;
  craftlandMapId?: string | null;
}

export type CraftlandObjKind =
  | 'house'
  | 'building'
  | 'wall'
  | 'box'
  | 'tree'
  | 'spawn'
  | 'loot'
  | 'ramp'
  | 'platform';

export interface CraftlandObject {
  id: string;
  kind: CraftlandObjKind;
  x: number; // grid coords -20..20
  z: number; // grid coords -20..20
  y?: number; // elevation for parkour
  rot?: number; // quarter turns
}

export interface CraftlandMap {
  id: string;
  name: string;
  description: string;
  theme: 'tropical' | 'desert' | 'snow' | 'valley';
  maxHp: number;
  unlimitedAmmo: boolean;
  oneTap: boolean;
  objects: CraftlandObject[];
  updatedAt: number;
}

export type MatchLoadoutItemId =
  | 'bonfire'
  | 'bounty_token'
  | 'supply_crate'
  | 'armor_crate'
  | 'scanner';

export type TrainingZone = 'target_range' | 'combat_zone' | 'social_zone';

export interface HonorHistoryEntry {
  id: string;
  timestamp: number;
  delta: number;
  reason: string;
  scoreAfter: number;
}

export interface HonorState {
  score: number; // 0..100
  history: HonorHistoryEntry[];
  completedRecovery: string[];
}

export type MatchPhase =
  | 'idle'
  | 'airplane'
  | 'freefall'
  | 'parachute'
  | 'buy_phase'
  | 'weapon_pick'
  | 'combat'
  | 'round_end'
  | 'victory'
  | 'defeat';

export type Stance = 'stand' | 'crouch' | 'prone';

export interface WeaponDef {
  id: string;
  name: string;
  category: WeaponCategory;
  damage: number;
  headshotMult: number;
  fireRate: number;
  reloadTime: number;
  magSize: number;
  range: number;
  spread: number;
  adsSpread: number;
  recoil: number;
  moveSpeedMult: number;
  pellets: number;
  auto: boolean;
  explosive?: boolean;
  dual?: boolean;
  healsAlly?: boolean;
  price: number;
  color: string;
  accentColor: string;
  woodStock?: boolean;
  armorPen?: number; // 0..1 armor penetration fraction
  burstCount?: number; // e.g. 3 for FAMAS
  effectiveRange?: number; // full damage distance in meters before falloff
  falloffMinMult?: number; // min damage multiplier beyond max range
  description: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  bio: string;
  abilityId: AbilityId;
  abilityName: string;
  abilityDesc: string;
  abilityDuration: number;
  abilityCooldown: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'ponytail' | 'swept' | 'buzz' | 'bob';
  gender: 'male' | 'female';
}

export interface PetDef {
  id: PetId;
  name: string;
  perkTitle: string;
  perkDesc: string;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
}

export type CosmeticSlot =
  | 'weapon'
  | 'outfit'
  | 'bundle'
  | 'headgear'
  | 'mask'
  | 'backpack'
  | 'shoes'
  | 'parachute'
  | 'gloo_wall'
  | 'pet'
  | 'banner'
  | 'avatar';

export interface SkinItem {
  id: string;
  name: string;
  slot: CosmeticSlot;
  rarity: LootRarity;
  primaryColor: string;
  accentColor: string;
  cost: number;
  currency?: 'gold' | 'gems';
  description: string;
}

export interface EmoteDef {
  id: EmoteId;
  name: string;
  desc: string;
  cost: number;
}

export interface MissionDef {
  id: string;
  title: string;
  metric: 'kills' | 'matches' | 'wins' | 'damage' | 'headshots' | 'gloo';
  target: number;
  goldReward: number;
  gemsReward: number;
  xpReward: number;
}

export interface MailItem {
  id: string;
  title: string;
  body: string;
  gold: number;
  gems: number;
  xp: number;
  claimed: boolean;
  timestamp: number;
}

export interface MapPOI {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  kind:
    | 'city'
    | 'clocktower'
    | 'peak'
    | 'factory'
    | 'military'
    | 'village'
    | 'hospital'
    | 'police'
    | 'school'
    | 'bridge'
    | 'ruins'
    | 'refinery'
    | 'lake'
    | 'bunker'
    | 'shop';
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  description: string;
  size: number;
  skyColor: string;
  horizonColor: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  waterLevel: number;
  waterColor: string;
  groundBase: string;
  groundAlt: string;
  groundPeak: string;
  sandColor: string;
  treeColor: string;
  rockColor: string;
  accentColor: string;
  previewImage?: string;
  comingSoon?: boolean;
  pois: MapPOI[];
}

export interface CustomMapPreset {
  id: string;
  name: string;
  baseMapId: MapId;
  botCount: number;
  difficulty: BotDifficulty;
  zoneSpeedMult: number;
  startingWeaponId: string;
  glooWallsStart: number;
  lowGravity: boolean;
  fastAbilities: boolean;
}

export type HitZone = 'head' | 'chest' | 'stomach' | 'arm' | 'leg';

export type HudLayoutPreset = '4_finger' | '3_finger' | '2_finger' | 'custom';

export interface HudControlConfig {
  x: number; // % of screen width
  y: number; // % of screen height
  scale: number; // 0.1..1.0 size ratio (displayed as 10%..100%)
  opacity?: number; // 0.0..1.0
  visible?: boolean;
}

export interface HudButtonLayout {
  joystick: HudControlConfig;
  fire: HudControlConfig;
  leftFire: HudControlConfig;
  ads: HudControlConfig;
  jump: HudControlConfig;
  crouch: HudControlConfig;
  prone: HudControlConfig;
  reload: HudControlConfig;
  gloo: HudControlConfig;
  grenade: HudControlConfig;
  sprint: HudControlConfig;
  medkit: HudControlConfig;
  interact: HudControlConfig;
  backpack: HudControlConfig;
  vehicle: HudControlConfig;
  ability: HudControlConfig;
}

export type DisplayQuality = 'smooth' | 'standard' | 'ultra' | 'max';

export interface GameSettings {
  graphics: GraphicsQuality;
  displayQuality: DisplayQuality;
  fpsCap: 30 | 60;
  shadowQuality: 'off' | 'low' | 'high';
  textureQuality: 'low' | 'high';
  renderDistance: 'near' | 'normal' | 'far';
  sfxVolume: number;
  musicVolume: number;
  voiceVolume: number;
  sensitivity: number;
  sensRedDot: number;
  sens2x: number;
  sens4x: number;
  sensSniper: number;
  sensFreeLook: number;
  aimPrecision: 'default' | 'precise' | 'full_control';
  leftFireButton: 'always' | 'scope_only' | 'off';
  quickWeaponSwitch: boolean;
  quickReload: boolean;
  hudOpacity: number;
  hudButtonScale: number;
  brBotCount: number;
  autoPickup: boolean;
  autoPickupWeapons: boolean;
  autoPickupArmor: boolean;
  autoPickupAmmo: boolean;
  autoPickupMedkits: boolean;
  autoPickupGrenades: boolean;
  autoPickupGloo: boolean;
  autoPickupSpeed: 'normal' | 'fast';
  autoScaleDifficulty: boolean;
  touchControlsMode: 'auto' | 'always' | 'hidden';
  language: 'English' | 'Urdu' | 'Hindi' | 'Spanish';
  vibration: boolean;
  notificationsEnabled: boolean;
  hudPreset: HudLayoutPreset;
  hudLayout: HudButtonLayout;
}

export interface MatchHistoryEntry {
  id: string;
  timestamp: number;
  mode: GameMode;
  mapId: MapId;
  result: 'victory' | 'defeat';
  placement: number;
  totalParticipants: number;
  kills: number;
  damage: number;
  survivalSec: number;
  xpEarned: number;
  coinsEarned: number;
  gemsEarned: number;
  rankDelta: number;
}

export interface LoadoutSelection {
  characterId: string;
  petId: PetId;
  lobbyWeaponId: string;
  weaponSkinId: string;
  outfitSkinId: string;
  headgearSkinId: string;
  maskSkinId: string;
  backpackSkinId: string;
  shoesSkinId: string;
  parachuteSkinId: string;
  glooSkinId: string;
  petSkinId: string;
  bannerId: string;
  avatarId: string;
}

export type TokenKey = 'event' | 'weapon' | 'rank' | 'guild' | 'duplicate';

export type StoreCategory =
  | 'fashion'
  | 'bundles'
  | 'characters'
  | 'pets'
  | 'weapon_skins'
  | 'gloo_skins'
  | 'backpacks'
  | 'parachutes'
  | 'emotes'
  | 'loot_boxes'
  | 'daily_specials'
  | 'crates'
  | 'redeem';

export interface StoreItemDef {
  id: string;
  name: string;
  category: StoreCategory;
  rarity: LootRarity;
  price: number;
  currency: 'gold' | 'diamond';
  description: string;
  primaryColor: string;
  accentColor: string;
  grantsSkinId?: string;
  grantsCharacterId?: string;
  grantsPetId?: PetId;
  grantsEmoteId?: EmoteId;
  grantsTicket?: 'gold_royale' | 'weapon_royale';
  isCrate?: boolean;
  crateGoldMin?: number;
  crateGoldMax?: number;
  badge?: string;
}

export interface RoyaleRewardDef {
  id: string;
  name: string;
  rarity: LootRarity;
  weight: number;
  color: string;
  accent: string;
  kind: 'skin' | 'gold' | 'tokens' | 'ticket' | 'emote';
  skinId?: string;
  emoteId?: EmoteId;
  amount?: number;
  tokenType?: TokenKey;
}

export interface RedeemCodeDef {
  code: string;
  label: string;
  expiresAt: string; // YYYY-MM-DD
  gold: number;
  xp: number;
  tokens?: Partial<Record<TokenKey, number>>;
  goldTickets?: number;
  skinId?: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  metric: 'kills' | 'wins' | 'matches' | 'headshots' | 'gloo' | 'level' | 'skins';
  target: number;
  goldReward: number;
  xpReward: number;
  tokensReward: number;
}

export interface DailyMissionDef {
  id: string;
  title: string;
  period: 'daily' | 'weekly';
  metric: 'matches' | 'kills' | 'survival' | 'loot' | 'wins' | 'br_wins' | 'cs_matches' | 'rank_rp';
  target: number;
  goldReward: number;
  xpReward: number;
  eventTokens: number;
  ticketReward?: number;
}

export interface ExchangeOfferDef {
  id: string;
  name: string;
  tokenType: TokenKey;
  cost: number;
  rarity: LootRarity;
  kind: 'skin' | 'gold' | 'ticket';
  skinId?: string;
  amount?: number;
  color: string;
}

export interface RewardHistoryEntry {
  id: string;
  timestamp: number;
  source: string;
  detail: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
}

export interface LuckRoyaleState {
  goldSpins: number;
  goldPity: number;
  fadedRemoved: string[];
  fadedWon: string[];
  fadedSpins: number;
}

export interface TrialCardItem {
  id: string;
  label: string;
  kind: 'weapon' | 'character';
  expiresAt: number;
}

export interface PlayerSave {
  playerId: string;
  playerName: string;
  bio: string;
  likes: number;
  level: number; // 1..100
  xp: number;
  coins: number; // Lobby Gold currency
  gems: number; // Legacy alias kept for compatibility (local bonus)
  diamonds: number; // Premium Diamond balance — strictly 0 until future store activation
  goldRoyaleTickets: number;
  weaponRoyaleTickets: number;
  diamondRoyaleTickets: number;
  tokens: Record<TokenKey, number>;
  rankPoints: number; // BR Offline RP
  csRankPoints: number; // CS Offline RP
  matchesPlayed: number;
  wins: number;
  totalKills: number;
  totalHeadshots: number;
  totalDamage: number;
  totalGlooWalls: number;
  totalSurvivalSec: number;
  totalLootCollected: number;
  bestPlacement: number;
  loginStreak: number;
  lastClaimDay: string;
  dailyLoginClaimedDay: string;
  weeklyLoginDay: number;
  weeklyLoginLastDay: string;
  unlockedSkins: string[];
  unlockedCharacters: string[];
  unlockedPets: PetId[];
  unlockedEmotes: EmoteId[];
  wishlist: string[];
  trialCards: TrialCardItem[];
  claimedMilestones: number[];
  claimedMissions: string[];
  claimedDailyMissions: string[];
  claimedWeeklyMissions: string[];
  claimedAchievements: string[];
  rewardTrackClaimed: number[];
  claimedEvents: string[];
  redeemedCodes: string[];
  dailyStats: {
    date: string;
    matches: number;
    kills: number;
    survivalSec: number;
    loot: number;
    wins: number;
  };
  weeklyStats: {
    weekKey: string;
    matches: number;
    kills: number;
    brWins: number;
    csMatches: number;
  };
  luckRoyale: LuckRoyaleState;
  rewardHistory: RewardHistoryEntry[];
  notifications: NotificationItem[];
  loadout: LoadoutSelection;
  settings: GameSettings;
  customPresets: CustomMapPreset[];
  matchHistory: MatchHistoryEntry[];
  mail: MailItem[];
  lastSelectedMap?: MapId;
  // Advanced Systems (Offline persistent save)
  equippedSkills?: EquippedSkills;
  activeAdvPet?: AdvancedPetId;
  petProgress?: Record<AdvancedPetId, PetProgress>;
  guild?: GuildState;
  customRoom?: CustomRoomConfig;
  craftlandMaps?: CraftlandMap[];
  evoLevels?: Record<string, number>; // evoWeaponId -> 1..7
  equippedEmotes?: EmoteId[]; // quick emote wheel (up to 6)
  matchLoadout?: MatchLoadoutItemId[]; // exactly 2 items
  honor?: HonorState;
}

export type ScopeType = 'none' | 'red_dot' | '2x' | '4x' | '8x' | 'thermal';
export type RemovableScopeType = 'red_dot' | '2x' | '4x' | 'thermal';

export interface ThermalTarget {
  id: string;
  x: number; // % of screen width
  y: number; // % of screen height
  dist: number; // meters
}

export type VendingCategory = 'weapons' | 'armor' | 'utility' | 'tactical' | 'revive';

export interface VendingItemDef {
  id: string;
  name: string;
  category: VendingCategory;
  kind:
    | 'weapon'
    | 'scope'
    | 'silencer'
    | 'extended_mag'
    | 'vest'
    | 'helmet'
    | 'repair_kit'
    | 'medkit'
    | 'super_medkit'
    | 'inhaler'
    | 'gloo'
    | 'gloo_chip'
    | 'grenade'
    | 'smoke'
    | 'mini_drone'
    | 'portal'
    | 'uav'
    | 'revive_card';
  weaponId?: string;
  scopeType?: RemovableScopeType;
  cost: number;
  description: string;
  badge?: string;
  amount?: number;
}

export interface EquippedWeaponState {
  weaponId: string;
  rarity: LootRarity;
  ammoInMag: number;
  reserveAmmo: number;
  scope?: ScopeType;
  silenced?: boolean;
  extendedMag?: boolean;
}

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
  isPlayerInvolved: boolean;
  time: number;
}

export interface FloatingDamage {
  id: number;
  value: number;
  headshot: boolean;
  hitType: 'normal' | 'armor' | 'headshot';
  x: number;
  y: number;
  life: number;
}

export interface NearbyPrompt {
  kind: 'loot' | 'vehicle' | 'revive' | 'supply' | 'vending' | 'revival' | 'zipline' | 'launchpad' | 'airdrop' | 'arsenal';
  label: string;
  rarity?: LootRarity;
}

export interface SquadMateStatus {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  knocked: boolean;
}

export interface VehicleHudState {
  type: VehicleType;
  name: string;
  speedKmh: number;
  hp: number;
  maxHp: number;
  fuel: number;
}

export interface RankTierInfo {
  stageName: string;
  divisionLabel: string; // e.g. "Bronze II", "Heroic ★3", "Grandmaster IV"
  stars: number;
  minRp: number;
  nextRp: number;
  color: string;
  tierIndex: number;
  progress: number;
  isGrandmaster: boolean;
}

export interface HudSnapshot {
  phase: MatchPhase;
  mode: GameMode;
  mapId: MapId;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  vestLevel: number;
  helmetLevel: number;
  backpackLevel: number;
  stance: Stance;
  isADS: boolean;
  isSprinting: boolean;
  isReloading: boolean;
  reloadProgress: number;
  isHealing: boolean;
  healProgress: number;
  isKnocked: boolean;
  bleedoutTimer: number;
  reviveProgress: number;
  glooPreviewActive: boolean;
  spreadPx: number;
  hitMarkerTimer: number;
  hitMarkerHeadshot: boolean;
  damageFlashTimer: number;
  aliveCount: number;
  totalCount: number;
  kills: number;
  damageDealt: number;
  headshots: number;
  glooPlaced: number;
  survivalSec: number;
  placement: number;
  altitude: number;
  canJumpFromPlane: boolean;
  canDeployParachute: boolean;
  planeProgress: number;
  zoneStage: number;
  zoneTimer: number;
  zoneShrinking: boolean;
  outsideZone: boolean;
  zoneDamagePerSec: number;
  distanceToSafe: number;
  weapons: (EquippedWeaponState | null)[];
  activeSlot: number;
  glooWalls: number;
  medkits: number;
  firstAids: number;
  grenades: number;
  smokes: number;
  abilityName: string;
  abilityActive: boolean;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  nearbyPrompt: NearbyPrompt | null;
  vehicle: VehicleHudState | null;
  killFeed: KillFeedItem[];
  floatingDamages: FloatingDamage[];
  squad: SquadMateStatus[];
  roundNumber: number;
  maxRounds: number;
  roundTimer: number;
  teamScore: number;
  enemyScore: number;
  csCurrency: number;
  roundMessage: string;
  roundWinner: 'team' | 'enemy' | null;
  loneWolfPickWeapon: boolean;
  trainingHits: number;
  trainingScore: number;
  xpEarned: number;
  coinsEarned: number;
  gemsEarned: number;
  rankDelta: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  noticeText: string;
  activeBotDiff: BotDifficulty;
  matchCoins: number;
  reviveCards: number;
  redZoneActive: boolean;
  insideRedZone: boolean;
  lootCollected: number;
  airdropCount: number;
  ep: number;
  maxEp: number;
  vestDurability: number;
  vestMaxDurability: number;
  helmetDurability: number;
  helmetMaxDurability: number;
  sprintLocked: boolean;
  lastHitZone: HitZone | null;
  lastHitArmor: boolean;
  // Scope & attachments
  activeScope: ScopeType;
  activeScopeBuiltin: boolean;
  activeWeaponSupportsScope: boolean;
  scopeInventory: Record<RemovableScopeType, number>;
  silencers: number;
  extendedMags: number;
  // Extended consumables & tactical gadgets
  superMedkits: number;
  inhalers: number;
  repairKits: number;
  glooChips: number;
  portalCharges: number;
  uavTimer: number;
  droneTimer: number;
  thermalTargets: ThermalTarget[];
  // Revive availability
  canReviveInMode: boolean;
  hasEliminatedTeammate: boolean;
  // Advanced Gameplay State
  activeSkillId: ActiveSkillId;
  activeSkillName: string;
  camouflageActive: boolean;
  passiveSkills: PassiveSkillId[];
  activePetId: AdvancedPetId;
  activePetName: string;
  petAbilityCooldown: number;
  petAbilityMaxCooldown: number;
  glooMakerCharge: number; // 0..100
  glooMakerCharges: number; // stocked auto-generated walls
  bonfireCharges: number;
  launchPadCharges: number;
  miniLaunchPadCharges: number;
  bountyPending: boolean;
  scannerTimer: number;
  activeEmote: EmoteId | null;
  trainingZone: TrainingZone;
  shotsFired: number;
  shotsHit: number;
  customRoomActive: boolean;
  oneTapActive: boolean;
  unlimitedGlooActive: boolean;
  unlimitedAmmoActive: boolean;
  evoWeaponLevel: number;
  evoWeaponName: string | null;
}

export interface MinimapSnapshot {
  mapId: MapId;
  mapSize: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  zoneX: number;
  zoneZ: number;
  zoneRadius: number;
  nextZoneX: number;
  nextZoneZ: number;
  nextZoneRadius: number;
  planeActive: boolean;
  planeStartX: number;
  planeStartZ: number;
  planeEndX: number;
  planeEndZ: number;
  planeX: number;
  planeZ: number;
  enemies: { x: number; z: number; revealed: boolean }[];
  allies: { x: number; z: number }[];
  vehicles: { x: number; z: number }[];
  lootHigh: { x: number; z: number }[];
  vendingMachines: { x: number; z: number }[];
  pois: MapPOI[];
  mode: GameMode;
}
