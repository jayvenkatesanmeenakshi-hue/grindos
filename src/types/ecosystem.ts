export type CoreAttributeKey =
  | 'knowledge'
  | 'skill'
  | 'relationships'
  | 'creation'
  | 'discipline';

export interface CoreStats {
  knowledge: number;
  skill: number;
  relationships: number;
  creation: number;
  discipline: number;
}

export type QuestTier = 'daily' | 'focus' | 'boss';

export interface EcosystemUserDoc {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  lastLogin?: unknown;
  lastSyncApp?: string;
  appsUsed?: string[];
  level: number;
  xp: number;
  streak: number;
  rank: string;
  titles?: string[];
  achievements: number;
  stats: CoreStats;
}

export interface Quest {
  id: string;
  title: string;
  type: 'main' | 'side';
  tier: QuestTier;
  category: string;
  attribute: CoreAttributeKey;
  xpReward: number; // base XP for the quest tier
  completed: boolean;
  completedAt: unknown;
  createdAt: unknown;
}

export interface Habit {
  id: string;
  title: string;
  attribute: CoreAttributeKey;
  xpReward: number;
  frequency: 'daily' | 'weekly';
  streak: number;
  lastCompletedDate: string | null; // YYYY-MM-DD
  createdAt: unknown;
}

export interface ActivityLog {
  id: string;
  action: string;
  attribute?: CoreAttributeKey;
  xpGained: number;
  source: 'quest' | 'habit' | 'focus' | 'penalty' | 'ecosystem';
  timestamp: unknown;
}

export interface GrindOSPreferences {
  bio: string;
  focusMode: 'Deep Work' | 'Balanced' | 'Sprint' | 'Recovery';
  activeTitle: string;
  dailyFocusTarget: number;
  lastStreakDate: string | null;
  unspentAttributePoints: number;
  streakShields: number;
  starterShieldGranted: boolean;
  lastRestDate: string | null;
  bossQuestsCompleted: number;
  focusCyclesCompleted: number;
}

export interface VortexRankTier {
  name: string;
  sector: string;
  minLevel: number;
  maxLevel: number | null;
  multiplier: number;
  rewardTitle: string;
  summary: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardTitle?: string;
  check: (ctx: {
    xp: number;
    level: number;
    streak: number;
    stats: CoreStats;
    appsUsed: string[];
    questsCompleted: number;
    bossQuestsCompleted: number;
    focusCyclesCompleted: number;
  }) => boolean;
}

export interface CrossNodeActivity {
  fireink: {
    available: boolean;
    wordsWritten?: number;
    storiesCount?: number;
    chaptersCount?: number;
    lastUpdated?: string;
  };
  chronos: {
    available: boolean;
    sessionsCompleted?: number;
    focusMinutes?: number;
    streak?: number;
    lastUpdated?: string;
  };
}
