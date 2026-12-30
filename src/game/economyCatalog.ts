import {
  AchievementDef,
  DailyMissionDef,
  ExchangeOfferDef,
  RedeemCodeDef,
  RoyaleRewardDef,
  StoreCategory,
  StoreItemDef,
  TokenKey,
} from './types';

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function currentWeekKey(): string {
  const d = new Date();
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const wk = Math.ceil(((d.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${wk}`;
}

export const TOKEN_META: Record<TokenKey, { label: string; color: string; desc: string }> = {
  event: { label: 'Event Tokens', color: '#f59e0b', desc: 'Earned from Daily/Weekly missions and events.' },
  weapon: { label: 'Weapon Tokens', color: '#38bdf8', desc: 'Earned from Luck Royale & Weapon challenges.' },
  rank: { label: 'Rank Tokens', color: '#a855f7', desc: 'Earned from BR Ranked & CS Ranked matches.' },
  guild: { label: 'Guild Tokens', color: '#10b981', desc: 'Earned from squad matches & local login streaks.' },
  duplicate: { label: 'Duplicate Tokens', color: '#fb7185', desc: 'Granted automatically when spinning owned rewards.' },
};

export const STORE_CATEGORIES: { id: StoreCategory; label: string }[] = [
  { id: 'fashion', label: 'Fashion' },
  { id: 'bundles', label: 'Bundles' },
  { id: 'characters', label: 'Characters' },
  { id: 'pets', label: 'Pets' },
  { id: 'weapon_skins', label: 'Weapon Skins' },
  { id: 'gloo_skins', label: 'Gloo Wall Skins' },
  { id: 'backpacks', label: 'Backpacks' },
  { id: 'parachutes', label: 'Parachutes' },
  { id: 'emotes', label: 'Emotes' },
  { id: 'loot_boxes', label: 'Loot Boxes' },
  { id: 'daily_specials', label: 'Daily Specials' },
  { id: 'crates', label: 'Crates' },
  { id: 'redeem', label: 'Redeem' },
];

export const STORE_ITEMS: StoreItemDef[] = [
  // Fashion
  { id: 'st_o_dune', name: 'Dune Nomad Rig', category: 'fashion', rarity: 'uncommon', price: 350, currency: 'gold', description: 'Arid patrol ripstop uniform.', primaryColor: '#7f6244', accentColor: '#e9cfa2', grantsSkinId: 'o_dune' },
  { id: 'st_o_ranger', name: 'Woodland Ranger', category: 'fashion', rarity: 'rare', price: 600, currency: 'gold', description: 'Olive drab field uniform.', primaryColor: '#3b4a34', accentColor: '#a38052', grantsSkinId: 'o_ranger' },
  { id: 'st_o_frost', name: 'Alpine Recon Coat', category: 'fashion', rarity: 'rare', price: 650, currency: 'gold', description: 'Insulated winter shell.', primaryColor: '#d4dce4', accentColor: '#38bdf8', grantsSkinId: 'o_frost' },
  { id: 'st_h_ops', name: 'FAST Combat Helm', category: 'fashion', rarity: 'rare', price: 520, currency: 'gold', description: 'Ballistic rail helmet with NVG mount.', primaryColor: '#3f4a3c', accentColor: '#94a3b8', grantsSkinId: 'h_ops' },
  { id: 'st_m_resp', name: 'Strider Respirator', category: 'fashion', rarity: 'rare', price: 450, currency: 'gold', description: 'Twin-filter tactical mask.', primaryColor: '#1e293b', accentColor: '#2dd4bf', grantsSkinId: 'm_respirator' },
  { id: 'st_s_blaze', name: 'Stride Runners', category: 'fashion', rarity: 'rare', price: 380, currency: 'gold', description: 'High-grip tactical shoes.', primaryColor: '#f59e0b', accentColor: '#0f172a', grantsSkinId: 's_blaze' },
  { id: 'st_o_obs_d', name: 'Apex Obsidian', category: 'fashion', rarity: 'legendary', price: 1200, currency: 'gold', description: 'Stealth composite combat armor.', primaryColor: '#161a20', accentColor: '#f59e0b', grantsSkinId: 'o_obsidian' },

  // Bundles
  { id: 'st_bd_ghost', name: 'Arctic Ghost Bundle', category: 'bundles', rarity: 'epic', price: 1100, currency: 'gold', description: 'Full winter recon tactical bundle.', primaryColor: '#dce3ea', accentColor: '#1e293b', grantsSkinId: 'bd_ghost', badge: 'BEST VALUE' },
  { id: 'st_bd_vang', name: 'Crimson Vanguard Bundle', category: 'bundles', rarity: 'legendary', price: 499, currency: 'diamond', description: 'Armored crimson elite operator set.', primaryColor: '#2a181c', accentColor: '#ef4444', grantsSkinId: 'bd_vanguard', badge: 'PREMIUM' },

  // Characters
  { id: 'st_ch_kael', name: 'Kael Vance', category: 'characters', rarity: 'rare', price: 0, currency: 'gold', description: 'Surge Sprint recon courier.', primaryColor: '#25313e', accentColor: '#f59e0b', grantsCharacterId: 'kael' },
  { id: 'st_ch_mira', name: 'Mira Solis', category: 'characters', rarity: 'rare', price: 800, currency: 'gold', description: 'Bio Pulse field medic.', primaryColor: '#1a4956', accentColor: '#2dd4bf', grantsCharacterId: 'mira' },
  { id: 'st_ch_orion', name: 'Orion Rook', category: 'characters', rarity: 'epic', price: 1200, currency: 'gold', description: 'Aegis Shell vanguard tank.', primaryColor: '#2b2d30', accentColor: '#38bdf8', grantsCharacterId: 'orion' },
  { id: 'st_ch_zara', name: 'Zara Kestrel', category: 'characters', rarity: 'epic', price: 1400, currency: 'gold', description: 'Snap Mag reload specialist.', primaryColor: '#402130', accentColor: '#fb7185', grantsCharacterId: 'zara' },
  { id: 'st_ch_devon', name: 'Devon Hale', category: 'characters', rarity: 'epic', price: 299, currency: 'diamond', description: 'Ping Sweep radar tracker.', primaryColor: '#29322c', accentColor: '#a3e635', grantsCharacterId: 'devon' },
  { id: 'st_ch_nyx', name: 'Talia Reed', category: 'characters', rarity: 'legendary', price: 399, currency: 'diamond', description: 'Silent Step night infiltrator.', primaryColor: '#1e2024', accentColor: '#a78bfa', grantsCharacterId: 'nyx' },

  // Pets
  { id: 'st_pet_dog', name: 'Rex K-9', category: 'pets', rarity: 'common', price: 0, currency: 'gold', description: 'Medkits heal +12% faster.', primaryColor: '#8d5b35', accentColor: '#f59e0b', grantsPetId: 'dog' },
  { id: 'st_pet_cat', name: 'Cinder', category: 'pets', rarity: 'rare', price: 900, currency: 'gold', description: '+4% crouch & strafe speed.', primaryColor: '#475569', accentColor: '#38bdf8', grantsPetId: 'cat' },
  { id: 'st_pet_falcon', name: 'Gale Falcon', category: 'pets', rarity: 'epic', price: 1200, currency: 'gold', description: '+20% enemy pulse radius.', primaryColor: '#3f3f46', accentColor: '#e2e8f0', grantsPetId: 'falcon' },
  { id: 'st_pet_robot', name: 'Bolt-7', category: 'pets', rarity: 'legendary', price: 250, currency: 'diamond', description: '+1 bonus Gloo Wall at match start.', primaryColor: '#cbd5e1', accentColor: '#10b981', grantsPetId: 'robot' },

  // Weapon Skins
  { id: 'st_w_sun', name: 'Amber Ridge Coat', category: 'weapon_skins', rarity: 'rare', price: 450, currency: 'gold', description: 'Desert gold stripe tactical finish.', primaryColor: '#222830', accentColor: '#f59e0b', grantsSkinId: 'w_sunburst' },
  { id: 'st_w_arc', name: 'Glacier Fang Coat', category: 'weapon_skins', rarity: 'epic', price: 850, currency: 'gold', description: 'Alpine white digital finish.', primaryColor: '#d4dce4', accentColor: '#0284c7', grantsSkinId: 'w_arctic' },
  { id: 'st_w_eme', name: 'Viper Spec Finish', category: 'weapon_skins', rarity: 'epic', price: 900, currency: 'gold', description: 'Woodland composite weave.', primaryColor: '#1a2e24', accentColor: '#10b981', grantsSkinId: 'w_emerald' },
  { id: 'st_w_cri', name: 'Volcanic Carbon', category: 'weapon_skins', rarity: 'legendary', price: 1400, currency: 'gold', description: 'Carbon fiber with magma trim.', primaryColor: '#18181b', accentColor: '#ef4444', grantsSkinId: 'w_crimson' },
  { id: 'st_w_gld', name: 'Sovereign Brass', category: 'weapon_skins', rarity: 'legendary', price: 599, currency: 'diamond', description: 'Brushed brass engraved coat.', primaryColor: '#272017', accentColor: '#eab308', grantsSkinId: 'w_gilded' },

  // Gloo Wall Skins
  { id: 'st_g_amb', name: 'Aegis Gold Barrier', category: 'gloo_skins', rarity: 'rare', price: 450, currency: 'gold', description: 'Hardened amber crystal shield.', primaryColor: '#f59e0b', accentColor: '#fef3c7', grantsSkinId: 'g_amber' },
  { id: 'st_g_eme', name: 'Verdant Pulse Wall', category: 'gloo_skins', rarity: 'epic', price: 750, currency: 'gold', description: 'Bio-polymer tactical barrier.', primaryColor: '#10b981', accentColor: '#d1fae5', grantsSkinId: 'g_emerald' },

  // Backpacks
  { id: 'st_b_ol', name: 'Ranger Rucksack', category: 'backpacks', rarity: 'uncommon', price: 300, currency: 'gold', description: 'Canvas military field pack.', primaryColor: '#47523f', accentColor: '#a38052', grantsSkinId: 'b_olive' },
  { id: 'st_b_am', name: 'Expedition MK-II', category: 'backpacks', rarity: 'rare', price: 450, currency: 'gold', description: 'Reinforced expedition pack.', primaryColor: '#2a2d32', accentColor: '#f59e0b', grantsSkinId: 'b_amber' },

  // Parachutes
  { id: 'st_p_sky', name: 'Azure Wing Canopy', category: 'parachutes', rarity: 'rare', price: 400, currency: 'gold', description: 'Oceanic twin-stripe ram-air chute.', primaryColor: '#0284c7', accentColor: '#f8fafc', grantsSkinId: 'p_sky' },
  { id: 'st_p_emb', name: 'Solar Flare Canopy', category: 'parachutes', rarity: 'epic', price: 700, currency: 'gold', description: 'High-visibility crimson glider.', primaryColor: '#dc2626', accentColor: '#facc15', grantsSkinId: 'p_ember' },

  // Emotes
  { id: 'st_em_vic', name: 'Victory Flex', category: 'emotes', rarity: 'rare', price: 400, currency: 'gold', description: 'BOOYAH celebration emote.', primaryColor: '#f59e0b', accentColor: '#1e293b', grantsEmoteId: 'victory' },
  { id: 'st_em_ins', name: 'Weapon Check', category: 'emotes', rarity: 'epic', price: 600, currency: 'gold', description: 'Inspect equipped firearm in lobby.', primaryColor: '#38bdf8', accentColor: '#0f172a', grantsEmoteId: 'inspect' },

  // Loot Boxes
  { id: 'st_lb_tkt', name: 'Gold Royale Ticket', category: 'loot_boxes', rarity: 'rare', price: 250, currency: 'gold', description: 'One free spin in Gold Royale.', primaryColor: '#f59e0b', accentColor: '#fef08a', grantsTicket: 'gold_royale' },
  { id: 'st_lb_wtkt', name: 'Weapon Royale Voucher', category: 'loot_boxes', rarity: 'epic', price: 150, currency: 'diamond', description: 'Premium weapon spin voucher.', primaryColor: '#38bdf8', accentColor: '#e0f2fe', grantsTicket: 'weapon_royale' },

  // Daily Specials
  { id: 'st_ds_1', name: 'Daily Gold Crate', category: 'daily_specials', rarity: 'uncommon', price: 200, currency: 'gold', description: 'Contains 180–550 bonus Gold & tokens.', primaryColor: '#d97706', accentColor: '#fef3c7', isCrate: true, crateGoldMin: 180, crateGoldMax: 550, badge: 'DAILY' },
  { id: 'st_ds_2', name: 'Scout Supply Offer', category: 'daily_specials', rarity: 'rare', price: 320, currency: 'gold', description: 'Grants Alpine Recon Coat discount.', primaryColor: '#38bdf8', accentColor: '#0f172a', grantsSkinId: 'o_frost', badge: '-50%' },

  // Crates
  { id: 'st_cr_1', name: 'Field Supply Crate', category: 'crates', rarity: 'rare', price: 300, currency: 'gold', description: 'Open for random Gold (250–750) + Event Tokens.', primaryColor: '#475569', accentColor: '#f59e0b', isCrate: true, crateGoldMin: 250, crateGoldMax: 750 },
  { id: 'st_cr_2', name: 'Elite Armory Crate', category: 'crates', rarity: 'epic', price: 500, currency: 'gold', description: 'Open for random Gold (400–1100) + Weapon Tokens.', primaryColor: '#1e293b', accentColor: '#38bdf8', isCrate: true, crateGoldMin: 400, crateGoldMax: 1100 },
];

export const GOLD_ROYALE_SPIN_COST = 300;
export const GOLD_ROYALE_PITY_MAX = 10;

export const GOLD_ROYALE_POOL: RoyaleRewardDef[] = [
  { id: 'gr_obs', name: 'Apex Obsidian Outfit', rarity: 'legendary', weight: 6, color: '#161a20', accent: '#f59e0b', kind: 'skin', skinId: 'o_obsidian' },
  { id: 'gr_cri', name: 'Volcanic Carbon Skin', rarity: 'legendary', weight: 8, color: '#18181b', accent: '#ef4444', kind: 'skin', skinId: 'w_crimson' },
  { id: 'gr_eme_w', name: 'Viper Spec Wall', rarity: 'epic', weight: 12, color: '#10b981', accent: '#d1fae5', kind: 'skin', skinId: 'g_emerald' },
  { id: 'gr_arc', name: 'Glacier Fang Skin', rarity: 'epic', weight: 14, color: '#d4dce4', accent: '#0284c7', kind: 'skin', skinId: 'w_arctic' },
  { id: 'gr_sky', name: 'Azure Wing Canopy', rarity: 'rare', weight: 16, color: '#0284c7', accent: '#f8fafc', kind: 'skin', skinId: 'p_sky' },
  { id: 'gr_tkt', name: 'Gold Royale Ticket', rarity: 'rare', weight: 18, color: '#f59e0b', accent: '#fef08a', kind: 'ticket', amount: 1 },
  { id: 'gr_tok', name: '25 Event Tokens', rarity: 'uncommon', weight: 22, color: '#a855f7', accent: '#f3e8ff', kind: 'tokens', amount: 25, tokenType: 'event' },
  { id: 'gr_g250', name: '250 Gold Coins', rarity: 'common', weight: 28, color: '#eab308', accent: '#fef9c3', kind: 'gold', amount: 250 },
];

export const DIAMOND_ROYALE_PREVIEW_POOL: RoyaleRewardDef[] = [
  { id: 'dr_vang', name: 'Crimson Vanguard Bundle', rarity: 'legendary', weight: 5, color: '#2a181c', accent: '#ef4444', kind: 'skin', skinId: 'bd_vanguard' },
  { id: 'dr_gld', name: 'Sovereign Brass Finish', rarity: 'legendary', weight: 8, color: '#272017', accent: '#eab308', kind: 'skin', skinId: 'w_gilded' },
  { id: 'dr_ghost', name: 'Arctic Ghost Bundle', rarity: 'epic', weight: 14, color: '#dce3ea', accent: '#1e293b', kind: 'skin', skinId: 'bd_ghost' },
  { id: 'dr_emb', name: 'Solar Flare Canopy', rarity: 'epic', weight: 18, color: '#dc2626', accent: '#facc15', kind: 'skin', skinId: 'p_ember' },
  { id: 'dr_wt', name: '50 Weapon Tokens', rarity: 'rare', weight: 25, color: '#38bdf8', accent: '#e0f2fe', kind: 'tokens', amount: 50, tokenType: 'weapon' },
];

export const FADED_WHEEL_COSTS = [150, 200, 280, 360, 450, 580, 720, 900];

export const FADED_WHEEL_POOL: RoyaleRewardDef[] = [
  { id: 'fw_1', name: 'Arctic Ghost Bundle', rarity: 'legendary', weight: 4, color: '#dce3ea', accent: '#1e293b', kind: 'skin', skinId: 'bd_ghost' },
  { id: 'fw_2', name: 'Volcanic Carbon Finish', rarity: 'legendary', weight: 6, color: '#18181b', accent: '#ef4444', kind: 'skin', skinId: 'w_crimson' },
  { id: 'fw_3', name: 'Solar Flare Parachute', rarity: 'epic', weight: 12, color: '#dc2626', accent: '#facc15', kind: 'skin', skinId: 'p_ember' },
  { id: 'fw_4', name: 'Verdant Pulse Gloo Wall', rarity: 'epic', weight: 14, color: '#10b981', accent: '#d1fae5', kind: 'skin', skinId: 'g_emerald' },
  { id: 'fw_5', name: 'Expedition MK-II Pack', rarity: 'rare', weight: 16, color: '#2a2d32', accent: '#f59e0b', kind: 'skin', skinId: 'b_amber' },
  { id: 'fw_6', name: 'Weapon Check Emote', rarity: 'epic', weight: 14, color: '#38bdf8', accent: '#0f172a', kind: 'emote', emoteId: 'inspect' },
  { id: 'fw_7', name: 'FAST Combat Helm', rarity: 'rare', weight: 18, color: '#3f4a3c', accent: '#94a3b8', kind: 'skin', skinId: 'h_ops' },
  { id: 'fw_8', name: '500 Gold Coins', rarity: 'rare', weight: 20, color: '#eab308', accent: '#fef9c3', kind: 'gold', amount: 500 },
  { id: 'fw_9', name: '35 Event Tokens', rarity: 'uncommon', weight: 24, color: '#f59e0b', accent: '#fef3c7', kind: 'tokens', amount: 35, tokenType: 'event' },
  { id: 'fw_10', name: '2x Gold Royale Tickets', rarity: 'uncommon', weight: 26, color: '#2dd4bf', accent: '#ccfbf1', kind: 'ticket', amount: 2 },
];

export const DAILY_MISSIONS: DailyMissionDef[] = [
  { id: 'dm_play1', title: 'Play 1 Match', period: 'daily', metric: 'matches', target: 1, goldReward: 150, xpReward: 90, eventTokens: 10 },
  { id: 'dm_kill3', title: 'Get 3 Kills', period: 'daily', metric: 'kills', target: 3, goldReward: 200, xpReward: 120, eventTokens: 15 },
  { id: 'dm_surv180', title: 'Survive 180 Seconds', period: 'daily', metric: 'survival', target: 180, goldReward: 180, xpReward: 100, eventTokens: 10 },
  { id: 'dm_loot5', title: 'Collect 5 Loot Items', period: 'daily', metric: 'loot', target: 5, goldReward: 150, xpReward: 80, eventTokens: 10 },
  { id: 'dm_win1', title: 'Win 1 Match (BOOYAH!)', period: 'daily', metric: 'wins', target: 1, goldReward: 320, xpReward: 180, eventTokens: 20, ticketReward: 1 },
];

export const WEEKLY_MISSIONS: DailyMissionDef[] = [
  { id: 'wm_play5', title: 'Complete 5 Matches', period: 'weekly', metric: 'matches', target: 5, goldReward: 500, xpReward: 280, eventTokens: 35 },
  { id: 'wm_kill15', title: 'Eliminate 15 Opponents', period: 'weekly', metric: 'kills', target: 15, goldReward: 650, xpReward: 360, eventTokens: 45, ticketReward: 1 },
  { id: 'wm_brwin2', title: 'Win 2 Battle Royale Matches', period: 'weekly', metric: 'br_wins', target: 2, goldReward: 800, xpReward: 420, eventTokens: 60 },
  { id: 'wm_cs2', title: 'Play 2 Clash Squad Matches', period: 'weekly', metric: 'cs_matches', target: 2, goldReward: 450, xpReward: 250, eventTokens: 30 },
  { id: 'wm_rank', title: 'Reach Silver I (450+ RP)', period: 'weekly', metric: 'rank_rp', target: 450, goldReward: 750, xpReward: 400, eventTokens: 50, ticketReward: 2 },
];

export const WEEKLY_LOGIN_REWARDS = [
  { day: 1, label: 'Day 1', gold: 200, xp: 60, tokens: 10, ticket: 0 },
  { day: 2, label: 'Day 2', gold: 250, xp: 80, tokens: 15, ticket: 0 },
  { day: 3, label: 'Day 3', gold: 300, xp: 100, tokens: 15, ticket: 1 },
  { day: 4, label: 'Day 4', gold: 350, xp: 120, tokens: 20, ticket: 0 },
  { day: 5, label: 'Day 5', gold: 450, xp: 150, tokens: 25, ticket: 1 },
  { day: 6, label: 'Day 6', gold: 550, xp: 180, tokens: 30, ticket: 0 },
  { day: 7, label: 'Day 7', gold: 1000, xp: 300, tokens: 50, ticket: 2 },
];

export const FREE_REWARD_TRACK = [
  { step: 1, reqMatches: 1, label: '250 Gold', gold: 250, tokens: 10, ticket: 0 },
  { step: 2, reqMatches: 3, label: '1x Royale Ticket', gold: 150, tokens: 15, ticket: 1 },
  { step: 3, reqMatches: 6, label: '500 Gold', gold: 500, tokens: 25, ticket: 0 },
  { step: 4, reqMatches: 10, label: '2x Tickets + 700G', gold: 700, tokens: 40, ticket: 2 },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_k10', title: 'First Bloodline', desc: 'Score 10 total eliminations.', metric: 'kills', target: 10, goldReward: 300, xpReward: 150, tokensReward: 20 },
  { id: 'ach_k50', title: 'Island Veteran', desc: 'Score 50 total eliminations.', metric: 'kills', target: 50, goldReward: 900, xpReward: 420, tokensReward: 50 },
  { id: 'ach_w1', title: 'First BOOYAH', desc: 'Win your first match.', metric: 'wins', target: 1, goldReward: 400, xpReward: 200, tokensReward: 25 },
  { id: 'ach_hs5', title: 'Sharpshooter', desc: 'Land 5 total headshots.', metric: 'headshots', target: 5, goldReward: 350, xpReward: 180, tokensReward: 20 },
  { id: 'ach_gw10', title: 'Wall Architect', desc: 'Deploy 10 Gloo Walls.', metric: 'gloo', target: 10, goldReward: 300, xpReward: 140, tokensReward: 20 },
  { id: 'ach_lv10', title: 'Rising Operator', desc: 'Reach Level 10.', metric: 'level', target: 10, goldReward: 600, xpReward: 300, tokensReward: 35 },
  { id: 'ach_sk15', title: 'Collector', desc: 'Unlock 15 cosmetic items.', metric: 'skins', target: 15, goldReward: 500, xpReward: 220, tokensReward: 30 },
];

export const EXCHANGE_OFFERS: ExchangeOfferDef[] = [
  { id: 'ex_e_obs', name: 'Apex Obsidian Outfit', tokenType: 'event', cost: 120, rarity: 'legendary', kind: 'skin', skinId: 'o_obsidian', color: '#161a20' },
  { id: 'ex_e_tkt', name: 'Gold Royale Ticket', tokenType: 'event', cost: 30, rarity: 'rare', kind: 'ticket', amount: 1, color: '#f59e0b' },
  { id: 'ex_e_gold', name: '400 Gold Pouch', tokenType: 'event', cost: 25, rarity: 'uncommon', kind: 'gold', amount: 400, color: '#eab308' },
  { id: 'ex_w_cri', name: 'Volcanic Carbon Skin', tokenType: 'weapon', cost: 90, rarity: 'legendary', kind: 'skin', skinId: 'w_crimson', color: '#ef4444' },
  { id: 'ex_r_gl', name: 'Aegis Gold Gloo Wall', tokenType: 'rank', cost: 60, rarity: 'rare', kind: 'skin', skinId: 'g_amber', color: '#f59e0b' },
  { id: 'ex_g_bn', name: 'Frostpeak Elite Banner', tokenType: 'guild', cost: 50, rarity: 'epic', kind: 'skin', skinId: 'bn_alpine', color: '#38bdf8' },
  { id: 'ex_d_tkt', name: '2x Royale Tickets', tokenType: 'duplicate', cost: 40, rarity: 'rare', kind: 'ticket', amount: 2, color: '#fb7185' },
];

/** Local offline test codes only — clearly labeled offline mode */
export const LOCAL_REDEEM_CODES: RedeemCodeDef[] = [
  {
    code: 'STRIKE-OFFLINE-2026',
    label: 'Welcome Offline Pack',
    expiresAt: '2027-12-31',
    gold: 600,
    xp: 200,
    tokens: { event: 40, weapon: 20 },
    goldTickets: 2,
  },
  {
    code: 'ISLAND-GOLD-PACK',
    label: 'Tactical Gold Bonus',
    expiresAt: '2027-12-31',
    gold: 1000,
    xp: 150,
    tokens: { rank: 30, guild: 25 },
  },
  {
    code: 'EXPIRED-TEST-01',
    label: 'Expired Test Code',
    expiresAt: '2025-01-01',
    gold: 500,
    xp: 100,
  },
];
