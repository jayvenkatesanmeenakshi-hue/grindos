import * as React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithCustomToken,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code,
  Download,
  Dumbbell,
  Flame,
  History,
  Home,
  Layers,
  ListChecks,
  LogOut,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Star,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth, db } from './firebase';
import {
  DEFAULT_PREFS,
  fetchCrossNodeActivity,
  loadPreferences,
  savePreferences,
  syncEcosystemUser,
  writeProgressionSync,
} from './services/ecosystemService';
import {
  createHabitItem,
  createQuestItem,
  recordActivityLog,
  removeHabitItem,
  removeQuestItem,
  setQuestCompletedState,
  subscribeActivities,
  subscribeHabits,
  subscribeQuests,
  updateHabitCompletion,
} from './services/grindosDataService';
import {
  CORE_ATTRIBUTES,
  QUEST_TIERS,
  calculateEarnedXP,
  computeLevel,
  computeLevelProgress,
  computeNextRankProgress,
  computeStreakAdvance,
  computeVortexRank,
  getSectorTierForLevel,
  getTodayIsoDate,
  getYesterdayIsoDate,
  mapCategoryToAttribute,
  normalizeStats,
} from './services/progressionEngine';
import {
  ActivityLog,
  CoreAttributeKey,
  CrossNodeActivity,
  EcosystemUserDoc,
  GrindOSPreferences,
  Habit,
  Quest,
  QuestTier,
} from './types/ecosystem';
import { ProfileRanksTab } from './components/ProfileRanksTab';
import { EcosystemTab } from './components/EcosystemTab';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type WorkspaceTab = 'dashboard' | 'profile' | 'ecosystem';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function formatFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): string {
  const message = error instanceof Error ? error.message : String(error);
  const info = {
    error: message,
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
  };
  console.error('Firestore Error:', JSON.stringify(info));
  if (message.includes('permission-denied')) {
    return 'Permission Denied: Please verify your Passport session and Firestore security rules.';
  }
  return message;
}

const DEFAULT_PREFERENCES: GrindOSPreferences = DEFAULT_PREFS;

const FOCUS_PRESETS: Record<number, { baseXp: number; label: string; attrGain: number }> = {
  25: { baseXp: 100, label: 'Sprint', attrGain: 1 },
  45: { baseXp: 220, label: 'Deep Focus', attrGain: 2 },
  90: { baseXp: 350, label: 'Training Cycle', attrGain: 2 },
};

const DEFAULT_CROSS_NODE: CrossNodeActivity = {
  fireink: { available: false },
  chronos: { available: false },
};

const ProgressBar = ({ progress, className }: { progress: number; className?: string }) => (
  <div className={cn('h-4 w-full bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden', className)}>
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      className="h-full bg-gradient-to-r from-blue-500 to-purple-600 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
    />
  </div>
);

const Card = ({
  children,
  className,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
}) => (
  <div className={cn('bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden group', className)}>
    <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
    {title && (
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">{title}</h3>
        <div className="h-[1px] flex-1 ml-4 bg-zinc-800" />
      </div>
    )}
    {children}
  </div>
);

const XPBadge = ({ amount }: { amount: number }) => (
  <span
    className={cn(
      'text-[10px] font-mono px-2 py-0.5 rounded border tabular-nums',
      amount >= 0
        ? 'text-emerald-400 border-emerald-900/50 bg-emerald-950/30'
        : 'text-rose-400 border-rose-900/50 bg-rose-950/30'
    )}
  >
    {amount >= 0 ? `+${amount}` : amount} XP
  </span>
);

function formatActivityTime(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'number') {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date })
      .toDate()
      .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return 'Recent';
}

export default function App() {
  const navigate = useNavigate();

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<EcosystemUserDoc | null>(null);
  const [preferences, setPreferences] = useState<GrindOSPreferences>(DEFAULT_PREFERENCES);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [crossNode, setCrossNode] = useState<CrossNodeActivity>(DEFAULT_CROSS_NODE);
  const [usingLocalSubcollections, setUsingLocalSubcollections] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshingCrossNode, setRefreshingCrossNode] = useState(false);
  const [systemError, setSystemError] = useState<string | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<{
    level: number;
    rank: string;
    rankChanged: boolean;
    pointsGained: number;
  } | null>(null);
  const [xpFeedback, setXpFeedback] = useState<{ amount: number; id: number } | null>(null);

  // Quest & Habit creation modals
  const [isAddingQuest, setIsAddingQuest] = useState(false);
  const [newQuest, setNewQuest] = useState({
    title: '',
    xp: 75,
    category: 'custom',
    type: 'main' as 'main' | 'side',
    tier: 'daily' as QuestTier,
  });
  const [isAddingHabit, setIsAddingHabit] = useState(false);
  const [newHabit, setNewHabit] = useState({
    title: '',
    xp: 50,
    attribute: 'discipline' as CoreAttributeKey,
    frequency: 'daily' as 'daily' | 'weekly',
  });

  // Focus Timer
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusAttribute, setFocusAttribute] = useState<CoreAttributeKey>('discipline');

  const prevLevelRef = useRef<number | null>(null);
  const prevRankRef = useRef<string | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const preferencesRef = useRef<GrindOSPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  const handleLogin = useCallback(() => {
    const redirectUri = encodeURIComponent(`${window.location.origin}/passport-login-success`);
    window.location.href = `https://passport.starvortexai.com/starvortex-login?client_id=GrindOS&redirect_uri=${redirectUri}`;
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      localStorage.removeItem('passport_session');
      syncedUidRef.current = null;
      prevLevelRef.current = null;
      prevRankRef.current = null;
      setLevelUpBanner(null);
      setTimerRunning(false);
      setSystemError(null);
      setProfile(null);
      setQuests([]);
      setHabits([]);
      setActivities([]);
      setCrossNode(DEFAULT_CROSS_NODE);
      setPreferences(DEFAULT_PREFERENCES);
      setActiveTab('dashboard');
      await signOut(auth);
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        syncedUidRef.current = null;
        prevLevelRef.current = null;
        prevRankRef.current = null;
        setLevelUpBanner(null);
        setProfile(null);
        setQuests([]);
        setHabits([]);
        setActivities([]);
        setCrossNode(DEFAULT_CROSS_NODE);
        setPreferences(DEFAULT_PREFERENCES);
        setLoading(false);
        return;
      }

      setLoading(true);
      if (syncedUidRef.current !== u.uid) {
        syncedUidRef.current = u.uid;
        try {
          const initialSynced = await syncEcosystemUser(u);
          if (initialSynced) {
            setProfile((prev) => prev || initialSynced);
          }
        } catch (err) {
          syncedUidRef.current = null;
          setSystemError(formatFirestoreError(err, OperationType.WRITE, `users/${u.uid}`));
          setLoading(false);
        }
      }
    });

    return () => unsubAuth();
  }, []);

  // Data Listeners
  useEffect(() => {
    if (!user) return;

    let active = true;
    const userRef = doc(db, 'users', user.uid);

    const unsubProfile = onSnapshot(
      userRef,
      (snapshot) => {
        if (!active) return;
        if (snapshot.exists()) {
          const raw = snapshot.data() as Partial<EcosystemUserDoc>;
          const xp = typeof raw.xp === 'number' ? raw.xp : 0;
          const level = computeLevel(xp);
          const stats = normalizeStats(raw.stats);
          const rank = computeVortexRank(xp, level, raw.rank);
          const nextProfile: EcosystemUserDoc = {
            uid: raw.uid || user.uid,
            email:
              raw.email ||
              user.email ||
              `${user.uid}@passport.starvortexai.com`,
            displayName: raw.displayName ?? user.displayName ?? null,
            photoURL: raw.photoURL ?? user.photoURL ?? null,
            lastLogin: raw.lastLogin,
            lastSyncApp: raw.lastSyncApp || 'GrindOS',
            appsUsed: Array.isArray(raw.appsUsed) ? raw.appsUsed : ['GrindOS'],
            level,
            xp,
            streak: typeof raw.streak === 'number' ? raw.streak : 0,
            rank,
            titles: Array.isArray(raw.titles) ? raw.titles : [rank],
            achievements: typeof raw.achievements === 'number' ? raw.achievements : 0,
            stats,
          };

          if (prevLevelRef.current !== null && nextProfile.level > prevLevelRef.current) {
            const pointsGained = nextProfile.level - prevLevelRef.current;
            const rankChanged =
              prevRankRef.current !== null && prevRankRef.current !== nextProfile.rank;
            setLevelUpBanner({
              level: nextProfile.level,
              rank: nextProfile.rank,
              rankChanged,
              pointsGained,
            });
            window.setTimeout(() => setLevelUpBanner(null), 3600);
          }
          prevLevelRef.current = nextProfile.level;
          prevRankRef.current = nextProfile.rank;
          setProfile(nextProfile);
          setLoading(false);
        }
      },
      (err) => {
        if (!active) return;
        setSystemError(formatFirestoreError(err, OperationType.GET, `users/${user.uid}`));
        setLoading(false);
      }
    );

    let questsFallback = false;
    let habitsFallback = false;

    const unsubQuests = subscribeQuests(user.uid, (list, isFallback) => {
      if (!active) return;
      questsFallback = isFallback;
      setUsingLocalSubcollections(questsFallback || habitsFallback);
      setQuests(list);
    });

    const unsubHabits = subscribeHabits(user.uid, (list, isFallback) => {
      if (!active) return;
      habitsFallback = isFallback;
      setUsingLocalSubcollections(questsFallback || habitsFallback);
      setHabits(list);
    });

    const unsubActivities = subscribeActivities(user.uid, (list) => {
      if (!active) return;
      setActivities(list);
    });

    loadPreferences(user.uid).then((prefs) => {
      if (active) setPreferences(prefs);
    });

    fetchCrossNodeActivity(user.uid).then((activity) => {
      if (active) setCrossNode(activity);
    });

    return () => {
      active = false;
      unsubProfile();
      unsubQuests();
      unsubHabits();
      unsubActivities();
    };
  }, [user]);

  const applyProgressionDelta = useCallback(
    async (opts: {
      xpDelta: number;
      attribute?: CoreAttributeKey;
      attributeDelta?: number;
      actionLabel: string;
      source: ActivityLog['source'];
      advanceStreak?: boolean;
      questsCompletedOverride?: number;
      bossQuestIncrement?: number;
      focusCycleIncrement?: number;
    }) => {
      if (!user || !profile) return;

      const currentPrefs = preferencesRef.current;
      const currentLevel = computeLevel(profile.xp);
      const nextXp = Math.max(0, profile.xp + opts.xpDelta);
      const nextLevel = computeLevel(nextXp);
      const levelsGained = Math.max(0, nextLevel - currentLevel);

      const nextStats = { ...profile.stats };
      if (opts.attribute) {
        const delta = opts.attributeDelta ?? 1;
        nextStats[opts.attribute] = Math.max(0, (nextStats[opts.attribute] || 0) + delta);
      }

      const today = getTodayIsoDate();
      const yesterday = getYesterdayIsoDate();
      let nextStreak = profile.streak;
      let nextShields = currentPrefs.streakShields;
      let nextLastStreakDate = currentPrefs.lastStreakDate;
      let shieldNotice = '';

      if (opts.advanceStreak) {
        const streakResult = computeStreakAdvance({
          currentStreak: profile.streak,
          lastStreakDate: currentPrefs.lastStreakDate,
          streakShields: currentPrefs.streakShields,
          lastRestDate: currentPrefs.lastRestDate,
          today,
          yesterday,
        });
        if (streakResult.streakUpdated) {
          nextStreak = streakResult.nextStreak;
          nextShields = streakResult.nextShields;
          nextLastStreakDate = today;
          if (streakResult.shieldUsed) {
            shieldNotice = ' [Shield Used]';
          } else if (streakResult.milestoneShieldEarned) {
            shieldNotice = ' [+1 Streak Shield]';
          }
        }
      }

      const nextBossCount = currentPrefs.bossQuestsCompleted + (opts.bossQuestIncrement ?? 0);
      const nextFocusCount = currentPrefs.focusCyclesCompleted + (opts.focusCycleIncrement ?? 0);
      const nextUnspentPoints = currentPrefs.unspentAttributePoints + levelsGained;

      const prefsChanged =
        nextLastStreakDate !== currentPrefs.lastStreakDate ||
        nextShields !== currentPrefs.streakShields ||
        nextUnspentPoints !== currentPrefs.unspentAttributePoints ||
        nextBossCount !== currentPrefs.bossQuestsCompleted ||
        nextFocusCount !== currentPrefs.focusCyclesCompleted;

      if (prefsChanged) {
        const updatedPrefs: GrindOSPreferences = {
          ...currentPrefs,
          lastStreakDate: nextLastStreakDate,
          streakShields: nextShields,
          unspentAttributePoints: nextUnspentPoints,
          bossQuestsCompleted: nextBossCount,
          focusCyclesCompleted: nextFocusCount,
        };
        preferencesRef.current = updatedPrefs;
        setPreferences(updatedPrefs);
        savePreferences(user.uid, updatedPrefs).catch(() => {});
      }

      const completedCount =
        opts.questsCompletedOverride ?? quests.filter((q) => q.completed).length;

      try {
        await writeProgressionSync(
          user,
          {
            xp: nextXp,
            streak: nextStreak,
            stats: nextStats,
            questsCompleted: completedCount,
            bossQuestsCompleted: nextBossCount,
            focusCyclesCompleted: nextFocusCount,
          },
          profile
        );

        await recordActivityLog(user.uid, {
          action: `${opts.actionLabel}${shieldNotice}`,
          attribute: opts.attribute,
          xpGained: opts.xpDelta,
          source: opts.source,
        });

        setXpFeedback({ amount: opts.xpDelta, id: Date.now() });
        window.setTimeout(() => setXpFeedback(null), 2000);
      } catch (err) {
        setSystemError(formatFirestoreError(err, OperationType.WRITE, `users/${user.uid}`));
      }
    },
    [user, profile, quests]
  );

  // Focus Cycle countdown effect
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setTimerRunning(false);
          const preset = FOCUS_PRESETS[presetMinutes] || {
            baseXp: 100,
            label: 'Focus Cycle',
            attrGain: 1,
          };
          const earned = profile
            ? calculateEarnedXP({
                baseXp: preset.baseXp,
                level: profile.level,
                streak: profile.streak,
              }).earnedXP
            : preset.baseXp;

          applyProgressionDelta({
            xpDelta: earned,
            attribute: focusAttribute,
            attributeDelta: preset.attrGain,
            actionLabel: `GRINDOS: Completed ${presetMinutes}m ${preset.label}`,
            source: 'focus',
            advanceStreak: true,
            focusCycleIncrement: 1,
          });
          return presetMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, presetMinutes, focusAttribute, profile, applyProgressionDelta]);

  const handleAddQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newQuest.title.trim()) return;
    const tierConfig = QUEST_TIERS[newQuest.tier];
    const clampedBase = Math.max(
      tierConfig.minXp,
      Math.min(tierConfig.maxXp, Number(newQuest.xp) || tierConfig.defaultXp)
    );
    const attribute = mapCategoryToAttribute(newQuest.category);
    await createQuestItem(user.uid, {
      title: newQuest.title.trim(),
      type: newQuest.type,
      tier: newQuest.tier,
      category: newQuest.category,
      attribute,
      xpReward: clampedBase,
    });
    setIsAddingQuest(false);
    setNewQuest({
      title: '',
      xp: QUEST_TIERS.daily.defaultXp,
      category: 'custom',
      type: 'main',
      tier: 'daily',
    });
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newHabit.title.trim()) return;
    await createHabitItem(user.uid, {
      title: newHabit.title.trim(),
      attribute: newHabit.attribute,
      xpReward: Math.max(25, Math.min(150, Number(newHabit.xp) || 50)),
      frequency: newHabit.frequency,
    });
    setIsAddingHabit(false);
    setNewHabit({ title: '', xp: 50, attribute: 'discipline', frequency: 'daily' });
  };

  const toggleQuest = async (quest: Quest, bonus = false) => {
    if (!user || !profile || quest.completed) return;
    const tierConfig = QUEST_TIERS[quest.tier || 'daily'];
    const otherDailies = quests.filter((q) => q.type === 'main' && q.id !== quest.id);
    const allMainDone =
      quest.type === 'main' && otherDailies.length > 0 && otherDailies.every((q) => q.completed);

    const baseAmount =
      quest.xpReward + (bonus ? 25 : 0) + (allMainDone ? 50 : 0);
    const { earnedXP } = calculateEarnedXP({
      baseXp: baseAmount,
      level: profile.level,
      streak: profile.streak,
    });

    const action = bonus
      ? `GRINDOS: ${quest.title} (Discipline Bonus)`
      : `GRINDOS: ${quest.title}`;

    await setQuestCompletedState(user.uid, quest.id, true);

    const completedCount = quests.filter((q) => q.completed).length + 1;
    await applyProgressionDelta({
      xpDelta: earnedXP,
      attribute: quest.attribute || mapCategoryToAttribute(quest.category),
      attributeDelta: tierConfig.attributeGain + (bonus ? 1 : 0),
      actionLabel: allMainDone ? `${action} + Daily Sweep` : action,
      source: 'quest',
      advanceStreak: true,
      questsCompletedOverride: completedCount,
      bossQuestIncrement: quest.tier === 'boss' ? 1 : 0,
      focusCycleIncrement: quest.tier === 'focus' ? 1 : 0,
    });
  };

  const resetQuest = async (questId: string) => {
    if (!user) return;
    await setQuestCompletedState(user.uid, questId, false);
  };

  const deleteQuest = async (questId: string) => {
    if (!user) return;
    await removeQuestItem(user.uid, questId);
  };

  const handleCheckInHabit = async (habit: Habit) => {
    if (!user || !profile) return;
    const today = getTodayIsoDate();
    if (habit.lastCompletedDate === today) return;
    const yesterday = getYesterdayIsoDate();
    const nextHabitStreak = habit.lastCompletedDate === yesterday ? habit.streak + 1 : 1;

    const { earnedXP } = calculateEarnedXP({
      baseXp: habit.xpReward,
      level: profile.level,
      streak: profile.streak,
    });

    await updateHabitCompletion(user.uid, habit.id, nextHabitStreak, today);
    await applyProgressionDelta({
      xpDelta: earnedXP,
      attribute: habit.attribute,
      attributeDelta: 1,
      actionLabel: `GRINDOS: Habit — ${habit.title}`,
      source: 'habit',
      advanceStreak: true,
    });
  };

  const handleDeleteHabit = async (habitId: string) => {
    if (!user) return;
    await removeHabitItem(user.uid, habitId);
  };

  const handleLogFocusNow = async () => {
    if (!profile) return;
    setTimerRunning(false);
    setSecondsLeft(presetMinutes * 60);
    const preset = FOCUS_PRESETS[presetMinutes] || {
      baseXp: 100,
      label: 'Focus Cycle',
      attrGain: 1,
    };
    const { earnedXP } = calculateEarnedXP({
      baseXp: preset.baseXp,
      level: profile.level,
      streak: profile.streak,
    });
    await applyProgressionDelta({
      xpDelta: earnedXP,
      attribute: focusAttribute,
      attributeDelta: preset.attrGain,
      actionLabel: `GRINDOS: ${presetMinutes}m ${preset.label}`,
      source: 'focus',
      advanceStreak: true,
      focusCycleIncrement: 1,
    });
  };

  const handleAllocateAttributePoint = async (attrKey: CoreAttributeKey, attrLabel: string) => {
    if (!user || !profile) return;
    const currentPrefs = preferencesRef.current;
    if (currentPrefs.unspentAttributePoints <= 0) return;

    const nextStats = {
      ...profile.stats,
      [attrKey]: (profile.stats[attrKey] || 0) + 1,
    };
    const updatedPrefs: GrindOSPreferences = {
      ...currentPrefs,
      unspentAttributePoints: currentPrefs.unspentAttributePoints - 1,
    };
    preferencesRef.current = updatedPrefs;
    setPreferences(updatedPrefs);

    try {
      await writeProgressionSync(
        user,
        {
          xp: profile.xp,
          streak: profile.streak,
          stats: nextStats,
          questsCompleted: quests.filter((q) => q.completed).length,
          bossQuestsCompleted: updatedPrefs.bossQuestsCompleted,
          focusCyclesCompleted: updatedPrefs.focusCyclesCompleted,
        },
        profile
      );
      await savePreferences(user.uid, updatedPrefs);
      await recordActivityLog(user.uid, {
        action: `GRINDOS: Allocated +1 Bonus Point to ${attrLabel}`,
        attribute: attrKey,
        xpGained: 0,
        source: 'ecosystem',
      });
    } catch (err) {
      setSystemError(formatFirestoreError(err, OperationType.WRITE, `users/${user.uid}`));
    }
  };

  const handleActivateRestDay = async () => {
    if (!user || !profile) return;
    const today = getTodayIsoDate();
    const currentPrefs = preferencesRef.current;
    if (currentPrefs.lastRestDate === today || currentPrefs.streakShields <= 0) return;

    const updatedPrefs: GrindOSPreferences = {
      ...currentPrefs,
      streakShields: currentPrefs.streakShields - 1,
      lastRestDate: today,
    };
    preferencesRef.current = updatedPrefs;
    setPreferences(updatedPrefs);
    await savePreferences(user.uid, updatedPrefs);
    await recordActivityLog(user.uid, {
      action: 'GRINDOS: Activated Streak Shield (Rest Day Protected)',
      xpGained: 0,
      source: 'ecosystem',
    });
  };

  const handlePenalty = async (amount: number, action: string) => {
    await applyProgressionDelta({
      xpDelta: -Math.abs(amount),
      attribute: 'discipline',
      attributeDelta: 0,
      actionLabel: `GRINDOS: ${action}`,
      source: 'penalty',
      advanceStreak: false,
    });
  };

  const handleSavePreferences = async (next: GrindOSPreferences) => {
    preferencesRef.current = next;
    setPreferences(next);
    if (!user) return { syncedToCloud: false };
    return savePreferences(user.uid, next);
  };

  const handleRefreshCrossNode = async () => {
    if (!user) return;
    setRefreshingCrossNode(true);
    try {
      const data = await fetchCrossNodeActivity(user.uid);
      setCrossNode(data);
    } finally {
      setRefreshingCrossNode(false);
    }
  };

  const handleDownloadLogo = () => {
    const svgData = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#3b82f6' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polygon points='13 2 3 14 12 14 11 22 21 10 12 10 13 2'></polygon></svg>`;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    canvas.width = 1024;
    canvas.height = 1024;
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, 1024, 1024);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'grindos-logo.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    };
    img.src = url;
  };

  const CallbackHandler = () => {
    const [searchParams] = useSearchParams();
    const authToken =
      searchParams.get('auth_token') ||
      searchParams.get('token') ||
      searchParams.get('custom_token');
    const passportId = searchParams.get('passport_id');
    const errorParam = searchParams.get('error');
    const errorDesc = searchParams.get('error_description');
    const cancelledParam = searchParams.get('cancelled') || searchParams.get('canceled');
    const statusParam = searchParams.get('status');
    const processedRef = useRef<string | null>(null);

    useEffect(() => {
      const key = `${passportId ?? ''}:${authToken ?? ''}:${errorParam ?? ''}:${cancelledParam ?? ''}:${statusParam ?? ''}`;
      if (processedRef.current === key) return;
      processedRef.current = key;

      let active = true;

      const processCallback = async () => {
        if (
          cancelledParam === 'true' ||
          statusParam === 'cancelled' ||
          errorParam === 'access_denied'
        ) {
          if (active) {
            setSystemError('Passport sign-in was cancelled. You can return to Passport anytime.');
            navigate('/', { replace: true });
          }
          return;
        }

        if (errorParam) {
          if (active) {
            setSystemError(`Passport authentication error: ${errorDesc || errorParam}`);
            navigate('/', { replace: true });
          }
          return;
        }

        if (authToken) {
          try {
            setLoading(true);
            const credential = await signInWithCustomToken(auth, authToken);

            if (passportId && credential.user.uid !== passportId) {
              await signOut(auth);
              throw new Error(
                'Passport identity mismatch: callback UID does not match verified session.'
              );
            }

            if (active) {
              setSystemError(null);
              navigate('/', { replace: true });
            }
          } catch (err: any) {
            console.error('Passport Auth Failed:', err);
            if (active) {
              const code = err?.code || '';
              const detail =
                code === 'auth/invalid-custom-token' ||
                code === 'auth/custom-token-mismatch'
                  ? 'Passport token is invalid or expired. Please sign in through Passport again.'
                  : err?.message || 'Unable to verify Passport authentication.';
              setSystemError(`Passport authentication failed: ${detail}`);
              setLoading(false);
              navigate('/', { replace: true });
            }
          }
          return;
        }

        await auth.authStateReady();
        if (!active) return;

        if (auth.currentUser) {
          if (passportId && auth.currentUser.uid !== passportId) {
            await signOut(auth);
            setSystemError(
              'Passport identity mismatch: signed-in session does not match callback UID.'
            );
          } else {
            setSystemError(null);
          }
          navigate('/', { replace: true });
          return;
        }

        setSystemError(
          passportId
            ? 'Invalid Passport callback state: missing verified authentication token.'
            : 'Invalid callback access: no verified Passport session was provided.'
        );
        navigate('/', { replace: true });
      };

      processCallback();
      return () => {
        active = false;
      };
    }, [authToken, passportId, errorParam, errorDesc, cancelledParam, statusParam]);

    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-6 p-6">
        <div className="relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full"
          />
          <Shield className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-indigo-500 animate-pulse" />
        </div>
        <p className="text-zinc-500 font-mono text-[10px] animate-pulse uppercase tracking-[0.2em]">
          Validating Passport Credentials...
        </p>
      </div>
    );
  };

  const DashboardContent = () => {
    const today = getTodayIsoDate();

    const radarData = useMemo(() => {
      if (!profile) return [];
      return CORE_ATTRIBUTES.map((attr) => ({
        key: attr.key,
        subject: attr.label,
        A: Math.min(100, profile.stats[attr.key] || 0),
        raw: profile.stats[attr.key] || 0,
        fullMark: 100,
      }));
    }, [profile]);

    const levelProgress = useMemo(
      () => computeLevelProgress(profile?.xp || 0),
      [profile?.xp]
    );

    const currentSector = useMemo(
      () => getSectorTierForLevel(profile?.level || 1),
      [profile?.level]
    );

    const rankProgress = useMemo(
      () =>
        computeNextRankProgress(
          profile?.level || 1,
          profile?.xp || 0,
          profile?.rank || 'Novice'
        ),
      [profile?.level, profile?.xp, profile?.rank]
    );

    const streakBonusPercent = Math.min(50, (profile?.streak || 0) * 5);

    const xpToday = useMemo(() => {
      const todayStr = new Date().toDateString();
      return activities.reduce((acc, curr) => {
        let d: Date | null = null;
        if (typeof curr.timestamp === 'number') d = new Date(curr.timestamp);
        else if (
          curr.timestamp &&
          typeof (curr.timestamp as { toDate?: () => Date }).toDate === 'function'
        ) {
          d = (curr.timestamp as { toDate: () => Date }).toDate();
        }
        return d && d.toDateString() === todayStr && curr.xpGained > 0
          ? acc + curr.xpGained
          : acc;
      }, 0);
    }, [activities]);

    if (systemError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-zinc-950 border border-rose-900/50 p-8 rounded-2xl text-center space-y-4">
            <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
            <h1 className="text-xl font-bold">System Notice</h1>
            <p className="text-zinc-400 text-sm">{systemError}</p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setSystemError(null);
                  handleLogin();
                }}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold transition-colors text-sm"
              >
                Login with Passport
              </button>
              <button
                type="button"
                onClick={() => {
                  setSystemError(null);
                  navigate('/', { replace: true });
                }}
                className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 rounded-xl font-bold transition-colors text-sm border border-zinc-800"
              >
                Return to GrindOS
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (loading) {
      return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-6 p-6">
          <div className="relative">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full shadow-[0_0_20px_rgba(59,130,246,0.3)]"
            />
            <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-blue-500 animate-pulse" />
          </div>
          <div className="text-center space-y-2">
            <p className="text-white font-bold tracking-tighter text-xl">GrindOS</p>
            <p className="text-zinc-500 font-mono text-[10px] animate-pulse uppercase tracking-[0.2em]">
              {user ? 'Synchronizing Neural Link...' : 'Booting Core Systems...'}
            </p>
          </div>
        </div>
      );
    }

    if (!user) {
      return (
        <div className="min-h-screen bg-black text-white selection:bg-blue-500/30 overflow-x-hidden">
          {/* Navigation */}
          <nav className="fixed top-0 w-full z-50 bg-black/50 backdrop-blur-xl border-b border-white/5 px-6 py-4">
            <div className="max-w-7xl mx-auto flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Zap className="w-6 h-6 text-blue-500 fill-blue-500/20" />
                <span className="font-bold tracking-tighter text-xl uppercase">GrindOS</span>
              </div>
              <div className="flex items-center gap-6">
                <a
                  href="https://starvortexai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline text-xs font-mono uppercase tracking-widest text-zinc-400 hover:text-white transition-colors"
                >
                  Mainframe
                </a>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="text-sm font-mono uppercase tracking-widest hover:text-blue-400 transition-colors"
                >
                  [ Login with Passport ]
                </button>
              </div>
            </div>
          </nav>

          {/* Hero Section */}
          <section className="relative pt-32 pb-20 px-6 overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none">
              <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full animate-pulse" />
              <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse" />
            </div>

            <div className="max-w-7xl mx-auto relative z-10">
              <div className="flex flex-col items-center text-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                  className="mb-6 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-mono uppercase tracking-[0.2em]"
                >
                  <Zap className="w-3 h-3 fill-current" />
                  StarVortexAI Ecosystem // Profile & Progression Node
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter leading-[0.85] mb-8 uppercase italic"
                >
                  Master The <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-indigo-400 to-purple-500">
                    Neural Lattice
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="max-w-2xl text-zinc-400 text-lg md:text-xl leading-relaxed mb-12"
                >
                  GrindOS is the progression engine of the StarVortexAI ecosystem.
                  Track quests, daily habits, and focus cycles to advance your global Level, Vortex Rank, and Core Attributes.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto"
                >
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="group relative px-8 py-4 bg-white text-black font-black rounded-sm overflow-hidden transition-all hover:scale-105 active:scale-95"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2 uppercase tracking-tighter italic">
                      Login with Passport{' '}
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="px-8 py-4 bg-zinc-900 text-white font-bold rounded-sm border border-zinc-800 hover:bg-zinc-800 transition-all uppercase tracking-tighter italic"
                  >
                    View Specs
                  </button>
                </motion.div>
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section id="features" className="py-24 px-6 relative">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/5 border border-white/5">
                {[
                  {
                    icon: <Target className="w-8 h-8 text-blue-500" />,
                    title: 'Quest Orchestration',
                    desc: 'Break down complex goals into executable main and side quests with real-time XP rewards.',
                  },
                  {
                    icon: <TrendingUp className="w-8 h-8 text-purple-500" />,
                    title: 'Stat Evolution',
                    desc: 'Monitor your growth across 5 core dimensions: Knowledge, Skill, Relationships, Creation, and Discipline.',
                  },
                  {
                    icon: <Shield className="w-8 h-8 text-emerald-500" />,
                    title: 'Vortex Rank Ladder',
                    desc: 'Climb from Novice (1.0x) to Sovereign (3.0x) while keeping unlocked titles synced across StarVortexAI.',
                  },
                  {
                    icon: <Layers className="w-8 h-8 text-indigo-500" />,
                    title: 'Passport Sync',
                    desc: 'Single sign-on via StarVortex Passport keeps your identity, XP, and node activity unified.',
                  },
                  {
                    icon: <Zap className="w-8 h-8 text-yellow-500" />,
                    title: 'Focus & Habits',
                    desc: 'Lock in daily habit streaks and timed focus blocks that feed directly into your global XP.',
                  },
                  {
                    icon: <History className="w-8 h-8 text-pink-500" />,
                    title: 'Cross-Node Overview',
                    desc: 'See activated StarVortexAI nodes and jump straight between Mainframe, FireInk, ExplainerX, and Chronos.',
                  },
                ].map((feature, i) => (
                  <div
                    key={i}
                    className="bg-black p-12 hover:bg-zinc-900/50 transition-colors group"
                  >
                    <div className="mb-6 group-hover:scale-110 transition-transform duration-500">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-bold mb-4 uppercase italic tracking-tight">
                      {feature.title}
                    </h3>
                    <p className="text-zinc-500 leading-relaxed text-sm">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="py-24 px-6">
            <div className="max-w-4xl mx-auto text-center bg-gradient-to-b from-zinc-900 to-black border border-white/5 p-16 rounded-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500" />
              <h2 className="text-4xl md:text-6xl font-black mb-8 uppercase italic tracking-tighter">
                Ready to <span className="text-blue-500">Level Up?</span>
              </h2>
              <p className="text-zinc-400 mb-12 text-lg">
                Connect your StarVortex Passport to manage your global profile, Vortex Rank, and daily grind.
              </p>
              <button
                type="button"
                onClick={handleLogin}
                className="px-12 py-5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-sm transition-all hover:scale-105 active:scale-95 uppercase tracking-tighter italic"
              >
                Login with Passport
              </button>
            </div>
          </section>

          {/* Footer */}
          <footer className="py-12 px-6 border-t border-white/5">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-zinc-500" />
                <span className="font-bold tracking-tighter text-zinc-500 uppercase">GrindOS</span>
              </div>
              <div className="flex gap-8 text-[10px] font-mono text-zinc-600 uppercase tracking-widest">
                <a
                  href="https://starvortexai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Mainframe
                </a>
                <a
                  href="https://passport.starvortexai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Passport
                </a>
              </div>
              <div className="text-[10px] font-mono text-zinc-700 uppercase tracking-widest">
                StarVortexAI Ecosystem // GrindOS
              </div>
            </div>
          </footer>
        </div>
      );
    }

    if (!profile) {
      return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-6 p-6">
          <div className="relative">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full"
            />
            <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-blue-500 animate-pulse" />
          </div>
          <p className="text-zinc-500 font-mono text-[10px] animate-pulse uppercase tracking-[0.2em]">
            Loading Ecosystem Profile...
          </p>
        </div>
      );
    }

    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');

    return (
      <div className="min-h-screen bg-black text-zinc-100 font-sans selection:bg-blue-500/30 overflow-x-hidden">
        <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-zinc-900 px-4 py-3 text-zinc-100">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <Zap className="w-6 h-6 text-blue-500" />
              <span className="font-bold tracking-tighter text-xl">GrindOS</span>
            </div>

            <nav className="hidden md:flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-1 rounded-lg">
              {(
                [
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'profile', label: 'Profile & Ranks' },
                  { id: 'ecosystem', label: 'Ecosystem' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap',
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white font-bold'
                      : 'text-zinc-500 hover:text-white'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-[10px] font-mono text-blue-400 uppercase tracking-wider">
                  {preferences.activeTitle || profile.rank}
                </span>
                <span className="text-sm font-bold tracking-tight">
                  {profile.displayName || profile.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleDownloadLogo}
                title="Download Logo"
                className="p-2 hover:bg-zinc-900 rounded-lg transition-colors text-zinc-500 hover:text-blue-500"
              >
                <Download className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 hover:bg-zinc-900 rounded-lg transition-colors text-zinc-500 hover:text-white"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Tabs */}
          <div className="md:hidden max-w-5xl mx-auto mt-2.5 pt-2.5 border-t border-zinc-900 flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'dashboard', label: 'Dashboard' },
                { id: 'profile', label: 'Profile & Ranks' },
                { id: 'ecosystem', label: 'Ecosystem' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-[11px] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0',
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white font-bold'
                    : 'bg-zinc-900 text-zinc-400'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8">
          {usingLocalSubcollections && activeTab === 'dashboard' && (
            <div className="bg-zinc-950 border border-amber-900/50 rounded-xl px-4 py-3 text-xs text-amber-300 font-mono">
              Quest/Habit lists are saved locally on this browser while XP, Level, Vortex Rank, Titles, and Attributes sync directly to Firestore.
            </div>
          )}

          {activeTab === 'dashboard' && (
            <>
              {/* Level & XP Section */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2 flex flex-col justify-center space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-1">
                        Current Level
                      </h2>
                      <div className="flex flex-wrap items-baseline gap-3">
                        <span className="text-7xl font-black tracking-tighter text-white tabular-nums">
                          {profile.level}
                        </span>
                        <span className="text-blue-500 font-mono text-sm uppercase tracking-widest">
                          {profile.rank}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-blue-500/30 bg-blue-950/30 text-blue-300 uppercase">
                          {currentSector.sector} · {currentSector.multiplier}x XP
                        </span>
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="flex items-center justify-end gap-2 text-orange-500">
                        <Flame className="w-4 h-4 fill-orange-500/20" />
                        <span className="font-bold tabular-nums">{profile.streak} Day Streak</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-orange-950/40 border border-orange-900/50 text-orange-300 tabular-nums">
                          +{streakBonusPercent}% XP
                        </span>
                      </div>
                      <div className="text-xs font-mono text-zinc-400 uppercase tabular-nums">
                        {levelProgress.xpInLevel.toLocaleString()} /{' '}
                        {levelProgress.xpForNextLevel.toLocaleString()} XP ·{' '}
                        {levelProgress.xpRemaining.toLocaleString()} to LV {profile.level + 1}
                      </div>
                    </div>
                  </div>

                  <ProgressBar progress={levelProgress.percent} />

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-zinc-500">
                    <span>
                      {rankProgress.isSpecialRank
                        ? `Special Rank: ${rankProgress.currentRank}`
                        : rankProgress.nextRank
                          ? `Next Rank: ${rankProgress.nextRank.name} (${rankProgress.nextRank.multiplier}x) at LV ${rankProgress.nextRank.minLevel}`
                          : 'Max Awakening Reached (3.0x XP)'}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 tabular-nums">
                        Shields: {preferences.streakShields}/3
                      </span>
                      {preferences.lastRestDate === today ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-900/50 text-emerald-400 text-[10px]">
                          Rest Protected Today
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={preferences.streakShields <= 0}
                          onClick={handleActivateRestDay}
                          className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-40 transition-colors text-[10px]"
                          title="Use 1 Streak Shield to protect today without losing your streak"
                        >
                          Use Rest Shield
                        </button>
                      )}
                      <span className="tabular-nums text-zinc-400">
                        {rankProgress.nextRank
                          ? `${rankProgress.xpToNext.toLocaleString()} XP to Sector`
                          : `${profile.xp.toLocaleString()} Total XP`}
                      </span>
                    </div>
                  </div>
                </Card>

                <Card title="Daily Stats" className="flex flex-col justify-center">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">XP Today</p>
                      <p className="text-2xl font-bold text-white tabular-nums">+{xpToday}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">Quests</p>
                      <p className="text-2xl font-bold text-white tabular-nums">
                        {quests.filter((q) => q.completed).length}/{quests.length}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">Habits</p>
                      <p className="text-2xl font-bold text-white tabular-nums">
                        {habits.filter((h) => h.lastCompletedDate === today).length}/{habits.length}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">Awards</p>
                      <p className="text-2xl font-bold text-white tabular-nums">
                        {profile.achievements}
                      </p>
                    </div>
                  </div>
                </Card>
              </section>

              {/* Quests, Habits, Focus & Attributes */}
              <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left 2 Columns */}
                <div className="lg:col-span-2 space-y-8">
                  {/* Active Quests */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" />
                        Active Quests
                      </h2>
                      <div className="flex gap-2">
                        <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2 py-1 rounded text-zinc-500 tabular-nums">
                          {quests.filter((q) => q.type === 'main').length} MAIN
                        </span>
                        <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2 py-1 rounded text-zinc-500 tabular-nums">
                          {quests.filter((q) => q.type === 'side').length} SIDE
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {quests
                        .slice()
                        .sort((a, b) => Number(a.completed) - Number(b.completed))
                        .map((quest) => (
                          <motion.div
                            layout
                            key={quest.id}
                            className={cn(
                              'group flex items-center justify-between p-4 rounded-xl border transition-all',
                              quest.completed
                                ? 'bg-zinc-950/50 border-zinc-900 opacity-50'
                                : 'bg-zinc-900/30 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50'
                            )}
                          >
                            <div className="flex items-center gap-4 min-w-0">
                              <div
                                className={cn(
                                  'w-10 h-10 rounded-lg flex items-center justify-center border shrink-0',
                                  quest.completed
                                    ? 'bg-zinc-900 border-zinc-800'
                                    : 'bg-zinc-800 border-zinc-700'
                                )}
                              >
                                {quest.category === 'study' && (
                                  <BookOpen className="w-5 h-5 text-blue-400" />
                                )}
                                {quest.category === 'physical' && (
                                  <Dumbbell className="w-5 h-5 text-emerald-400" />
                                )}
                                {quest.category === 'home' && (
                                  <Home className="w-5 h-5 text-rose-400" />
                                )}
                                {quest.category === 'social' && (
                                  <Users className="w-5 h-5 text-pink-400" />
                                )}
                                {quest.category === 'project' && (
                                  <Code className="w-5 h-5 text-purple-400" />
                                )}
                                {quest.category === 'productivity' && (
                                  <ListChecks className="w-5 h-5 text-orange-400" />
                                )}
                                {quest.category === 'creative' && (
                                  <Star className="w-5 h-5 text-indigo-400" />
                                )}
                                {(quest.category === 'custom' ||
                                  ![
                                    'study',
                                    'physical',
                                    'home',
                                    'social',
                                    'project',
                                    'productivity',
                                    'creative',
                                  ].includes(quest.category)) && (
                                  <Zap className="w-5 h-5 text-yellow-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4
                                  className={cn(
                                    'font-medium truncate',
                                    quest.completed && 'line-through text-zinc-600'
                                  )}
                                >
                                  {quest.title}
                                </h4>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  <XPBadge
                                    amount={
                                      calculateEarnedXP({
                                        baseXp: quest.xpReward,
                                        level: profile.level,
                                        streak: profile.streak,
                                      }).earnedXP
                                    }
                                  />
                                  <span
                                    className={cn(
                                      'text-[10px] font-mono px-1.5 py-0.5 rounded border uppercase',
                                      quest.tier === 'boss'
                                        ? 'text-amber-400 border-amber-500/40 bg-amber-950/30'
                                        : quest.tier === 'focus'
                                          ? 'text-purple-400 border-purple-500/40 bg-purple-950/30'
                                          : 'text-blue-400 border-blue-500/30 bg-blue-950/20'
                                    )}
                                  >
                                    {QUEST_TIERS[quest.tier || 'daily'].shortLabel}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-500 uppercase">
                                    {quest.xpReward} base · {quest.attribute}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {!quest.completed ? (
                              <div className="flex gap-2 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                                <button
                                  type="button"
                                  onClick={() => deleteQuest(quest.id)}
                                  className="p-2 bg-zinc-800 text-zinc-500 hover:text-rose-500 rounded-lg transition-all"
                                  title="Delete Quest"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleQuest(quest, true)}
                                  className="p-2 bg-orange-500/10 text-orange-500 border border-orange-500/20 rounded-lg hover:bg-orange-500 hover:text-white transition-all text-xs font-bold"
                                  title="Discipline Bonus (+25 Base XP)"
                                >
                                  <Flame className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleQuest(quest, false)}
                                  className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-all"
                                  title="Complete Quest"
                                >
                                  <CheckCircle2 className="w-5 h-5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => resetQuest(quest.id)}
                                  className="p-2 bg-zinc-800 text-zinc-500 hover:text-blue-500 rounded-lg transition-all"
                                  title="Reset Quest"
                                >
                                  <History className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteQuest(quest.id)}
                                  className="p-2 bg-zinc-800 text-zinc-500 hover:text-rose-500 rounded-lg transition-all"
                                  title="Delete Quest"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                              </div>
                            )}
                          </motion.div>
                        ))}

                      <button
                        type="button"
                        onClick={() => setIsAddingQuest(true)}
                        className="w-full py-4 border-2 border-dashed border-zinc-800 rounded-xl text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 transition-all flex items-center justify-center gap-2 group"
                      >
                        <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                        <span className="text-sm font-medium">Add Quest</span>
                      </button>
                    </div>
                  </div>

                  {/* Daily Habits */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold flex items-center gap-2">
                        <Flame className="w-5 h-5 text-orange-500" />
                        Daily Habits
                      </h2>
                      <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2 py-1 rounded text-zinc-500 tabular-nums">
                        {habits.filter((h) => h.lastCompletedDate === today).length}/{habits.length} DONE
                      </span>
                    </div>

                    <div className="space-y-3">
                      {habits.map((habit) => {
                        const doneToday = habit.lastCompletedDate === today;
                        return (
                          <div
                            key={habit.id}
                            className={cn(
                              'flex items-center justify-between p-4 rounded-xl border transition-all',
                              doneToday
                                ? 'bg-zinc-950/60 border-zinc-900 opacity-70'
                                : 'bg-zinc-900/30 border-zinc-800 hover:border-zinc-700'
                            )}
                          >
                            <div className="min-w-0">
                              <h4 className="font-medium text-white truncate">{habit.title}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                <XPBadge
                                  amount={
                                    calculateEarnedXP({
                                      baseXp: habit.xpReward,
                                      level: profile.level,
                                      streak: profile.streak,
                                    }).earnedXP
                                  }
                                />
                                <span className="text-[10px] font-mono text-zinc-500 uppercase tabular-nums">
                                  {habit.attribute} · {habit.streak}d streak
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={doneToday}
                                onClick={() => handleCheckInHabit(habit)}
                                className={cn(
                                  'px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all',
                                  doneToday
                                    ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/50 cursor-default'
                                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                )}
                              >
                                {doneToday ? 'Done' : 'Check In'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteHabit(habit.id)}
                                className="p-2 bg-zinc-800 text-zinc-500 hover:text-rose-500 rounded-lg transition-all"
                                title="Delete Habit"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => setIsAddingHabit(true)}
                        className="w-full py-3.5 border-2 border-dashed border-zinc-800 rounded-xl text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 transition-all flex items-center justify-center gap-2 group"
                      >
                        <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                        <span className="text-sm font-medium">Add Habit</span>
                      </button>
                    </div>
                  </div>

                  {/* Focus Cycle Card */}
                  <Card title="Focus Cycle">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl">
                          <Timer className="w-6 h-6 text-blue-500" />
                        </div>
                        <div>
                          <div className="text-4xl font-black font-mono tracking-tight text-white tabular-nums">
                            {mm}:{ss}
                          </div>
                          <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-0.5">
                            +
                            {
                              calculateEarnedXP({
                                baseXp: (FOCUS_PRESETS[presetMinutes] || { baseXp: 100 }).baseXp,
                                level: profile.level,
                                streak: profile.streak,
                              }).earnedXP
                            }{' '}
                            XP ({(FOCUS_PRESETS[presetMinutes] || { label: 'Focus' }).label}) ·{' '}
                            {focusAttribute}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {[25, 45, 90].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              setTimerRunning(false);
                              setPresetMinutes(mins);
                              setSecondsLeft(mins * 60);
                            }}
                            className={cn(
                              'px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors',
                              presetMinutes === mins
                                ? 'bg-blue-600 border-blue-500 text-white'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                            )}
                          >
                            {mins}m
                          </button>
                        ))}
                        <select
                          aria-label="Focus Attribute"
                          value={focusAttribute}
                          onChange={(e) => setFocusAttribute(e.target.value as CoreAttributeKey)}
                          className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                        >
                          {CORE_ATTRIBUTES.map((attr) => (
                            <option key={attr.key} value={attr.key}>
                              {attr.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setTimerRunning((r) => !r)}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                        >
                          {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          {timerRunning ? 'Pause' : 'Start'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTimerRunning(false);
                            setSecondsLeft(presetMinutes * 60);
                          }}
                          className="p-2 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white rounded-lg"
                          title="Reset Timer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleLogFocusNow}
                          className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-bold rounded-lg transition-colors"
                        >
                          Log Complete
                        </button>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Right Column: Attributes, Activity Log, Penalties */}
                <div className="space-y-8">
                  <Card title="Attributes">
                    {preferences.unspentAttributePoints > 0 && (
                      <div className="mb-4 px-3 py-2 rounded-lg bg-blue-950/30 border border-blue-500/40 flex items-center justify-between">
                        <span className="text-[11px] font-mono text-blue-300 uppercase tracking-wider">
                          Level-Up Points Available
                        </span>
                        <span className="text-xs font-mono font-bold text-white px-2 py-0.5 rounded bg-blue-600 tabular-nums">
                          +{preferences.unspentAttributePoints}
                        </span>
                      </div>
                    )}
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                          <PolarGrid stroke="#27272a" />
                          <PolarAngleAxis
                            dataKey="subject"
                            tick={{ fill: '#71717a', fontSize: 10 }}
                          />
                          <Radar
                            name="Stats"
                            dataKey="A"
                            stroke="#3b82f6"
                            fill="#3b82f6"
                            fillOpacity={0.3}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-3 mt-4">
                      {radarData.map((stat) => (
                        <div key={stat.subject} className="flex items-center justify-between text-xs gap-2">
                          <span className="text-zinc-500 font-mono uppercase">{stat.subject}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white tabular-nums">{stat.raw}</span>
                            {preferences.unspentAttributePoints > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleAllocateAttributePoint(stat.key, stat.subject)
                                }
                                className="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-mono font-bold rounded transition-colors"
                                title={`Allocate +1 Bonus Point to ${stat.subject}`}
                              >
                                +1
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card title="Activity Log">
                    <div className="space-y-4">
                      {activities.slice(0, 8).map((activity) => (
                        <div key={activity.id} className="flex items-start justify-between gap-4">
                          <div className="flex gap-3 min-w-0">
                            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm text-zinc-300 leading-tight truncate">
                                {activity.action}
                              </p>
                              <p className="text-[10px] text-zinc-600 font-mono mt-0.5 tabular-nums">
                                {formatActivityTime(activity.timestamp)}
                              </p>
                            </div>
                          </div>
                          <XPBadge amount={activity.xpGained} />
                        </div>
                      ))}
                      {activities.length === 0 && (
                        <p className="text-center text-zinc-600 text-xs py-4 italic">
                          No recent activity detected.
                        </p>
                      )}
                    </div>
                  </Card>

                  <Card title="System Penalties" className="border-rose-900/20 bg-rose-950/5">
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => handlePenalty(30, 'Procrastinated Day')}
                        className="w-full flex items-center justify-between p-3 rounded-lg bg-rose-950/20 border border-rose-900/30 hover:bg-rose-900/30 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <AlertCircle className="w-4 h-4 text-rose-500" />
                          <span className="text-xs font-medium text-rose-200">Procrastinated</span>
                        </div>
                        <span className="text-xs font-mono text-rose-500 tabular-nums">-30 XP</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePenalty(40, 'Avoided Responsibility')}
                        className="w-full flex items-center justify-between p-3 rounded-lg bg-rose-950/20 border border-rose-900/30 hover:bg-rose-900/30 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <ShieldAlert className="w-4 h-4 text-rose-500" />
                          <span className="text-xs font-medium text-rose-200">Avoided Duty</span>
                        </div>
                        <span className="text-xs font-mono text-rose-500 tabular-nums">-40 XP</span>
                      </button>
                    </div>
                  </Card>
                </div>
              </section>
            </>
          )}

          {activeTab === 'profile' && (
            <ProfileRanksTab
              profile={profile}
              preferences={preferences}
              questsCompletedCount={quests.filter((q) => q.completed).length}
              onSavePreferences={handleSavePreferences}
            />
          )}

          {activeTab === 'ecosystem' && (
            <EcosystemTab
              profile={profile}
              crossNode={crossNode}
              refreshing={refreshingCrossNode}
              onRefreshCrossNode={handleRefreshCrossNode}
            />
          )}
        </main>

        {/* Level Up / Rank Up Overlay */}
        <AnimatePresence>
          {levelUpBanner && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLevelUpBanner(null)}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-xl cursor-pointer p-6"
            >
              <motion.div
                initial={{ scale: 0.5, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="text-center space-y-3"
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 0.5, repeat: 2 }}
                  className="inline-block p-6 bg-blue-500 rounded-full shadow-[0_0_50px_rgba(59,130,246,0.5)] mb-4"
                >
                  <TrendingUp className="w-16 h-16 text-white" />
                </motion.div>
                <h2 className="text-6xl font-black tracking-tighter text-white">
                  {levelUpBanner.rankChanged ? 'RANK UP!' : 'LEVEL UP!'}
                </h2>
                <p className="text-blue-400 font-mono uppercase tracking-[0.25em] text-xl">
                  Level {levelUpBanner.level} · {levelUpBanner.rank}
                </p>
                <p className="text-emerald-400 font-mono text-xs uppercase tracking-widest">
                  +{levelUpBanner.pointsGained} Attribute Point Ready to Allocate
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* XP Floating Feedback */}
        <AnimatePresence>
          {xpFeedback && (
            <motion.div
              key={xpFeedback.id}
              initial={{ opacity: 0, y: 20, x: '-50%' }}
              animate={{ opacity: 1, y: -40, x: '-50%' }}
              exit={{ opacity: 0 }}
              className={cn(
                'fixed bottom-10 left-1/2 z-[90] font-black text-2xl tracking-tighter tabular-nums',
                xpFeedback.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
              )}
            >
              {xpFeedback.amount >= 0 ? `+${xpFeedback.amount}` : xpFeedback.amount} XP
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add Quest Modal */}
        <AnimatePresence>
          {isAddingQuest && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-zinc-950 border border-zinc-800 p-8 rounded-2xl w-full max-w-md shadow-2xl"
              >
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-blue-500" />
                  New Quest
                </h3>
                <form onSubmit={handleAddQuest} className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      Quest Tier
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['daily', 'focus', 'boss'] as QuestTier[]).map((tierKey) => {
                        const cfg = QUEST_TIERS[tierKey];
                        return (
                          <button
                            key={tierKey}
                            type="button"
                            onClick={() =>
                              setNewQuest({
                                ...newQuest,
                                tier: tierKey,
                                xp: cfg.defaultXp,
                                type: tierKey === 'boss' ? 'main' : newQuest.type,
                              })
                            }
                            className={cn(
                              'py-2 px-2 rounded-lg text-[11px] font-mono font-bold border transition-all uppercase',
                              newQuest.tier === tierKey
                                ? tierKey === 'boss'
                                  ? 'bg-amber-600 border-amber-500 text-white'
                                  : tierKey === 'focus'
                                    ? 'bg-purple-600 border-purple-500 text-white'
                                    : 'bg-blue-600 border-blue-500 text-white'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                            )}
                          >
                            {cfg.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] font-mono text-zinc-500">
                      {QUEST_TIERS[newQuest.tier].description}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      Quest Title
                    </label>
                    <input
                      autoFocus
                      required
                      type="text"
                      value={newQuest.title}
                      onChange={(e) => setNewQuest({ ...newQuest, title: e.target.value })}
                      placeholder="e.g. Finish Chapter 4 or Ship Feature"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                        Base XP ({QUEST_TIERS[newQuest.tier].minXp}–{QUEST_TIERS[newQuest.tier].maxXp})
                      </label>
                      <input
                        required
                        type="number"
                        min={QUEST_TIERS[newQuest.tier].minXp}
                        max={QUEST_TIERS[newQuest.tier].maxXp}
                        value={newQuest.xp}
                        onChange={(e) =>
                          setNewQuest({
                            ...newQuest,
                            xp:
                              parseInt(e.target.value, 10) ||
                              QUEST_TIERS[newQuest.tier].defaultXp,
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                        Category
                      </label>
                      <select
                        value={newQuest.category}
                        onChange={(e) => setNewQuest({ ...newQuest, category: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none"
                      >
                        <option value="study">Study (Knowledge)</option>
                        <option value="physical">Physical (Skill)</option>
                        <option value="home">Home (Relationships)</option>
                        <option value="social">Social (Relationships)</option>
                        <option value="project">Project (Creation)</option>
                        <option value="productivity">Productivity (Discipline)</option>
                        <option value="creative">Creative (Creation)</option>
                        <option value="custom">Custom (Discipline)</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-900/70 border border-zinc-800 text-[11px] font-mono">
                    <span className="text-zinc-400">Multiplied Yield</span>
                    <span className="text-emerald-400 font-bold tabular-nums">
                      +
                      {
                        calculateEarnedXP({
                          baseXp: Math.max(
                            QUEST_TIERS[newQuest.tier].minXp,
                            Math.min(QUEST_TIERS[newQuest.tier].maxXp, Number(newQuest.xp) || 75)
                          ),
                          level: profile.level,
                          streak: profile.streak,
                        }).earnedXP
                      }{' '}
                      XP
                    </span>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      Quest Slot
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewQuest({ ...newQuest, type: 'main' })}
                        className={cn(
                          'py-2 rounded-lg text-xs font-bold border transition-all',
                          newQuest.type === 'main'
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        )}
                      >
                        Main Quest
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewQuest({ ...newQuest, type: 'side' })}
                        className={cn(
                          'py-2 rounded-lg text-xs font-bold border transition-all',
                          newQuest.type === 'side'
                            ? 'bg-purple-600 border-purple-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                        )}
                      >
                        Side Quest
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingQuest(false)}
                      className="flex-1 py-3 bg-zinc-900 text-zinc-400 font-bold rounded-lg hover:bg-zinc-800 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)]"
                    >
                      Initialize
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add Habit Modal */}
        <AnimatePresence>
          {isAddingHabit && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-zinc-950 border border-zinc-800 p-8 rounded-2xl w-full max-w-md shadow-2xl"
              >
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500" />
                  New Daily Habit
                </h3>
                <form onSubmit={handleAddHabit} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      Habit Name
                    </label>
                    <input
                      autoFocus
                      required
                      type="text"
                      value={newHabit.title}
                      onChange={(e) => setNewHabit({ ...newHabit, title: e.target.value })}
                      placeholder="e.g. 30m Deep Work"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                        Base XP (25–150)
                      </label>
                      <input
                        required
                        type="number"
                        min={25}
                        max={150}
                        value={newHabit.xp}
                        onChange={(e) =>
                          setNewHabit({ ...newHabit, xp: parseInt(e.target.value, 10) || 50 })
                        }
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                        Attribute
                      </label>
                      <select
                        value={newHabit.attribute}
                        onChange={(e) =>
                          setNewHabit({
                            ...newHabit,
                            attribute: e.target.value as CoreAttributeKey,
                          })
                        }
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors appearance-none"
                      >
                        {CORE_ATTRIBUTES.map((attr) => (
                          <option key={attr.key} value={attr.key}>
                            {attr.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsAddingHabit(false)}
                      className="flex-1 py-3 bg-zinc-900 text-zinc-400 font-bold rounded-lg hover:bg-zinc-800 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)]"
                    >
                      Save Habit
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="max-w-5xl mx-auto p-8 border-t border-zinc-900 flex flex-wrap items-center justify-between gap-4">
          <p className="text-zinc-600 text-[10px] font-mono uppercase tracking-widest">
            GrindOS // StarVortexAI Profile & Progression Manager
          </p>
          <div className="flex items-center gap-6 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
            <a
              href="https://starvortexai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Mainframe
            </a>
            <a
              href="https://passport.starvortexai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Passport
            </a>
          </div>
        </footer>
      </div>
    );
  };

  return (
    <Routes>
      <Route path="/passport-login-success" element={<CallbackHandler />} />
      <Route path="/callback" element={<CallbackHandler />} />
      <Route path="/" element={<DashboardContent />} />
      <Route
        path="*"
        element={
          <div className="min-h-screen bg-black text-white flex items-center justify-center font-mono uppercase tracking-widest text-xs">
            404 // Route Not Found in GrindOS
          </div>
        }
      />
    </Routes>
  );
}
