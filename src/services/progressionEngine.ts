import {
  AchievementDef,
  CoreAttributeKey,
  CoreStats,
  VortexRankTier,
} from '../types/ecosystem';

export const XP_PER_LEVEL = 200;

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
    minXp: 0,
    minLevel: 1,
    summary: 'Initial ecosystem entry and foundational habit calibration.',
  },
  {
    name: 'Initiate',
    minXp: 400,
    minLevel: 3,
    summary: 'Consistent daily execution across core productivity loops.',
  },
  {
    name: 'Operative',
    minXp: 1000,
    minLevel: 6,
    summary: 'Sustained momentum across multi-attribute quests and focus blocks.',
  },
  {
    name: 'Vanguard',
    minXp: 1800,
    minLevel: 10,
    summary: 'High-output practitioner driving multi-node ecosystem synergy.',
  },
  {
    name: 'Ascendant',
    minXp: 2800,
    minLevel: 15,
    summary: 'Mastery of deep work cadence, creative output, and streak resilience.',
  },
  {
    name: 'Visionary',
    minXp: 4200,
    minLevel: 22,
    summary: 'Apex StarVortexAI progression tier with enduring cross-node impact.',
  },
];

const STANDARD_RANK_NAMES = new Set(VORTEX_RANKS.map((r) => r.name));

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  {
    id: 'first_quest',
    title: 'First Milestone',
    description: 'Complete your first quest or focus cycle in GrindOS.',
    rewardTitle: 'Grid Initiate',
    check: ({ questsCompleted, xp }) => questsCompleted >= 1 || xp > 0,
  },
  {
    id: 'centurion',
    title: 'Momentum Builder',
    description: 'Accumulate at least 200 XP to reach Level 2.',
    rewardTitle: 'Momentum Keeper',
    check: ({ xp }) => xp >= 200,
  },
  {
    id: 'streak_3',
    title: 'Three-Day Cadence',
    description: 'Maintain a 3-day active consistency streak.',
    rewardTitle: 'Steady Pulse',
    check: ({ streak }) => streak >= 3,
  },
  {
    id: 'scholar_5',
    title: 'Dedicated Scholar',
    description: 'Reach 5 points in the Knowledge attribute.',
    rewardTitle: 'Scholar',
    check: ({ stats }) => stats.knowledge >= 5,
  },
  {
    id: 'builder_5',
    title: 'Prolific Maker',
    description: 'Reach 5 points in the Creation attribute.',
    rewardTitle: 'Builder',
    check: ({ stats }) => stats.creation >= 5,
  },
  {
    id: 'iron_discipline',
    title: 'Iron Discipline',
    description: 'Reach 10 points in the Discipline attribute.',
    rewardTitle: 'Ironclad',
    check: ({ stats }) => stats.discipline >= 10,
  },
  {
    id: 'polymath',
    title: 'Balanced Polymath',
    description: 'Reach at least 3 points across all 5 Core Attributes.',
    rewardTitle: 'Polymath',
    check: ({ stats }) =>
      stats.knowledge >= 3 &&
      stats.skill >= 3 &&
      stats.relationships >= 3 &&
      stats.creation >= 3 &&
      stats.discipline >= 3,
  },
  {
    id: 'ecosystem_linked',
    title: 'Ecosystem Navigator',
    description: 'Connect 2 or more StarVortexAI nodes to your profile.',
    rewardTitle: 'Node Voyager',
    check: ({ appsUsed }) => appsUsed.length >= 2,
  },
  {
    id: 'vanguard_tier',
    title: 'Vanguard Ascent',
    description: 'Reach Level 10 and achieve Vanguard Vortex Rank.',
    rewardTitle: 'Vanguard Elite',
    check: ({ level, xp }) => level >= 10 || xp >= 1800,
  },
];

export function computeLevel(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}

export function computeLevelProgress(xp: number): {
  level: number;
  xpInLevel: number;
  xpForNextLevel: number;
  percent: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = computeLevel(safeXp);
  const xpInLevel = safeXp % XP_PER_LEVEL;
  return {
    level,
    xpInLevel,
    xpForNextLevel: XP_PER_LEVEL,
    percent: Math.min(100, Math.round((xpInLevel / XP_PER_LEVEL) * 100)),
  };
}

export function computeVortexRank(
  xp: number,
  level: number,
  existingRank?: string | null
): string {
  const safeXp = Math.max(0, Math.floor(xp));
  const safeLevel = Math.max(1, Math.floor(level));

  // Respect special/admin-granted ranks outside the standard progression ladder
  if (existingRank && existingRank.trim().length > 0 && !STANDARD_RANK_NAMES.has(existingRank)) {
    return existingRank;
  }

  let computedIndex = 0;
  for (let i = 0; i < VORTEX_RANKS.length; i++) {
    const tier = VORTEX_RANKS[i];
    if (safeXp >= tier.minXp && safeLevel >= tier.minLevel) {
      computedIndex = i;
    }
  }

  // Never downgrade an already higher standard rank
  const existingIndex = existingRank
    ? VORTEX_RANKS.findIndex((r) => r.name === existingRank)
    : -1;
  const finalIndex = Math.max(computedIndex, existingIndex);

  return VORTEX_RANKS[finalIndex]?.name || 'Novice';
}

export function computeNextRankProgress(
  xp: number,
  currentRank: string
): {
  currentRank: string;
  nextRank: VortexRankTier | null;
  isSpecialRank: boolean;
  xpToNext: number;
  percent: number;
} {
  const idx = VORTEX_RANKS.findIndex((r) => r.name === currentRank);
  if (idx === -1) {
    return {
      currentRank,
      nextRank: null,
      isSpecialRank: true,
      xpToNext: 0,
      percent: 100,
    };
  }

  const next = VORTEX_RANKS[idx + 1] || null;
  if (!next) {
    return {
      currentRank,
      nextRank: null,
      isSpecialRank: false,
      xpToNext: 0,
      percent: 100,
    };
  }

  const currentFloor = VORTEX_RANKS[idx].minXp;
  const span = Math.max(1, next.minXp - currentFloor);
  const progress = Math.max(0, xp - currentFloor);
  return {
    currentRank,
    nextRank: next,
    isSpecialRank: false,
    xpToNext: Math.max(0, next.minXp - xp),
    percent: Math.min(100, Math.round((progress / span) * 100)),
  };
}

export function evaluateAchievementsAndTitles(ctx: {
  xp: number;
  level: number;
  streak: number;
  stats: CoreStats;
  appsUsed: string[];
  questsCompleted: number;
  rank: string;
}): {
  unlockedAchievements: AchievementDef[];
  earnedTitles: string[];
} {
  const unlockedAchievements = ACHIEVEMENT_CATALOG.filter((ach) => ach.check(ctx));
  const titleSet = new Set<string>();

  // Always include base rank title so arrayUnion always receives at least one entry
  if (ctx.rank) {
    titleSet.add(ctx.rank);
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
