import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  ChallengeItem,
  CoreAttributeKey,
  EcosystemUserDoc,
  FeedComment,
  FeedPost,
  FeedPostType,
  GrindOSPreferences,
  PublicProfile,
  ReactionType,
} from '../types/ecosystem';
import { hasAnyPass, normalizeStats } from './progressionEngine';

const LOCAL_FEED_KEY = 'grindos_local_feed_v1';
const LOCAL_CHALLENGES_KEY = 'grindos_local_challenges_v1';
const LOCAL_PROFILES_KEY = 'grindos_local_public_profiles_v1';

const DEFAULT_ECOSYSTEM_CHALLENGES: ChallengeItem[] = [
  {
    id: 'challenge_7d_study',
    title: '7-Day Study Sprint',
    description: 'Complete at least one Knowledge quest or study focus block every day for 7 days.',
    category: 'knowledge',
    durationDays: 7,
    rewardXp: 500,
    rewardCredits: 120,
    mode: 'Squad',
    participants: [],
    createdAt: 1700000000000,
  },
  {
    id: 'challenge_5d_training',
    title: '5-Day Training Streak',
    description: 'Build momentum with 5 consecutive days of Skill or Discipline focus sessions.',
    category: 'skill',
    durationDays: 5,
    rewardXp: 350,
    rewardCredits: 85,
    mode: 'Squad',
    participants: [],
    createdAt: 1700000000001,
  },
  {
    id: 'challenge_1v1_boss',
    title: 'Boss Gauntlet 1v1',
    description: 'Declare a major Boss Quest and clear it before the weekly timer resets.',
    category: 'creation',
    durationDays: 7,
    rewardXp: 750,
    rewardCredits: 180,
    mode: '1v1',
    participants: [],
    createdAt: 1700000000002,
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function toTimestampMs(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function subscribePublicProfiles(
  onData: (profiles: PublicProfile[]) => void
): () => void {
  const qRef = query(collection(db, 'public_profiles'), orderBy('xp', 'desc'), limit(100));

  return onSnapshot(
    qRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Operative'),
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
          rank: String(data.rank || 'Novice'),
          activeTitle: String(data.activeTitle || data.rank || 'Novice'),
          titles: Array.isArray(data.titles) ? data.titles : [],
          level: typeof data.level === 'number' ? data.level : 1,
          xp: typeof data.xp === 'number' ? data.xp : 0,
          streak: typeof data.streak === 'number' ? data.streak : 0,
          achievements: typeof data.achievements === 'number' ? data.achievements : 0,
          stats: normalizeStats(data.stats),
          appsUsed: Array.isArray(data.appsUsed) ? data.appsUsed : ['GrindOS'],
          isPassHolder: Boolean(data.isPassHolder),
          hasVip: Boolean(data.hasVip),
          vipAura:
            data.vipAura === 'emerald' ||
            data.vipAura === 'amber' ||
            data.vipAura === 'rose' ||
            data.vipAura === 'cyan' ||
            data.vipAura === 'indigo'
              ? data.vipAura
              : 'indigo',
          bio: typeof data.bio === 'string' ? data.bio : '',
          updatedAt: data.updatedAt || null,
        } as PublicProfile;
      });
      writeLocal(LOCAL_PROFILES_KEY, list);
      onData(list);
    },
    () => {
      onData(readLocal<PublicProfile[]>(LOCAL_PROFILES_KEY, []));
    }
  );
}

export function subscribeNeuralFeed(
  onData: (posts: FeedPost[], usingLocalFallback: boolean) => void
): () => void {
  const qRef = query(collection(db, 'feed'), orderBy('createdAt', 'desc'), limit(50));

  return onSnapshot(
    qRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'Operative'),
          authorPhotoURL: typeof data.authorPhotoURL === 'string' ? data.authorPhotoURL : null,
          authorRank: String(data.authorRank || 'Novice'),
          authorTitle: String(data.authorTitle || data.authorRank || 'Novice'),
          authorLevel: typeof data.authorLevel === 'number' ? data.authorLevel : 1,
          authorIsPassHolder: Boolean(data.authorIsPassHolder),
          authorHasVip: Boolean(data.authorHasVip),
          type: (data.type as FeedPostType) || 'pulse',
          attribute: data.attribute as CoreAttributeKey | undefined,
          content: String(data.content || ''),
          xpDelta: typeof data.xpDelta === 'number' ? data.xpDelta : undefined,
          creditsDelta:
            typeof data.creditsDelta === 'number'
              ? data.creditsDelta
              : typeof data.shardsDelta === 'number'
                ? data.shardsDelta
                : undefined,
          sourceApp: typeof data.sourceApp === 'string' ? data.sourceApp : undefined,
          reactionCounts: {
            boost: Number(data.reactionCounts?.boost || 0),
            fire: Number(data.reactionCounts?.fire || 0),
            gg: Number(data.reactionCounts?.gg || 0),
          },
          commentCount: Number(data.commentCount || 0),
          createdAt: toTimestampMs(data.createdAt),
        } as FeedPost;
      });
      writeLocal(LOCAL_FEED_KEY, list);
      onData(list, false);
    },
    () => {
      onData(readLocal<FeedPost[]>(LOCAL_FEED_KEY, []), true);
    }
  );
}

export async function publishFeedPost(
  profile: EcosystemUserDoc,
  prefs: GrindOSPreferences,
  input: {
    type: FeedPostType;
    content: string;
    attribute?: CoreAttributeKey;
    xpDelta?: number;
    creditsDelta?: number;
    sourceApp?: string;
  }
): Promise<FeedPost> {
  const cleanContent = input.content.trim().slice(0, 280);
  const now = Date.now();
  const basePost: Omit<FeedPost, 'id'> = {
    authorUid: profile.uid,
    authorName: (profile.displayName || 'Operative').slice(0, 60),
    authorPhotoURL: profile.photoURL || null,
    authorRank: profile.rank || 'Novice',
    authorTitle: prefs.activeTitle || profile.rank || 'Novice',
    authorLevel: profile.level,
    authorIsPassHolder: hasAnyPass(profile.passes),
    authorHasVip: Boolean(profile.passes?.vip),
    type: input.type,
    attribute: input.attribute,
    content: cleanContent,
    xpDelta: input.xpDelta,
    creditsDelta: input.creditsDelta,
    sourceApp: input.sourceApp,
    reactionCounts: { boost: 0, fire: 0, gg: 0 },
    commentCount: 0,
    createdAt: now,
  };

  try {
    const ref = await addDoc(collection(db, 'feed'), {
      ...basePost,
      createdAt: now,
    });
    const created: FeedPost = { id: ref.id, ...basePost };
    const existing = readLocal<FeedPost[]>(LOCAL_FEED_KEY, []);
    writeLocal(LOCAL_FEED_KEY, [created, ...existing.filter((p) => p.id !== created.id)].slice(0, 50));
    return created;
  } catch {
    const created: FeedPost = {
      id: `local_post_${now}_${Math.random().toString(36).slice(2, 6)}`,
      ...basePost,
    };
    const existing = readLocal<FeedPost[]>(LOCAL_FEED_KEY, []);
    writeLocal(LOCAL_FEED_KEY, [created, ...existing].slice(0, 50));
    return created;
  }
}

export async function toggleFeedReaction(
  postId: string,
  uid: string,
  reaction: ReactionType,
  prevReaction: ReactionType | null
): Promise<void> {
  const reactionDocRef = doc(db, 'feed', postId, 'reactions', uid);
  const postDocRef = doc(db, 'feed', postId);

  const localUserKey = `grindos_user_reactions_${uid}`;
  const localMap = readLocal<Record<string, ReactionType>>(localUserKey, {});
  const removing = prevReaction === reaction;

  if (removing) {
    delete localMap[postId];
  } else {
    localMap[postId] = reaction;
  }
  writeLocal(localUserKey, localMap);

  // Optimistically update local feed cache
  const cachedFeed = readLocal<FeedPost[]>(LOCAL_FEED_KEY, []).map((post) => {
    if (post.id !== postId) return post;
    const counts = { ...post.reactionCounts };
    if (prevReaction) counts[prevReaction] = Math.max(0, counts[prevReaction] - 1);
    if (!removing) counts[reaction] = (counts[reaction] || 0) + 1;
    return { ...post, reactionCounts: counts };
  });
  writeLocal(LOCAL_FEED_KEY, cachedFeed);

  try {
    if (removing) {
      await deleteDoc(reactionDocRef);
      await updateDoc(postDocRef, {
        [`reactionCounts.${reaction}`]: increment(-1),
      });
    } else {
      await setDoc(reactionDocRef, {
        uid,
        type: reaction,
        updatedAt: serverTimestamp(),
      });
      const updates: Record<string, unknown> = {
        [`reactionCounts.${reaction}`]: increment(1),
      };
      if (prevReaction) {
        updates[`reactionCounts.${prevReaction}`] = increment(-1);
      }
      await updateDoc(postDocRef, updates);
    }
  } catch {
    // Graceful local-first fallback when remote rules deny cross-user feed updates
  }
}

export function loadUserReactionMap(uid: string): Record<string, ReactionType> {
  return readLocal<Record<string, ReactionType>>(`grindos_user_reactions_${uid}`, {});
}

export function subscribePostComments(
  postId: string,
  onData: (comments: FeedComment[]) => void
): () => void {
  const localKey = `grindos_comments_${postId}`;
  const qRef = query(
    collection(db, 'feed', postId, 'comments'),
    orderBy('createdAt', 'asc'),
    limit(40)
  );

  return onSnapshot(
    qRef,
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          postId,
          authorUid: String(data.authorUid || ''),
          authorName: String(data.authorName || 'Operative'),
          authorRank: String(data.authorRank || 'Novice'),
          content: String(data.content || ''),
          createdAt: toTimestampMs(data.createdAt),
        } as FeedComment;
      });
      writeLocal(localKey, list);
      onData(list);
    },
    () => {
      onData(readLocal<FeedComment[]>(localKey, []));
    }
  );
}

export async function addPostComment(
  postId: string,
  profile: EcosystemUserDoc,
  content: string
): Promise<FeedComment> {
  const clean = content.trim().slice(0, 220);
  const now = Date.now();
  const base: Omit<FeedComment, 'id'> = {
    postId,
    authorUid: profile.uid,
    authorName: (profile.displayName || 'Operative').slice(0, 60),
    authorRank: profile.rank || 'Novice',
    content: clean,
    createdAt: now,
  };
  const localKey = `grindos_comments_${postId}`;

  try {
    const ref = await addDoc(collection(db, 'feed', postId, 'comments'), {
      ...base,
      createdAt: now,
    });
    await updateDoc(doc(db, 'feed', postId), {
      commentCount: increment(1),
    }).catch(() => {});
    const item = { id: ref.id, ...base };
    writeLocal(localKey, [...readLocal<FeedComment[]>(localKey, []), item]);
    return item;
  } catch {
    const item = { id: `local_c_${now}`, ...base };
    writeLocal(localKey, [...readLocal<FeedComment[]>(localKey, []), item]);
    const cachedFeed = readLocal<FeedPost[]>(LOCAL_FEED_KEY, []).map((p) =>
      p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p
    );
    writeLocal(LOCAL_FEED_KEY, cachedFeed);
    return item;
  }
}

export function subscribeChallenges(
  onData: (challenges: ChallengeItem[]) => void
): () => void {
  const qRef = query(collection(db, 'challenges'), orderBy('createdAt', 'desc'), limit(25));

  return onSnapshot(
    qRef,
    (snapshot) => {
      if (snapshot.empty) {
        const local = readLocal<ChallengeItem[]>(LOCAL_CHALLENGES_KEY, DEFAULT_ECOSYSTEM_CHALLENGES);
        onData(local);
        return;
      }
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || 'Challenge'),
          description: String(data.description || ''),
          category: (data.category as CoreAttributeKey) || 'discipline',
          durationDays: Number(data.durationDays || 7),
          rewardXp: Number(data.rewardXp || 300),
          rewardCredits: Number(data.rewardCredits ?? data.rewardShards ?? 80),
          mode: data.mode === '1v1' ? '1v1' : 'Squad',
          isPrivate: Boolean(data.isPrivate),
          creatorUid: typeof data.creatorUid === 'string' ? data.creatorUid : undefined,
          creatorName: typeof data.creatorName === 'string' ? data.creatorName : undefined,
          participants: Array.isArray(data.participants) ? data.participants : [],
          createdAt: toTimestampMs(data.createdAt),
        } as ChallengeItem;
      });
      writeLocal(LOCAL_CHALLENGES_KEY, list);
      onData(list);
    },
    () => {
      const localList = readLocal<ChallengeItem[]>(LOCAL_CHALLENGES_KEY, DEFAULT_ECOSYSTEM_CHALLENGES).map(
        (c) => ({
          ...c,
          rewardCredits:
            typeof c.rewardCredits === 'number'
              ? c.rewardCredits
              : Number((c as { rewardShards?: number }).rewardShards ?? 80),
        })
      );
      onData(localList);
    }
  );
}

export async function joinChallengeItem(challenge: ChallengeItem, uid: string): Promise<void> {
  const local = readLocal<ChallengeItem[]>(LOCAL_CHALLENGES_KEY, DEFAULT_ECOSYSTEM_CHALLENGES).map(
    (c) =>
      c.id === challenge.id && !c.participants.includes(uid)
        ? { ...c, participants: [...c.participants, uid] }
        : c
  );
  writeLocal(LOCAL_CHALLENGES_KEY, local);

  try {
    const ref = doc(db, 'challenges', challenge.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...challenge,
        participants: Array.from(new Set([...challenge.participants, uid])),
      });
    } else {
      await updateDoc(ref, {
        participants: arrayUnion(uid),
      });
    }
  } catch {
    // Graceful local-first fallback
  }
}

export async function createChallengeItem(
  profile: EcosystemUserDoc,
  input: {
    title: string;
    description: string;
    category: CoreAttributeKey;
    durationDays: number;
    rewardXp: number;
    rewardCredits: number;
    mode: 'Squad' | '1v1';
    isPrivate?: boolean;
  }
): Promise<ChallengeItem> {
  const now = Date.now();
  const base: Omit<ChallengeItem, 'id'> = {
    title: input.title.trim().slice(0, 80),
    description: input.description.trim().slice(0, 200),
    category: input.category,
    durationDays: Math.max(1, Math.min(30, input.durationDays)),
    rewardXp: Math.max(100, Math.min(2000, input.rewardXp)),
    rewardCredits: Math.max(25, Math.min(500, input.rewardCredits)),
    mode: input.mode,
    isPrivate: Boolean(input.isPrivate),
    creatorUid: profile.uid,
    creatorName: (profile.displayName || 'Operative').slice(0, 60),
    participants: [profile.uid],
    createdAt: now,
  };

  try {
    const ref = await addDoc(collection(db, 'challenges'), base);
    const created: ChallengeItem = { id: ref.id, ...base };
    const local = readLocal<ChallengeItem[]>(LOCAL_CHALLENGES_KEY, DEFAULT_ECOSYSTEM_CHALLENGES);
    writeLocal(LOCAL_CHALLENGES_KEY, [created, ...local.filter((c) => c.id !== created.id)]);
    return created;
  } catch {
    const created: ChallengeItem = {
      id: `local_ch_${now}`,
      ...base,
    };
    const local = readLocal<ChallengeItem[]>(LOCAL_CHALLENGES_KEY, DEFAULT_ECOSYSTEM_CHALLENGES);
    writeLocal(LOCAL_CHALLENGES_KEY, [created, ...local]);
    return created;
  }
}
