import {
  BotDifficulty,
  CharacterDef,
  CustomMapPreset,
  EmoteDef,
  GameMode,
  GameSettings,
  HudButtonLayout,
  LootRarity,
  MapDef,
  MapId,
  MissionDef,
  PetDef,
  PlayerSave,
  RankTierInfo,
  RemovableScopeType,
  ScopeType,
  SkinItem,
  VehicleType,
  VendingItemDef,
  WeaponCategory,
  WeaponDef,
} from './types';
import { currentWeekKey, todayKey } from './economyCatalog';
import {
  DEFAULT_CRAFTLAND_MAPS,
  DEFAULT_CUSTOM_ROOM,
  DEFAULT_GUILD_STATE,
  DEFAULT_HONOR_STATE,
} from './advancedCatalog';
import bermudaPreview from '../assets/images/map_bermuda_island_1798538106187.jpg';
import desertPreview from '../assets/images/map_desert_valley_1798538105608.jpg';
import snowPreview from '../assets/images/map_snow_mountain_1798538106881.jpg';
import greenValleyPreview from '../assets/images/map_green_valley_1798538106331.jpg';

export const RARITY_COLORS: Record<LootRarity, string> = {
  common: '#94a3b8',
  uncommon: '#22c55e',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f59e0b',
};

export const RARITY_DAMAGE_MULT: Record<LootRarity, number> = {
  common: 1.0,
  uncommon: 1.07,
  rare: 1.14,
  epic: 1.22,
  legendary: 1.32,
};

export const WEAPON_CATEGORY_LABELS: Record<WeaponCategory, string> = {
  ar: 'Assault Rifles',
  smg: 'SMGs',
  shotgun: 'Shotguns',
  sniper: 'Snipers & DMRs',
  lmg: 'LMGs',
  pistol: 'Pistols',
  special: 'Special',
  melee: 'Melee',
};

export const WEAPONS: WeaponDef[] = [
  // === ASSAULT RIFLES (12) ===
  { id: 'ak47', name: 'AK47', category: 'ar', damage: 38, headshotMult: 5.5, fireRate: 6.2, reloadTime: 2.2, magSize: 30, range: 180, effectiveRange: 58, falloffMinMult: 0.58, armorPen: 0.25, spread: 0.036, adsSpread: 0.011, recoil: 0.019, moveSpeedMult: 0.91, pellets: 1, auto: true, price: 1800, color: '#2b3036', accentColor: '#8b5a2b', woodStock: true, description: 'Iconic 7.62mm rifle with heavy stopping power and wood furniture.' },
  { id: 'm4a1', name: 'M4A1', category: 'ar', damage: 29, headshotMult: 5.18, fireRate: 8.5, reloadTime: 1.9, magSize: 30, range: 190, effectiveRange: 65, falloffMinMult: 0.62, armorPen: 0.2, spread: 0.025, adsSpread: 0.006, recoil: 0.011, moveSpeedMult: 0.94, pellets: 1, auto: true, price: 1600, color: '#2d333b', accentColor: '#5c6672', description: 'Reliable tactical carbine with low recoil and crisp control.' },
  { id: 'scar', name: 'SCAR', category: 'ar', damage: 28, headshotMult: 5.5, fireRate: 8.2, reloadTime: 1.95, magSize: 30, range: 185, effectiveRange: 60, falloffMinMult: 0.6, armorPen: 0.2, spread: 0.024, adsSpread: 0.006, recoil: 0.01, moveSpeedMult: 0.94, pellets: 1, auto: true, price: 1650, color: '#b59b71', accentColor: '#2d2d2d', description: 'Modular desert-tan rifle favored for balanced mid-range fights.' },
  { id: 'groza', name: 'Groza', category: 'ar', damage: 32, headshotMult: 5.5, fireRate: 8.8, reloadTime: 2.0, magSize: 30, range: 185, effectiveRange: 62, falloffMinMult: 0.62, armorPen: 0.28, spread: 0.026, adsSpread: 0.007, recoil: 0.013, moveSpeedMult: 0.95, pellets: 1, auto: true, price: 2400, color: '#333b42', accentColor: '#f59e0b', description: 'High-tier bullpup rifle combining AR punch with SMG tempo.' },
  { id: 'famas', name: 'FAMAS', category: 'ar', damage: 28, headshotMult: 5.5, fireRate: 3.4, burstCount: 3, reloadTime: 1.85, magSize: 30, range: 185, effectiveRange: 64, falloffMinMult: 0.6, armorPen: 0.22, spread: 0.02, adsSpread: 0.004, recoil: 0.009, moveSpeedMult: 0.95, pellets: 1, auto: false, price: 1550, color: '#2c3038', accentColor: '#4b5563', description: 'Three-round burst bullpup built for pinpoint headshots.' },
  { id: 'xm8', name: 'XM8', category: 'ar', damage: 31, headshotMult: 5.49, fireRate: 8.0, reloadTime: 1.8, magSize: 28, range: 195, effectiveRange: 68, falloffMinMult: 0.64, armorPen: 0.22, spread: 0.021, adsSpread: 0.005, recoil: 0.01, moveSpeedMult: 0.96, pellets: 1, auto: true, price: 1750, color: '#3d454c', accentColor: '#64748b', description: 'Lightweight rifle featuring an integrated mid-range optic.' },
  { id: 'm14', name: 'M14', category: 'ar', damage: 40, headshotMult: 5.5, fireRate: 5.0, reloadTime: 2.1, magSize: 20, range: 225, effectiveRange: 80, falloffMinMult: 0.68, armorPen: 0.3, spread: 0.024, adsSpread: 0.004, recoil: 0.018, moveSpeedMult: 0.92, pellets: 1, auto: false, price: 1700, color: '#3e352d', accentColor: '#7c5333', woodStock: true, description: 'Heavy battle rifle delivering marksman-grade damage.' },
  { id: 'aug', name: 'AUG', category: 'ar', damage: 30, headshotMult: 5.5, fireRate: 8.9, reloadTime: 1.9, magSize: 35, range: 185, effectiveRange: 62, falloffMinMult: 0.62, armorPen: 0.22, spread: 0.023, adsSpread: 0.005, recoil: 0.009, moveSpeedMult: 0.95, pellets: 1, auto: true, price: 1850, color: '#45503f', accentColor: '#22262b', description: 'Compact bullpup rifle with extended magazine capacity.' },
  { id: 'an94', name: 'AN94', category: 'ar', damage: 33, headshotMult: 5.49, fireRate: 7.4, reloadTime: 2.05, magSize: 30, range: 188, effectiveRange: 62, falloffMinMult: 0.6, armorPen: 0.24, spread: 0.026, adsSpread: 0.006, recoil: 0.013, moveSpeedMult: 0.93, pellets: 1, auto: true, price: 1800, color: '#272b30', accentColor: '#52525b', description: 'Modern infantry rifle with crisp opening burst precision.' },
  { id: 'parafal', name: 'ParaFAL', category: 'ar', damage: 40, headshotMult: 5.5, fireRate: 5.8, reloadTime: 2.15, magSize: 30, range: 195, effectiveRange: 72, falloffMinMult: 0.65, armorPen: 0.32, spread: 0.03, adsSpread: 0.008, recoil: 0.017, moveSpeedMult: 0.92, pellets: 1, auto: true, price: 1900, color: '#2c312e', accentColor: '#6b7280', description: 'Hard-hitting folding-stock battle rifle for open terrain.' },
  { id: 'kingfisher', name: 'Kingfisher', category: 'ar', damage: 32, headshotMult: 5.5, fireRate: 9.2, reloadTime: 1.65, magSize: 24, range: 170, effectiveRange: 54, falloffMinMult: 0.56, armorPen: 0.2, spread: 0.027, adsSpread: 0.008, recoil: 0.01, moveSpeedMult: 0.98, pellets: 1, auto: true, price: 1450, color: '#374151', accentColor: '#38bdf8', description: 'Fast-handling compact rifle ideal for aggressive flankers.' },
  { id: 'g36', name: 'G36', category: 'ar', damage: 30, headshotMult: 5.5, fireRate: 8.3, reloadTime: 1.9, magSize: 30, range: 190, effectiveRange: 66, falloffMinMult: 0.62, armorPen: 0.22, spread: 0.024, adsSpread: 0.005, recoil: 0.01, moveSpeedMult: 0.94, pellets: 1, auto: true, price: 1700, color: '#282d33', accentColor: '#475569', description: 'Dual-role polymer rifle engineered for close or mid range.' },

  // === SMGs (10) ===
  { id: 'mp40', name: 'MP40', category: 'smg', damage: 25, headshotMult: 5.48, fireRate: 13.8, reloadTime: 1.55, magSize: 28, range: 72, effectiveRange: 22, falloffMinMult: 0.42, armorPen: 0.14, spread: 0.044, adsSpread: 0.018, recoil: 0.008, moveSpeedMult: 1.0, pellets: 1, auto: true, price: 1300, color: '#23262b', accentColor: '#71717a', description: 'Blistering close-range SMG famous for rapid eliminations.' },
  { id: 'ump', name: 'UMP', category: 'smg', damage: 26, headshotMult: 5.5, fireRate: 10.4, reloadTime: 1.6, magSize: 30, range: 100, effectiveRange: 30, falloffMinMult: 0.48, armorPen: 0.45, spread: 0.035, adsSpread: 0.012, recoil: 0.009, moveSpeedMult: 0.98, pellets: 1, auto: true, price: 1250, color: '#2e343b', accentColor: '#94a3b8', description: 'Armor-shredding submachine gun with medium armor penetration.' },
  { id: 'mp5', name: 'MP5', category: 'smg', damage: 24, headshotMult: 5.5, fireRate: 11.4, reloadTime: 1.5, magSize: 30, range: 92, effectiveRange: 28, falloffMinMult: 0.46, armorPen: 0.18, spread: 0.034, adsSpread: 0.011, recoil: 0.008, moveSpeedMult: 0.99, pellets: 1, auto: true, price: 1200, color: '#1f2329', accentColor: '#52525b', description: 'Classic precision SMG trusted across urban interiors.' },
  { id: 'p90', name: 'P90', category: 'smg', damage: 21, headshotMult: 5.48, fireRate: 12.6, reloadTime: 1.95, magSize: 50, range: 85, effectiveRange: 26, falloffMinMult: 0.45, armorPen: 0.22, spread: 0.04, adsSpread: 0.015, recoil: 0.008, moveSpeedMult: 0.99, pellets: 1, auto: true, price: 1400, color: '#262b30', accentColor: '#d97706', description: 'Futuristic bullpup SMG packing a 50-round top magazine.' },
  { id: 'vector', name: 'Vector', category: 'smg', damage: 22, headshotMult: 5.5, fireRate: 13.4, reloadTime: 1.4, magSize: 25, range: 68, effectiveRange: 20, falloffMinMult: 0.4, armorPen: 0.15, spread: 0.042, adsSpread: 0.016, recoil: 0.007, moveSpeedMult: 1.01, pellets: 1, auto: true, price: 1350, color: '#2b2f36', accentColor: '#38bdf8', description: 'Low-recoil delayed-blowback SMG built for hip-fire.' },
  { id: 'double_vector', name: 'Double Vector', category: 'smg', damage: 17, headshotMult: 5.0, fireRate: 16.5, reloadTime: 2.15, magSize: 42, range: 56, effectiveRange: 16, falloffMinMult: 0.35, armorPen: 0.15, spread: 0.068, adsSpread: 0.052, recoil: 0.011, moveSpeedMult: 0.99, pellets: 2, auto: true, dual: true, price: 1950, color: '#1f242c', accentColor: '#f59e0b', description: 'Akimbo twin SMGs unleashing an overwhelming storm of lead.' },
  { id: 'thompson', name: 'Thompson', category: 'smg', damage: 24, headshotMult: 5.5, fireRate: 11.2, reloadTime: 1.85, magSize: 42, range: 82, effectiveRange: 26, falloffMinMult: 0.45, armorPen: 0.18, spread: 0.038, adsSpread: 0.014, recoil: 0.01, moveSpeedMult: 0.97, pellets: 1, auto: true, price: 1350, color: '#2c2b29', accentColor: '#7c5333', woodStock: true, description: 'Heavy wood-and-steel SMG with a generous drum magazine.' },
  { id: 'mac10', name: 'MAC10', category: 'smg', damage: 23, headshotMult: 5.48, fireRate: 14.2, reloadTime: 1.45, magSize: 30, range: 64, effectiveRange: 19, falloffMinMult: 0.4, armorPen: 0.16, spread: 0.046, adsSpread: 0.019, recoil: 0.009, moveSpeedMult: 1.02, pellets: 1, auto: true, price: 1150, color: '#22262b', accentColor: '#64748b', description: 'Ultracompact silenced machine pistol for swift ambushes.' },
  { id: 'bizon', name: 'Bizon', category: 'smg', damage: 23, headshotMult: 5.48, fireRate: 10.6, reloadTime: 1.85, magSize: 40, range: 88, effectiveRange: 28, falloffMinMult: 0.45, armorPen: 0.16, spread: 0.037, adsSpread: 0.013, recoil: 0.009, moveSpeedMult: 0.98, pellets: 1, auto: true, price: 1200, color: '#33373d', accentColor: '#a1a1aa', description: 'Helical-magazine SMG offering sustained suppressive fire.' },
  { id: 'vss', name: 'VSS', category: 'smg', damage: 25, headshotMult: 5.48, fireRate: 6.4, reloadTime: 1.75, magSize: 15, range: 175, effectiveRange: 58, falloffMinMult: 0.6, armorPen: 0.3, spread: 0.025, adsSpread: 0.005, recoil: 0.009, moveSpeedMult: 0.96, pellets: 1, auto: true, price: 1400, color: '#363b38', accentColor: '#5c4028', woodStock: true, description: 'Integrally suppressed scoped SMG built for silent harassment.' },

  // === SHOTGUNS (6) ===
  { id: 'm1887', name: 'M1887', category: 'shotgun', damage: 12.5, headshotMult: 3.1, fireRate: 2.2, reloadTime: 1.95, magSize: 2, range: 32, effectiveRange: 9, falloffMinMult: 0.32, armorPen: 0.28, spread: 0.088, adsSpread: 0.058, recoil: 0.044, moveSpeedMult: 1.0, pellets: 8, auto: false, price: 1950, color: '#2d2d2d', accentColor: '#8b5a2b', woodStock: true, description: 'Twin-shot lever-action shotgun (100 max body / 300+ HS per full pellet connect).' },
  { id: 'm1014', name: 'M1014', category: 'shotgun', damage: 12.5, headshotMult: 2.6, fireRate: 1.85, reloadTime: 2.35, magSize: 6, range: 34, effectiveRange: 10, falloffMinMult: 0.32, armorPen: 0.22, spread: 0.092, adsSpread: 0.064, recoil: 0.036, moveSpeedMult: 0.94, pellets: 8, auto: false, price: 1550, color: '#262b30', accentColor: '#64748b', description: 'Semi-auto tactical combat shotgun (8 pellets).' },
  { id: 'spas12', name: 'SPAS12', category: 'shotgun', damage: 15, headshotMult: 2.75, fireRate: 1.4, reloadTime: 2.25, magSize: 5, range: 36, effectiveRange: 11, falloffMinMult: 0.35, armorPen: 0.24, spread: 0.082, adsSpread: 0.054, recoil: 0.04, moveSpeedMult: 0.95, pellets: 6, auto: false, price: 1500, color: '#1f2326', accentColor: '#475569', description: 'Heavy pump shotgun balancing range and raw pellet punch.' },
  { id: 'mag7', name: 'MAG-7', category: 'shotgun', damage: 10, headshotMult: 2.6, fireRate: 2.7, reloadTime: 1.85, magSize: 8, range: 30, effectiveRange: 9, falloffMinMult: 0.32, armorPen: 0.2, spread: 0.098, adsSpread: 0.07, recoil: 0.028, moveSpeedMult: 0.97, pellets: 8, auto: false, price: 1600, color: '#2e343a', accentColor: '#f97316', description: 'High-capacity magazine-fed shotgun for rapid room sweeps.' },
  { id: 'charge_buster', name: 'Charge Buster', category: 'shotgun', damage: 20, headshotMult: 3.1, fireRate: 1.25, reloadTime: 2.1, magSize: 4, range: 40, effectiveRange: 13, falloffMinMult: 0.38, armorPen: 0.3, spread: 0.052, adsSpread: 0.03, recoil: 0.038, moveSpeedMult: 0.94, pellets: 5, auto: false, price: 1750, color: '#1e293b', accentColor: '#38bdf8', description: 'Focused-spread capacitor shotgun with extended lethality.' },
  { id: 'trogon', name: 'Trogon', category: 'shotgun', damage: 15, headshotMult: 2.75, fireRate: 2.4, reloadTime: 2.1, magSize: 4, range: 34, effectiveRange: 10, falloffMinMult: 0.34, armorPen: 0.25, spread: 0.084, adsSpread: 0.056, recoil: 0.036, moveSpeedMult: 0.95, pellets: 6, auto: false, price: 1850, color: '#2d333b', accentColor: '#ef4444', description: 'Versatile multi-barrel breaching shotgun.' },

  // === SNIPER & MARKSMAN RIFLES (9) ===
  { id: 'awm', name: 'AWM', category: 'sniper', damage: 150, headshotMult: 7.4, fireRate: 0.86, reloadTime: 2.55, magSize: 5, range: 360, effectiveRange: 220, falloffMinMult: 0.85, armorPen: 0.55, spread: 0.055, adsSpread: 0.001, recoil: 0.048, moveSpeedMult: 0.85, pellets: 1, auto: false, price: 2700, color: '#3b4f3a', accentColor: '#1f2428', description: 'Flagship bolt-action sniper with devastating 1100+ headshot impact.' },
  { id: 'kar98k', name: 'Kar98k', category: 'sniper', damage: 150, headshotMult: 5.5, fireRate: 0.96, reloadTime: 2.3, magSize: 5, range: 310, effectiveRange: 190, falloffMinMult: 0.82, armorPen: 0.42, spread: 0.05, adsSpread: 0.002, recoil: 0.042, moveSpeedMult: 0.88, pellets: 1, auto: false, price: 2100, color: '#2a2d30', accentColor: '#7c5333', woodStock: true, description: 'Classic wood-stocked bolt rifle prized for agile quick-scopes.' },
  { id: 'm82b', name: 'M82B', category: 'sniper', damage: 150, headshotMult: 6.1, fireRate: 0.78, reloadTime: 2.8, magSize: 8, range: 360, effectiveRange: 230, falloffMinMult: 0.86, armorPen: 0.85, spread: 0.06, adsSpread: 0.002, recoil: 0.055, moveSpeedMult: 0.81, pellets: 1, auto: false, price: 2800, color: '#292e33', accentColor: '#f59e0b', description: 'Anti-materiel .50 cal rifle piercing Gloo Walls and heavy armor.' },
  { id: 'm24', name: 'M24', category: 'sniper', damage: 140, headshotMult: 5.5, fireRate: 1.05, reloadTime: 2.15, magSize: 5, range: 320, effectiveRange: 195, falloffMinMult: 0.82, armorPen: 0.45, spread: 0.048, adsSpread: 0.002, recoil: 0.039, moveSpeedMult: 0.9, pellets: 1, auto: false, price: 2200, color: '#23282e', accentColor: '#475569', description: 'Modern lightweight bolt-action rifle built for fast mobility.' },
  { id: 'vsk94', name: 'VSK94', category: 'sniper', damage: 60, headshotMult: 5.55, fireRate: 1.45, reloadTime: 2.2, magSize: 8, range: 290, effectiveRange: 165, falloffMinMult: 0.78, armorPen: 0.4, spread: 0.042, adsSpread: 0.002, recoil: 0.032, moveSpeedMult: 0.89, pellets: 1, auto: false, price: 2300, color: '#2d3337', accentColor: '#94a3b8', description: 'Suppressed precision rifle with crisp cycle speed.' },
  { id: 'woodpecker', name: 'Woodpecker', category: 'sniper', damage: 60, headshotMult: 5.55, fireRate: 2.4, reloadTime: 2.1, magSize: 12, range: 260, effectiveRange: 145, falloffMinMult: 0.76, armorPen: 0.72, spread: 0.028, adsSpread: 0.003, recoil: 0.024, moveSpeedMult: 0.91, pellets: 1, auto: false, price: 2150, color: '#3b3228', accentColor: '#a16207', woodStock: true, description: 'High armor-piercing marksman rifle with fierce headshot power.' },
  { id: 'ac80', name: 'AC80', category: 'sniper', damage: 55, headshotMult: 5.5, fireRate: 2.55, reloadTime: 2.0, magSize: 10, range: 260, effectiveRange: 140, falloffMinMult: 0.75, armorPen: 0.5, spread: 0.028, adsSpread: 0.003, recoil: 0.022, moveSpeedMult: 0.92, pellets: 1, auto: false, price: 2050, color: '#272c33', accentColor: '#38bdf8', description: 'Consecutive hits on the same target deal amplified bonus damage.' },
  { id: 'sks', name: 'SKS', category: 'sniper', damage: 65, headshotMult: 5.5, fireRate: 3.1, reloadTime: 2.15, magSize: 10, range: 245, effectiveRange: 130, falloffMinMult: 0.74, armorPen: 0.35, spread: 0.032, adsSpread: 0.004, recoil: 0.022, moveSpeedMult: 0.92, pellets: 1, auto: false, price: 1850, color: '#3b3026', accentColor: '#8b5a2b', woodStock: true, description: 'Semi-auto classic carbine effective from mid to long range.' },
  { id: 'svd', name: 'SVD', category: 'sniper', damage: 70, headshotMult: 5.5, fireRate: 2.2, reloadTime: 2.25, magSize: 10, range: 275, effectiveRange: 155, falloffMinMult: 0.78, armorPen: 0.48, spread: 0.03, adsSpread: 0.003, recoil: 0.027, moveSpeedMult: 0.9, pellets: 1, auto: false, price: 2250, color: '#2e332e', accentColor: '#7c5333', woodStock: true, description: 'High-impact designated marksman rifle with sharp recoil.' },

  // === LMGs (3) ===
  { id: 'm249', name: 'M249', category: 'lmg', damage: 30, headshotMult: 4.5, fireRate: 8.8, reloadTime: 3.2, magSize: 100, range: 185, effectiveRange: 62, falloffMinMult: 0.62, armorPen: 0.32, spread: 0.04, adsSpread: 0.015, recoil: 0.013, moveSpeedMult: 0.82, pellets: 1, auto: true, price: 2450, color: '#2b3036', accentColor: '#4b5563', description: 'Belt-fed light machine gun built to shred Gloo Walls & squads.' },
  { id: 'm60', name: 'M60', category: 'lmg', damage: 32, headshotMult: 4.5, fireRate: 7.8, reloadTime: 3.0, magSize: 60, range: 185, effectiveRange: 64, falloffMinMult: 0.62, armorPen: 0.3, spread: 0.038, adsSpread: 0.014, recoil: 0.014, moveSpeedMult: 0.84, pellets: 1, auto: true, price: 1950, color: '#31363c', accentColor: '#64748b', description: 'Steady heavy machine gun ideal for crouching lane lockdown.' },
  { id: 'kord', name: 'Kord', category: 'lmg', damage: 34, headshotMult: 4.6, fireRate: 7.2, reloadTime: 2.9, magSize: 80, range: 190, effectiveRange: 68, falloffMinMult: 0.64, armorPen: 0.34, spread: 0.036, adsSpread: 0.012, recoil: 0.015, moveSpeedMult: 0.83, pellets: 1, auto: true, price: 2150, color: '#2e322e', accentColor: '#52525b', description: 'High-caliber sustained-fire support weapon.' },

  // === PISTOLS (8) ===
  { id: 'deagle', name: 'Desert Eagle', category: 'pistol', damage: 90, headshotMult: 5.5, fireRate: 2.5, reloadTime: 1.55, magSize: 7, range: 105, effectiveRange: 38, falloffMinMult: 0.52, armorPen: 0.35, spread: 0.036, adsSpread: 0.01, recoil: 0.032, moveSpeedMult: 1.02, pellets: 1, auto: false, price: 800, color: '#94a3b8', accentColor: '#1e293b', description: 'Massive .50 caliber sidearm capable of instant headshot knockdowns.' },
  { id: 'usp', name: 'USP', category: 'pistol', damage: 25, headshotMult: 5.48, fireRate: 5.5, reloadTime: 1.2, magSize: 12, range: 70, effectiveRange: 25, falloffMinMult: 0.45, armorPen: 0.14, spread: 0.028, adsSpread: 0.011, recoil: 0.01, moveSpeedMult: 1.04, pellets: 1, auto: false, price: 400, color: '#2e343b', accentColor: '#64748b', description: 'Balanced tactical service pistol.' },
  { id: 'usp2', name: 'USP-2', category: 'pistol', damage: 25, headshotMult: 5.48, fireRate: 7.8, reloadTime: 1.5, magSize: 24, range: 68, effectiveRange: 22, falloffMinMult: 0.45, armorPen: 0.14, spread: 0.044, adsSpread: 0.024, recoil: 0.012, moveSpeedMult: 1.03, pellets: 2, auto: false, dual: true, price: 600, color: '#333b44', accentColor: '#f59e0b', description: 'Dual-wielded service pistols doubling close-range output.' },
  { id: 'g18', name: 'G18', category: 'pistol', damage: 20, headshotMult: 5.5, fireRate: 11.8, reloadTime: 1.35, magSize: 15, range: 60, effectiveRange: 18, falloffMinMult: 0.4, armorPen: 0.12, spread: 0.048, adsSpread: 0.022, recoil: 0.01, moveSpeedMult: 1.04, pellets: 1, auto: true, price: 500, color: '#1f2329', accentColor: '#475569', description: 'Fully automatic machine pistol for emergency rushes.' },
  { id: 'm500', name: 'M500', category: 'pistol', damage: 50, headshotMult: 4.94, fireRate: 1.9, reloadTime: 1.75, magSize: 5, range: 135, effectiveRange: 48, falloffMinMult: 0.56, armorPen: 0.25, spread: 0.032, adsSpread: 0.005, recoil: 0.03, moveSpeedMult: 1.02, pellets: 1, auto: false, price: 550, color: '#64748b', accentColor: '#1e293b', description: 'Scoped magnum revolver for surprising mid-range headshots.' },
  { id: 'm1873', name: 'M1873', category: 'pistol', damage: 45, headshotMult: 5.49, fireRate: 2.2, reloadTime: 1.8, magSize: 2, range: 26, effectiveRange: 10, falloffMinMult: 0.35, armorPen: 0.16, spread: 0.075, adsSpread: 0.045, recoil: 0.038, moveSpeedMult: 1.05, pellets: 1, auto: false, price: 500, color: '#453528', accentColor: '#8b5a2b', woodStock: true, description: 'Sawed-off double-barrel pocket blaster.' },
  { id: 'mini_uzi', name: 'Mini Uzi', category: 'pistol', damage: 22, headshotMult: 5.5, fireRate: 13.0, reloadTime: 1.4, magSize: 18, range: 54, effectiveRange: 16, falloffMinMult: 0.38, armorPen: 0.12, spread: 0.05, adsSpread: 0.024, recoil: 0.009, moveSpeedMult: 1.04, pellets: 1, auto: true, price: 650, color: '#272a2e', accentColor: '#52525b', description: 'Compact sidearm SMG with ferocious burst speed.' },
  { id: 'treatment_pistol', name: 'Treatment Pistol', category: 'pistol', damage: 24, headshotMult: 2.5, fireRate: 3.4, reloadTime: 1.35, magSize: 10, range: 68, effectiveRange: 30, falloffMinMult: 0.65, armorPen: 0.1, spread: 0.024, adsSpread: 0.008, recoil: 0.009, moveSpeedMult: 1.04, pellets: 1, auto: false, healsAlly: true, price: 700, color: '#f8fafc', accentColor: '#10b981', description: 'Heals teammates on hit while still harming enemies.' },

  // === SPECIAL WEAPONS (4) ===
  { id: 'm79', name: 'M79', category: 'special', damage: 118, headshotMult: 1.1, fireRate: 0.65, reloadTime: 2.4, magSize: 1, range: 95, effectiveRange: 45, falloffMinMult: 0.85, armorPen: 0.5, spread: 0.015, adsSpread: 0.006, recoil: 0.045, moveSpeedMult: 0.88, pellets: 1, auto: false, explosive: true, price: 2400, color: '#3f3f46', accentColor: '#f59e0b', woodStock: true, description: 'Single-shot 40mm grenade launcher causing splash blasts.' },
  { id: 'rgs50', name: 'RGS50', category: 'special', damage: 135, headshotMult: 1.1, fireRate: 0.55, reloadTime: 2.7, magSize: 3, range: 120, effectiveRange: 65, falloffMinMult: 0.85, armorPen: 0.6, spread: 0.018, adsSpread: 0.005, recoil: 0.05, moveSpeedMult: 0.82, pellets: 1, auto: false, explosive: true, price: 2600, color: '#4d5c45', accentColor: '#f97316', description: 'Tactical lock-style launcher effective against vehicles and walls.' },
  { id: 'crossbow', name: 'Crossbow', category: 'special', damage: 96, headshotMult: 3.5, fireRate: 1.1, reloadTime: 2.0, magSize: 1, range: 135, effectiveRange: 70, falloffMinMult: 0.72, armorPen: 0.5, spread: 0.016, adsSpread: 0.003, recoil: 0.012, moveSpeedMult: 0.96, pellets: 1, auto: false, price: 1400, color: '#334155', accentColor: '#ef4444', description: 'Silent bolt launcher inflicting heavy piercing damage.' },
  { id: 'mgl140', name: 'MGL140', category: 'special', damage: 95, headshotMult: 1.1, fireRate: 1.35, reloadTime: 3.1, magSize: 5, range: 92, effectiveRange: 45, falloffMinMult: 0.85, armorPen: 0.5, spread: 0.025, adsSpread: 0.01, recoil: 0.042, moveSpeedMult: 0.82, pellets: 1, auto: false, explosive: true, price: 2800, color: '#27272a', accentColor: '#eab308', description: 'Rotary multi-grenade launcher for rapid area denial.' },

  // === MELEE WEAPONS (7) ===
  { id: 'pan', name: 'Pan', category: 'melee', damage: 64, headshotMult: 1.5, fireRate: 1.8, reloadTime: 0.1, magSize: 1, range: 3.8, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.08, pellets: 1, auto: false, price: 0, color: '#18181b', accentColor: '#52525b', description: 'Heavy cast-iron skillet delivering blunt tactical strikes.' },
  { id: 'katana', name: 'Katana', category: 'melee', damage: 72, headshotMult: 1.6, fireRate: 2.1, reloadTime: 0.1, magSize: 1, range: 4.5, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.09, pellets: 1, auto: false, price: 0, color: '#e2e8f0', accentColor: '#dc2626', description: 'Curved forged steel blade with long swift sweep reach.' },
  { id: 'machete', name: 'Machete', category: 'melee', damage: 68, headshotMult: 1.5, fireRate: 2.0, reloadTime: 0.1, magSize: 1, range: 4.1, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.08, pellets: 1, auto: false, price: 0, color: '#64748b', accentColor: '#3f3f46', description: 'Heavy bush blade suited for dense jungle survival.' },
  { id: 'parang', name: 'Parang', category: 'melee', damage: 66, headshotMult: 1.5, fireRate: 2.05, reloadTime: 0.1, magSize: 1, range: 4.1, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.08, pellets: 1, auto: false, price: 0, color: '#78716c', accentColor: '#8b5a2b', description: 'Balanced curved chopping blade with smooth handling.' },
  { id: 'bat', name: 'Bat', category: 'melee', damage: 62, headshotMult: 1.5, fireRate: 1.9, reloadTime: 0.1, magSize: 1, range: 4.2, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.08, pellets: 1, auto: false, price: 0, color: '#94a3b8', accentColor: '#f59e0b', description: 'Brushed alloy baseball bat for sweeping close defense.' },
  { id: 'scythe', name: 'Scythe', category: 'melee', damage: 76, headshotMult: 1.6, fireRate: 1.7, reloadTime: 0.1, magSize: 1, range: 4.7, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.07, pellets: 1, auto: false, price: 0, color: '#334155', accentColor: '#38bdf8', description: 'Long crescent pole-blade with widest melee reach.' },
  { id: 'combat_knife', name: 'Combat Knife', category: 'melee', damage: 55, headshotMult: 1.5, fireRate: 2.6, reloadTime: 0.1, magSize: 1, range: 3.6, spread: 0, adsSpread: 0, recoil: 0, moveSpeedMult: 1.1, pellets: 1, auto: false, price: 0, color: '#475569', accentColor: '#f59e0b', description: 'Agile tactical dagger granting maximum sprint mobility.' },
];

export const WEAPON_MAP: Record<string, WeaponDef> = Object.fromEntries(
  WEAPONS.map((w) => [w.id, w])
);

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'kael',
    name: 'Kael Vance',
    title: 'Recon Sprinter',
    bio: 'Former coastal courier engineered for rapid flanks and fast rotations.',
    abilityId: 'speed_boost',
    abilityName: 'Surge Sprint',
    abilityDesc: '+32% movement speed for 6 seconds.',
    abilityDuration: 6,
    abilityCooldown: 28,
    primaryColor: '#25313e',
    secondaryColor: '#f59e0b',
    accentColor: '#fef3c7',
    skinTone: '#d7a983',
    hairColor: '#1f1814',
    hairStyle: 'swept',
    gender: 'male',
  },
  {
    id: 'mira',
    name: 'Mira Solis',
    title: 'Field Medic',
    bio: 'Emergency response specialist projecting a bio-restorative pulse.',
    abilityId: 'healing_aura',
    abilityName: 'Bio Pulse',
    abilityDesc: 'Restores 7 HP/s to you and nearby teammates for 7 seconds.',
    abilityDuration: 7,
    abilityCooldown: 34,
    primaryColor: '#1a4956',
    secondaryColor: '#2dd4bf',
    accentColor: '#f1f5f9',
    skinTone: '#cf9870',
    hairColor: '#291f1c',
    hairStyle: 'ponytail',
    gender: 'female',
  },
  {
    id: 'orion',
    name: 'Orion Rook',
    title: 'Breach Vanguard',
    bio: 'Heavy assault specialist equipped with a compact kinetic barrier.',
    abilityId: 'energy_shield',
    abilityName: 'Aegis Shell',
    abilityDesc: 'Generates +65 temporary energy shield for 8 seconds.',
    abilityDuration: 8,
    abilityCooldown: 36,
    primaryColor: '#2b2d30',
    secondaryColor: '#38bdf8',
    accentColor: '#94a3b8',
    skinTone: '#b78158',
    hairColor: '#2c2521',
    hairStyle: 'buzz',
    gender: 'male',
  },
  {
    id: 'zara',
    name: 'Zara Kestrel',
    title: 'Arms Tactician',
    bio: 'Competition shooter trained to reload under suppressive fire.',
    abilityId: 'quick_reload',
    abilityName: 'Snap Mag',
    abilityDesc: 'Reduces reload time by 55% and tightens spread for 8 seconds.',
    abilityDuration: 8,
    abilityCooldown: 26,
    primaryColor: '#402130',
    secondaryColor: '#fb7185',
    accentColor: '#fde68a',
    skinTone: '#e2bd9b',
    hairColor: '#3c1e1f',
    hairStyle: 'bob',
    gender: 'female',
  },
  {
    id: 'devon',
    name: 'Devon Hale',
    title: 'Signal Tracker',
    bio: 'Reconnaissance analyst running short-range radar sweeps.',
    abilityId: 'detection_pulse',
    abilityName: 'Ping Sweep',
    abilityDesc: 'Reveals nearby enemies on minimap and highlights silhouettes for 7s.',
    abilityDuration: 7,
    abilityCooldown: 30,
    primaryColor: '#29322c',
    secondaryColor: '#a3e635',
    accentColor: '#e2e8f0',
    skinTone: '#8d5b36',
    hairColor: '#131315',
    hairStyle: 'fade',
    gender: 'male',
  },
  {
    id: 'nyx',
    name: 'Talia Reed',
    title: 'Night Infiltrator',
    bio: 'Urban survivalist specializing in low-profile silent ambushes.',
    abilityId: 'stealth_move',
    abilityName: 'Silent Step',
    abilityDesc: 'Muffles footsteps and delays bot detection radius for 9 seconds.',
    abilityDuration: 9,
    abilityCooldown: 28,
    primaryColor: '#1e2024',
    secondaryColor: '#a78bfa',
    accentColor: '#64748b',
    skinTone: '#dcb896',
    hairColor: '#1a1718',
    hairStyle: 'short',
    gender: 'female',
  },
];

export const PETS: PetDef[] = [
  { id: 'dog', name: 'Rex K-9', perkTitle: 'Loyalty Meds', perkDesc: 'Medkits heal +12% faster.', bodyColor: '#8d5b35', accentColor: '#f59e0b', eyeColor: '#1e1b18' },
  { id: 'cat', name: 'Cinder', perkTitle: 'Nimble Paws', perkDesc: '+4% crouch & strafe speed.', bodyColor: '#475569', accentColor: '#38bdf8', eyeColor: '#facc15' },
  { id: 'falcon', name: 'Gale Falcon', perkTitle: 'Thermal Glider', perkDesc: 'Extends enemy pulse radius by +20%.', bodyColor: '#3f3f46', accentColor: '#e2e8f0', eyeColor: '#f59e0b' },
  { id: 'robot', name: 'Bolt-7', perkTitle: 'Wall Forge', perkDesc: 'Start BR matches with +1 bonus Gloo Wall.', bodyColor: '#cbd5e1', accentColor: '#10b981', eyeColor: '#22d3ee' },
];

export const EMOTES: EmoteDef[] = [
  { id: 'wave', name: 'Field Wave', desc: 'Friendly tactical wave.', cost: 0 },
  { id: 'salute', name: 'Salute', desc: 'Crisp operator salute.', cost: 0 },
  { id: 'victory', name: 'Victory Flex', desc: 'BOOYAH celebration pose.', cost: 400 },
  { id: 'inspect', name: 'Weapon Check', desc: 'Raise and inspect your firearm.', cost: 600 },
];

export const SKINS: SkinItem[] = [
  // Weapon skins
  { id: 'w_standard', name: 'Factory Gunmetal', slot: 'weapon', rarity: 'common', primaryColor: '#2c3138', accentColor: '#64748b', cost: 0, description: 'Anodized matte tactical finish.' },
  { id: 'w_sunburst', name: 'Amber Ridge', slot: 'weapon', rarity: 'rare', primaryColor: '#222830', accentColor: '#f59e0b', cost: 450, description: 'Desert gold stripe coat.' },
  { id: 'w_arctic', name: 'Glacier Fang', slot: 'weapon', rarity: 'epic', primaryColor: '#d4dce4', accentColor: '#0284c7', cost: 850, description: 'Alpine white digital finish.' },
  { id: 'w_crimson', name: 'Volcanic Carbon', slot: 'weapon', rarity: 'legendary', primaryColor: '#18181b', accentColor: '#ef4444', cost: 1400, description: 'Carbon weave with magma trim.' },
  { id: 'w_emerald', name: 'Viper Spec', slot: 'weapon', rarity: 'epic', primaryColor: '#1a2e24', accentColor: '#10b981', cost: 900, description: 'Woodland composite finish.' },
  { id: 'w_gilded', name: 'Sovereign Brass', slot: 'weapon', rarity: 'legendary', primaryColor: '#272017', accentColor: '#eab308', cost: 40, currency: 'gems', description: 'Brushed brass engraving coat.' },

  // Outfits & Bundles
  { id: 'o_standard', name: 'Field Tactical', slot: 'outfit', rarity: 'common', primaryColor: '#25313e', accentColor: '#f59e0b', cost: 0, description: 'Signature character combat rig.' },
  { id: 'o_dune', name: 'Dune Nomad', slot: 'outfit', rarity: 'uncommon', primaryColor: '#7f6244', accentColor: '#e9cfa2', cost: 350, description: 'Arid patrol ripstop weave.' },
  { id: 'o_frost', name: 'Alpine Recon', slot: 'outfit', rarity: 'rare', primaryColor: '#d4dce4', accentColor: '#38bdf8', cost: 650, description: 'Snow-ready insulated shell.' },
  { id: 'o_ranger', name: 'Woodland Ranger', slot: 'outfit', rarity: 'rare', primaryColor: '#3b4a34', accentColor: '#a38052', cost: 600, description: 'Olive drab field uniform.' },
  { id: 'o_obsidian', name: 'Apex Obsidian', slot: 'outfit', rarity: 'legendary', primaryColor: '#161a20', accentColor: '#f59e0b', cost: 1200, description: 'Stealth composite armor suit.' },
  { id: 'bd_vanguard', name: 'Crimson Vanguard Bundle', slot: 'bundle', rarity: 'legendary', primaryColor: '#2a181c', accentColor: '#ef4444', cost: 60, currency: 'gems', description: 'Full-body armored crimson tactical bundle.' },
  { id: 'bd_ghost', name: 'Arctic Ghost Bundle', slot: 'bundle', rarity: 'epic', primaryColor: '#dce3ea', accentColor: '#1e293b', cost: 1100, description: 'Winter recon elite uniform set.' },

  // Headgear
  { id: 'h_none', name: 'No Helmet', slot: 'headgear', rarity: 'common', primaryColor: '#334155', accentColor: '#94a3b8', cost: 0, description: 'Show character hairstyle.' },
  { id: 'h_cap', name: 'Tactical Cap', slot: 'headgear', rarity: 'uncommon', primaryColor: '#252a30', accentColor: '#f59e0b', cost: 250, description: 'Lightweight curved-brim cap.' },
  { id: 'h_ops', name: 'FAST Combat Helm', slot: 'headgear', rarity: 'rare', primaryColor: '#3f4a3c', accentColor: '#94a3b8', cost: 520, description: 'Ballistic rail helmet with NVG mount.' },
  { id: 'h_visor', name: 'Aero Recon Helm', slot: 'headgear', rarity: 'epic', primaryColor: '#1a212a', accentColor: '#38bdf8', cost: 750, description: 'Full visor flight composite helmet.' },

  // Masks
  { id: 'm_none', name: 'Clear Face', slot: 'mask', rarity: 'common', primaryColor: '#475569', accentColor: '#94a3b8', cost: 0, description: 'Show full sculpted face.' },
  { id: 'm_bandana', name: 'Ash Bandana', slot: 'mask', rarity: 'uncommon', primaryColor: '#27272a', accentColor: '#f59e0b', cost: 200, description: 'Lower-face dust-guard cloth.' },
  { id: 'm_respirator', name: 'Strider Mask', slot: 'mask', rarity: 'rare', primaryColor: '#1e293b', accentColor: '#2dd4bf', cost: 450, description: 'Twin-cartridge tactical respirator.' },

  // Backpacks
  { id: 'b_std', name: 'Scout Pack', slot: 'backpack', rarity: 'common', primaryColor: '#384047', accentColor: '#cbd5e1', cost: 0, description: 'Compact modular field pack.' },
  { id: 'b_amber', name: 'Expedition MK-II', slot: 'backpack', rarity: 'rare', primaryColor: '#2a2d32', accentColor: '#f59e0b', cost: 450, description: 'Heavy expedition pack with bedroll.' },
  { id: 'b_olive', name: 'Ranger Rucksack', slot: 'backpack', rarity: 'uncommon', primaryColor: '#47523f', accentColor: '#a38052', cost: 300, description: 'Canvas military rucksack.' },

  // Shoes
  { id: 's_std', name: 'Combat Boots', slot: 'shoes', rarity: 'common', primaryColor: '#1f1c1a', accentColor: '#57534e', cost: 0, description: 'Laced all-terrain leather boots.' },
  { id: 's_desert', name: 'Desert Suede Boots', slot: 'shoes', rarity: 'uncommon', primaryColor: '#8d6e4a', accentColor: '#443528', cost: 260, description: 'Lightweight tan combat boots.' },
  { id: 's_blaze', name: 'Stride Runners', slot: 'shoes', rarity: 'rare', primaryColor: '#f59e0b', accentColor: '#0f172a', cost: 380, description: 'High-grip tactical shoes.' },

  // Parachutes
  { id: 'p_std', name: 'Horizon Canopy', slot: 'parachute', rarity: 'common', primaryColor: '#f59e0b', accentColor: '#1e293b', cost: 0, description: 'Orange-slate ram-air chute.' },
  { id: 'p_sky', name: 'Azure Wing', slot: 'parachute', rarity: 'rare', primaryColor: '#0284c7', accentColor: '#f8fafc', cost: 400, description: 'Oceanic twin-stripe wing.' },
  { id: 'p_ember', name: 'Solar Flare', slot: 'parachute', rarity: 'epic', primaryColor: '#dc2626', accentColor: '#facc15', cost: 700, description: 'High-visibility crimson glider.' },

  // Gloo Wall skins
  { id: 'g_std', name: 'Prism Hex', slot: 'gloo_wall', rarity: 'common', primaryColor: '#38bdf8', accentColor: '#e0f2fe', cost: 0, description: 'Reinforced cyan lattice wall.' },
  { id: 'g_amber', name: 'Aegis Gold', slot: 'gloo_wall', rarity: 'rare', primaryColor: '#f59e0b', accentColor: '#fef3c7', cost: 450, description: 'Hardened amber crystal shield.' },
  { id: 'g_emerald', name: 'Verdant Pulse', slot: 'gloo_wall', rarity: 'epic', primaryColor: '#10b981', accentColor: '#d1fae5', cost: 750, description: 'Bio-polymer tactical barrier.' },

  // Pet skins
  { id: 'pet_std', name: 'Natural Coat', slot: 'pet', rarity: 'common', primaryColor: '#8d5b35', accentColor: '#f59e0b', cost: 0, description: 'Original companion finish.' },
  { id: 'pet_frost', name: 'Silver Frost', slot: 'pet', rarity: 'rare', primaryColor: '#cbd5e1', accentColor: '#38bdf8', cost: 400, description: 'Arctic companion palette.' },

  // Banners & Avatars
  { id: 'bn_std', name: 'Island Horizon', slot: 'banner', rarity: 'common', primaryColor: '#1e293b', accentColor: '#f59e0b', cost: 0, description: 'Standard operator profile banner.' },
  { id: 'bn_sunset', name: 'Amber Ridge', slot: 'banner', rarity: 'rare', primaryColor: '#451a03', accentColor: '#f97316', cost: 300, description: 'Golden-hour mountain ridge banner.' },
  { id: 'bn_alpine', name: 'Frostpeak Elite', slot: 'banner', rarity: 'epic', primaryColor: '#0c4a6e', accentColor: '#38bdf8', cost: 500, description: 'Glacier skyline profile banner.' },
  { id: 'av_std', name: 'Vanguard Crest', slot: 'avatar', rarity: 'common', primaryColor: '#334155', accentColor: '#f59e0b', cost: 0, description: 'Standard tactical emblem.' },
  { id: 'av_skull', name: 'Apex Marksman', slot: 'avatar', rarity: 'rare', primaryColor: '#18181b', accentColor: '#ef4444', cost: 350, description: 'Precision sharpshooter emblem.' },
];

export const MAPS: MapDef[] = [
  {
    id: 'solara',
    name: 'Bermuda Island',
    subtitle: 'Tropical Island',
    description: 'Tropical island, cities, villages and forests.',
    size: 460,
    skyColor: '#4a89c7',
    horizonColor: '#c9e0f2',
    fogColor: '#b9d6ec',
    fogDensity: 0.0019,
    sunColor: '#fff0cc',
    sunIntensity: 2.15,
    hemiSky: '#a8d4f5',
    hemiGround: '#54643a',
    waterLevel: -0.6,
    waterColor: '#0f5f7d',
    groundBase: '#4f7339',
    groundAlt: '#3e5e2d',
    groundPeak: '#6d7061',
    sandColor: '#d4be92',
    treeColor: '#2d572c',
    rockColor: '#666b66',
    accentColor: '#f59e0b',
    previewImage: bermudaPreview,
    comingSoon: false,
    pois: [
      { id: 's_clock', name: 'Clocktower', x: -58, z: -28, radius: 34, kind: 'clocktower' },
      { id: 's_peak', name: 'High Peak', x: 10, z: -8, radius: 42, kind: 'peak' },
      { id: 's_factory', name: 'Iron Works', x: 88, z: 42, radius: 38, kind: 'factory' },
      { id: 's_city', name: 'Harbor City', x: -95, z: 72, radius: 42, kind: 'city' },
      { id: 's_mil', name: 'Outpost Alpha', x: 92, z: -96, radius: 38, kind: 'military' },
      { id: 's_hosp', name: 'Bay Medical', x: -24, z: 98, radius: 30, kind: 'hospital' },
      { id: 's_school', name: 'Academy', x: 12, z: -115, radius: 32, kind: 'school' },
      { id: 's_village', name: 'Palm Hamlet', x: -128, z: -92, radius: 30, kind: 'village' },
    ],
  },
  {
    id: 'redstone',
    name: 'Desert Valley',
    subtitle: 'Desert Terrain',
    description: 'Desert terrain, mountains and abandoned buildings.',
    size: 460,
    skyColor: '#c48f5a',
    horizonColor: '#ebd0ae',
    fogColor: '#dfc099',
    fogDensity: 0.0021,
    sunColor: '#ffe0b3',
    sunIntensity: 2.3,
    hemiSky: '#f0cfa3',
    hemiGround: '#7a5233',
    waterLevel: -2.2,
    waterColor: '#24666b',
    groundBase: '#b88654',
    groundAlt: '#9b6a40',
    groundPeak: '#7e5237',
    sandColor: '#d3a978',
    treeColor: '#4c5c34',
    rockColor: '#8d5d3e',
    accentColor: '#f97316',
    previewImage: desertPreview,
    comingSoon: false,
    pois: [
      { id: 'r_ref', name: 'Oil Refinery', x: 84, z: -42, radius: 40, kind: 'refinery' },
      { id: 'r_ruins', name: 'Citadel Ruins', x: -12, z: 8, radius: 38, kind: 'ruins' },
      { id: 'r_bunk', name: 'Vault Bunker', x: -88, z: -76, radius: 32, kind: 'bunker' },
      { id: 'r_vil', name: 'Mesa Village', x: -92, z: 88, radius: 34, kind: 'village' },
      { id: 'r_mil', name: 'Sandstone Base', x: 96, z: 82, radius: 38, kind: 'military' },
      { id: 'r_shop', name: 'Bazaar Strip', x: 8, z: -110, radius: 32, kind: 'shop' },
    ],
  },
  {
    id: 'frostpeak',
    name: 'Snow Mountain',
    subtitle: 'Frozen Peaks',
    description: 'Snow-covered mountains and frozen areas.',
    size: 460,
    skyColor: '#6f9ac2',
    horizonColor: '#dce8f2',
    fogColor: '#cedde9',
    fogDensity: 0.002,
    sunColor: '#f5f9ff',
    sunIntensity: 2.0,
    hemiSky: '#cfe4f7',
    hemiGround: '#5f6f7f',
    waterLevel: -0.9,
    waterColor: '#4e7e99',
    groundBase: '#d4dee7',
    groundAlt: '#a3b3c2',
    groundPeak: '#eff4f8',
    sandColor: '#98abba',
    treeColor: '#26443d',
    rockColor: '#5e6a77',
    accentColor: '#38bdf8',
    previewImage: snowPreview,
    comingSoon: false,
    pois: [
      { id: 'f_peak', name: 'White Ridge', x: 14, z: -86, radius: 40, kind: 'peak' },
      { id: 'f_city', name: 'Skyline Plaza', x: -86, z: -18, radius: 40, kind: 'city' },
      { id: 'f_fac', name: 'Hydro Plant', x: 98, z: 22, radius: 38, kind: 'factory' },
      { id: 'f_vil', name: 'Timber Lodge', x: -78, z: 96, radius: 34, kind: 'village' },
      { id: 'f_lake', name: 'Frozen Basin', x: 18, z: 68, radius: 36, kind: 'lake' },
      { id: 'f_mil', name: 'Radar Station', x: 96, z: -98, radius: 34, kind: 'military' },
    ],
  },
  {
    id: 'ironbridge',
    name: 'Green Valley',
    subtitle: 'Forests & Rivers',
    description: 'Green forests, rivers and villages.',
    size: 460,
    skyColor: '#568eb0',
    horizonColor: '#c3d9e4',
    fogColor: '#b3cdd9',
    fogDensity: 0.002,
    sunColor: '#ffe8c2',
    sunIntensity: 2.0,
    hemiSky: '#a4cce0',
    hemiGround: '#4a5738',
    waterLevel: -0.5,
    waterColor: '#14556a',
    groundBase: '#456638',
    groundAlt: '#34512c',
    groundPeak: '#656c66',
    sandColor: '#b2a17f',
    treeColor: '#23472c',
    rockColor: '#5e6561',
    accentColor: '#22c55e',
    previewImage: greenValleyPreview,
    comingSoon: false,
    pois: [
      { id: 'i_br1', name: 'North Span', x: -62, z: -56, radius: 26, kind: 'bridge' },
      { id: 'i_br2', name: 'Center Span', x: 0, z: 0, radius: 28, kind: 'bridge' },
      { id: 'i_br3', name: 'South Span', x: 64, z: 62, radius: 26, kind: 'bridge' },
      { id: 'i_city', name: 'Crossroads', x: -96, z: 54, radius: 42, kind: 'city' },
      { id: 'i_fac', name: 'Dock Foundry', x: 102, z: -54, radius: 38, kind: 'factory' },
      { id: 'i_police', name: 'Precinct 9', x: 96, z: 98, radius: 30, kind: 'police' },
      { id: 'i_vil', name: 'Cedar Bend', x: -98, z: -108, radius: 32, kind: 'village' },
    ],
  },
];

export const MAP_DICT: Record<string, MapDef> = Object.fromEntries(
  MAPS.map((m) => [m.id, m])
);

export const VEHICLE_SPECS: Record<
  VehicleType,
  { name: string; maxSpeed: number; accel: number; turn: number; hp: number; color: string }
> = {
  sports: { name: 'Strider GT', maxSpeed: 31, accel: 21, turn: 2.35, hp: 320, color: '#b91c1c' },
  jeep: { name: 'Trailback 4x4', maxSpeed: 23, accel: 15, turn: 2.1, hp: 480, color: '#45543a' },
  motorcycle: { name: 'Wasp Moto', maxSpeed: 30, accel: 25, turn: 2.9, hp: 200, color: '#d97706' },
  pickup: { name: 'Canyon Hauler', maxSpeed: 24, accel: 14, turn: 1.9, hp: 440, color: '#1d4ed8' },
  military: { name: 'Ironclad APC', maxSpeed: 19, accel: 10, turn: 1.45, hp: 760, color: '#394238' },
};

export const MODE_INFO: Record<
  GameMode,
  { label: string; short: string; players: string; desc: string; ranked?: boolean }
> = {
  br_solo: { label: 'BR Classic · Solo', short: 'BR Classic', players: 'Up to 50', desc: 'Unranked island survival against AI bots.' },
  br_duo: { label: 'BR Classic · Duo', short: 'BR Duo', players: '25 Teams', desc: 'Pair up with an AI partner with knockdown & revive.' },
  br_squad: { label: 'BR Classic · Squad', short: 'BR Squad', players: 'Squads', desc: '4-operator survival battle with healing aura & revives.' },
  br_ranked_solo: { label: 'BR Ranked · Solo', short: 'BR Ranked', players: 'Ranked', desc: 'Earn local offline RP toward Grandmaster I–VI.', ranked: true },
  br_ranked_duo: { label: 'BR Ranked · Duo', short: 'BR Ranked Duo', players: 'Ranked', desc: 'Duo ranked island matches for offline RP.', ranked: true },
  br_ranked_squad: { label: 'BR Ranked · Squad', short: 'BR Ranked Squad', players: 'Ranked', desc: 'Squad ranked matches with tougher progressive bots.', ranked: true },
  clash_squad: { label: 'Clash Squad 4v4', short: 'Clash Squad', players: '4v4', desc: 'Best of 7 rounds. Buy weapons & gear every round.' },
  cs_ranked: { label: 'CS Ranked 4v4', short: 'CS Ranked', players: 'Ranked 4v4', desc: 'Competitive offline 4v4 advancing CS Rank & stars.', ranked: true },
  lone_wolf_1v1: { label: 'Lone Wolf 1v1', short: 'Lone Wolf 1v1', players: '1v1', desc: 'Fast competitive duel arena. Pick weapons & outplay.' },
  lone_wolf_2v2: { label: 'Lone Wolf 2v2', short: 'Lone Wolf 2v2', players: '2v2', desc: 'Tight duo arena duels. First to 5 rounds wins.' },
  training: { label: 'Training Ground', short: 'Training', players: 'Sandbox', desc: 'Targets, full 59-weapon armory, Gloo Walls & vehicles.' },
  custom: { label: 'Custom Matches', short: 'Custom', players: 'Custom', desc: 'Launch locally saved custom rule presets against bots.' },
};

// === 10-STAGE RANK SYSTEM (Bronze I-III through Grandmaster I-VI) ===
export interface RankDef {
  stageName: string;
  divisions: string[]; // labels per division
  minRp: number;
  stepRp: number; // RP per division or star
  color: string;
  useStars?: boolean;
}

export const RANK_STAGES: RankDef[] = [
  { stageName: 'Bronze', divisions: ['I', 'II', 'III'], minRp: 0, stepRp: 150, color: '#b45309' },
  { stageName: 'Silver', divisions: ['I', 'II', 'III'], minRp: 450, stepRp: 200, color: '#cbd5e1' },
  { stageName: 'Gold', divisions: ['I', 'II', 'III', 'IV'], minRp: 1050, stepRp: 225, color: '#f59e0b' },
  { stageName: 'Platinum', divisions: ['I', 'II', 'III', 'IV', 'V'], minRp: 1950, stepRp: 250, color: '#2dd4bf' },
  { stageName: 'Diamond', divisions: ['I', 'II', 'III', 'IV', 'V'], minRp: 3200, stepRp: 300, color: '#38bdf8' },
  { stageName: 'Heroic', divisions: ['★1', '★2', '★3', '★4', '★5'], minRp: 4700, stepRp: 260, color: '#f43f5e', useStars: true },
  { stageName: 'Elite Heroic', divisions: ['★1', '★2', '★3', '★4', '★5'], minRp: 6000, stepRp: 300, color: '#fb7185', useStars: true },
  { stageName: 'Master', divisions: ['★1', '★2', '★3', '★4', '★5'], minRp: 7500, stepRp: 340, color: '#a855f7', useStars: true },
  { stageName: 'Elite Master', divisions: ['★1', '★2', '★3', '★4', '★5'], minRp: 9200, stepRp: 380, color: '#c084fc', useStars: true },
  { stageName: 'Grandmaster', divisions: ['VI', 'V', 'IV', 'III', 'II', 'I'], minRp: 11100, stepRp: 500, color: '#facc15' },
];

export function getRankInfo(rp: number): RankTierInfo {
  const safeRp = Math.max(0, Math.round(rp));
  let stageIdx = 0;
  for (let i = 0; i < RANK_STAGES.length; i++) {
    if (safeRp >= RANK_STAGES[i].minRp) stageIdx = i;
  }
  const stage = RANK_STAGES[stageIdx];
  const offset = safeRp - stage.minRp;
  const divIdx = Math.min(stage.divisions.length - 1, Math.floor(offset / stage.stepRp));
  const divMin = stage.minRp + divIdx * stage.stepRp;
  const divNext = divMin + stage.stepRp;
  const progress = Math.max(0, Math.min(1, (safeRp - divMin) / stage.stepRp));
  return {
    stageName: stage.stageName,
    divisionLabel: `${stage.stageName} ${stage.divisions[divIdx]}`,
    stars: stage.useStars ? divIdx + 1 : 0,
    minRp: divMin,
    nextRp: divNext,
    color: stage.color,
    tierIndex: stageIdx,
    progress,
    isGrandmaster: stage.stageName === 'Grandmaster',
  };
}

// === LEVEL 1 TO 100 PROGRESSION ===
export const MAX_LEVEL = 100;
export const RANKED_UNLOCK_LEVEL = 8;

export function xpRequiredForLevel(level: number): number {
  return Math.round(180 + (Math.max(1, level) - 1) * 65 + Math.pow(level, 1.35) * 12);
}

export const LEVEL_MILESTONES: { level: number; gold: number; gems: number; rewardLabel: string }[] = [
  { level: 8, gold: 400, gems: 15, rewardLabel: 'Unlocks BR Ranked & CS Ranked' },
  { level: 10, gold: 600, gems: 20, rewardLabel: 'Operator Supply Crate' },
  { level: 20, gold: 900, gems: 30, rewardLabel: 'Veteran Gold Bonus' },
  { level: 30, gold: 1200, gems: 40, rewardLabel: 'Sharpshooter Grant' },
  { level: 40, gold: 1500, gems: 50, rewardLabel: 'Tactician Cache' },
  { level: 50, gold: 2200, gems: 75, rewardLabel: 'Half-Century Emblem' },
  { level: 60, gold: 2500, gems: 80, rewardLabel: 'Vanguard Reserve' },
  { level: 70, gold: 3000, gems: 95, rewardLabel: 'Commander Supply' },
  { level: 80, gold: 3500, gems: 110, rewardLabel: 'Elite Tier Grant' },
  { level: 90, gold: 4200, gems: 130, rewardLabel: 'Apex Contender Bonus' },
  { level: 100, gold: 6000, gems: 250, rewardLabel: 'Century Legend Award' },
];

export const BOT_DIFFICULTY_ORDER: BotDifficulty[] = [
  'beginner',
  'easy',
  'normal',
  'hard',
  'expert',
  'elite',
  'master',
  'grandmaster',
];

export function getScaledBotDifficulty(level: number, rp: number): BotDifficulty {
  const score = level * 0.65 + rp / 180;
  if (score < 6) return 'beginner';
  if (score < 12) return 'easy';
  if (score < 20) return 'normal';
  if (score < 32) return 'hard';
  if (score < 46) return 'expert';
  if (score < 62) return 'elite';
  if (score < 80) return 'master';
  return 'grandmaster';
}

export const MISSIONS: MissionDef[] = [
  { id: 'ms_k5', title: 'Eliminate 5 Opponents', metric: 'kills', target: 5, goldReward: 250, gemsReward: 5, xpReward: 160 },
  { id: 'ms_k20', title: 'Eliminate 20 Opponents', metric: 'kills', target: 20, goldReward: 650, gemsReward: 15, xpReward: 380 },
  { id: 'ms_m2', title: 'Complete 2 Matches', metric: 'matches', target: 2, goldReward: 200, gemsReward: 5, xpReward: 150 },
  { id: 'ms_w1', title: 'Win 1 BOOYAH Match', metric: 'wins', target: 1, goldReward: 400, gemsReward: 10, xpReward: 260 },
  { id: 'ms_hs3', title: 'Score 3 Headshots', metric: 'headshots', target: 3, goldReward: 300, gemsReward: 8, xpReward: 200 },
  { id: 'ms_gw5', title: 'Deploy 5 Gloo Walls', metric: 'gloo', target: 5, goldReward: 220, gemsReward: 5, xpReward: 140 },
  { id: 'ms_dmg', title: 'Deal 1,500 Total Damage', metric: 'damage', target: 1500, goldReward: 450, gemsReward: 12, xpReward: 280 },
];

export const LOCAL_EVENTS = [
  { id: 'ev_login', title: 'Daily Check-In', desc: 'Offline local login reward.', gold: 200, gems: 10, xp: 100 },
  { id: 'ev_armory', title: 'Armory Showcase', desc: 'Test any of the 59 weapons in Training.', gold: 300, gems: 8, xp: 120 },
  { id: 'ev_rank', title: 'Road to Grandmaster', desc: 'Local offline ranked climb bonus.', gold: 500, gems: 20, xp: 240 },
];

export const SIMULATED_GM_LEADERBOARD = [
  { name: 'Rift_OP', rp: 13840, kills: 412, wins: 89 },
  { name: 'KestrelX', rp: 13510, kills: 389, wins: 81 },
  { name: 'AshVanguard', rp: 13190, kills: 364, wins: 74 },
  { name: 'CobaltSniper', rp: 12840, kills: 348, wins: 68 },
  { name: 'TalonZero', rp: 12520, kills: 332, wins: 63 },
  { name: 'OnyxStrafe', rp: 12180, kills: 311, wins: 59 },
  { name: 'SableWolf', rp: 11890, kills: 294, wins: 53 },
  { name: 'RidgeLine', rp: 11540, kills: 278, wins: 49 },
  { name: 'PulseCraft', rp: 11260, kills: 263, wins: 45 },
];

export const BOT_NAMES = [
  'Rift', 'Kestrel', 'Blaze', 'Harbor', 'Vex', 'Cedar', 'Onyx', 'Cobalt',
  'Sable', 'Flint', 'Talon', 'Drift', 'Ash', 'Pike', 'Ridge', 'Pulse',
  'Vector', 'Quarry', 'Shale', 'Bramble', 'Cairn', 'Gale', 'Spark', 'Morrow',
  'Riven', 'Crag', 'Dune', 'Strafe', 'Brisk', 'Volt', 'Nolan', 'Tessa',
  'Juno', 'Koda', 'Rhea', 'Soren', 'Bram', 'Kian', 'Lina', 'Otis',
  'Marek', 'Dara', 'Haze', 'Fable', 'Crest', 'Iron', 'Sling', 'Prowl', 'Grit',
];

export const DEFAULT_HUD_LAYOUT: HudButtonLayout = {
  joystick: { x: 14, y: 74, scale: 0.35, opacity: 0.85, visible: true },
  fire: { x: 86, y: 70, scale: 0.6, opacity: 0.92, visible: true },
  leftFire: { x: 11, y: 38, scale: 0.52, opacity: 0.82, visible: true },
  ads: { x: 92, y: 47, scale: 0.5, opacity: 0.88, visible: true },
  jump: { x: 93, y: 61, scale: 0.5, opacity: 0.86, visible: true },
  crouch: { x: 85, y: 86, scale: 0.5, opacity: 0.85, visible: true },
  prone: { x: 75, y: 88, scale: 0.45, opacity: 0.85, visible: true },
  reload: { x: 76, y: 58, scale: 0.45, opacity: 0.85, visible: true },
  gloo: { x: 64, y: 82, scale: 0.6, opacity: 0.9, visible: true },
  grenade: { x: 54, y: 84, scale: 0.55, opacity: 0.85, visible: true },
  sprint: { x: 15, y: 54, scale: 0.5, opacity: 0.82, visible: true },
  medkit: { x: 35, y: 86, scale: 0.45, opacity: 0.86, visible: true },
  interact: { x: 62, y: 58, scale: 0.5, opacity: 0.88, visible: true },
  backpack: { x: 25, y: 86, scale: 0.45, opacity: 0.84, visible: true },
  vehicle: { x: 44, y: 86, scale: 0.5, opacity: 0.85, visible: true },
  ability: { x: 78, y: 44, scale: 0.5, opacity: 0.88, visible: true },
};

export const HUD_LAYOUT_PRESETS: Record<'4_finger' | '3_finger' | '2_finger', HudButtonLayout> = {
  '4_finger': structuredClone(DEFAULT_HUD_LAYOUT),
  '3_finger': {
    ...structuredClone(DEFAULT_HUD_LAYOUT),
    leftFire: { x: 12, y: 36, scale: 0.56, opacity: 0.85, visible: true },
    fire: { x: 87, y: 74, scale: 0.58, opacity: 0.9, visible: true },
    ads: { x: 92, y: 52, scale: 0.5, opacity: 0.86, visible: true },
    gloo: { x: 68, y: 84, scale: 0.58, opacity: 0.9, visible: true },
  },
  '2_finger': {
    ...structuredClone(DEFAULT_HUD_LAYOUT),
    leftFire: { x: 11, y: 38, scale: 0.5, opacity: 0.78, visible: false },
    fire: { x: 86, y: 73, scale: 0.65, opacity: 0.92, visible: true },
    ads: { x: 92, y: 49, scale: 0.52, opacity: 0.86, visible: true },
    jump: { x: 93, y: 61, scale: 0.5, opacity: 0.86, visible: true },
    crouch: { x: 81, y: 86, scale: 0.5, opacity: 0.85, visible: true },
    prone: { x: 72, y: 87, scale: 0.45, opacity: 0.85, visible: true },
    gloo: { x: 62, y: 85, scale: 0.6, opacity: 0.9, visible: true },
    grenade: { x: 52, y: 85, scale: 0.52, opacity: 0.84, visible: true },
  },
};

export const ARMOR_REDUCTION: Record<number, number> = {
  0: 0,
  1: 0.2,
  2: 0.35,
  3: 0.5,
  4: 0.65,
};

export const ARMOR_MAX_DURABILITY: Record<number, number> = {
  0: 0,
  1: 120,
  2: 180,
  3: 240,
  4: 320,
};

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: 'high',
  displayQuality: 'ultra',
  fpsCap: 60,
  shadowQuality: 'high',
  textureQuality: 'high',
  renderDistance: 'normal',
  sfxVolume: 0.72,
  musicVolume: 0.25,
  voiceVolume: 0.6,
  sensitivity: 1.0,
  sensRedDot: 0.85,
  sens2x: 0.7,
  sens4x: 0.55,
  sensSniper: 0.4,
  sensFreeLook: 1.0,
  aimPrecision: 'default',
  leftFireButton: 'always',
  quickWeaponSwitch: true,
  quickReload: true,
  hudOpacity: 0.9,
  hudButtonScale: 1.0,
  brBotCount: 39,
  autoPickup: true,
  autoPickupWeapons: true,
  autoPickupArmor: true,
  autoPickupAmmo: true,
  autoPickupMedkits: true,
  autoPickupGrenades: true,
  autoPickupGloo: true,
  autoPickupSpeed: 'fast',
  autoScaleDifficulty: true,
  touchControlsMode: 'auto',
  language: 'English',
  vibration: true,
  notificationsEnabled: true,
  hudPreset: '4_finger',
  hudLayout: DEFAULT_HUD_LAYOUT,
};

export const DEFAULT_CUSTOM_PRESETS: CustomMapPreset[] = [
  {
    id: 'preset_sniper',
    name: 'Peak Sniper Clash',
    baseMapId: 'solara',
    botCount: 24,
    difficulty: 'hard',
    zoneSpeedMult: 1.4,
    startingWeaponId: 'awm',
    glooWallsStart: 6,
    lowGravity: false,
    fastAbilities: true,
  },
  {
    id: 'preset_blitz',
    name: 'Desert Blitz',
    baseMapId: 'redstone',
    botCount: 30,
    difficulty: 'expert',
    zoneSpeedMult: 1.8,
    startingWeaponId: 'mp40',
    glooWallsStart: 8,
    lowGravity: true,
    fastAbilities: true,
  },
];

export const DEFAULT_SAVE: PlayerSave = {
  playerId: `IS-${100000 + Math.floor(Math.random() * 899999)}`,
  playerName: 'Striker',
  lastSelectedMap: 'solara',
  bio: 'Offline survival tactician ready for Island Strike.',
  likes: 12,
  level: 1,
  xp: 0,
  coins: 1850,
  gems: 0,
  diamonds: 0, // Strictly 0 until future Diamond Store launch
  goldRoyaleTickets: 2,
  weaponRoyaleTickets: 0,
  diamondRoyaleTickets: 0,
  tokens: {
    event: 45,
    weapon: 15,
    rank: 20,
    guild: 15,
    duplicate: 0,
  },
  rankPoints: 180,
  csRankPoints: 120,
  matchesPlayed: 0,
  wins: 0,
  totalKills: 0,
  totalHeadshots: 0,
  totalDamage: 0,
  totalGlooWalls: 0,
  totalSurvivalSec: 0,
  totalLootCollected: 0,
  bestPlacement: 50,
  loginStreak: 1,
  lastClaimDay: '',
  dailyLoginClaimedDay: '',
  weeklyLoginDay: 0,
  weeklyLoginLastDay: '',
  unlockedSkins: [
    'w_standard',
    'w_sunburst',
    'o_standard',
    'h_none',
    'm_none',
    'b_std',
    's_std',
    'p_std',
    'g_std',
    'pet_std',
    'bn_std',
    'av_std',
  ],
  unlockedCharacters: ['kael', 'mira', 'orion', 'zara', 'devon', 'nyx'],
  unlockedPets: ['dog', 'cat', 'falcon', 'robot'],
  unlockedEmotes: ['wave', 'salute'],
  wishlist: ['bd_vanguard', 'w_crimson'],
  trialCards: [],
  claimedMilestones: [],
  claimedMissions: [],
  claimedDailyMissions: [],
  claimedWeeklyMissions: [],
  claimedAchievements: [],
  rewardTrackClaimed: [],
  claimedEvents: [],
  redeemedCodes: [],
  dailyStats: {
    date: todayKey(),
    matches: 0,
    kills: 0,
    survivalSec: 0,
    loot: 0,
    wins: 0,
  },
  weeklyStats: {
    weekKey: currentWeekKey(),
    matches: 0,
    kills: 0,
    brWins: 0,
    csMatches: 0,
  },
  luckRoyale: {
    goldSpins: 0,
    goldPity: 0,
    fadedRemoved: [],
    fadedWon: [],
    fadedSpins: 0,
  },
  rewardHistory: [],
  notifications: [
    {
      id: 'notif_welcome',
      title: 'Welcome to Island Strike Economy',
      body: 'Gold Store, Gold Royale, Faded Wheel, Events, and Redeem Center are live offline.',
      timestamp: Date.now(),
      read: false,
    },
    {
      id: 'notif_diamond',
      title: 'Diamond Store Coming Soon',
      body: 'Premium Diamond purchases are not enabled yet. Use Gold and free tickets today.',
      timestamp: Date.now(),
      read: false,
    },
  ],
  loadout: {
    characterId: 'kael',
    petId: 'dog',
    lobbyWeaponId: 'm4a1',
    weaponSkinId: 'w_sunburst',
    outfitSkinId: 'o_standard',
    headgearSkinId: 'h_none',
    maskSkinId: 'm_none',
    backpackSkinId: 'b_std',
    shoesSkinId: 's_std',
    parachuteSkinId: 'p_std',
    glooSkinId: 'g_std',
    petSkinId: 'pet_std',
    bannerId: 'bn_std',
    avatarId: 'av_std',
  },
  settings: DEFAULT_SETTINGS,
  customPresets: DEFAULT_CUSTOM_PRESETS,
  matchHistory: [],
  mail: [
    {
      id: 'mail_welcome',
      title: 'Island Strike Starter Supply',
      body: 'Welcome operator! Claim your starting Gold, Event Tokens, and bonus XP.',
      gold: 500,
      gems: 0,
      xp: 150,
      claimed: false,
      timestamp: Date.now(),
    },
  ],
  equippedSkills: {
    active: 'speed_surge',
    passives: ['swift_runner', 'armor_breaker', 'quick_healer'],
  },
  activeAdvPet: 'waggor_bot',
  petProgress: {
    waggor_bot: { level: 1 },
    sky_falcon: { level: 1 },
    beast_companion: { level: 1 },
    healing_otter: { level: 1 },
    scout_drone: { level: 1 },
  },
  guild: DEFAULT_GUILD_STATE,
  customRoom: DEFAULT_CUSTOM_ROOM,
  craftlandMaps: DEFAULT_CRAFTLAND_MAPS,
  evoLevels: {
    evo_draco_ak: 1,
    evo_volt_mp40: 1,
    evo_jade_m1887: 1,
    evo_void_awm: 1,
  },
  equippedEmotes: ['wave', 'salute', 'victory', 'inspect'],
  matchLoadout: ['bonfire', 'supply_crate'],
  honor: DEFAULT_HONOR_STATE,
};

const SAVE_KEY = 'island_strike_save_v3';

export function loadPlayerSave(): PlayerSave {
  try {
    const raw =
      localStorage.getItem(SAVE_KEY) ??
      localStorage.getItem('island_strike_save_v2') ??
      localStorage.getItem('island_strike_save_v1');
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const rawWeaponId = parsed.loadout?.lobbyWeaponId ?? 'm4a1';
    const validWeapon = WEAPON_MAP[rawWeaponId] ? rawWeaponId : 'm4a1';
    const tKey = todayKey();
    const wKey = currentWeekKey();

    const validMap: MapId =
      parsed.lastSelectedMap && MAP_DICT[parsed.lastSelectedMap] && !MAP_DICT[parsed.lastSelectedMap].comingSoon
        ? parsed.lastSelectedMap
        : 'solara';

    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      lastSelectedMap: validMap,
      diamonds: 0, // Guarantee Diamond balance stays 0 while Diamond Store is Coming Soon
      tokens: {
        ...DEFAULT_SAVE.tokens,
        ...(parsed.tokens ?? {}),
      },
      dailyStats:
        parsed.dailyStats && parsed.dailyStats.date === tKey
          ? parsed.dailyStats
          : { date: tKey, matches: 0, kills: 0, survivalSec: 0, loot: 0, wins: 0 },
      weeklyStats:
        parsed.weeklyStats && parsed.weeklyStats.weekKey === wKey
          ? parsed.weeklyStats
          : { weekKey: wKey, matches: 0, kills: 0, brWins: 0, csMatches: 0 },
      claimedDailyMissions:
        parsed.dailyStats && parsed.dailyStats.date === tKey && Array.isArray(parsed.claimedDailyMissions)
          ? parsed.claimedDailyMissions
          : [],
      claimedWeeklyMissions:
        parsed.weeklyStats && parsed.weeklyStats.weekKey === wKey && Array.isArray(parsed.claimedWeeklyMissions)
          ? parsed.claimedWeeklyMissions
          : [],
      luckRoyale: {
        ...DEFAULT_SAVE.luckRoyale,
        ...(parsed.luckRoyale ?? {}),
      },
      loadout: {
        ...DEFAULT_SAVE.loadout,
        ...(parsed.loadout ?? {}),
        lobbyWeaponId: validWeapon,
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        hudLayout: {
          ...DEFAULT_HUD_LAYOUT,
          ...(parsed.settings?.hudLayout ?? {}),
        },
      },
      customPresets:
        Array.isArray(parsed.customPresets) && parsed.customPresets.length > 0
          ? parsed.customPresets
          : structuredClone(DEFAULT_CUSTOM_PRESETS),
      matchHistory: Array.isArray(parsed.matchHistory) ? parsed.matchHistory.slice(0, 40) : [],
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? parsed.unlockedSkins
        : [...DEFAULT_SAVE.unlockedSkins],
      unlockedCharacters: Array.isArray(parsed.unlockedCharacters)
        ? parsed.unlockedCharacters
        : [...DEFAULT_SAVE.unlockedCharacters],
      unlockedPets: Array.isArray(parsed.unlockedPets)
        ? parsed.unlockedPets
        : [...DEFAULT_SAVE.unlockedPets],
      unlockedEmotes: Array.isArray(parsed.unlockedEmotes)
        ? parsed.unlockedEmotes
        : ['wave', 'salute'],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [...DEFAULT_SAVE.wishlist],
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
      rewardTrackClaimed: Array.isArray(parsed.rewardTrackClaimed) ? parsed.rewardTrackClaimed : [],
      rewardHistory: Array.isArray(parsed.rewardHistory) ? parsed.rewardHistory.slice(0, 40) : [],
      notifications:
        Array.isArray(parsed.notifications) && parsed.notifications.length > 0
          ? parsed.notifications
          : structuredClone(DEFAULT_SAVE.notifications),
      mail: Array.isArray(parsed.mail) && parsed.mail.length > 0 ? parsed.mail : structuredClone(DEFAULT_SAVE.mail),
      equippedSkills: parsed.equippedSkills
        ? {
            active: parsed.equippedSkills.active ?? 'speed_surge',
            passives: Array.isArray(parsed.equippedSkills.passives)
              ? parsed.equippedSkills.passives.slice(0, 3)
              : ['swift_runner', 'armor_breaker', 'quick_healer'],
          }
        : structuredClone(DEFAULT_SAVE.equippedSkills),
      activeAdvPet: parsed.activeAdvPet ?? 'waggor_bot',
      petProgress: {
        ...DEFAULT_SAVE.petProgress!,
        ...(parsed.petProgress ?? {}),
      },
      guild: parsed.guild ? { ...DEFAULT_GUILD_STATE, ...parsed.guild } : structuredClone(DEFAULT_GUILD_STATE),
      customRoom: parsed.customRoom ? { ...DEFAULT_CUSTOM_ROOM, ...parsed.customRoom } : structuredClone(DEFAULT_CUSTOM_ROOM),
      craftlandMaps:
        Array.isArray(parsed.craftlandMaps) && parsed.craftlandMaps.length > 0
          ? parsed.craftlandMaps
          : structuredClone(DEFAULT_CRAFTLAND_MAPS),
      evoLevels: {
        ...DEFAULT_SAVE.evoLevels!,
        ...(parsed.evoLevels ?? {}),
      },
      equippedEmotes:
        Array.isArray(parsed.equippedEmotes) && parsed.equippedEmotes.length > 0
          ? parsed.equippedEmotes.slice(0, 6)
          : ['wave', 'salute', 'victory', 'inspect'],
      matchLoadout:
        Array.isArray(parsed.matchLoadout) && parsed.matchLoadout.length > 0
          ? parsed.matchLoadout.slice(0, 2)
          : ['bonfire', 'supply_crate'],
      honor: parsed.honor
        ? {
            score: Math.max(0, Math.min(100, parsed.honor.score ?? 100)),
            history: Array.isArray(parsed.honor.history) ? parsed.honor.history.slice(0, 40) : [],
            completedRecovery: Array.isArray(parsed.honor.completedRecovery)
              ? parsed.honor.completedRecovery
              : [],
          }
        : structuredClone(DEFAULT_HONOR_STATE),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function savePlayerSave(save: PlayerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

// =========================================================================
// COMPLETE WEAPON SCOPE SYSTEM
// =========================================================================

export const BUILTIN_SCOPES: Record<string, ScopeType> = {
  // Built-in 8x Sniper Scopes
  awm: '8x',
  kar98k: '8x',
  m82b: '8x',
  m24: '8x',
  vsk94: '8x',
  // Built-in 4x Scopes
  sks: '4x',
  svd: '4x',
  woodpecker: '4x',
  ac80: '4x',
  vss: '4x',
  // Built-in 2x Scopes
  m500: '2x',
  xm8: '2x',
  aug: '2x',
  // Basic Built-in Sights (Red Dot equivalent)
  bizon: 'red_dot',
  mp5: 'red_dot',
};

export const SCOPE_COMPATIBLE_WEAPONS = new Set<string>([
  // Assault Rifles
  'ak47', 'm4a1', 'scar', 'groza', 'famas', 'm14', 'an94', 'parafal', 'kingfisher', 'g36',
  // SMGs
  'ump', 'mp5', 'p90', 'thompson',
  // LMGs
  'm249', 'm60', 'kord',
]);

export const REMOVABLE_SCOPE_TYPES: RemovableScopeType[] = ['red_dot', '2x', '4x', 'thermal'];

export const SCOPE_LABELS: Record<ScopeType, string> = {
  none: 'Iron Sight',
  red_dot: 'Red Dot',
  '2x': '2x Scope',
  '4x': '4x Scope',
  '8x': '8x Sniper Scope',
  thermal: 'Thermal Scope',
};

export const SCOPE_SHORT_LABELS: Record<ScopeType, string> = {
  none: 'ADS',
  red_dot: 'DOT',
  '2x': '2X',
  '4x': '4X',
  '8x': '8X',
  thermal: 'THM',
};

export const SCOPE_ZOOM_FOV: Record<ScopeType, number> = {
  none: 50,
  red_dot: 46,
  '2x': 34,
  '4x': 20,
  '8x': 10.5,
  thermal: 24,
};

export function getWeaponScopeInfo(weaponId: string): {
  builtin: ScopeType | null;
  supportsRemovable: boolean;
  allowedScopes: RemovableScopeType[];
} {
  const builtin = BUILTIN_SCOPES[weaponId] ?? null;
  // Built-in optics cannot be removed, except MP5 which supports upgrading with removable scopes if desired
  const supportsRemovable =
    SCOPE_COMPATIBLE_WEAPONS.has(weaponId) && (builtin === null || weaponId === 'mp5');
  return {
    builtin,
    supportsRemovable,
    allowedScopes: supportsRemovable ? REMOVABLE_SCOPE_TYPES : [],
  };
}

// =========================================================================
// EDITABLE VENDING MACHINE SHOP CONFIG (Prices in FF Coins)
// Change any `cost` here to rebalance the futuristic vending machine shop.
// =========================================================================

export const VENDING_SHOP_ITEMS: VendingItemDef[] = [
  // Weapons & Attachments
  {
    id: 'vm_m1887',
    name: 'M1887',
    category: 'weapons',
    kind: 'weapon',
    weaponId: 'm1887',
    cost: 400,
    description: 'Devastating double-barrel shotgun for close-range fights.',
    badge: 'SG',
  },
  {
    id: 'vm_mp40',
    name: 'MP40',
    category: 'weapons',
    kind: 'weapon',
    weaponId: 'mp40',
    cost: 300,
    description: 'Blistering close-quarters SMG with huge fire rate.',
    badge: 'SMG',
  },
  {
    id: 'vm_groza',
    name: 'Groza',
    category: 'weapons',
    kind: 'weapon',
    weaponId: 'groza',
    cost: 500,
    description: 'High-tier bullpup AR with top damage and accuracy.',
    badge: 'AR',
  },
  {
    id: 'vm_awm',
    name: 'AWM',
    category: 'weapons',
    kind: 'weapon',
    weaponId: 'awm',
    cost: 600,
    description: 'Bolt-action sniper with built-in 8x Scope and 1100+ HS.',
    badge: '8X',
  },
  {
    id: 'vm_scope_2x',
    name: '2x Scope',
    category: 'weapons',
    kind: 'scope',
    scopeType: '2x',
    cost: 150,
    description: 'Removable mid-range magnification optic for AR/SMG/LMG.',
    badge: 'OPTIC',
  },
  {
    id: 'vm_scope_4x',
    name: '4x Scope',
    category: 'weapons',
    kind: 'scope',
    scopeType: '4x',
    cost: 250,
    description: 'Long-range removable tactical scope with rangefinder reticle.',
    badge: 'OPTIC',
  },
  {
    id: 'vm_scope_thermal',
    name: 'Thermal Scope',
    category: 'weapons',
    kind: 'scope',
    scopeType: 'thermal',
    cost: 350,
    description: 'Highlights visible enemies in line of sight (no wallhacks).',
    badge: 'RARE',
  },
  {
    id: 'vm_silencer',
    name: 'Silencer',
    category: 'weapons',
    kind: 'silencer',
    cost: 200,
    description: 'Suppresses gunfire sound and shrinks minimap reveal radius.',
    badge: 'MOD',
  },
  {
    id: 'vm_ext_mag',
    name: 'Extended Magazine',
    category: 'weapons',
    kind: 'extended_mag',
    cost: 200,
    description: 'Boosts equipped weapon magazine capacity by +35%.',
    badge: 'MOD',
  },

  // Armor & Healing
  {
    id: 'vm_vest_3',
    name: 'Level 3 Vest',
    category: 'armor',
    kind: 'vest',
    cost: 300,
    description: 'Heavy ballistic vest with maximum chest/stomach protection.',
    badge: 'LV.3',
  },
  {
    id: 'vm_helmet_3',
    name: 'Level 3 Helmet',
    category: 'armor',
    kind: 'helmet',
    cost: 250,
    description: 'Reinforced helmet reducing incoming headshot lethality.',
    badge: 'LV.3',
  },
  {
    id: 'vm_repair_kit',
    name: 'Vest Repair Kit',
    category: 'armor',
    kind: 'repair_kit',
    cost: 150,
    description: 'Restores vest and helmet durability back to 100%.',
    badge: 'FIX',
  },
  {
    id: 'vm_medkit',
    name: 'Medkit',
    category: 'armor',
    kind: 'medkit',
    cost: 100,
    amount: 2,
    description: 'Pack of 2 standard Medkits restoring 75 HP each.',
    badge: 'x2',
  },
  {
    id: 'vm_super_medkit',
    name: 'Super Medkit',
    category: 'armor',
    kind: 'super_medkit',
    cost: 200,
    description: 'Rapidly restores full HP (200) and +30 bonus EP.',
    badge: 'FULL',
  },
  {
    id: 'vm_inhaler',
    name: 'Inhaler',
    category: 'armor',
    kind: 'inhaler',
    cost: 100,
    amount: 2,
    description: 'Pack of 2 quick-use Inhalers granting +25 HP & +30 EP.',
    badge: 'x2',
  },

  // Grenades & Gloo
  {
    id: 'vm_gloo',
    name: 'Gloo Wall',
    category: 'utility',
    kind: 'gloo',
    cost: 100,
    amount: 2,
    description: 'Pack of 2 instant deployable ballistic ice walls.',
    badge: 'x2',
  },
  {
    id: 'vm_gloo_chip',
    name: 'Gloo Maker Chip',
    category: 'utility',
    kind: 'gloo_chip',
    cost: 200,
    description: 'Boosts Gloo Wall reserves (+3 walls immediately).',
    badge: '+3',
  },
  {
    id: 'vm_frag',
    name: 'Frag Grenade',
    category: 'utility',
    kind: 'grenade',
    cost: 100,
    amount: 2,
    description: 'Pack of 2 high-explosive fragmentation grenades.',
    badge: 'x2',
  },
  {
    id: 'vm_smoke',
    name: 'Smoke Grenade',
    category: 'utility',
    kind: 'smoke',
    cost: 100,
    amount: 2,
    description: 'Pack of 2 tactical smoke grenades for safe revives.',
    badge: 'x2',
  },

  // Special Tactical Items
  {
    id: 'vm_mini_drone',
    name: 'Mini Drone',
    category: 'tactical',
    kind: 'mini_drone',
    cost: 250,
    description: 'Reveals nearby enemies within 55m on the minimap for 12s.',
    badge: 'SCAN',
  },
  {
    id: 'vm_portal',
    name: 'Portal',
    category: 'tactical',
    kind: 'portal',
    cost: 300,
    description: 'Single-use tactical forward blink (22m safe teleport).',
    badge: 'TP',
  },
  {
    id: 'vm_uav',
    name: 'UAV',
    category: 'tactical',
    kind: 'uav',
    cost: 300,
    description: 'Sweeps all enemies within 130m onto your minimap for 10s.',
    badge: 'RADAR',
  },

  // Teammate Revival Card (400 FF Coins, squad/duo modes only)
  {
    id: 'vm_revive_card',
    name: 'Revive Card',
    category: 'revive',
    kind: 'revive_card',
    cost: 400,
    description: 'Revives an eliminated teammate near you in Duo/Squad modes.',
    badge: 'TEAM',
  },
];

