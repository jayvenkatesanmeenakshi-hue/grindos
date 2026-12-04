import { User as FirebaseUser } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  CoreStats,
  CrossNodeActivity,
  EcosystemUserDoc,
  ExternalXpEvent,
  GrindOSPreferences,
  PassFlags,
  PublicProfile,
} from '../types/ecosystem';
import {
  computeLevel,
  computeVortexRank,
  evaluateAchievementsAndTitles,
  hasAnyPass,
  normalizePasses,
  normalizeStats,
} from './progressionEngine';

export const DEFAULT_PREFS: GrindOSPreferences = {
  bio: '',
  focusMode: 'Balanced',
  activeTitle: 'Novice',
  dailyFocusTarget: 2,
  lastStreakDate: null,
  unspentAttributePoints: 0,
  streakShields: 1,
  starterShieldGranted: true,
  lastRestDate: null,
  bossQuestsCompleted: 0,
  focusCyclesCompleted: 0,
  xpBoostExpiresAt: null,
  creditBoostExpiresAt: null,
  questSkipTokens: 0,
  following: [],
  processedBridgeIds: [],
  vipAura: 'indigo',
};

function resolveContractEmail(
  user: FirebaseUser,
  existingData?: Partial<EcosystemUserDoc> | null
): string {
  const candidate = user.email || existingData?.email || `${user.uid}@passport.starvortexai.com`;
  return candidate.slice(0, 255);
}

export function buildUserContractPayload(
  user: FirebaseUser,
  next: {
    xp: number;
    streak: number;
    grindCredits: number;
    stars?: number;
    passes: PassFlags;
    stats: CoreStats;
    questsCompleted?: number;
    bossQuestsCompleted?: number;
    focusCyclesCompleted?: number;
    extraTitles?: string[];
    extraApps?: string[];
  },
  existingData?: Partial<EcosystemUserDoc> | null
) {
  const safeXp = Math.max(0, Math.floor(next.xp));
  const safeCredits = Math.max(0, Math.floor(next.grindCredits));
  const rawExistingStars = (existingData as { stars?: unknown } | null)?.stars;
  const resolvedExistingStars = typeof rawExistingStars === 'number' ? rawExistingStars : 250;
  const safeStars = Math.max(
    0,
    Math.floor(next.stars ?? resolvedExistingStars)
  );
  const level = computeLevel(safeXp);
  const rank = computeVortexRank(safeXp, level, existingData?.rank);

  const existingApps = Array.isArray(existingData?.appsUsed) ? existingData.appsUsed : [];
  const appsToUnion = Array.from(
    new Set(['GrindOS', ...(next.extraApps || []).filter((a) => typeof a === 'string' && a.trim().length > 0)])
  );
  const mergedApps = Array.from(new Set([...existingApps, ...appsToUnion]));

  const { unlockedAchievements, earnedTitles } = evaluateAchievementsAndTitles({
    xp: safeXp,
    level,
    streak: Math.max(0, Math.floor(next.streak)),
    stats: next.stats,
    appsUsed: mergedApps,
    questsCompleted: next.questsCompleted ?? 0,
    bossQuestsCompleted: next.bossQuestsCompleted ?? 0,
    focusCyclesCompleted: next.focusCyclesCompleted ?? 0,
    rank,
  });

  const allNewTitles = Array.from(
    new Set([...earnedTitles, ...(next.extraTitles || []).filter(Boolean)])
  );

  const existingAchievements =
    typeof existingData?.achievements === 'number' ? existingData.achievements : 0;

  const payload: Record<string, unknown> = {
    uid: user.uid,
    email: resolveContractEmail(user, existingData),
    displayName: user.displayName ?? existingData?.displayName ?? null,
    photoURL: user.photoURL ?? existingData?.photoURL ?? null,
    lastLogin: serverTimestamp(),
    lastSyncApp: 'GrindOS',
    appsUsed: arrayUnion(...appsToUnion),
    level,
    xp: safeXp,
    streak: Math.max(0, Math.floor(next.streak)),
    rank,
    achievements: Math.max(existingAchievements, unlockedAchievements.length),
    grindCredits: safeCredits,
    stars: safeStars,
    passes: normalizePasses(next.passes),
    stats: normalizeStats(next.stats),
  };

  if (allNewTitles.length > 0) {
    payload.titles = arrayUnion(...allNewTitles);
  }

  return payload;
}

export async function syncPublicProfile(
  profile: EcosystemUserDoc,
  prefs: GrindOSPreferences
): Promise<boolean> {
  const publicDoc: PublicProfile = {
    uid: profile.uid,
    displayName: (profile.displayName || 'Operative').slice(0, 60),
    photoURL: profile.photoURL || null,
    rank: profile.rank || 'Novice',
    activeTitle: prefs.activeTitle || profile.rank || 'Novice',
    titles: Array.isArray(profile.titles) ? profile.titles.slice(0, 40) : [profile.rank],
    level: profile.level,
    xp: profile.xp,
    streak: profile.streak,
    achievements: profile.achievements,
    stats: normalizeStats(profile.stats),
    appsUsed: Array.isArray(profile.appsUsed) ? profile.appsUsed : ['GrindOS'],
    isPassHolder: hasAnyPass(profile.passes),
    hasVip: Boolean(profile.passes?.vip),
    vipAura: prefs.vipAura || 'indigo',
    bio: (prefs.bio || '').slice(0, 280),
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(`grindos_public_self_${profile.uid}`, JSON.stringify(publicDoc));
  } catch {
    // ignore storage errors
  }

  try {
    await setDoc(
      doc(db, 'public_profiles', profile.uid),
      {
        ...publicDoc,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function syncEcosystemUser(
  user: FirebaseUser,
  counts?: {
    questsCompleted?: number;
    bossQuestsCompleted?: number;
    focusCyclesCompleted?: number;
  }
): Promise<EcosystemUserDoc | null> {
  if (!user) return null;
  const docRef = doc(db, 'users', user.uid);

  let existingData: Partial<EcosystemUserDoc> | null = null;
  try {
    let docSnap;
    try {
      docSnap = await getDocFromServer(docRef);
    } catch {
      docSnap = await getDoc(docRef);
    }
    if (docSnap.exists()) {
      existingData = docSnap.data() as Partial<EcosystemUserDoc>;
    }
  } catch (err) {
    console.warn('Initial user profile fetch warning:', err);
  }

  const xp = typeof existingData?.xp === 'number' ? existingData.xp : 0;
  const streak = typeof existingData?.streak === 'number' ? existingData.streak : 0;
  const legacyShards = (existingData as { shards?: unknown } | null)?.shards;
  const grindCredits =
    typeof existingData?.grindCredits === 'number'
      ? Math.max(0, existingData.grindCredits)
      : typeof legacyShards === 'number'
        ? Math.max(0, legacyShards)
        : 0;
  const stars =
    typeof existingData?.stars === 'number'
      ? Math.max(0, existingData.stars)
      : 250;
  const passes = normalizePasses(existingData?.passes);
  const stats = normalizeStats(existingData?.stats);

  const payload = buildUserContractPayload(
    user,
    {
      xp,
      streak,
      grindCredits,
      stars,
      passes,
      stats,
      questsCompleted: counts?.questsCompleted ?? 0,
      bossQuestsCompleted: counts?.bossQuestsCompleted ?? 0,
      focusCyclesCompleted: counts?.focusCyclesCompleted ?? 0,
    },
    existingData
  );

  await setDoc(docRef, payload, { merge: true });

  const mergedApps = Array.isArray(existingData?.appsUsed)
    ? existingData.appsUsed.includes('GrindOS')
      ? existingData.appsUsed
      : [...existingData.appsUsed, 'GrindOS']
    : ['GrindOS'];

  const existingTitles = Array.isArray(existingData?.titles) ? existingData.titles : [];
  const rank = payload.rank as string;
  const { earnedTitles } = evaluateAchievementsAndTitles({
    xp,
    level: payload.level as number,
    streak,
    stats,
    appsUsed: mergedApps,
    questsCompleted: counts?.questsCompleted ?? 0,
    bossQuestsCompleted: counts?.bossQuestsCompleted ?? 0,
    focusCyclesCompleted: counts?.focusCyclesCompleted ?? 0,
    rank,
  });

  return {
    uid: user.uid,
    email: payload.email as string,
    displayName: (payload.displayName as string | null) ?? null,
    photoURL: (payload.photoURL as string | null) ?? null,
    lastSyncApp: 'GrindOS',
    appsUsed: mergedApps,
    level: payload.level as number,
    xp,
    streak,
    rank,
    titles: Array.from(new Set([...existingTitles, ...earnedTitles])),
    achievements: payload.achievements as number,
    grindCredits,
    stars,
    passes,
    externalXpQueue: Array.isArray(existingData?.externalXpQueue)
      ? existingData.externalXpQueue
      : [],
    stats,
  };
}

export async function writeProgressionSync(
  user: FirebaseUser,
  next: {
    xp: number;
    streak: number;
    grindCredits: number;
    stars?: number;
    passes: PassFlags;
    stats: CoreStats;
    questsCompleted?: number;
    bossQuestsCompleted?: number;
    focusCyclesCompleted?: number;
    extraTitles?: string[];
    extraApps?: string[];
    removeBridgeEvents?: ExternalXpEvent[];
  },
  existingData?: Partial<EcosystemUserDoc> | null
) {
  const docRef = doc(db, 'users', user.uid);
  const payload = buildUserContractPayload(user, next, existingData);

  if (next.removeBridgeEvents && next.removeBridgeEvents.length > 0) {
    payload.externalXpQueue = arrayRemove(...next.removeBridgeEvents);
  }

  await setDoc(docRef, payload, { merge: true });
  return payload;
}

export async function enqueueBridgeEvent(
  user: FirebaseUser,
  event: ExternalXpEvent
): Promise<void> {
  const docRef = doc(db, 'users', user.uid);
  await setDoc(
    docRef,
    {
      uid: user.uid,
      email: resolveContractEmail(user),
      externalXpQueue: arrayUnion(event),
    },
    { merge: true }
  );
}

export async function fetchCrossNodeActivity(uid: string): Promise<CrossNodeActivity> {
  const result: CrossNodeActivity = {
    fireink: { available: false },
    chronos: { available: false },
  };

  try {
    const fireinkSnap = await getDoc(doc(db, 'stats', uid));
    if (fireinkSnap.exists()) {
      const data = fireinkSnap.data();
      result.fireink = {
        available: true,
        wordsWritten:
          typeof data.wordsWritten === 'number'
            ? data.wordsWritten
            : typeof data.totalWords === 'number'
              ? data.totalWords
              : undefined,
        storiesCount:
          typeof data.storiesCount === 'number'
            ? data.storiesCount
            : typeof data.projectsCount === 'number'
              ? data.projectsCount
              : undefined,
        chaptersCount:
          typeof data.chaptersCount === 'number' ? data.chaptersCount : undefined,
      };
    }
  } catch {
    // Graceful fallback if FireInk stats document is absent or restricted
  }

  try {
    const chronosSnap = await getDoc(doc(db, 'users', uid, 'progress', 'data'));
    if (chronosSnap.exists()) {
      const data = chronosSnap.data();
      result.chronos = {
        available: true,
        sessionsCompleted:
          typeof data.sessionsCompleted === 'number'
            ? data.sessionsCompleted
            : typeof data.completedSessions === 'number'
              ? data.completedSessions
              : undefined,
        focusMinutes:
          typeof data.focusMinutes === 'number'
            ? data.focusMinutes
            : typeof data.totalMinutes === 'number'
              ? data.totalMinutes
              : undefined,
        streak: typeof data.streak === 'number' ? data.streak : undefined,
      };
    }
  } catch {
    // Graceful fallback if Chronos progress document is absent or restricted
  }

  return result;
}

function sanitizePrefs(prefs: Partial<GrindOSPreferences>): GrindOSPreferences {
  const starterGranted =
    typeof prefs.starterShieldGranted === 'boolean' ? prefs.starterShieldGranted : true;
  const streakShields =
    typeof prefs.streakShields === 'number' && Number.isFinite(prefs.streakShields)
      ? Math.max(0, Math.min(3, Math.floor(prefs.streakShields)))
      : 1;

  return {
    bio: (prefs.bio || '').slice(0, 280),
    focusMode: prefs.focusMode || 'Balanced',
    activeTitle: prefs.activeTitle || 'Novice',
    dailyFocusTarget: Math.min(12, Math.max(1, Number(prefs.dailyFocusTarget) || 2)),
    lastStreakDate: prefs.lastStreakDate || null,
    unspentAttributePoints: Math.max(0, Math.floor(Number(prefs.unspentAttributePoints) || 0)),
    streakShields,
    starterShieldGranted: starterGranted,
    lastRestDate: prefs.lastRestDate || null,
    bossQuestsCompleted: Math.max(0, Math.floor(Number(prefs.bossQuestsCompleted) || 0)),
    focusCyclesCompleted: Math.max(0, Math.floor(Number(prefs.focusCyclesCompleted) || 0)),
    xpBoostExpiresAt:
      typeof prefs.xpBoostExpiresAt === 'number' && prefs.xpBoostExpiresAt > Date.now()
        ? prefs.xpBoostExpiresAt
        : null,
    creditBoostExpiresAt:
      typeof prefs.creditBoostExpiresAt === 'number' && prefs.creditBoostExpiresAt > Date.now()
        ? prefs.creditBoostExpiresAt
        : null,
    questSkipTokens: Math.max(0, Math.floor(Number(prefs.questSkipTokens) || 0)),
    following: Array.isArray(prefs.following)
      ? prefs.following.filter((id): id is string => typeof id === 'string').slice(0, 200)
      : [],
    processedBridgeIds: Array.isArray(prefs.processedBridgeIds)
      ? prefs.processedBridgeIds.filter((id): id is string => typeof id === 'string').slice(-100)
      : [],
    vipAura:
      prefs.vipAura === 'emerald' ||
      prefs.vipAura === 'amber' ||
      prefs.vipAura === 'rose' ||
      prefs.vipAura === 'cyan' ||
      prefs.vipAura === 'indigo'
        ? prefs.vipAura
        : 'indigo',
  };
}

export async function loadPreferences(uid: string): Promise<GrindOSPreferences> {
  const localKey = `grindos_prefs_${uid}`;
  let localPrefs: Partial<GrindOSPreferences> = {};
  try {
    const raw = localStorage.getItem(localKey);
    if (raw) {
      localPrefs = JSON.parse(raw) as Partial<GrindOSPreferences>;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const prefSnap = await getDoc(doc(db, 'users', uid, 'grindos', 'preferences'));
    if (prefSnap.exists()) {
      const remote = prefSnap.data() as Partial<GrindOSPreferences>;
      return sanitizePrefs({ ...DEFAULT_PREFS, ...localPrefs, ...remote });
    }
  } catch {
    // Graceful fallback if subcollection rules do not cover /grindos/preferences
  }

  return sanitizePrefs({ ...DEFAULT_PREFS, ...localPrefs });
}

export async function savePreferences(
  uid: string,
  prefs: GrindOSPreferences
): Promise<{ syncedToCloud: boolean }> {
  const sanitized = sanitizePrefs(prefs);

  try {
    localStorage.setItem(`grindos_prefs_${uid}`, JSON.stringify(sanitized));
  } catch {
    // ignore localStorage errors
  }

  try {
    await setDoc(
      doc(db, 'users', uid, 'grindos', 'preferences'),
      {
        ...sanitized,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { syncedToCloud: true };
  } catch {
    return { syncedToCloud: false };
  }
}
