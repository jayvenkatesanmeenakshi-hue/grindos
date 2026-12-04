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

export interface PassFlags {
  doubleXp: boolean;
  statSurge: boolean;
  creditMint: boolean;
  vip: boolean;
}

export interface ExternalXpEvent {
  id: string;
  sourceApp: string;
  category: CoreAttributeKey;
  baseXp: number;
  grindCredits?: number;
  shards?: number;
  label: string;
  createdAt: number;
}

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
  grindCredits: number;
  stars: number;
  passes: PassFlags;
  externalXpQueue?: ExternalXpEvent[];
  stats: CoreStats;
}

export type VipAuraColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';

export interface PublicProfile {
  uid: string;
  displayName: string;
  photoURL: string | null;
  rank: string;
  activeTitle: string;
  titles: string[];
  level: number;
  xp: number;
  streak: number;
  achievements: number;
  stats: CoreStats;
  appsUsed: string[];
  isPassHolder: boolean;
  hasVip: boolean;
  vipAura?: VipAuraColor;
  bio: string;
  updatedAt?: unknown;
}

export interface Quest {
  id: string;
  title: string;
  type: 'main' | 'side';
  tier: QuestTier;
  category: string;
  attribute: CoreAttributeKey;
  xpReward: number;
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
  creditsGained?: number;
  source: 'quest' | 'habit' | 'focus' | 'penalty' | 'ecosystem' | 'bridge' | 'shop';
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
  xpBoostExpiresAt: number | null;
  creditBoostExpiresAt: number | null;
  questSkipTokens: number;
  following: string[];
  processedBridgeIds: string[];
  vipAura: VipAuraColor;
}

export type ReactionType = 'boost' | 'fire' | 'gg';

export type FeedPostType = 'pulse' | 'quest' | 'boss' | 'level_up' | 'rank_up' | 'bridge';

export interface FeedPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string | null;
  authorRank: string;
  authorTitle: string;
  authorLevel: number;
  authorIsPassHolder: boolean;
  authorHasVip: boolean;
  type: FeedPostType;
  attribute?: CoreAttributeKey;
  content: string;
  xpDelta?: number;
  creditsDelta?: number;
  sourceApp?: string;
  reactionCounts: {
    boost: number;
    fire: number;
    gg: number;
  };
  commentCount: number;
  createdAt: number;
}

export interface FeedComment {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  authorRank: string;
  content: string;
  createdAt: number;
}

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  category: CoreAttributeKey;
  durationDays: number;
  rewardXp: number;
  rewardCredits: number;
  mode: 'Squad' | '1v1';
  isPrivate?: boolean;
  creatorUid?: string;
  creatorName?: string;
  participants: string[];
  createdAt: number;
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
