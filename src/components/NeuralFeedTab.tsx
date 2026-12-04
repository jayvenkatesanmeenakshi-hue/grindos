import * as React from 'react';
import { useEffect, useState } from 'react';
import {
  Flame,
  MessageSquare,
  Send,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ChallengeItem,
  CoreAttributeKey,
  EcosystemUserDoc,
  FeedComment,
  FeedPost,
  GrindOSPreferences,
  PublicProfile,
  ReactionType,
} from '../types/ecosystem';
import { CORE_ATTRIBUTES } from '../services/progressionEngine';
import { subscribePostComments } from '../services/socialService';

type FeedFilter = 'global' | 'following' | 'boss' | 'mine';

interface NeuralFeedTabProps {
  profile: EcosystemUserDoc;
  preferences: GrindOSPreferences;
  posts: FeedPost[];
  challenges: ChallengeItem[];
  publicProfiles: PublicProfile[];
  userReactions: Record<string, ReactionType>;
  usingLocalFallback: boolean;
  onPublishPulse: (content: string, attribute: CoreAttributeKey) => Promise<void>;
  onReact: (postId: string, reaction: ReactionType) => Promise<void>;
  onAddComment: (postId: string, content: string) => Promise<void>;
  onJoinChallenge: (challenge: ChallengeItem) => Promise<void>;
  onInspectOperative: (uid: string) => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString();
}

function PostCommentsSection({
  postId,
  onAddComment,
}: {
  postId: string;
  onAddComment: (postId: string, content: string) => Promise<void>;
}) {
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [reply, setReply] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsub = subscribePostComments(postId, setComments);
    return () => unsub();
  }, [postId]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setSubmitting(true);
    try {
      await onAddComment(postId, reply.trim());
      setReply('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-zinc-900 space-y-3">
      {comments.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {comments.map((c) => (
            <div key={c.id} className="text-xs flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="font-bold text-zinc-200">{c.authorName}</span>
                <span className="text-zinc-600 font-mono mx-1.5">· {c.authorRank} ·</span>
                <span className="text-zinc-300">{c.content}</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-600 shrink-0 tabular-nums">
                {formatRelativeTime(c.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleReply} className="flex gap-2">
        <input
          type="text"
          maxLength={220}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Add a reply..."
          className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={submitting || !reply.trim()}
          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white rounded-lg disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          Reply
        </button>
      </form>
    </div>
  );
}

export function NeuralFeedTab({
  profile,
  preferences,
  posts,
  challenges,
  userReactions,
  usingLocalFallback,
  onPublishPulse,
  onReact,
  onAddComment,
  onJoinChallenge,
  onInspectOperative,
}: NeuralFeedTabProps) {
  const [pulseText, setPulseText] = useState('');
  const [pulseAttr, setPulseAttr] = useState<CoreAttributeKey>('discipline');
  const [posting, setPosting] = useState(false);
  const [filter, setFilter] = useState<FeedFilter>('global');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});

  const filteredPosts = posts.filter((post) => {
    if (filter === 'following') {
      return (
        post.authorUid === profile.uid || preferences.following.includes(post.authorUid)
      );
    }
    if (filter === 'boss') {
      return post.type === 'boss' || post.type === 'rank_up';
    }
    if (filter === 'mine') {
      return post.authorUid === profile.uid;
    }
    return true;
  });

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pulseText.trim()) return;
    setPosting(true);
    try {
      await onPublishPulse(pulseText.trim(), pulseAttr);
      setPulseText('');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Main Feed Column */}
      <div className="lg:col-span-2 space-y-6">
        {usingLocalFallback && (
          <div className="bg-zinc-950 border border-amber-900/50 rounded-xl px-4 py-3 text-xs text-amber-300 font-mono">
            Social feed is running in local preview mode until shared Firestore feed rules are enabled.
          </div>
        )}

        {/* Pulse Composer */}
        <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-500" />
              Broadcast Pulse
            </h2>
            <span className="text-[11px] font-mono text-zinc-500">
              {profile.displayName || 'Operative'} · {profile.rank}
            </span>
          </div>

          <form onSubmit={handlePost} className="space-y-3">
            <textarea
              rows={2}
              maxLength={280}
              value={pulseText}
              onChange={(e) => setPulseText(e.target.value)}
              placeholder="Share a study win, focus sprint, or boss milestone with the lattice..."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-[10px] font-mono uppercase text-zinc-500">Tag</label>
                <select
                  value={pulseAttr}
                  onChange={(e) => setPulseAttr(e.target.value as CoreAttributeKey)}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  {CORE_ATTRIBUTES.map((attr) => (
                    <option key={attr.key} value={attr.key}>
                      {attr.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={posting || !pulseText.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                {posting ? 'Posting...' : 'Post Pulse'}
              </button>
            </div>
          </form>
        </section>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-1.5 bg-zinc-950 border border-zinc-800 p-1 rounded-xl">
          {(
            [
              { id: 'global', label: 'Global Feed' },
              { id: 'following', label: 'Squad / Following' },
              { id: 'boss', label: 'Boss Clears' },
              { id: 'mine', label: 'My Activity' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                filter === f.id
                  ? 'bg-blue-600 text-white font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Feed Stream */}
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const activeReaction = userReactions[post.id] || null;
            const commentsOpen = Boolean(expandedComments[post.id]);
            const initials = (post.authorName || 'OP').slice(0, 2).toUpperCase();

            return (
              <article
                key={post.id}
                className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 space-y-4"
              >
                {/* Author & Meta */}
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onInspectOperative(post.authorUid)}
                    className="flex items-center gap-3 text-left group min-w-0"
                  >
                    <div className="relative shrink-0">
                      {post.authorPhotoURL ? (
                        <img
                          src={post.authorPhotoURL}
                          alt={post.authorName}
                          referrerPolicy="no-referrer"
                          className={`w-10 h-10 rounded-lg object-cover border ${
                            post.authorHasVip ? 'border-amber-400' : 'border-zinc-700'
                          }`}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-black text-blue-400">
                          {initials}
                        </div>
                      )}
                      {post.authorHasVip && (
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 absolute -top-1.5 -right-1.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors truncate">
                          {post.authorName}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400">
                          {post.authorRank} · LV {post.authorLevel} ·{' '}
                          {post.authorIsPassHolder ? 'Pass' : 'F2P'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-zinc-500">
                        {post.type.replace('_', ' ').toUpperCase()}
                        {post.attribute ? ` · ${post.attribute}` : ''}
                        {post.sourceApp ? ` · ${post.sourceApp}` : ''} ·{' '}
                        {formatRelativeTime(post.createdAt)}
                      </p>
                    </div>
                  </button>

                  {typeof post.xpDelta === 'number' && post.xpDelta > 0 && (
                    <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                      +{post.xpDelta} XP
                      {typeof post.creditsDelta === 'number' && post.creditsDelta > 0
                        ? ` · +${post.creditsDelta} Credits`
                        : ''}
                    </span>
                  )}
                </div>

                {/* Body */}
                <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">
                  {post.content}
                </p>

                {/* Reactions & Comments Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-900">
                  <div className="flex items-center gap-2">
                    {(
                      [
                        {
                          key: 'boost' as ReactionType,
                          label: 'Boost',
                          icon: <Zap className="w-3.5 h-3.5" />,
                        },
                        {
                          key: 'fire' as ReactionType,
                          label: 'Fire',
                          icon: <Flame className="w-3.5 h-3.5" />,
                        },
                        {
                          key: 'gg' as ReactionType,
                          label: 'GG',
                          icon: <Trophy className="w-3.5 h-3.5" />,
                        },
                      ] as const
                    ).map((btn) => {
                      const active = activeReaction === btn.key;
                      return (
                        <button
                          key={btn.key}
                          type="button"
                          onClick={() => onReact(post.id, btn.key)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono flex items-center gap-1.5 border transition-colors tabular-nums ${
                            active
                              ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {btn.icon}
                          <span>{btn.label}</span>
                          <span>{post.reactionCounts[btn.key] || 0}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedComments((prev) => ({ ...prev, [post.id]: !commentsOpen }))
                    }
                    className="px-2.5 py-1 rounded-lg text-xs font-mono bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white flex items-center gap-1.5 tabular-nums"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{post.commentCount || 0} Comments</span>
                  </button>
                </div>

                {commentsOpen && (
                  <PostCommentsSection postId={post.id} onAddComment={onAddComment} />
                )}
              </article>
            );
          })}

          {filteredPosts.length === 0 && (
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-bold text-white">No Neural Feed posts yet</p>
              <p className="text-xs text-zinc-500">
                Publish a Pulse status above or complete a Quest / Boss Clear and broadcast it to the feed.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Rail: Joinable Challenges */}
      <aside className="space-y-6">
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-400" />
              Active Challenges
            </h3>
            <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
              {challenges.length} OPEN
            </span>
          </div>

          <div className="space-y-3">
            {challenges.slice(0, 4).map((ch) => {
              const joined = ch.participants.includes(profile.uid);
              return (
                <div
                  key={ch.id}
                  className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-sm text-white">{ch.title}</h4>
                    <span className="text-[10px] font-mono text-amber-400 shrink-0">
                      {ch.mode}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{ch.description}</p>
                  <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-zinc-500 tabular-nums">
                    <span>
                      +{ch.rewardXp} XP · +{ch.rewardCredits} Credits
                    </span>
                    <span>{ch.participants.length} joined</span>
                  </div>
                  <button
                    type="button"
                    disabled={joined}
                    onClick={() => onJoinChallenge(ch)}
                    className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                      joined
                        ? 'bg-emerald-950/40 border border-emerald-900/50 text-emerald-400 cursor-default'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {joined ? 'Joined Challenge' : 'Join Challenge'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
