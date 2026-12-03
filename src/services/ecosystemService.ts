import { User as FirebaseUser } from 'firebase/auth';
import {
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
  GrindOSPreferences,
} from '../types/ecosystem';
import {
  computeLevel,
  computeVortexRank,
  evaluateAchievementsAndTitles,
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
    stats: CoreStats;
    questsCompleted?: number;
    bossQuestsCompleted?: number;
    focusCyclesCompleted?: number;
  },
  existingData?: Partial<EcosystemUserDoc> | null
) {
  const safeXp = Math.max(0, Math.floor(next.xp));
  const level = computeLevel(safeXp);
  const rank = computeVortexRank(safeXp, level, existingData?.rank);

  const existingApps = Array.isArray(existingData?.appsUsed) ? existingData.appsUsed : [];
  const mergedApps = existingApps.includes('GrindOS')
    ? existingApps
    : [...existingApps, 'GrindOS'];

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

  const existingAchievements =
    typeof existingData?.achievements === 'number' ? existingData.achievements : 0;

  const payload: Record<string, unknown> = {
    uid: user.uid,
    email: resolveContractEmail(user, existingData),
    displayName: user.displayName ?? existingData?.displayName ?? null,
    photoURL: user.photoURL ?? existingData?.photoURL ?? null,
    lastLogin: serverTimestamp(),
    lastSyncApp: 'GrindOS',
    appsUsed: arrayUnion('GrindOS'),
    level,
    xp: safeXp,
    streak: Math.max(0, Math.floor(next.streak)),
    rank,
    achievements: Math.max(existingAchievements, unlockedAchievements.length),
    stats: normalizeStats(next.stats),
  };

  if (earnedTitles.length > 0) {
    payload.titles = arrayUnion(...earnedTitles);
  }

  return payload;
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
  const stats = normalizeStats(existingData?.stats);

  const payload = buildUserContractPayload(
    user,
    {
      xp,
      streak,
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
    stats,
  };
}

export async function writeProgressionSync(
  user: FirebaseUser,
  next: {
    xp: number;
    streak: number;
    stats: CoreStats;
    questsCompleted?: number;
    bossQuestsCompleted?: number;
    focusCyclesCompleted?: number;
  },
  existingData?: Partial<EcosystemUserDoc> | null
) {
  const docRef = doc(db, 'users', user.uid);
  const payload = buildUserContractPayload(user, next, existingData);
  await setDoc(docRef, payload, { merge: true });
  return payload;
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
