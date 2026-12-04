import {
  AchievementDef,
  CoreAttributeKey,
  CoreStats,
  PassFlags,
  QuestTier,
  VortexRankTier,
} from '../types/ecosystem';

export const CORE_ATTRIBUTES: {
  key: CoreAttributeKey;
  label: string;
  description: string;
}[] = [
  {
    key: 'knowledge',
    label: 'Knowledge',
    description: 'Study, research, reading, and conceptual mastery.',
  },
  {
    key: 'skill',
    label: 'Skill',
    description: 'Technical execution, fitness, and applied practice.',
  },
  {
    key: 'relationships',
    label: 'Relationships',
    description: 'Community, collaboration, mentorship, and outreach.',
  },
  {
    key: 'creation',
    label: 'Creation',
    description: 'Building projects, writing, shipping, and design.',
  },
  {
    key: 'discipline',
    label: 'Discipline',
    description: 'Daily habits, focus cycles, and consistency.',
  },
];

export const VORTEX_RANKS: VortexRankTier[] = [
  {
    name: 'Novice',
    sector: 'Sector 1',
    minLevel: 1,
    maxLevel: 9,
    multiplier: 1.0,
    rewardTitle: 'Sector I Novice',
    summary: 'Initial ecosystem entry and foundational habit calibration.',
  },
  {
    name: 'Operative',
    sector: 'Sector 2',
    minLevel: 10,
    maxLevel: 24,
    multiplier: 1.25,
    rewardTitle: 'Sector II Operative',
    summary: 'Consistent daily execution across multi-attribute quests and training loops.',
  },
  {
    name: 'Vanguard',
    sector: 'Sector 3',
    minLevel: 25,
    maxLevel: 49,
    multiplier: 1.6,
    rewardTitle: 'Sector III Vanguard',
    summary: 'High-output practitioner driving multi-node StarVortexAI synergy.',
  },
  {
    name: 'Ascendant',
    sector: 'Sector 4',
    minLevel: 50,
    maxLevel: 79,
    multiplier: 2.0,
    rewardTitle: 'Sector IV Ascendant',
    summary: 'Mastery of deep focus cycles, creative output, and streak resilience.',
  },
  {
    name: 'Visionary',
    sector: 'Sector 5',
    minLevel: 80,
    maxLevel: 99,
    multiplier: 2.5,
    rewardTitle: 'Sector V Visionary',
    summary: 'Elite progression tier commanding high-leverage quests across the lattice.',
  },
  {
    name: 'Sovereign',
    sector: 'Max Awakening',
    minLevel: 100,
    maxLevel: null,
    multiplier: 3.0,
    rewardTitle: 'Sector VI Sovereign',
    summary: 'Apex StarVortexAI Awakening with maximum 3.0x XP resonance.',
  },
];

export const QUEST_TIERS: Record<
  QuestTier,
  {
    label: string;
    shortLabel: string;
    minXp: number;
    maxXp: number;
    defaultXp: number;
    attributeGain: number;
    creditReward: number;
    description: string;
  }
> = {
  daily: {
    label: 'Daily Task',
    shortLabel: 'DAILY',
    minXp: 50,
    maxXp: 100,
    defaultXp: 75,
    attributeGain: 1,
    creditReward: 15,
    description: 'Core daily execution (50–100 Base XP · +15 Credits).',
  },
  focus: {
    label: 'Deep Focus / Training',
    shortLabel: 'FOCUS',
    minXp: 200,
    maxXp: 350,
    defaultXp: 250,
    attributeGain: 2,
    creditReward: 40,
    description: 'Sustained deep work or training sprint (200–350 Base XP · +40 Credits).',
  },
  boss: {
    label: 'Boss Quest',
    shortLabel: 'BOSS',
    minXp: 1000,
    maxXp: 2500,
    defaultXp: 1500,
    attributeGain: 5,
    creditReward: 120,
    description: 'Major milestone, exam, launch, or tournament (1,000–2,500 Base XP · +120 Credits).',
  },
};

export const MYSTERY_CRATE_TITLES = [
  'Kinetic Ace',
  'Grid Tactician',
  'Midnight Architect',
  'Iron Sovereign',
  'Quantum Tactician',
  'Apex Grinder',
  'Lattice Phantom',
  'Flux Vanguard',
];

export const VIP_EXCLUSIVE_TITLES = [
  'Vortex Benefactor',
  'Gilded Architect',
  'Apex Patron',
];

const STANDARD_RANK_NAMES = new Set([
  ...VORTEX_RANKS.map((r) => r.name),
  'Initiate',
]);

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  {
    id: 'first_quest',
    title: 'First Milestone',
    description: 'Complete your first quest, habit, or focus cycle in GrindOS.',
    rewardTitle: 'Grid Initiate',
    check: ({ questsCompleted, xp }) => questsCompleted >= 1 || xp > 0,
  },
  {
    id: 'level_2',
    title: 'Momentum Builder',
    description: 'Clear 150 XP to reach Level 2 on the polynomial curve.',
    rewardTitle: 'Momentum Keeper',
    check: ({ level }) => level >= 2,
  },
  {
    id: 'streak_guardian',
    title: 'Streak Guardian',
    description: 'Maintain a 7-day active consistency streak.',
    rewardTitle: 'Streak Guardian',
    check: ({ streak }) => streak >= 7,
  },
  {
    id: 'boss_slayer',
    title: 'Boss Slayer',
    description: 'Conquer your first high-stakes Boss Quest.',
    rewardTitle: 'Boss Slayer',
    check: ({ bossQuestsCompleted }) => bossQuestsCompleted >= 1,
  },
  {
    id: 'focus_master',
    title: 'Deep Focus Adept',
    description: 'Complete 5 Deep Focus or Training Cycles.',
    rewardTitle: 'Focus Master',
    check: ({ focusCyclesCompleted }) => focusCyclesCompleted >= 5,
  },
  {
    id: 'scholar_10',
    title: 'Dedicated Scholar',
    description: 'Reach 10 points in the Knowledge attribute.',
    rewardTitle: 'Scholar',
    check: ({ stats }) => stats.knowledge >= 10,
  },
  {
    id: 'builder_10',
    title: 'Prolific Maker',
    description: 'Reach 10 points in the Creation attribute.',
    rewardTitle: 'Builder',
    check: ({ stats }) => stats.creation >= 10,
  },
  {
    id: 'polymath',
    title: 'Balanced Polymath',
    description: 'Reach at least 5 points across all 5 Core Attributes.',
    rewardTitle: 'Polymath',
    check: ({ stats }) =>
      stats.knowledge >= 5 &&
      stats.skill >= 5 &&
      stats.relationships >= 5 &&
      stats.creation >= 5 &&
      stats.discipline >= 5,
  },
  {
    id: 'operative_sector',
    title: 'Sector II Operative',
    description: 'Reach Level 10 to unlock Sector 2 (1.25x XP Multiplier).',
    rewardTitle: 'Sector II Operative',
    check: ({ level }) => level >= 10,
  },
  {
    id: 'vanguard_sector',
    title: 'Sector III Vanguard',
    description: 'Reach Level 25 to unlock Sector 3 (1.6x XP Multiplier).',
    rewardTitle: 'Sector III Vanguard',
    check: ({ level }) => level >= 25,
  },
  {
    id: 'ecosystem_linked',
    title: 'Ecosystem Navigator',
    description: 'Connect 2 or more StarVortexAI nodes to your profile.',
    rewardTitle: 'Node Voyager',
    check: ({ appsUsed }) => appsUsed.length >= 2,
  },
];

/**
 * Polynomial XP Curve: Fast Start, Prestige Mastery
 * Level 1 -> 2 = 150 XP
 */
export function xpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(150 * Math.pow(safeLevel, 1.45));
}

export function totalXpForLevel(targetLevel: number): number {
  const safeTarget = Math.max(1, Math.floor(targetLevel));
  let total = 0;
  for (let l = 1; l < safeTarget; l++) {
    total += xpForNextLevel(l);
  }
  return total;
}

export function computeLevel(totalXp: number): number {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 999) {
    const needed = xpForNextLevel(level);
    if (remaining < needed) break;
    remaining -= needed;
    level += 1;
  }
  return level;
}

export function computeLevelProgress(totalXp: number): {
  level: number;
  xpInLevel: number;
  xpForNextLevel: number;
  xpRemaining: number;
  percent: number;
} {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 999) {
    const needed = xpForNextLevel(level);
    if (remaining < needed) {
      return {
        level,
        xpInLevel: remaining,
        xpForNextLevel: needed,
        xpRemaining: Math.max(0, needed - remaining),
        percent: Math.min(100, Math.round((remaining / needed) * 100)),
      };
    }
    remaining -= needed;
    level += 1;
  }

  const needed = xpForNextLevel(level);
  return {
    level,
    xpInLevel: remaining,
    xpForNextLevel: needed,
    xpRemaining: Math.max(0, needed - remaining),
    percent: 100,
  };
}

export function getSectorTierForLevel(level: number): VortexRankTier {
  const safeLevel = Math.max(1, Math.floor(level));
  let current = VORTEX_RANKS[0];
  for (const tier of VORTEX_RANKS) {
    if (safeLevel >= tier.minLevel) {
      current = tier;
    }
  }
  return current;
}

export function computeVortexRank(
  _xp: number,
  level: number,
  existingRank?: string | null
): string {
  const safeLevel = Math.max(1, Math.floor(level));

  if (
    existingRank &&
    existingRank.trim().length > 0 &&
    !STANDARD_RANK_NAMES.has(existingRank)
  ) {
    return existingRank;
  }

  const sectorTier = getSectorTierForLevel(safeLevel);
  const computedIndex = VORTEX_RANKS.findIndex((r) => r.name === sectorTier.name);

  const existingIndex =
    existingRank && existingRank !== 'Initiate'
      ? VORTEX_RANKS.findIndex((r) => r.name === existingRank)
      : -1;
  const finalIndex = Math.max(computedIndex, existingIndex);

  return VORTEX_RANKS[finalIndex]?.name || 'Novice';
}

export function computeNextRankProgress(
  level: number,
  xp: number,
  currentRank: string
): {
  currentRank: string;
  currentSector: VortexRankTier;
  nextRank: VortexRankTier | null;
  isSpecialRank: boolean;
  xpToNext: number;
  levelsToNext: number;
  percent: number;
} {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeXp = Math.max(0, Math.floor(xp));
  const currentSector = getSectorTierForLevel(safeLevel);

  const idx = VORTEX_RANKS.findIndex((r) => r.name === currentRank);
  const isSpecialRank = idx === -1 && currentRank !== 'Initiate';

  const effectiveIdx =
    idx >= 0
      ? idx
      : VORTEX_RANKS.findIndex((r) => r.name === currentSector.name);

  const next = VORTEX_RANKS[effectiveIdx + 1] || null;
  if (!next) {
    return {
      currentRank,
      currentSector,
      nextRank: null,
      isSpecialRank,
      xpToNext: 0,
      levelsToNext: 0,
      percent: 100,
    };
  }

  const currentFloorXp = totalXpForLevel(VORTEX_RANKS[effectiveIdx].minLevel);
  const nextFloorXp = totalXpForLevel(next.minLevel);
  const span = Math.max(1, nextFloorXp - currentFloorXp);
  const progress = Math.max(0, safeXp - currentFloorXp);

  return {
    currentRank,
    currentSector,
    nextRank: next,
    isSpecialRank,
    xpToNext: Math.max(0, nextFloorXp - safeXp),
    levelsToNext: Math.max(0, next.minLevel - safeLevel),
    percent: Math.min(100, Math.round((progress / span) * 100)),
  };
}

/**
 * Unified RPG XP Multiplier Formula:
 * earnedXP = Math.round(baseXP * sectorMultiplier * (1 + min(streak * 0.05, 0.50)) * boostMultiplier)
 */
export function calculateEarnedXP(params: {
  baseXp: number;
  level: number;
  streak: number;
  hasDoubleXpPass?: boolean;
  hasTempXpBoost?: boolean;
}): {
  earnedXP: number;
  baseXp: number;
  sectorMultiplier: number;
  streakBonusRate: number;
  streakBonusPercent: number;
  boostMultiplier: number;
} {
  const baseXp = Math.max(1, Math.round(params.baseXp));
  const sectorMultiplier = getSectorTierForLevel(params.level).multiplier;
  const safeStreak = Math.max(0, Math.floor(params.streak));
  const streakBonusRate = Math.min(safeStreak * 0.05, 0.5);

  let boostMultiplier = 1;
  if (params.hasDoubleXpPass && params.hasTempXpBoost) {
    boostMultiplier = 2.5; // Pass + F2P Overdrive stack
  } else if (params.hasDoubleXpPass || params.hasTempXpBoost) {
    boostMultiplier = 2;
  }

  const earnedXP = Math.round(
    baseXp * sectorMultiplier * (1 + streakBonusRate) * boostMultiplier
  );

  return {
    earnedXP,
    baseXp,
    sectorMultiplier,
    streakBonusRate,
    streakBonusPercent: Math.round(streakBonusRate * 100),
    boostMultiplier,
  };
}

export function calculateAttributeGain(baseGain: number, hasStatSurgePass?: boolean): number {
  const safeBase = Math.max(0, Math.round(baseGain));
  if (safeBase === 0) return 0;
  return hasStatSurgePass ? Math.max(1, Math.round(safeBase * 1.5)) : safeBase;
}

export function calculateEarnedCredits(params: {
  baseCredits: number;
  hasCreditMintPass?: boolean;
  hasTempCreditBoost?: boolean;
}): number {
  const base = Math.max(0, Math.round(params.baseCredits));
  if (base === 0) return 0;
  let multiplier = 1;
  if (params.hasCreditMintPass && params.hasTempCreditBoost) {
    multiplier = 2.5;
  } else if (params.hasTempCreditBoost) {
    multiplier = 2.0;
  } else if (params.hasCreditMintPass) {
    multiplier = 1.5;
  }
  return Math.round(base * multiplier);
}

export function computeStreakAdvance(params: {
  currentStreak: number;
  lastStreakDate: string | null;
  streakShields: number;
  lastRestDate: string | null;
  today: string;
  yesterday: string;
}): {
  nextStreak: number;
  nextShields: number;
  shieldUsed: boolean;
  milestoneShieldEarned: boolean;
  streakUpdated: boolean;
} {
  const { currentStreak, lastStreakDate, streakShields, lastRestDate, today, yesterday } = params;

  if (lastStreakDate === today) {
    return {
      nextStreak: currentStreak,
      nextShields: streakShields,
      shieldUsed: false,
      milestoneShieldEarned: false,
      streakUpdated: false,
    };
  }

  let nextStreak = currentStreak;
  let nextShields = Math.max(0, streakShields);
  let shieldUsed = false;

  if (currentStreak === 0 || lastStreakDate === yesterday || lastRestDate === yesterday) {
    nextStreak = currentStreak + 1;
  } else if (currentStreak > 0 && nextShields > 0) {
    nextShields -= 1;
    nextStreak = currentStreak + 1;
    shieldUsed = true;
  } else {
    nextStreak = 1;
  }

  let milestoneShieldEarned = false;
  if (nextStreak > 0 && nextStreak % 7 === 0 && nextShields < 3) {
    nextShields += 1;
    milestoneShieldEarned = true;
  }

  return {
    nextStreak,
    nextShields,
    shieldUsed,
    milestoneShieldEarned,
    streakUpdated: true,
  };
}

export function evaluateAchievementsAndTitles(ctx: {
  xp: number;
  level: number;
  streak: number;
  stats: CoreStats;
  appsUsed: string[];
  questsCompleted: number;
  bossQuestsCompleted?: number;
  focusCyclesCompleted?: number;
  rank: string;
}): {
  unlockedAchievements: AchievementDef[];
  earnedTitles: string[];
} {
  const evalCtx = {
    xp: ctx.xp,
    level: ctx.level,
    streak: ctx.streak,
    stats: ctx.stats,
    appsUsed: ctx.appsUsed,
    questsCompleted: ctx.questsCompleted,
    bossQuestsCompleted: ctx.bossQuestsCompleted ?? 0,
    focusCyclesCompleted: ctx.focusCyclesCompleted ?? 0,
  };

  const unlockedAchievements = ACHIEVEMENT_CATALOG.filter((ach) => ach.check(evalCtx));
  const titleSet = new Set<string>();

  if (ctx.rank) {
    titleSet.add(ctx.rank);
  }

  for (const tier of VORTEX_RANKS) {
    if (ctx.level >= tier.minLevel) {
      titleSet.add(tier.rewardTitle);
    }
  }

  for (const ach of unlockedAchievements) {
    if (ach.rewardTitle) {
      titleSet.add(ach.rewardTitle);
    }
  }

  return {
    unlockedAchievements,
    earnedTitles: Array.from(titleSet),
  };
}

export function rollMysteryTitle(existingTitles: string[]): string {
  const existingSet = new Set(existingTitles);
  const available = MYSTERY_CRATE_TITLES.filter((t) => !existingSet.has(t));
  const pool = available.length > 0 ? available : MYSTERY_CRATE_TITLES;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}

export function generateQuestBreakdown(
  goal: string,
  category: string
): {
  title: string;
  tier: QuestTier;
  type: 'main' | 'side';
  xpReward: number;
  category: string;
  attribute: CoreAttributeKey;
}[] {
  const cleanGoal = goal.trim().slice(0, 80) || 'Core Objective';
  const attr = mapCategoryToAttribute(category);
  return [
    {
      title: `Prep & Outline: ${cleanGoal}`,
      tier: 'daily',
      type: 'side',
      xpReward: 75,
      category,
      attribute: attr,
    },
    {
      title: `Deep Work Sprint: ${cleanGoal}`,
      tier: 'focus',
      type: 'main',
      xpReward: 250,
      category,
      attribute: attr,
    },
    {
      title: `Ship & Finalize: ${cleanGoal}`,
      tier: 'boss',
      type: 'main',
      xpReward: 1200,
      category,
      attribute: attr,
    },
  ];
}

export function normalizeStats(raw?: Partial<CoreStats> | null): CoreStats {
  return {
    knowledge: typeof raw?.knowledge === 'number' && Number.isFinite(raw.knowledge) ? raw.knowledge : 0,
    skill: typeof raw?.skill === 'number' && Number.isFinite(raw.skill) ? raw.skill : 0,
    relationships:
      typeof raw?.relationships === 'number' && Number.isFinite(raw.relationships)
        ? raw.relationships
        : 0,
    creation: typeof raw?.creation === 'number' && Number.isFinite(raw.creation) ? raw.creation : 0,
    discipline:
      typeof raw?.discipline === 'number' && Number.isFinite(raw.discipline) ? raw.discipline : 0,
  };
}

export function normalizePasses(raw?: Partial<PassFlags> | null): PassFlags {
  return {
    doubleXp: Boolean(raw?.doubleXp),
    statSurge: Boolean(raw?.statSurge),
    creditMint: Boolean(raw?.creditMint),
    vip: Boolean(raw?.vip),
  };
}

export function hasAnyPass(passes?: Partial<PassFlags> | null): boolean {
  return Boolean(passes?.doubleXp || passes?.statSurge || passes?.creditMint || passes?.vip);
}

export function mapCategoryToAttribute(category: string): CoreAttributeKey {
  switch (category) {
    case 'study':
    case 'research':
    case 'reading':
      return 'knowledge';
    case 'physical':
    case 'practice':
    case 'skill':
      return 'skill';
    case 'home':
    case 'social':
    case 'relationships':
      return 'relationships';
    case 'project':
    case 'creative':
    case 'creation':
      return 'creation';
    case 'productivity':
    case 'discipline':
    case 'custom':
    default:
      return 'discipline';
  }
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
