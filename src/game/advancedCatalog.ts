import {
  ActiveSkillId,
  AdvancedPetId,
  CraftlandMap,
  CustomRoomConfig,
  EmoteId,
  GuildMember,
  GuildState,
  HonorState,
  MatchLoadoutItemId,
  PassiveSkillId,
} from './types';

// =========================================================================
// 1. CHARACTER SKILLS SYSTEM (1 Active + 3 Passives)
// =========================================================================

export interface ActiveSkillDef {
  id: ActiveSkillId;
  name: string;
  characterName: string;
  desc: string;
  duration: number;
  cooldown: number;
  color: string;
}

export interface PassiveSkillDef {
  id: PassiveSkillId;
  name: string;
  desc: string;
  color: string;
}

export const ACTIVE_SKILLS: ActiveSkillDef[] = [
  {
    id: 'speed_surge',
    name: 'Speed Surge',
    characterName: 'Kael Vance',
    desc: 'Temporarily boosts movement speed by +38% for 7s.',
    duration: 7,
    cooldown: 24,
    color: '#f59e0b',
  },
  {
    id: 'energy_shield',
    name: 'Energy Shield',
    characterName: 'Orion Rook',
    desc: 'Deploys a protective +80 energy barrier around you for 8s.',
    duration: 8,
    cooldown: 30,
    color: '#38bdf8',
  },
  {
    id: 'energy_master',
    name: 'Energy Master',
    characterName: 'Mira Solis',
    desc: 'Instantly grants +50 EP and rapidly converts EP into HP for 8s.',
    duration: 8,
    cooldown: 26,
    color: '#10b981',
  },
  {
    id: 'shadow_dash',
    name: 'Shadow Dash',
    characterName: 'Zara Kestrel',
    desc: 'Performs a fast forward tactical dash (14m burst).',
    duration: 0.6,
    cooldown: 16,
    color: '#a855f7',
  },
  {
    id: 'camouflage',
    name: 'Camouflage',
    characterName: 'Nyx Vale',
    desc: 'Cloaks your silhouette for 6s; enemies lose lock unless very close.',
    duration: 6,
    cooldown: 32,
    color: '#2dd4bf',
  },
];

export const PASSIVE_SKILLS: PassiveSkillDef[] = [
  {
    id: 'swift_runner',
    name: 'Swift Runner',
    desc: 'Increases sprint speed by +14% continuously.',
    color: '#f59e0b',
  },
  {
    id: 'armor_breaker',
    name: 'Armor Breaker',
    desc: 'Improves armor penetration by +20% on rifles, SMGs, and snipers.',
    color: '#ef4444',
  },
  {
    id: 'enemy_tracker',
    name: 'Enemy Tracker',
    desc: 'Marks enemies on your minimap for 6s after hitting them.',
    color: '#38bdf8',
  },
  {
    id: 'quick_healer',
    name: 'Quick Healer',
    desc: 'Reduces Medkit and healing cast time by 35%.',
    color: '#10b981',
  },
];

export const ACTIVE_SKILL_MAP: Record<ActiveSkillId, ActiveSkillDef> = Object.fromEntries(
  ACTIVE_SKILLS.map((s) => [s.id, s])
) as Record<ActiveSkillId, ActiveSkillDef>;

export const PASSIVE_SKILL_MAP: Record<PassiveSkillId, PassiveSkillDef> = Object.fromEntries(
  PASSIVE_SKILLS.map((s) => [s.id, s])
) as Record<PassiveSkillId, PassiveSkillDef>;

// =========================================================================
// 2. COLLECTIBLE PET SYSTEM
// =========================================================================

export interface AdvancedPetDef {
  id: AdvancedPetId;
  name: string;
  perkName: string;
  perkDesc: string;
  baseCooldown: number;
  defaultColor: string;
  defaultAccent: string;
  upgradeCosts: number[]; // gold for lv2..lv5
  modelKind: 'robot' | 'falcon' | 'dog' | 'cat';
}

export const ADVANCED_PETS: AdvancedPetDef[] = [
  {
    id: 'waggor_bot',
    name: 'Waggor Bot',
    perkName: 'Cryo Forge',
    perkDesc: 'Generates +1 Gloo Wall when below your cap (faster at higher levels).',
    baseCooldown: 60,
    defaultColor: '#38bdf8',
    defaultAccent: '#0f172a',
    upgradeCosts: [200, 450, 800, 1400],
    modelKind: 'robot',
  },
  {
    id: 'sky_falcon',
    name: 'Sky Falcon',
    perkName: 'Skyline Dive',
    perkDesc: 'Boosts freefall & parachute descent speed (+20% to +50%).',
    baseCooldown: 0,
    defaultColor: '#f59e0b',
    defaultAccent: '#fef3c7',
    upgradeCosts: [200, 450, 800, 1400],
    modelKind: 'falcon',
  },
  {
    id: 'beast_companion',
    name: 'Beast Companion',
    perkName: 'Long Toss',
    perkDesc: 'Extends grenade and smoke throw distance (+20% to +45%).',
    baseCooldown: 0,
    defaultColor: '#b45309',
    defaultAccent: '#fde68a',
    upgradeCosts: [200, 450, 800, 1400],
    modelKind: 'dog',
  },
  {
    id: 'healing_otter',
    name: 'Healing Otter',
    perkName: 'Tide Tonic',
    perkDesc: 'Restores extra EP (+25 to +65 EP) whenever you use a healing item.',
    baseCooldown: 12,
    defaultColor: '#10b981',
    defaultAccent: '#d1fae5',
    upgradeCosts: [200, 450, 800, 1400],
    modelKind: 'cat',
  },
  {
    id: 'scout_drone',
    name: 'Scout Drone',
    perkName: 'Pulse Sweep',
    perkDesc: 'Detects nearby enemies (35m–65m) on the minimap periodically.',
    baseCooldown: 28,
    defaultColor: '#a855f7',
    defaultAccent: '#f3e8ff',
    upgradeCosts: [250, 500, 900, 1500],
    modelKind: 'robot',
  },
];

export const ADVANCED_PET_MAP: Record<AdvancedPetId, AdvancedPetDef> = Object.fromEntries(
  ADVANCED_PETS.map((p) => [p.id, p])
) as Record<AdvancedPetId, AdvancedPetDef>;

export const PET_CUSTOM_COLORS = [
  { name: 'Cobalt', color: '#38bdf8', accent: '#0f172a' },
  { name: 'Solar', color: '#f59e0b', accent: '#fef3c7' },
  { name: 'Emerald', color: '#10b981', accent: '#064e3b' },
  { name: 'Crimson', color: '#ef4444', accent: '#fee2e2' },
  { name: 'Phantom', color: '#a855f7', accent: '#1e1b4b' },
  { name: 'Arctic', color: '#e2e8f0', accent: '#334155' },
];

export function getPetCooldown(petId: AdvancedPetId, level: number): number {
  const def = ADVANCED_PET_MAP[petId];
  if (!def || def.baseCooldown <= 0) return 0;
  return Math.max(8, Math.round(def.baseCooldown * (1 - (level - 1) * 0.13)));
}

// =========================================================================
// 3. OFFLINE GUILD SYSTEM (50 simulated members + Guild War vs AI guilds)
// =========================================================================

export const GUILD_LOGOS = ['🛡️', '⚔️', '🔥', '🦅', '⚡', '👑', '🐺', '💀'];

export const GUILD_MISSIONS = [
  { id: 'gm_matches', title: 'Play 3 Matches', target: 3, activity: 120, gold: 250 },
  { id: 'gm_kills', title: 'Eliminate 15 Enemies', target: 15, activity: 180, gold: 350 },
  { id: 'gm_wins', title: 'Win 1 Battle Royale or CS Match', target: 1, activity: 250, gold: 500 },
  { id: 'gm_war', title: 'Win a Guild War Simulation', target: 1, activity: 300, gold: 600 },
];

export const AI_GUILDS = [
  { id: 'ag_1', name: 'Iron Vanguard', logo: '🛡️', level: 6, activity: 14820, power: 4200 },
  { id: 'ag_2', name: 'Storm Breakers', logo: '⚡', level: 5, activity: 12450, power: 3750 },
  { id: 'ag_3', name: 'Crimson Falcons', logo: '🦅', level: 5, activity: 11090, power: 3500 },
  { id: 'ag_4', name: 'Frost Wolves', logo: '🐺', level: 4, activity: 9320, power: 3100 },
  { id: 'ag_5', name: 'Ember Legion', logo: '🔥', level: 4, activity: 8140, power: 2800 },
];

const SIM_NAMES = [
  'RexZero', 'NovaStrike', 'KiraVolt', 'GhostPine', 'AetherFox', 'BlazeArc', 'DriftKage', 'EchoTide',
  'TitanAsh', 'VexPulse', 'CipherKai', 'RavenLow', 'OnyxJet', 'Solstice', 'FrostHex', 'JunoVex',
  'TalonRio', 'MiraLux', 'KobeSly', 'ValkyrX', 'PyroZen', 'AtlasRay', 'NeroSky', 'LynxDot',
  'ZephyrV', 'FlintOak', 'SableRin', 'OrionMax', 'CrestJay', 'DeltaMo', 'WrenIce', 'SorenK',
  'BaneLux', 'KaelJr', 'HazeQ', 'RookZ', 'PikeOn', 'Taru99', 'Riku77', 'Sora88',
  'DaxPrime', 'MiloRun', 'ZedCore', 'TessaV', 'IvoEdge', 'LiaSpark', 'FinnArc', 'AxelNeo', 'ViraX',
];

export function generateGuildMembers(playerName: string): GuildMember[] {
  const members: GuildMember[] = [
    {
      id: 'player_leader',
      name: playerName || 'Striker',
      role: 'Leader',
      level: 10,
      activity: 420,
      rankLabel: 'Gold I',
      wins: 4,
    },
  ];
  const ranks = ['Bronze II', 'Silver III', 'Gold I', 'Platinum II', 'Diamond I', 'Heroic'];
  for (let i = 0; i < 49; i++) {
    members.push({
      id: `gm_${i}`,
      name: SIM_NAMES[i % SIM_NAMES.length],
      role: i < 4 ? 'Officer' : 'Member',
      level: 8 + ((i * 7) % 62),
      activity: 80 + ((i * 53) % 620),
      rankLabel: ranks[i % ranks.length],
      wins: 2 + ((i * 3) % 34),
    });
  }
  return members;
}

export const DEFAULT_GUILD_STATE: GuildState = {
  joined: false,
  name: 'Island Phantoms',
  logo: '🛡️',
  level: 1,
  activity: 0,
  warScore: 0,
  warWins: 0,
  members: [],
  claimedMissions: [],
  joinedAt: 0,
};

// =========================================================================
// 4. CUSTOM ROOM & CRAFTLAND BUILDER
// =========================================================================

export const DEFAULT_CUSTOM_ROOM: CustomRoomConfig = {
  name: 'Striker Private Room',
  format: '1v1',
  mapId: 'solara',
  mode: 'lone_wolf_1v1',
  unlimitedAmmo: true,
  unlimitedGloo: true,
  customHp: 200,
  noFallDamage: true,
  weaponRestriction: 'all',
  oneTapMode: false,
  botDifficulty: 'normal',
  craftlandMapId: null,
};

export const CRAFTLAND_OBJ_CATALOG = [
  { kind: 'house' as const, label: 'House', color: '#f59e0b', short: 'HS' },
  { kind: 'building' as const, label: 'Tower', color: '#64748b', short: 'TW' },
  { kind: 'wall' as const, label: 'Wall', color: '#cbd5e1', short: 'WL' },
  { kind: 'box' as const, label: 'Cover Box', color: '#a16207', short: 'BX' },
  { kind: 'tree' as const, label: 'Tree', color: '#16a34a', short: 'TR' },
  { kind: 'platform' as const, label: 'Parkour Pad', color: '#38bdf8', short: 'PK' },
  { kind: 'ramp' as const, label: 'Ramp', color: '#22d3ee', short: 'RP' },
  { kind: 'spawn' as const, label: 'Spawn Point', color: '#10b981', short: 'SP' },
  { kind: 'loot' as const, label: 'Weapon Loot', color: '#eab308', short: 'WP' },
];

export const DEFAULT_CRAFTLAND_MAPS: CraftlandMap[] = [
  {
    id: 'cl_1v1_arena',
    name: '1v1 Glass Duel',
    description: 'Symmetrical close-quarters arena with cover boxes and spawn pads.',
    theme: 'desert',
    maxHp: 200,
    unlimitedAmmo: true,
    oneTap: true,
    updatedAt: Date.now(),
    objects: [
      { id: 'c1', kind: 'spawn', x: -10, z: 0 },
      { id: 'c2', kind: 'spawn', x: 10, z: 0 },
      { id: 'c3', kind: 'wall', x: -5, z: -2 },
      { id: 'c4', kind: 'wall', x: -5, z: 2 },
      { id: 'c5', kind: 'wall', x: 5, z: -2 },
      { id: 'c6', kind: 'wall', x: 5, z: 2 },
      { id: 'c7', kind: 'box', x: 0, z: 0 },
      { id: 'c8', kind: 'box', x: 0, z: -6 },
      { id: 'c9', kind: 'box', x: 0, z: 6 },
      { id: 'c10', kind: 'loot', x: -8, z: 0 },
      { id: 'c11', kind: 'loot', x: 8, z: 0 },
      { id: 'c12', kind: 'tree', x: -14, z: -10 },
      { id: 'c13', kind: 'tree', x: 14, z: 10 },
    ],
  },
  {
    id: 'cl_parkour_sky',
    name: 'Skyline Parkour',
    description: 'Elevated rooftop jump run with ramps, platforms, and loot finish.',
    theme: 'tropical',
    maxHp: 500,
    unlimitedAmmo: true,
    oneTap: false,
    updatedAt: Date.now(),
    objects: [
      { id: 'p1', kind: 'spawn', x: -12, z: 0 },
      { id: 'p2', kind: 'ramp', x: -8, z: 0, y: 1 },
      { id: 'p3', kind: 'platform', x: -4, z: 0, y: 2.5 },
      { id: 'p4', kind: 'platform', x: 0, z: 2, y: 4 },
      { id: 'p5', kind: 'platform', x: 4, z: -1, y: 5.5 },
      { id: 'p6', kind: 'building', x: 9, z: 0, y: 0 },
      { id: 'p7', kind: 'loot', x: 9, z: 0, y: 6.5 },
      { id: 'p8', kind: 'house', x: -12, z: 8 },
      { id: 'p9', kind: 'tree', x: 2, z: -9 },
      { id: 'p10', kind: 'tree', x: -6, z: -9 },
    ],
  },
];

export function encodeCraftlandCode(map: CraftlandMap): string {
  try {
    const json = JSON.stringify({
      n: map.name,
      t: map.theme,
      hp: map.maxHp,
      ua: map.unlimitedAmmo ? 1 : 0,
      ot: map.oneTap ? 1 : 0,
      o: map.objects.slice(0, 80),
    });
    return 'IS-' + btoa(unescape(encodeURIComponent(json)));
  } catch {
    return '';
  }
}

export function decodeCraftlandCode(code: string): CraftlandMap | null {
  try {
    const clean = code.trim().replace(/^IS-/, '');
    const json = decodeURIComponent(escape(atob(clean)));
    const parsed = JSON.parse(json) as {
      n?: string;
      t?: CraftlandMap['theme'];
      hp?: number;
      ua?: number;
      ot?: number;
      o?: CraftlandMap['objects'];
    };
    if (!parsed.n || !Array.isArray(parsed.o)) return null;
    return {
      id: `cl_imp_${Date.now()}`,
      name: String(parsed.n).slice(0, 32),
      description: 'Imported local Craftland map.',
      theme: parsed.t ?? 'tropical',
      maxHp: typeof parsed.hp === 'number' ? parsed.hp : 200,
      unlimitedAmmo: Boolean(parsed.ua),
      oneTap: Boolean(parsed.ot),
      objects: parsed.o.slice(0, 80),
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

// =========================================================================
// 5. EVO WEAPONS (7 upgrade levels each, original designs)
// =========================================================================

export interface EvoWeaponDef {
  id: string;
  weaponId: string;
  name: string;
  theme: string;
  baseColor: string;
  accentColor: string;
  killEffect: string;
  specialEmote: EmoteId;
  levelCosts: number[]; // lv1->2 .. lv6->7 (Gold)
}

export const EVO_WEAPONS: EvoWeaponDef[] = [
  {
    id: 'evo_draco_ak',
    weaponId: 'ak47',
    name: 'AK47 · Solar Fang',
    theme: 'Molten Gold & Ember',
    baseColor: '#7c2d12',
    accentColor: '#f59e0b',
    killEffect: 'Solar Ember Burst',
    specialEmote: 'evo_flare',
    levelCosts: [300, 500, 800, 1200, 1800, 2600],
  },
  {
    id: 'evo_volt_mp40',
    weaponId: 'mp40',
    name: 'MP40 · Arc Viper',
    theme: 'Electric Cyan Pulse',
    baseColor: '#0c4a6e',
    accentColor: '#38bdf8',
    killEffect: 'High-Voltage Arc',
    specialEmote: 'champion_spin',
    levelCosts: [300, 500, 800, 1200, 1800, 2600],
  },
  {
    id: 'evo_jade_m1887',
    weaponId: 'm1887',
    name: 'M1887 · Jade Serpent',
    theme: 'Emerald Cyber Core',
    baseColor: '#064e3b',
    accentColor: '#34d399',
    killEffect: 'Emerald Shard Nova',
    specialEmote: 'throne_victory',
    levelCosts: [350, 550, 850, 1300, 1900, 2800],
  },
  {
    id: 'evo_void_awm',
    weaponId: 'awm',
    name: 'AWM · Eclipse Crown',
    theme: 'Obsidian & Violet Rift',
    baseColor: '#3b0764',
    accentColor: '#c084fc',
    killEffect: 'Void Collapse Flash',
    specialEmote: 'evo_flare',
    levelCosts: [400, 650, 1000, 1500, 2200, 3200],
  },
];

export const EVO_LEVEL_UNLOCKS: Record<number, string> = {
  1: 'Base Evo Appearance',
  2: 'Enhanced Kill Announcement & +3% Damage',
  3: 'Evolved Geometry & +6% Damage',
  4: 'Hit Spark VFX & +8% Fire Rate',
  5: 'Signature Firing Sound & Kill Effect',
  6: 'Max Combat Attributes (+12% DMG, -12% Recoil)',
  7: 'Apex Final Form & Exclusive Weapon Emote',
};

// =========================================================================
// 6. EXPANDED EMOTES SYSTEM
// =========================================================================

export interface AdvancedEmoteDef {
  id: EmoteId;
  name: string;
  category: 'dance' | 'victory' | 'funny' | 'greeting' | 'lobby' | 'celebration';
  desc: string;
  cost: number;
}

export const ADVANCED_EMOTES: AdvancedEmoteDef[] = [
  { id: 'wave', name: 'Tactical Wave', category: 'greeting', desc: 'Friendly squad wave.', cost: 0 },
  { id: 'salute', name: 'Island Salute', category: 'lobby', desc: 'Crisp field salute.', cost: 0 },
  { id: 'inspect', name: 'Weapon Check', category: 'lobby', desc: 'Inspect your active weapon.', cost: 150 },
  { id: 'victory', name: 'Fist Pump', category: 'victory', desc: 'High-energy win pump.', cost: 200 },
  { id: 'shuffle_dance', name: 'Metro Shuffle', category: 'dance', desc: 'Fast footwork groove.', cost: 300 },
  { id: 'throne_victory', name: 'Crown Pose', category: 'victory', desc: 'Bow to the island champion.', cost: 400 },
  { id: 'chicken_funny', name: 'Cluck Taunt', category: 'funny', desc: 'Playful goofy arm flap.', cost: 250 },
  { id: 'fist_greet', name: 'Squad Bump', category: 'greeting', desc: 'Double fist bump greeting.', cost: 200 },
  { id: 'champion_spin', name: 'Apex Spin', category: 'celebration', desc: 'Spinning celebratory leap.', cost: 350 },
  { id: 'evo_flare', name: 'Evo Flare', category: 'celebration', desc: 'Signature Evo weapon flex.', cost: 500 },
];

// =========================================================================
// 7. MATCH LOADOUT SYSTEM (Pick 2 items before every match)
// =========================================================================

export interface MatchLoadoutDef {
  id: MatchLoadoutItemId;
  name: string;
  desc: string;
  badge: string;
  color: string;
}

export const MATCH_LOADOUT_ITEMS: MatchLoadoutDef[] = [
  {
    id: 'bonfire',
    name: 'Bonfire',
    desc: 'Deployable camp fire restoring HP & EP inside a 6m circle for 10s.',
    badge: 'HEAL',
    color: '#f97316',
  },
  {
    id: 'bounty_token',
    name: 'Bounty Token',
    desc: 'Your first elimination drops bonus high-tier loot & +250 FF Coins.',
    badge: 'LOOT',
    color: '#eab308',
  },
  {
    id: 'supply_crate',
    name: 'Supply Crate',
    desc: 'Start matches with bonus ammo, 2 Medkits, and 2 Gloo Walls.',
    badge: 'PACK',
    color: '#38bdf8',
  },
  {
    id: 'armor_crate',
    name: 'Armor Crate',
    desc: 'Begin every match wearing a Lv.2 Vest and Lv.2 Helmet.',
    badge: 'ARMOR',
    color: '#94a3b8',
  },
  {
    id: 'scanner',
    name: 'Scanner',
    desc: 'Reveals nearby enemies on the minimap during the initial drop (15s).',
    badge: 'RADAR',
    color: '#2dd4bf',
  },
];

// =========================================================================
// 8. HONOR SCORE CONFIG (0–100, starts at 100)
// =========================================================================

export const HONOR_CONFIG = {
  startScore: 100,
  csRankedMin: 90,
  brRankedMin: 80,
  leaveEarlyPenalty: -8,
  afkPenalty: -6,
  abandonTeamPenalty: -5,
  matchCompleteGain: 2,
  fairPlayGain: 1,
  objectiveGain: 3,
};

export const HONOR_RECOVERY_MISSIONS = [
  { id: 'hr_complete', title: 'Complete a Classic or Training Match', reward: 4 },
  { id: 'hr_fair', title: 'Play Without Leaving Early', reward: 3 },
  { id: 'hr_team', title: 'Stay With Your Squad / Finish Objectives', reward: 5 },
];

export const DEFAULT_HONOR_STATE: HonorState = {
  score: HONOR_CONFIG.startScore,
  history: [
    {
      id: 'hon_init',
      timestamp: Date.now(),
      delta: 0,
      reason: 'Profile initialized with perfect Honor Score',
      scoreAfter: HONOR_CONFIG.startScore,
    },
  ],
  completedRecovery: [],
};

// Configurable Super Medkit healing amount
export const SUPER_MEDKIT_CONFIG = {
  healToMax: true,
  bonusEp: 30,
  castTimeSec: 2.2,
};
