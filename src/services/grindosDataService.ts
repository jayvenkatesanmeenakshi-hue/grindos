import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { ActivityLog, CoreAttributeKey, Habit, Quest, QuestTier } from '../types/ecosystem';
import { mapCategoryToAttribute } from './progressionEngine';

function readLocalList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function resolveQuestTier(rawTier: unknown, xpReward: number): QuestTier {
  if (rawTier === 'daily' || rawTier === 'focus' || rawTier === 'boss') {
    return rawTier;
  }
  if (xpReward >= 1000) return 'boss';
  if (xpReward >= 200) return 'focus';
  return 'daily';
}

export function subscribeQuests(
  uid: string,
  onData: (quests: Quest[], usingLocalFallback: boolean) => void
): () => void {
  const localKey = `grindos_quests_${uid}`;
  const qRef = collection(db, 'users', uid, 'quests');

  const unsub = onSnapshot(
    qRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        const category = typeof data.category === 'string' ? data.category : 'custom';
        const xpReward = typeof data.xpReward === 'number' ? data.xpReward : 75;
        return {
          id: d.id,
          title: String(data.title || 'Untitled Quest'),
          type: data.type === 'side' ? 'side' : 'main',
          tier: resolveQuestTier(data.tier, xpReward),
          category,
          attribute: (data.attribute as CoreAttributeKey) || mapCategoryToAttribute(category),
          xpReward,
          completed: Boolean(data.completed),
          completedAt: data.completedAt || null,
          createdAt: data.createdAt || null,
        } as Quest;
      });
      writeLocalList(localKey, list);
      onData(list, false);
    },
    () => {
      const localList = readLocalList<Quest>(localKey).map((q) => ({
        ...q,
        tier: resolveQuestTier(q.tier, q.xpReward),
      }));
      onData(localList, true);
    }
  );

  return unsub;
}

export async function createQuestItem(
  uid: string,
  input: {
    title: string;
    type: 'main' | 'side';
    tier: QuestTier;
    category: string;
    attribute: CoreAttributeKey;
    xpReward: number;
  }
): Promise<Quest> {
  const localKey = `grindos_quests_${uid}`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'quests'), {
      title: input.title.trim(),
      type: input.type,
      tier: input.tier,
      category: input.category,
      attribute: input.attribute,
      xpReward: input.xpReward,
      completed: false,
      completedAt: null,
      createdAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      ...input,
      title: input.title.trim(),
      completed: false,
      completedAt: null,
      createdAt: Date.now(),
    };
  } catch {
    const item: Quest = {
      id: `local_q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: input.title.trim(),
      type: input.type,
      tier: input.tier,
      category: input.category,
      attribute: input.attribute,
      xpReward: input.xpReward,
      completed: false,
      completedAt: null,
      createdAt: Date.now(),
    };
    const next = [item, ...readLocalList<Quest>(localKey)];
    writeLocalList(localKey, next);
    return item;
  }
}

export async function setQuestCompletedState(
  uid: string,
  questId: string,
  completed: boolean
): Promise<boolean> {
  const localKey = `grindos_quests_${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'quests', questId), {
      completed,
      completedAt: completed ? serverTimestamp() : null,
    });
    return false;
  } catch {
    const current = readLocalList<Quest>(localKey).map((q) =>
      q.id === questId ? { ...q, completed, completedAt: completed ? Date.now() : null } : q
    );
    writeLocalList(localKey, current);
    return true;
  }
}

export async function removeQuestItem(uid: string, questId: string): Promise<boolean> {
  const localKey = `grindos_quests_${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'quests', questId));
    return false;
  } catch {
    const current = readLocalList<Quest>(localKey).filter((q) => q.id !== questId);
    writeLocalList(localKey, current);
    return true;
  }
}

export function subscribeHabits(
  uid: string,
  onData: (habits: Habit[], usingLocalFallback: boolean) => void
): () => void {
  const localKey = `grindos_habits_${uid}`;
  const hRef = collection(db, 'users', uid, 'habits');

  const unsub = onSnapshot(
    hRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || 'Daily Habit'),
          attribute: (data.attribute as CoreAttributeKey) || 'discipline',
          xpReward: typeof data.xpReward === 'number' ? data.xpReward : 50,
          frequency: data.frequency === 'weekly' ? 'weekly' : 'daily',
          streak: typeof data.streak === 'number' ? data.streak : 0,
          lastCompletedDate:
            typeof data.lastCompletedDate === 'string' ? data.lastCompletedDate : null,
          createdAt: data.createdAt || null,
        } as Habit;
      });
      writeLocalList(localKey, list);
      onData(list, false);
    },
    () => {
      onData(readLocalList<Habit>(localKey), true);
    }
  );

  return unsub;
}

export async function createHabitItem(
  uid: string,
  input: {
    title: string;
    attribute: CoreAttributeKey;
    xpReward: number;
    frequency: 'daily' | 'weekly';
  }
): Promise<Habit> {
  const localKey = `grindos_habits_${uid}`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'habits'), {
      title: input.title.trim(),
      attribute: input.attribute,
      xpReward: input.xpReward,
      frequency: input.frequency,
      streak: 0,
      lastCompletedDate: null,
      createdAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      title: input.title.trim(),
      attribute: input.attribute,
      xpReward: input.xpReward,
      frequency: input.frequency,
      streak: 0,
      lastCompletedDate: null,
      createdAt: Date.now(),
    };
  } catch {
    const item: Habit = {
      id: `local_h_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: input.title.trim(),
      attribute: input.attribute,
      xpReward: input.xpReward,
      frequency: input.frequency,
      streak: 0,
      lastCompletedDate: null,
      createdAt: Date.now(),
    };
    const next = [item, ...readLocalList<Habit>(localKey)];
    writeLocalList(localKey, next);
    return item;
  }
}

export async function updateHabitCompletion(
  uid: string,
  habitId: string,
  streak: number,
  lastCompletedDate: string
): Promise<boolean> {
  const localKey = `grindos_habits_${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'habits', habitId), {
      streak,
      lastCompletedDate,
    });
    return false;
  } catch {
    const current = readLocalList<Habit>(localKey).map((h) =>
      h.id === habitId ? { ...h, streak, lastCompletedDate } : h
    );
    writeLocalList(localKey, current);
    return true;
  }
}

export async function removeHabitItem(uid: string, habitId: string): Promise<boolean> {
  const localKey = `grindos_habits_${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'habits', habitId));
    return false;
  } catch {
    const current = readLocalList<Habit>(localKey).filter((h) => h.id !== habitId);
    writeLocalList(localKey, current);
    return true;
  }
}

export function subscribeActivities(
  uid: string,
  onData: (activities: ActivityLog[], usingLocalFallback: boolean) => void
): () => void {
  const localKey = `grindos_activities_${uid}`;
  const aRef = query(
    collection(db, 'users', uid, 'activities'),
    orderBy('timestamp', 'desc'),
    limit(20)
  );

  const unsub = onSnapshot(
    aRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          action: String(data.action || ''),
          attribute: data.attribute as CoreAttributeKey | undefined,
          xpGained: typeof data.xpGained === 'number' ? data.xpGained : 0,
          creditsGained:
            typeof data.creditsGained === 'number'
              ? data.creditsGained
              : typeof data.shardsGained === 'number'
                ? data.shardsGained
                : undefined,
          source: (data.source as ActivityLog['source']) || 'quest',
          timestamp: data.timestamp || null,
        } as ActivityLog;
      });
      writeLocalList(localKey, list);
      onData(list, false);
    },
    () => {
      onData(readLocalList<ActivityLog>(localKey), true);
    }
  );

  return unsub;
}

export async function recordActivityLog(
  uid: string,
  entry: {
    action: string;
    attribute?: CoreAttributeKey;
    xpGained: number;
    creditsGained?: number;
    source: ActivityLog['source'];
  }
): Promise<ActivityLog> {
  const localKey = `grindos_activities_${uid}`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'activities'), {
      action: entry.action,
      attribute: entry.attribute || null,
      xpGained: entry.xpGained,
      creditsGained: typeof entry.creditsGained === 'number' ? entry.creditsGained : null,
      source: entry.source,
      timestamp: serverTimestamp(),
      metadata: {
        app: 'GrindOS',
        source: entry.source,
      },
    });
    return {
      id: ref.id,
      ...entry,
      timestamp: Date.now(),
    };
  } catch {
    const item: ActivityLog = {
      id: `local_a_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ...entry,
      timestamp: Date.now(),
    };
    const next = [item, ...readLocalList<ActivityLog>(localKey)].slice(0, 20);
    writeLocalList(localKey, next);
    return item;
  }
}
