import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Crosshair,
  Flame,
  Lock,
  Play,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  ACTIVE_SKILLS,
  ADVANCED_EMOTES,
  ADVANCED_PETS,
  AI_GUILDS,
  DEFAULT_CUSTOM_ROOM,
  DEFAULT_GUILD_STATE,
  DEFAULT_HONOR_STATE,
  EVO_LEVEL_UNLOCKS,
  EVO_WEAPONS,
  GUILD_LOGOS,
  GUILD_MISSIONS,
  HONOR_CONFIG,
  HONOR_RECOVERY_MISSIONS,
  MATCH_LOADOUT_ITEMS,
  PASSIVE_SKILLS,
  PET_CUSTOM_COLORS,
  generateGuildMembers,
  getPetCooldown,
} from '../game/advancedCatalog';
import { MAPS } from '../game/catalog';
import {
  ActiveSkillId,
  AdvancedPetId,
  BotDifficulty,
  CraftlandMap,
  CustomRoomConfig,
  EmoteId,
  EquippedSkills,
  GameMode,
  GuildState,
  HonorState,
  MatchFormat,
  MatchLoadoutItemId,
  PassiveSkillId,
  PetProgress,
  PlayerSave,
  ScreenId,
  TrainingZone,
  WeaponRestriction,
} from '../game/types';

interface AdvancedOverlaysProps {
  screen: ScreenId;
  save: PlayerSave;
  onClose: () => void;
  onUpdateSave: (updater: (prev: PlayerSave) => PlayerSave) => void;
  onLaunchCustomRoom: (config: CustomRoomConfig) => void;
  onLaunchTrainingZone: (zone: TrainingZone) => void;
}

const Shell: React.FC<{
  title: string;
  subtitle: string;
  gold: number;
  onClose: () => void;
  badge?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, gold, onClose, badge, children }) => (
  <div className="fixed inset-0 z-50 flex flex-col bg-[#070b12]/96 text-white select-none">
    <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-black/60 px-4 py-2.5">
      <div className="flex items-center gap-3">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider hover:bg-white/15"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Lobby
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-black uppercase tracking-widest text-amber-400">
              {title}
            </h1>
            {badge}
          </div>
          <p className="text-[10px] text-white/60">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-300">
        <span>GOLD</span>
        <span>{gold.toLocaleString()}</span>
      </div>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
  </div>
);

export const AdvancedOverlays: React.FC<AdvancedOverlaysProps> = ({
  screen,
  save,
  onClose,
  onUpdateSave,
  onLaunchCustomRoom,
  onLaunchTrainingZone,
}) => {
  const [guildNameInput, setGuildNameInput] = useState(save.guild?.name || 'Island Phantoms');
  const [guildLogoInput, setGuildLogoInput] = useState(save.guild?.logo || GUILD_LOGOS[0]);
  const [warResult, setWarResult] = useState<string | null>(null);
  const [emoteCat, setEmoteCat] = useState<string>('all');
  const [roomDraft, setRoomDraft] = useState<CustomRoomConfig>(() => ({
    ...DEFAULT_CUSTOM_ROOM,
    ...(save.customRoom ?? {}),
  }));
  const [feedback, setFeedback] = useState<string | null>(null);

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2200);
  };

  const equippedSkills: EquippedSkills = save.equippedSkills ?? {
    active: 'speed_surge',
    passives: ['swift_runner', 'armor_breaker', 'enemy_tracker'],
  };

  const guild: GuildState = save.guild ?? DEFAULT_GUILD_STATE;
  const honor: HonorState = save.honor ?? DEFAULT_HONOR_STATE;
  const matchLoadout: MatchLoadoutItemId[] = save.matchLoadout ?? ['bonfire', 'bounty_token'];
  const evoLevels: Record<string, number> = save.evoLevels ?? {};
  const craftlandMaps: CraftlandMap[] = save.craftlandMaps ?? [];
  const emoteWheel: EmoteId[] = save.equippedEmotes ?? ['wave', 'salute', 'victory', 'shuffle_dance'];

  const guildLeaderboard = useMemo(() => {
    const rows = AI_GUILDS.map((g) => ({
      id: g.id,
      name: g.name,
      logo: g.logo,
      level: g.level,
      activity: g.activity,
      isPlayer: false,
    }));
    if (guild.joined) {
      rows.push({
        id: 'player_guild',
        name: guild.name,
        logo: guild.logo,
        level: guild.level,
        activity: guild.activity,
        isPlayer: true,
      });
    }
    return rows.sort((a, b) => b.activity - a.activity);
  }, [guild]);

  // -----------------------------------------------------------------------
  // 1. CHARACTER SKILLS (1 Active + 3 Passives)
  // -----------------------------------------------------------------------
  if (screen === 'skills') {
    const selectActive = (id: ActiveSkillId) => {
      onUpdateSave((prev) => ({
        ...prev,
        equippedSkills: {
          active: id,
          passives: prev.equippedSkills?.passives ?? equippedSkills.passives,
        },
      }));
      flash('Active skill equipped');
    };

    const togglePassive = (id: PassiveSkillId) => {
      onUpdateSave((prev) => {
        const cur = prev.equippedSkills ?? equippedSkills;
        const has = cur.passives.includes(id);
        let next = [...cur.passives];
        if (has) {
          next = next.filter((p) => p !== id);
        } else {
          if (next.length >= 3) next.shift();
          next.push(id);
        }
        return {
          ...prev,
          equippedSkills: { active: cur.active, passives: next },
        };
      });
    };

    return (
      <Shell
        title="Characters & Skills"
        subtitle="Equip 1 Active Skill and up to 3 Passive Skills for every match"
        gold={save.coins}
        onClose={onClose}
        badge={
          feedback && (
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {feedback}
            </span>
          )
        }
      >
        <div className="mx-auto max-w-5xl space-y-5">
          <section>
            <h2 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
              <Zap className="h-4 w-4" /> Active Skills (Pick 1)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ACTIVE_SKILLS.map((sk) => {
                const equipped = equippedSkills.active === sk.id;
                return (
                  <button
                    key={sk.id}
                    onClick={() => selectActive(sk.id)}
                    className={`rounded-lg border p-3 text-left transition ${
                      equipped
                        ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                        : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black" style={{ color: sk.color }}>
                          {sk.name}
                        </div>
                        <div className="text-[10px] font-semibold uppercase text-white/50">
                          {sk.characterName}
                        </div>
                      </div>
                      {equipped && (
                        <span className="flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-black">
                          <Check className="h-3 w-3" /> ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-white/80">{sk.desc}</p>
                    <div className="mt-2.5 flex gap-3 text-[10px] font-bold text-white/60">
                      <span>Duration: {sk.duration}s</span>
                      <span>Cooldown: {sk.cooldown}s</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-sky-300">
              <Shield className="h-4 w-4" /> Passive Skills ({equippedSkills.passives.length}/3 Equipped)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PASSIVE_SKILLS.map((ps) => {
                const equipped = equippedSkills.passives.includes(ps.id);
                return (
                  <button
                    key={ps.id}
                    onClick={() => togglePassive(ps.id)}
                    className={`rounded-lg border p-3 text-left transition ${
                      equipped
                        ? 'border-sky-400 bg-sky-500/15'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black" style={{ color: ps.color }}>
                        {ps.name}
                      </span>
                      {equipped && <Check className="h-3.5 w-3.5 text-sky-300" />}
                    </div>
                    <p className="mt-1.5 text-[11px] text-white/75">{ps.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 2. PETS SYSTEM (Upgraded with 5 original pets, levels 1-5 & colors)
  // -----------------------------------------------------------------------
  if (screen === 'pets') {
    const activePet: AdvancedPetId = save.activeAdvPet ?? 'waggor_bot';
    const petProgress: Record<AdvancedPetId, PetProgress> = (save.petProgress ??
      {}) as Record<AdvancedPetId, PetProgress>;

    const getProgress = (id: AdvancedPetId): PetProgress => {
      const def = ADVANCED_PETS.find((p) => p.id === id)!;
      return (
        petProgress[id] ?? {
          level: 1,
          primaryColor: def.defaultColor,
          accentColor: def.defaultAccent,
        }
      );
    };

    const selectPet = (id: AdvancedPetId) => {
      onUpdateSave((prev) => ({ ...prev, activeAdvPet: id }));
      flash('Active pet selected');
    };

    const upgradePet = (id: AdvancedPetId) => {
      const def = ADVANCED_PETS.find((p) => p.id === id)!;
      const prog = getProgress(id);
      if (prog.level >= 5) return;
      const cost = def.upgradeCosts[prog.level - 1] ?? 1000;
      if (save.coins < cost) {
        flash(`Need ${cost} Gold to upgrade`);
        return;
      }
      onUpdateSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        petProgress: {
          ...(prev.petProgress as Record<AdvancedPetId, PetProgress>),
          [id]: { ...prog, level: prog.level + 1 },
        },
      }));
      flash(`${def.name} upgraded to Lv.${prog.level + 1}!`);
    };

    const recolorPet = (id: AdvancedPetId, color: string, accent: string) => {
      const prog = getProgress(id);
      onUpdateSave((prev) => ({
        ...prev,
        petProgress: {
          ...(prev.petProgress as Record<AdvancedPetId, PetProgress>),
          [id]: { ...prog, primaryColor: color, accentColor: accent },
        },
      }));
    };

    return (
      <Shell
        title="Pet Sanctuary"
        subtitle="Collect companions, upgrade levels (1–5), and customize colors"
        gold={save.coins}
        onClose={onClose}
        badge={
          feedback && (
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {feedback}
            </span>
          )
        }
      >
        <div className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ADVANCED_PETS.map((pet) => {
            const prog = getProgress(pet.id);
            const selected = activePet === pet.id;
            const cd = getPetCooldown(pet.id, prog.level);
            const nextCost = prog.level < 5 ? pet.upgradeCosts[prog.level - 1] : null;
            return (
              <div
                key={pet.id}
                className={`flex flex-col rounded-xl border p-3.5 transition ${
                  selected
                    ? 'border-amber-400 bg-amber-500/12 shadow-lg'
                    : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-lg border-2 text-lg font-black shadow"
                      style={{
                        backgroundColor: prog.primaryColor ?? pet.defaultColor,
                        borderColor: prog.accentColor ?? pet.defaultAccent,
                      }}
                    >
                      {pet.name[0]}
                    </div>
                    <div>
                      <div className="text-sm font-black">{pet.name}</div>
                      <div className="text-[10px] font-bold uppercase text-amber-300">
                        Lv.{prog.level} / 5 • {pet.perkName}
                      </div>
                    </div>
                  </div>
                  {selected && (
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-black">
                      EQUIPPED
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-xs text-white/75">{pet.perkDesc}</p>
                {cd > 0 && (
                  <div className="mt-1.5 text-[10px] font-bold text-sky-300">
                    Current Cooldown: {cd}s
                  </div>
                )}

                <div className="mt-2.5">
                  <div className="mb-1 text-[9px] font-bold uppercase text-white/50">
                    Appearance Color
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PET_CUSTOM_COLORS.map((c) => (
                      <button
                        key={c.name}
                        title={c.name}
                        onClick={() => recolorPet(pet.id, c.color, c.accent)}
                        className={`h-5 w-5 rounded-full border-2 transition hover:scale-110 ${
                          (prog.primaryColor ?? pet.defaultColor) === c.color
                            ? 'border-white'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c.color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex gap-2 pt-2">
                  <button
                    onClick={() => selectPet(pet.id)}
                    className={`flex-1 rounded py-1.5 text-xs font-black uppercase ${
                      selected
                        ? 'bg-white/10 text-white/70'
                        : 'bg-sky-500/80 text-white hover:bg-sky-400'
                    }`}
                  >
                    {selected ? 'Active' : 'Equip'}
                  </button>
                  <button
                    onClick={() => upgradePet(pet.id)}
                    disabled={nextCost === null}
                    className="flex-1 rounded bg-amber-500 py-1.5 text-xs font-black uppercase text-black hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/40"
                  >
                    {nextCost === null ? 'MAX LV' : `Upgrade (${nextCost})`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 3. GUILD SYSTEM (Offline, 50 simulated members, Missions, Guild War)
  // -----------------------------------------------------------------------
  if (screen === 'guild') {
    const createGuild = () => {
      const name = guildNameInput.trim() || 'Island Phantoms';
      const members = generateGuildMembers(save.playerName);
      onUpdateSave((prev) => ({
        ...prev,
        guild: {
          joined: true,
          name,
          logo: guildLogoInput,
          level: 1,
          activity: 420,
          warScore: 0,
          warWins: 0,
          members,
          claimedMissions: [],
          joinedAt: Date.now(),
        },
      }));
      flash(`Created guild "${name}"!`);
    };

    const claimGuildMission = (missionId: string) => {
      const m = GUILD_MISSIONS.find((x) => x.id === missionId);
      if (!m || guild.claimedMissions.includes(missionId)) return;
      onUpdateSave((prev) => {
        const g = prev.guild ?? DEFAULT_GUILD_STATE;
        const nextActivity = g.activity + m.activity;
        return {
          ...prev,
          coins: prev.coins + m.gold,
          guild: {
            ...g,
            activity: nextActivity,
            level: Math.max(1, 1 + Math.floor(nextActivity / 1200)),
            claimedMissions: [...g.claimedMissions, missionId],
          },
        };
      });
      flash(`Claimed +${m.gold} Gold & +${m.activity} Activity`);
    };

    const simulateGuildWar = () => {
      const foe = AI_GUILDS[Math.floor(Math.random() * AI_GUILDS.length)];
      const playerPower = 2600 + guild.level * 480 + Math.floor(Math.random() * 1400);
      const foePower = foe.power + Math.floor(Math.random() * 600);
      const won = playerPower >= foePower;
      const gainScore = won ? 350 : 120;
      const gainGold = won ? 400 : 120;
      setWarResult(
        won
          ? `VICTORY vs ${foe.name}! (${playerPower} vs ${foePower}) +${gainGold} Gold, +${gainScore} War Score`
          : `DEFEAT vs ${foe.name} (${playerPower} vs ${foePower}) +${gainGold} Gold, +${gainScore} War Score`,
      );
      onUpdateSave((prev) => {
        const g = prev.guild ?? DEFAULT_GUILD_STATE;
        const nextActivity = g.activity + gainScore;
        return {
          ...prev,
          coins: prev.coins + gainGold,
          guild: {
            ...g,
            activity: nextActivity,
            warScore: g.warScore + gainScore,
            warWins: g.warWins + (won ? 1 : 0),
            level: Math.max(1, 1 + Math.floor(nextActivity / 1200)),
          },
        };
      });
    };

    return (
      <Shell
        title="Guild Command"
        subtitle="Offline guild with 50 simulated members, missions, leaderboard & Guild War"
        gold={save.coins}
        onClose={onClose}
        badge={
          feedback && (
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {feedback}
            </span>
          )
        }
      >
        {!guild.joined ? (
          <div className="mx-auto max-w-lg rounded-xl border border-white/15 bg-white/5 p-6">
            <h2 className="text-lg font-black uppercase text-amber-400">
              Create or Join a Guild
            </h2>
            <p className="mt-1 text-xs text-white/65">
              Command a roster of 50 AI squadmates, claim weekly activity rewards, and battle rival guilds offline.
            </p>
            <div className="mt-4">
              <label className="text-[10px] font-bold uppercase text-white/60">
                Guild Name
              </label>
              <input
                value={guildNameInput}
                onChange={(e) => setGuildNameInput(e.target.value)}
                maxLength={24}
                className="mt-1 w-full rounded border border-white/15 bg-black/50 px-3 py-2 text-sm font-bold focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="mt-3">
              <label className="text-[10px] font-bold uppercase text-white/60">
                Guild Crest
              </label>
              <div className="mt-1 flex flex-wrap gap-2">
                {GUILD_LOGOS.map((logo) => (
                  <button
                    key={logo}
                    onClick={() => setGuildLogoInput(logo)}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border text-lg ${
                      guildLogoInput === logo
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-white/15 bg-black/40'
                    }`}
                  >
                    {logo}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={createGuild}
              className="mt-5 w-full rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-black uppercase text-black hover:brightness-110"
            >
              Found Guild (Free)
            </button>
          </div>
        ) : (
          <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-3">
            {/* Overview & War */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/20 text-2xl">
                  {guild.logo}
                </div>
                <div>
                  <div className="text-base font-black">{guild.name}</div>
                  <div className="text-xs text-amber-300">
                    Lv.{guild.level} • {guild.members.length}/50 Members
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-black/40 p-2">
                  <div className="text-[10px] text-white/50">ACTIVITY</div>
                  <div className="text-sm font-black text-sky-300">{guild.activity}</div>
                </div>
                <div className="rounded bg-black/40 p-2">
                  <div className="text-[10px] text-white/50">WAR SCORE</div>
                  <div className="text-sm font-black text-amber-300">{guild.warScore}</div>
                </div>
                <div className="rounded bg-black/40 p-2">
                  <div className="text-[10px] text-white/50">WAR WINS</div>
                  <div className="text-sm font-black text-emerald-300">{guild.warWins}</div>
                </div>
              </div>
              <button
                onClick={simulateGuildWar}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 py-2 text-xs font-black uppercase text-white hover:brightness-110"
              >
                <Swords className="h-4 w-4" /> Simulate Guild War
              </button>
              {warResult && (
                <div className="rounded border border-amber-400/30 bg-amber-500/10 p-2 text-[11px] font-bold text-amber-200">
                  {warResult}
                </div>
              )}

              {/* Guild Missions */}
              <div className="border-t border-white/10 pt-2">
                <div className="mb-1.5 text-[11px] font-black uppercase text-white/70">
                  Guild Missions
                </div>
                <div className="space-y-1.5">
                  {GUILD_MISSIONS.map((m) => {
                    const claimed = guild.claimedMissions.includes(m.id);
                    const done =
                      m.id === 'gm_war'
                        ? guild.warWins >= 1
                        : m.id === 'gm_matches'
                          ? save.matchesPlayed >= m.target
                          : m.id === 'gm_kills'
                            ? save.totalKills >= m.target
                            : save.wins >= m.target;
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded border border-white/10 bg-black/40 p-2 text-[11px]"
                      >
                        <div>
                          <div className="font-bold">{m.title}</div>
                          <div className="text-[10px] text-amber-300">
                            +{m.gold} Gold • +{m.activity} Act
                          </div>
                        </div>
                        <button
                          onClick={() => claimGuildMission(m.id)}
                          disabled={claimed || !done}
                          className={`rounded px-2.5 py-1 text-[10px] font-black uppercase ${
                            claimed
                              ? 'bg-white/10 text-white/40'
                              : done
                                ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                                : 'bg-white/10 text-white/40'
                          }`}
                        >
                          {claimed ? 'Claimed' : done ? 'Claim' : 'In Prog'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 50-Member Roster */}
            <div className="flex max-h-[470px] flex-col rounded-xl border border-white/10 bg-white/5 p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs font-black uppercase">
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-sky-400" /> Roster ({guild.members.length}/50)
                </span>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto pr-1 text-[11px]">
                {guild.members.map((mb) => (
                  <div
                    key={mb.id}
                    className="flex items-center justify-between rounded bg-black/35 px-2.5 py-1.5"
                  >
                    <div>
                      <span className="font-bold">{mb.name}</span>
                      <span className="ml-1.5 rounded bg-white/10 px-1 py-0.5 text-[9px] text-amber-300">
                        {mb.role}
                      </span>
                      <div className="text-[9px] text-white/50">
                        Lv.{mb.level} • {mb.rankLabel}
                      </div>
                    </div>
                    <div className="text-right text-[10px]">
                      <div className="font-bold text-sky-300">{mb.activity} act</div>
                      <div className="text-white/50">{mb.wins} W</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Leaderboard */}
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase">
                <Trophy className="h-4 w-4 text-amber-400" /> Guild Leaderboard
              </div>
              <div className="space-y-1.5">
                {guildLeaderboard.map((row, idx) => (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between rounded border px-2.5 py-2 text-xs ${
                      row.isPlayer
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-black/35'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 font-black text-white/60">#{idx + 1}</span>
                      <span className="text-base">{row.logo}</span>
                      <div>
                        <div className="font-bold">{row.name}</div>
                        <div className="text-[10px] text-white/50">Lv.{row.level}</div>
                      </div>
                    </div>
                    <span className="font-black text-amber-300">
                      {row.activity.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 4. CUSTOM ROOM SYSTEM (Upgraded)
  // -----------------------------------------------------------------------
  if (screen === 'custom') {
    const formats: MatchFormat[] = ['solo', 'duo', 'squad', '1v1', '2v2', '4v4'];
    const restrictions: Array<{ id: WeaponRestriction; label: string }> = [
      { id: 'all', label: 'All Weapons' },
      { id: 'shotguns_only', label: 'Shotguns Only' },
      { id: 'snipers_only', label: 'Snipers Only' },
      { id: 'pistols_only', label: 'Pistols Only' },
      { id: 'ar_smg', label: 'AR & SMG' },
    ];
    const diffs: BotDifficulty[] = ['easy', 'normal', 'hard', 'expert'];

    return (
      <Shell
        title="Custom Room"
        subtitle="Create a private offline match with custom rules, HP, ammo & Craftland maps"
        gold={save.coins}
        onClose={onClose}
      >
        <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-white/60">Room Name</label>
              <input
                value={roomDraft.name}
                onChange={(e) => setRoomDraft({ ...roomDraft, name: e.target.value })}
                className="mt-1 w-full rounded border border-white/15 bg-black/50 px-3 py-1.5 text-sm font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-white/60">Format</label>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {formats.map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      const mode: GameMode =
                        f === '1v1'
                          ? 'lone_wolf_1v1'
                          : f === '2v2'
                            ? 'lone_wolf_2v2'
                            : f === '4v4'
                              ? 'clash_squad'
                              : f === 'duo'
                                ? 'br_duo'
                                : f === 'squad'
                                  ? 'br_squad'
                                  : 'br_solo';
                      setRoomDraft({ ...roomDraft, format: f, mode });
                    }}
                    className={`rounded border py-1.5 text-xs font-black uppercase ${
                      roomDraft.format === f
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-black/35 text-white/70'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-white/60">Map</label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                {MAPS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      setRoomDraft({ ...roomDraft, mapId: m.id, craftlandMapId: null })
                    }
                    className={`rounded border px-2 py-1.5 text-xs font-bold ${
                      roomDraft.mapId === m.id && !roomDraft.craftlandMapId
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-black/35 text-white/70'
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>

            {craftlandMaps.length > 0 && (
              <div>
                <label className="text-[10px] font-bold uppercase text-white/60">
                  Or Craftland Map
                </label>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {craftlandMaps.map((cm) => (
                    <button
                      key={cm.id}
                      onClick={() =>
                        setRoomDraft({
                          ...roomDraft,
                          craftlandMapId: cm.id,
                          customHp: cm.maxHp,
                          unlimitedAmmo: cm.unlimitedAmmo,
                          oneTapMode: cm.oneTap,
                        })
                      }
                      className={`rounded border px-2.5 py-1 text-[11px] font-bold ${
                        roomDraft.craftlandMapId === cm.id
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-black/35 text-white/70'
                      }`}
                    >
                      {cm.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-white/60">Custom HP</label>
                <div className="mt-1 grid grid-cols-3 gap-1.5">
                  {[100, 200, 500].map((hp) => (
                    <button
                      key={hp}
                      onClick={() => setRoomDraft({ ...roomDraft, customHp: hp })}
                      className={`rounded border py-1.5 text-xs font-black ${
                        roomDraft.customHp === hp
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-white/10 bg-black/35 text-white/70'
                      }`}
                    >
                      {hp} HP
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-white/60">
                  Weapon Restriction
                </label>
                <select
                  value={roomDraft.weaponRestriction}
                  onChange={(e) =>
                    setRoomDraft({
                      ...roomDraft,
                      weaponRestriction: e.target.value as WeaponRestriction,
                    })
                  }
                  className="mt-1 w-full rounded border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-bold"
                >
                  {restrictions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-white/60">
                  AI Bot Difficulty
                </label>
                <div className="mt-1 grid grid-cols-4 gap-1">
                  {diffs.map((d) => (
                    <button
                      key={d}
                      onClick={() => setRoomDraft({ ...roomDraft, botDifficulty: d })}
                      className={`rounded border py-1 text-[10px] font-black uppercase ${
                        roomDraft.botDifficulty === d
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-white/10 bg-black/35 text-white/60'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['unlimitedAmmo', 'Unlimited Ammo'],
                  ['unlimitedGloo', 'Unlimited Gloo'],
                  ['noFallDamage', 'No Fall Damage'],
                  ['oneTapMode', 'One-Tap Mode'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between rounded border border-white/10 bg-black/35 px-2.5 py-1.5"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(roomDraft[key as keyof CustomRoomConfig])}
                      onChange={(e) =>
                        setRoomDraft({ ...roomDraft, [key]: e.target.checked })
                      }
                      className="accent-amber-400"
                    />
                  </label>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                onUpdateSave((prev) => ({ ...prev, customRoom: roomDraft }));
                onLaunchCustomRoom(roomDraft);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-black uppercase tracking-wider text-black shadow-lg hover:brightness-110"
            >
              <Play className="h-4 w-4 fill-current" /> Launch Private Match
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 5. TRAINING GROUND HUB (3 Zones)
  // -----------------------------------------------------------------------
  if (screen === 'training_hub') {
    const zones: Array<{
      id: TrainingZone;
      title: string;
      desc: string;
      icon: React.ReactNode;
      color: string;
    }> = [
      {
        id: 'target_range',
        title: 'Target Range',
        desc: 'Static & moving targets with live damage numbers, accuracy %, and scope testing.',
        icon: <Target className="h-6 w-6" />,
        color: '#f59e0b',
      },
      {
        id: 'combat_zone',
        title: 'Combat Zone',
        desc: 'Endless auto-respawning AI bots so you can practice flicks, sprays, and Gloo Walls.',
        icon: <Crosshair className="h-6 w-6" />,
        color: '#ef4444',
      },
      {
        id: 'social_zone',
        title: 'Social Zone',
        desc: 'Freestyle movement, vehicles, launch pads, stunts, and emote wheel showcase.',
        icon: <Sparkles className="h-6 w-6" />,
        color: '#38bdf8',
      },
    ];
    return (
      <Shell
        title="Training Ground"
        subtitle="Select a training zone — you can also switch zones live inside the match"
        gold={save.coins}
        onClose={onClose}
      >
        <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-3">
          {zones.map((z) => (
            <div
              key={z.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-4"
            >
              <div>
                <div
                  className="mb-3 inline-flex rounded-lg p-2.5 text-black"
                  style={{ backgroundColor: z.color }}
                >
                  {z.icon}
                </div>
                <h3 className="text-base font-black uppercase">{z.title}</h3>
                <p className="mt-1.5 text-xs text-white/70">{z.desc}</p>
              </div>
              <button
                onClick={() => onLaunchTrainingZone(z.id)}
                className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black uppercase text-black transition hover:brightness-110"
                style={{ backgroundColor: z.color }}
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Enter Zone
              </button>
            </div>
          ))}
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 6. EVO WEAPONS (4 original weapons, 7 levels each)
  // -----------------------------------------------------------------------
  if (screen === 'evo_weapons') {
    const upgradeEvo = (evoId: string, weaponId: string, curLv: number, cost: number) => {
      if (curLv >= 7) return;
      if (save.coins < cost) {
        flash(`Need ${cost} Gold to evolve`);
        return;
      }
      onUpdateSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        evoLevels: {
          ...(prev.evoLevels ?? {}),
          [weaponId]: curLv + 1,
          [evoId]: curLv + 1,
        },
      }));
      flash(`Evolved to Level ${curLv + 1}!`);
    };

    return (
      <Shell
        title="Evo Weapons"
        subtitle="Upgrade 4 signature Evo weapons from Lv.1 to Lv.7 for bonus damage, fire rate, VFX & emotes"
        gold={save.coins}
        onClose={onClose}
        badge={
          feedback && (
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {feedback}
            </span>
          )
        }
      >
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          {EVO_WEAPONS.map((ev) => {
            const lv = Math.max(1, evoLevels[ev.weaponId] ?? evoLevels[ev.id] ?? 1);
            const nextCost = lv < 7 ? ev.levelCosts[lv - 1] : null;
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-white/10 p-4"
                style={{
                  background: `linear-gradient(135deg, ${ev.baseColor}66, #090d16)`,
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-black" style={{ color: ev.accentColor }}>
                      {ev.name}
                    </h3>
                    <p className="text-[11px] text-white/65">
                      {ev.theme} • Kill FX: {ev.killEffect}
                    </p>
                  </div>
                  <span className="rounded bg-black/60 px-2 py-0.5 text-xs font-black text-amber-300">
                    LV.{lv} / 7
                  </span>
                </div>
                <div className="mt-3 flex gap-1">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <div
                      key={n}
                      className="h-2 flex-1 rounded-sm"
                      style={{
                        backgroundColor: n <= lv ? ev.accentColor : 'rgba(255,255,255,0.15)',
                      }}
                    />
                  ))}
                </div>
                <ul className="mt-3 space-y-1 text-[10px]">
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <li
                      key={n}
                      className={n <= lv ? 'font-bold text-white' : 'text-white/40'}
                    >
                      Lv.{n}: {EVO_LEVEL_UNLOCKS[n]}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => nextCost !== null && upgradeEvo(ev.id, ev.weaponId, lv, nextCost)}
                  disabled={nextCost === null}
                  className="mt-3 w-full rounded-lg bg-amber-500 py-2 text-xs font-black uppercase text-black hover:bg-amber-400 disabled:bg-white/10 disabled:text-white/40"
                >
                  {nextCost === null ? 'MAX LEVEL REACHED' : `Evolve to Lv.${lv + 1} (${nextCost} Gold)`}
                </button>
              </div>
            );
          })}
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 7. EMOTES SYSTEM (Buy, filter, equip to 6-slot quick wheel)
  // -----------------------------------------------------------------------
  if (screen === 'emotes') {
    const categories = ['all', 'dance', 'victory', 'funny', 'greeting', 'lobby', 'celebration'];
    const unlocked = new Set<EmoteId>(save.unlockedEmotes ?? ['wave', 'salute']);
    const list = ADVANCED_EMOTES.filter((e) => emoteCat === 'all' || e.category === emoteCat);

    const buyEmote = (id: EmoteId, cost: number) => {
      if (save.coins < cost) {
        flash(`Need ${cost} Gold`);
        return;
      }
      onUpdateSave((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        unlockedEmotes: Array.from(new Set([...prev.unlockedEmotes, id])),
      }));
      flash('Emote unlocked!');
    };

    const toggleWheel = (id: EmoteId) => {
      onUpdateSave((prev) => {
        const cur = prev.equippedEmotes ?? emoteWheel;
        let next = cur.includes(id) ? cur.filter((x: EmoteId) => x !== id) : [...cur, id];
        if (next.length > 6) next = next.slice(next.length - 6);
        return { ...prev, equippedEmotes: next };
      });
    };

    return (
      <Shell
        title="Emotes & Wheel"
        subtitle="Unlock emotes across 6 categories and equip up to 6 to your in-match quick wheel"
        gold={save.coins}
        onClose={onClose}
        badge={
          <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
            Wheel: {emoteWheel.length}/6
          </span>
        }
      >
        <div className="mx-auto max-w-5xl space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setEmoteCat(cat)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                  emoteCat === cat
                    ? 'bg-amber-400 text-black'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((em) => {
              const owned = unlocked.has(em.id) || em.cost === 0;
              const inWheel = emoteWheel.includes(em.id);
              return (
                <div
                  key={em.id}
                  className={`rounded-xl border p-3 ${
                    inWheel ? 'border-amber-400 bg-amber-500/12' : 'border-white/10 bg-white/5'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-black">{em.name}</div>
                      <div className="text-[10px] uppercase text-sky-300">{em.category}</div>
                    </div>
                    {inWheel && (
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-black">
                        WHEEL
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-white/70">{em.desc}</p>
                  <div className="mt-3">
                    {owned ? (
                      <button
                        onClick={() => toggleWheel(em.id)}
                        className="w-full rounded bg-sky-500/80 py-1.5 text-xs font-black uppercase hover:bg-sky-400"
                      >
                        {inWheel ? 'Remove from Wheel' : 'Equip to Wheel'}
                      </button>
                    ) : (
                      <button
                        onClick={() => buyEmote(em.id, em.cost)}
                        className="w-full rounded bg-amber-500 py-1.5 text-xs font-black uppercase text-black hover:bg-amber-400"
                      >
                        Unlock ({em.cost} Gold)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 8. MATCH LOADOUT SYSTEM (Pick 2 items)
  // -----------------------------------------------------------------------
  if (screen === 'loadout') {
    const toggleLoadout = (id: MatchLoadoutItemId) => {
      onUpdateSave((prev) => {
        const cur = prev.matchLoadout ?? ['bonfire', 'bounty_token'];
        let next = [...cur];
        if (next.includes(id)) {
          next = next.filter((x) => x !== id);
        } else {
          if (next.length >= 2) next.shift();
          next.push(id);
        }
        return { ...prev, matchLoadout: next };
      });
    };

    return (
      <Shell
        title="Match Loadout"
        subtitle="Select 2 tactical items to automatically carry into every match"
        gold={save.coins}
        onClose={onClose}
        badge={
          <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            Selected: {matchLoadout.length}/2
          </span>
        }
      >
        <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MATCH_LOADOUT_ITEMS.map((item) => {
            const picked = matchLoadout.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => toggleLoadout(item.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  picked
                    ? 'border-amber-400 bg-amber-500/15 shadow-lg'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded px-1.5 py-0.5 text-[9px] font-black text-black"
                    style={{ backgroundColor: item.color }}
                  >
                    {item.badge}
                  </span>
                  {picked && <Check className="h-4 w-4 text-amber-300" />}
                </div>
                <div className="mt-2 text-sm font-black">{item.name}</div>
                <p className="mt-1 text-xs text-white/75">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </Shell>
    );
  }

  // -----------------------------------------------------------------------
  // 9. HONOR SCORE (0-100, Ranked locks, History & Recovery Missions)
  // -----------------------------------------------------------------------
  if (screen === 'honor') {
    const csLocked = honor.score < HONOR_CONFIG.csRankedMin;
    const brLocked = honor.score < HONOR_CONFIG.brRankedMin;

    const completeRecovery = (id: string, title: string, reward: number) => {
      if (honor.completedRecovery.includes(id)) return;
      onUpdateSave((prev) => {
        const h = prev.honor ?? DEFAULT_HONOR_STATE;
        const nextScore = Math.min(100, h.score + reward);
        return {
          ...prev,
          honor: {
            score: nextScore,
            completedRecovery: [...h.completedRecovery, id],
            history: [
              {
                id: `hon_${Date.now()}`,
                timestamp: Date.now(),
                delta: reward,
                reason: `Recovery Mission: ${title}`,
                scoreAfter: nextScore,
              },
              ...h.history,
            ].slice(0, 30),
          },
        };
      });
      flash(`Honor restored +${reward}`);
    };

    return (
      <Shell
        title="Honor Score"
        subtitle="Track offline match conduct, ranked access thresholds, and recovery missions"
        gold={save.coins}
        onClose={onClose}
      >
        <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase text-white/60">
                  Current Honor Score
                </div>
                <div className="text-4xl font-black text-amber-400">
                  {honor.score} <span className="text-base text-white/40">/ 100</span>
                </div>
              </div>
              <Award className="h-12 w-12 text-amber-400/80" />
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-black/50">
              <div
                className={`h-full transition-all ${
                  honor.score >= 90
                    ? 'bg-emerald-400'
                    : honor.score >= 80
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${honor.score}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div
                className={`flex items-center gap-2 rounded border p-2.5 ${
                  csLocked
                    ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                {csLocked ? <Lock className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                <div>
                  <div className="font-black">CS Ranked</div>
                  <div className="text-[10px]">
                    {csLocked ? `Locked (< ${HONOR_CONFIG.csRankedMin})` : 'Unlocked'}
                  </div>
                </div>
              </div>
              <div
                className={`flex items-center gap-2 rounded border p-2.5 ${
                  brLocked
                    ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                {brLocked ? <Lock className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                <div>
                  <div className="font-black">BR Ranked</div>
                  <div className="text-[10px]">
                    {brLocked ? `Locked (< ${HONOR_CONFIG.brRankedMin})` : 'Unlocked'}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 pt-2">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black uppercase text-white/70">
                <Flame className="h-4 w-4 text-emerald-400" /> Recovery Missions
              </div>
              <div className="space-y-1.5">
                {HONOR_RECOVERY_MISSIONS.map((m) => {
                  const done = honor.completedRecovery.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded bg-black/35 p-2 text-[11px]"
                    >
                      <div>
                        <div className="font-bold">{m.title}</div>
                        <div className="text-[10px] text-emerald-300">+{m.reward} Honor</div>
                      </div>
                      <button
                        onClick={() => completeRecovery(m.id, m.title, m.reward)}
                        disabled={done || honor.score >= 100}
                        className="rounded bg-emerald-500 px-2.5 py-1 text-[10px] font-black uppercase text-black hover:bg-emerald-400 disabled:bg-white/10 disabled:text-white/40"
                      >
                        {done ? 'Done' : honor.score >= 100 ? 'Max' : 'Recover'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex max-h-[450px] flex-col rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="mb-2 text-xs font-black uppercase text-white/80">
              Conduct History Log
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
              {honor.history.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded bg-black/40 px-2.5 py-2"
                >
                  <div>
                    <div className="font-semibold text-white/90">{entry.reason}</div>
                    <div className="text-[9px] text-white/45">
                      {new Date(entry.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`font-black ${
                        entry.delta > 0
                          ? 'text-emerald-400'
                          : entry.delta < 0
                            ? 'text-rose-400'
                            : 'text-white/60'
                      }`}
                    >
                      {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                    </div>
                    <div className="text-[9px] text-white/50">Score: {entry.scoreAfter}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  return null;
};
