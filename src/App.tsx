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
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Layers,
  LogOut,
  Shield,
  ShieldAlert,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { auth, db } from './firebase';
import {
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
  computeLevel,
  computeVortexRank,
  getTodayIsoDate,
  getYesterdayIsoDate,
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
} from './types/ecosystem';
import { OverviewTab } from './components/OverviewTab';
import { QuestsHabitsTab } from './components/QuestsHabitsTab';
import { ProfileRanksTab } from './components/ProfileRanksTab';
import { EcosystemTab } from './components/EcosystemTab';

type WorkspaceTab = 'overview' | 'quests' | 'profile' | 'ecosystem';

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
    return 'Firestore permission denied while syncing your StarVortexAI profile. Please verify your Passport session and try signing in again.';
  }
  return message;
}

const DEFAULT_PREFERENCES: GrindOSPreferences = {
  bio: '',
  focusMode: 'Balanced',
  activeTitle: 'Novice',
  dailyFocusTarget: 2,
  lastStreakDate: null,
};

const DEFAULT_CROSS_NODE: CrossNodeActivity = {
  fireink: { available: false },
  chronos: { available: false },
};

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

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshingCrossNode, setRefreshingCrossNode] = useState(false);
  const [systemError, setSystemError] = useState<string | null>(null);
  const [xpBanner, setXpBanner] = useState<{ amount: number; label: string } | null>(null);
  const [levelUpToast, setLevelUpToast] = useState<{ level: number; rank: string } | null>(null);

  const prevLevelRef = useRef<number | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  const handleLogin = useCallback(() => {
    const redirectUri = encodeURIComponent(`${window.location.origin}/passport-login-success`);
    window.location.href = `https://passport.starvortexai.com/starvortex-login?client_id=GrindOS&redirect_uri=${redirectUri}`;
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      localStorage.removeItem('passport_session');
      syncedUidRef.current = null;
      prevLevelRef.current = null;
      setSystemError(null);
      setProfile(null);
      setQuests([]);
      setHabits([]);
      setActivities([]);
      setCrossNode(DEFAULT_CROSS_NODE);
      setPreferences(DEFAULT_PREFERENCES);
      setActiveTab('overview');
      await signOut(auth);
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        syncedUidRef.current = null;
        prevLevelRef.current = null;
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

  // Live Firestore subscriptions for /users/{uid}, subcollections, preferences, and cross-node telemetry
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
          const level = typeof raw.level === 'number' ? raw.level : computeLevel(xp);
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
            setLevelUpToast({ level: nextProfile.level, rank: nextProfile.rank });
            window.setTimeout(() => setLevelUpToast(null), 4000);
          }
          prevLevelRef.current = nextProfile.level;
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

  const showXpFeedback = useCallback((amount: number, label: string) => {
    setXpBanner({ amount, label });
    window.setTimeout(() => setXpBanner(null), 2600);
  }, []);

  const applyProgressionDelta = useCallback(
    async (opts: {
      xpDelta: number;
      attribute?: CoreAttributeKey;
      attributeDelta?: number;
      actionLabel: string;
      source: ActivityLog['source'];
      advanceStreak?: boolean;
      questsCompletedOverride?: number;
    }) => {
      if (!user || !profile) return;

      const nextXp = Math.max(0, profile.xp + opts.xpDelta);
      const nextStats = { ...profile.stats };
      if (opts.attribute) {
        const delta = opts.attributeDelta ?? 1;
        nextStats[opts.attribute] = Math.max(0, (nextStats[opts.attribute] || 0) + delta);
      }

      const today = getTodayIsoDate();
      const yesterday = getYesterdayIsoDate();
      let nextStreak = profile.streak;
      let updatedPrefs = preferences;

      if (opts.advanceStreak && preferences.lastStreakDate !== today) {
        if (preferences.lastStreakDate === yesterday || profile.streak === 0) {
          nextStreak = profile.streak + 1;
        } else {
          nextStreak = 1;
        }
        updatedPrefs = { ...preferences, lastStreakDate: today };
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
          },
          profile
        );

        await recordActivityLog(user.uid, {
          action: opts.actionLabel,
          attribute: opts.attribute,
          xpGained: opts.xpDelta,
          source: opts.source,
        });

        showXpFeedback(opts.xpDelta, opts.actionLabel);
      } catch (err) {
        setSystemError(formatFirestoreError(err, OperationType.WRITE, `users/${user.uid}`));
      }
    },
    [user, profile, preferences, quests, showXpFeedback]
  );

  const handleCompleteQuest = useCallback(
    async (quest: Quest, bonus = false) => {
      if (!user || !profile || quest.completed) return;
      const totalXp = bonus ? quest.xpReward + 15 : quest.xpReward;
      await setQuestCompletedState(user.uid, quest.id, true);
      const completedCount = quests.filter((q) => q.completed).length + 1;
      await applyProgressionDelta({
        xpDelta: totalXp,
        attribute: quest.attribute,
        attributeDelta: bonus ? 2 : 1,
        actionLabel: bonus ? `${quest.title} (+Discipline Bonus)` : quest.title,
        source: 'quest',
        advanceStreak: true,
        questsCompletedOverride: completedCount,
      });
    },
    [user, profile, quests, applyProgressionDelta]
  );

  const handleResetQuest = useCallback(
    async (quest: Quest) => {
      if (!user) return;
      await setQuestCompletedState(user.uid, quest.id, false);
    },
    [user]
  );

  const handleCreateQuest = useCallback(
    async (input: {
      title: string;
      type: 'main' | 'side';
      category: string;
      attribute: CoreAttributeKey;
      xpReward: number;
    }) => {
      if (!user) return;
      await createQuestItem(user.uid, input);
    },
    [user]
  );

  const handleDeleteQuest = useCallback(
    async (questId: string) => {
      if (!user) return;
      await removeQuestItem(user.uid, questId);
    },
    [user]
  );

  const handleCreateHabit = useCallback(
    async (input: {
      title: string;
      attribute: CoreAttributeKey;
      xpReward: number;
      frequency: 'daily' | 'weekly';
    }) => {
      if (!user) return;
      await createHabitItem(user.uid, input);
    },
    [user]
  );

  const handleCheckInHabit = useCallback(
    async (habit: Habit) => {
      if (!user) return;
      const today = getTodayIsoDate();
      if (habit.lastCompletedDate === today) return;
      const yesterday = getYesterdayIsoDate();
      const nextHabitStreak =
        habit.lastCompletedDate === yesterday ? habit.streak + 1 : 1;

      await updateHabitCompletion(user.uid, habit.id, nextHabitStreak, today);
      await applyProgressionDelta({
        xpDelta: habit.xpReward,
        attribute: habit.attribute,
        attributeDelta: 1,
        actionLabel: `Habit: ${habit.title}`,
        source: 'habit',
        advanceStreak: true,
      });
    },
    [user, applyProgressionDelta]
  );

  const handleDeleteHabit = useCallback(
    async (habitId: string) => {
      if (!user) return;
      await removeHabitItem(user.uid, habitId);
    },
    [user]
  );

  const handleCompleteFocusCycle = useCallback(
    async (minutes: number, attribute: CoreAttributeKey) => {
      const xpAward = Math.max(15, minutes);
      await applyProgressionDelta({
        xpDelta: xpAward,
        attribute,
        attributeDelta: 1,
        actionLabel: `Completed ${minutes}m Focus Cycle`,
        source: 'focus',
        advanceStreak: true,
      });
    },
    [applyProgressionDelta]
  );

  const handleLogSetback = useCallback(
    async (amount: number, reason: string) => {
      await applyProgressionDelta({
        xpDelta: -Math.abs(amount),
        attribute: 'discipline',
        attributeDelta: 0,
        actionLabel: reason,
        source: 'penalty',
        advanceStreak: false,
      });
    },
    [applyProgressionDelta]
  );

  const handleSavePreferences = useCallback(
    async (next: GrindOSPreferences) => {
      setPreferences(next);
      if (!user) return { syncedToCloud: false };
      return savePreferences(user.uid, next);
    },
    [user]
  );

  const handleRefreshCrossNode = useCallback(async () => {
    if (!user) return;
    setRefreshingCrossNode(true);
    try {
      const data = await fetchCrossNodeActivity(user.uid);
      setCrossNode(data);
    } finally {
      setRefreshingCrossNode(false);
    }
  }, [user]);

  const CallbackHandler = () => {
    const [searchParams] = useSearchParams();
    const authToken =
      searchParams.get('auth_token') ||
      searchParams.get('token') ||
      searchParams.get('custom_token');
    const passportId = searchParams.get('passport_id');
    const errorParam = searchParams.get('error');
    const errorDesc = searchParams.get('error_description');
    const cancelledParam =
      searchParams.get('cancelled') || searchParams.get('canceled');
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
            setSystemError(
              'Passport sign-in was cancelled. Click Login with Passport whenever you are ready.'
            );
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

        // If Passport redirected without an explicit auth_token, verify whether Firebase already holds a valid session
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
            : 'No verified Passport session found. Please sign in through Passport.'
        );
        navigate('/', { replace: true });
      };

      processCallback();
      return () => {
        active = false;
      };
    }, [authToken, passportId, errorParam, errorDesc, cancelledParam, statusParam]);

    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-5 p-6">
        <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-center space-y-1">
          <p className="text-sm font-semibold text-white">Verifying Passport Session</p>
          <p className="text-xs text-slate-400">
            Syncing your StarVortexAI identity with GrindOS...
          </p>
        </div>
      </div>
    );
  };

  const MainWorkspace = () => {
    const questsCompletedCount = useMemo(
      () => quests.filter((q) => q.completed).length,
      [quests]
    );

    if (systemError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-rose-800/60 rounded-xl p-8 space-y-5">
            <div className="flex items-center gap-3 text-rose-400">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-semibold text-white">Authentication Notice</h1>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{systemError}</p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSystemError(null);
                  handleLogin();
                }}
                className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Login with Passport
              </button>
              <button
                type="button"
                onClick={() => {
                  setSystemError(null);
                  navigate('/', { replace: true });
                }}
                className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (loading) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4 p-6">
          <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-300">
            {user ? 'Loading your StarVortexAI profile...' : 'Starting GrindOS...'}
          </p>
        </div>
      );
    }

    if (!user) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
          {/* Top Bar (3-zone contract) */}
          <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
            <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
              <a
                href="/"
                className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                <Zap className="w-5 h-5 text-blue-500" />
                GrindOS
              </a>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
                <a href="#progression" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  Progression
                </a>
                <a href="#attributes" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  Attributes
                </a>
                <a href="#ecosystem" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  Ecosystem
                </a>
                <a
                  href="https://starvortexai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Mainframe
                </a>
              </nav>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={handleLogin}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Login with Passport
                </button>
              </div>
            </div>
          </header>

          {/* Hero */}
          <main className="flex-1">
            <section className="max-w-6xl mx-auto px-6 py-20 lg:py-28">
              <div className="max-w-3xl space-y-6">
                <p className="text-xs font-semibold text-blue-400 tracking-wide">
                  StarVortexAI Productivity & Profile Node
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1] text-balance">
                  Your central profile, XP, and Vortex Rank manager.
                </h1>
                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                  GrindOS unifies your daily quests, recurring habits, and focus cycles into a single StarVortexAI progression record—syncing your Level, Vortex Rank, Titles, and Core Attributes in real time.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={handleLogin}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    Login with Passport
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="https://starvortexai.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    StarVortexAI Mainframe
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </section>

            {/* Core Progression & Attributes */}
            <section id="progression" className="border-t border-slate-800/80 bg-slate-900/30">
              <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-2">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                  <h2 className="text-base font-semibold text-white">Unified XP & Leveling</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Every completed quest, daily habit check-in, and focus cycle advances your global StarVortexAI Level and Rank.
                  </p>
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <h2 className="text-base font-semibold text-white">Vortex Rank & Titles</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Progress from Novice through Visionary while preserving special ecosystem ranks and unlocked titles.
                  </p>
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-2">
                  <Layers className="w-5 h-5 text-blue-400" />
                  <h2 className="text-base font-semibold text-white">Cross-Node Sync</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Sign in once with Passport to keep Mainframe, FireInk, ExplainerX, Chronos, and GrindOS aligned.
                  </p>
                </div>
              </div>
            </section>

            {/* 5 Core Attributes */}
            <section id="attributes" className="border-t border-slate-800/80">
              <div className="max-w-6xl mx-auto px-6 py-16 space-y-8">
                <div>
                  <h2 className="text-2xl font-bold text-white">Five Core Attributes</h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Balanced personal growth tracked across every productivity action.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {CORE_ATTRIBUTES.map((attr) => (
                    <div
                      key={attr.key}
                      className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-1.5"
                    >
                      <h3 className="text-sm font-semibold text-white">{attr.label}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{attr.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Ecosystem */}
            <section id="ecosystem" className="border-t border-slate-800/80 bg-slate-900/30">
              <div className="max-w-6xl mx-auto px-6 py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="space-y-2 max-w-xl">
                  <h2 className="text-2xl font-bold text-white">One StarVortexAI Identity</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Authentication is handled exclusively by StarVortex Passport. No separate GrindOS password or duplicate registration required.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
                >
                  Login with Passport
                </button>
              </div>
            </section>
          </main>

          <footer className="border-t border-slate-800/80 py-6 px-6">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
              <span>GrindOS · StarVortexAI Ecosystem</span>
              <div className="flex items-center gap-6">
                <a
                  href="https://starvortexai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-300 transition-colors"
                >
                  Mainframe
                </a>
                <a
                  href="https://passport.starvortexai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-300 transition-colors"
                >
                  Passport
                </a>
              </div>
            </div>
          </footer>
        </div>
      );
    }

    if (!profile) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4 p-6">
          <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-300">
            Initializing your StarVortexAI profile...
          </p>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        {/* Authenticated Top Navigation (3-zone contract) */}
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <Zap className="w-5 h-5 text-blue-500" />
              GrindOS
            </button>

            <nav className="hidden md:flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'quests', label: 'Quests & Habits' },
                  { id: 'profile', label: 'Profile & Ranks' },
                  { id: 'ecosystem', label: 'Ecosystem' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-white truncate max-w-[160px]">
                  {profile.displayName || profile.email}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {profile.rank} · Lv {profile.level}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'quests', label: 'Quests & Habits' },
                { id: 'profile', label: 'Profile & Ranks' },
                { id: 'ecosystem', label: 'Ecosystem' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Active Workspace Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          {activeTab === 'overview' && (
            <OverviewTab
              profile={profile}
              preferences={preferences}
              quests={quests}
              habits={habits}
              activities={activities}
              onCompleteQuest={handleCompleteQuest}
              onCheckInHabit={handleCheckInHabit}
              onCompleteFocusCycle={handleCompleteFocusCycle}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'quests' && (
            <QuestsHabitsTab
              quests={quests}
              habits={habits}
              usingLocalSubcollections={usingLocalSubcollections}
              onCreateQuest={handleCreateQuest}
              onCompleteQuest={handleCompleteQuest}
              onResetQuest={handleResetQuest}
              onDeleteQuest={handleDeleteQuest}
              onCreateHabit={handleCreateHabit}
              onCheckInHabit={handleCheckInHabit}
              onDeleteHabit={handleDeleteHabit}
              onLogSetback={handleLogSetback}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileRanksTab
              profile={profile}
              preferences={preferences}
              questsCompletedCount={questsCompletedCount}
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

        {/* Footer */}
        <footer className="border-t border-slate-800/80 py-5 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>GrindOS · StarVortexAI Profile & Progression Manager</span>
            <div className="flex items-center gap-6">
              <a
                href="https://starvortexai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-300 transition-colors"
              >
                Mainframe
              </a>
              <a
                href="https://passport.starvortexai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-300 transition-colors"
              >
                Passport
              </a>
            </div>
          </div>
        </footer>

        {/* XP Notification Toast */}
        {xpBanner && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 shadow-xl flex items-center gap-3">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                xpBanner.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            />
            <div className="text-xs">
              <span
                className={`font-mono font-semibold tabular-nums ${
                  xpBanner.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {xpBanner.amount >= 0 ? `+${xpBanner.amount}` : xpBanner.amount} XP
              </span>
              <span className="text-slate-300 ml-2">{xpBanner.label}</span>
            </div>
          </div>
        )}

        {/* Level Up Banner */}
        {levelUpToast && (
          <div className="fixed bottom-20 right-6 z-50 bg-blue-950/95 border border-blue-500/60 rounded-xl px-5 py-4 shadow-xl flex items-center gap-3">
            <Shield className="w-5 h-5 text-blue-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">
                Reached Level {levelUpToast.level}
              </p>
              <p className="text-xs text-blue-300">
                Vortex Rank: {levelUpToast.rank}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Routes>
      <Route path="/passport-login-success" element={<CallbackHandler />} />
      <Route path="/callback" element={<CallbackHandler />} />
      <Route path="/" element={<MainWorkspace />} />
      <Route
        path="*"
        element={
          <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-xl font-semibold text-white">Page Not Found</h1>
            <p className="text-sm text-slate-400">
              The requested GrindOS route does not exist.
            </p>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Return to GrindOS
            </button>
          </div>
        }
      />
    </Routes>
  );
}
