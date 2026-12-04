import * as React from 'react';
import { useState } from 'react';
import { Flame, Lock, Plus, Swords, Trophy } from 'lucide-react';
import {
  ChallengeItem,
  CoreAttributeKey,
  EcosystemUserDoc,
  PublicProfile,
} from '../types/ecosystem';
import { CORE_ATTRIBUTES } from '../services/progressionEngine';

type LeaderboardSort = 'xp' | 'streak' | CoreAttributeKey;
type EconomyFilter = 'all' | 'f2p';

interface LeaderboardTabProps {
  profile: EcosystemUserDoc;
  publicProfiles: PublicProfile[];
  challenges: ChallengeItem[];
  onInspectOperative: (uid: string) => void;
  onJoinChallenge: (challenge: ChallengeItem) => Promise<void>;
  onCreateChallenge: (input: {
    title: string;
    description: string;
    category: CoreAttributeKey;
    durationDays: number;
    rewardXp: number;
    rewardCredits: number;
    mode: 'Squad' | '1v1';
    isPrivate?: boolean;
  }) => Promise<void>;
}

export function LeaderboardTab({
  profile,
  publicProfiles,
  challenges,
  onInspectOperative,
  onJoinChallenge,
  onCreateChallenge,
}: LeaderboardTabProps) {
  const [sortBy, setSortBy] = useState<LeaderboardSort>('xp');
  const [economyFilter, setEconomyFilter] = useState<EconomyFilter>('all');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'discipline' as CoreAttributeKey,
    durationDays: 7,
    mode: 'Squad' as 'Squad' | '1v1',
    isPrivate: false,
  });

  const sortedProfiles = publicProfiles
    .filter((p) => (economyFilter === 'f2p' ? !p.isPassHolder : true))
    .slice()
    .sort((a, b) => {
      if (sortBy === 'xp') return b.xp - a.xp;
      if (sortBy === 'streak') return b.streak - a.streak;
      return (b.stats[sortBy] || 0) - (a.stats[sortBy] || 0);
    });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await onCreateChallenge({
      title: form.title,
      description: form.description || 'Complete daily quests and focus blocks to claim victory.',
      category: form.category,
      durationDays: form.durationDays,
      rewardXp: form.durationDays * 75,
      rewardCredits: form.durationDays * 20,
      mode: form.mode,
      isPrivate: form.isPrivate && Boolean(profile.passes?.vip),
    });
    setCreating(false);
    setForm({
      title: '',
      description: '',
      category: 'discipline',
      durationDays: 7,
      mode: 'Squad',
      isPrivate: false,
    });
  };

  return (
    <div className="space-y-8">
      {/* Live Leaderboard */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">
                Global Operative Leaderboard
              </h2>
              <p className="text-xs font-mono text-zinc-500">
                Click any operative to inspect their full RPG sheet and follow them
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-zinc-900 border border-zinc-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setEconomyFilter('all')}
                className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
                  economyFilter === 'all'
                    ? 'bg-blue-600 text-white font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                All Players
              </button>
              <button
                type="button"
                onClick={() => setEconomyFilter('f2p')}
                className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
                  economyFilter === 'f2p'
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                F2P Only
              </button>
            </div>

            <select
              aria-label="Sort Leaderboard"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as LeaderboardSort)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            >
              <option value="xp">Sort: Level / XP</option>
              <option value="streak">Sort: Streak</option>
              {CORE_ATTRIBUTES.map((attr) => (
                <option key={attr.key} value={attr.key}>
                  Sort: {attr.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-zinc-900">
          {sortedProfiles.map((op, index) => {
            const isSelf = op.uid === profile.uid;
            const metricLabel =
              sortBy === 'xp'
                ? `${op.xp.toLocaleString()} XP`
                : sortBy === 'streak'
                  ? `${op.streak}d Streak`
                  : `${op.stats[sortBy] || 0} ${sortBy}`;

            return (
              <button
                key={op.uid}
                type="button"
                onClick={() => onInspectOperative(op.uid)}
                className={`w-full py-3.5 px-3 flex items-center justify-between gap-4 text-left rounded-lg transition-colors ${
                  isSelf ? 'bg-blue-950/20 hover:bg-blue-950/30' : 'hover:bg-zinc-900/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 text-xs font-mono font-bold text-zinc-500 tabular-nums shrink-0">
                    #{index + 1}
                  </span>
                  {op.photoURL ? (
                    <img
                      src={op.photoURL}
                      alt={op.displayName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover border border-zinc-800 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-black text-blue-400 shrink-0">
                      {(op.displayName || 'OP').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">
                        {op.displayName}
                      </span>
                      {isSelf && (
                        <span className="text-[10px] font-mono text-blue-400">(You)</span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-zinc-500 truncate">
                      {op.rank} · LV {op.level} ·{' '}
                      <span className={op.isPassHolder ? 'text-amber-400' : 'text-emerald-400'}>
                        {op.isPassHolder ? 'StarVortex Pass' : 'F2P Pure'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-right">
                  <span className="hidden sm:flex items-center gap-1 text-xs font-mono text-orange-400 tabular-nums">
                    <Flame className="w-3.5 h-3.5" />
                    {op.streak}d
                  </span>
                  <span className="text-xs font-mono font-bold text-white tabular-nums">
                    {metricLabel}
                  </span>
                </div>
              </button>
            );
          })}

          {sortedProfiles.length === 0 && (
            <p className="text-center text-xs text-zinc-500 py-8">
              No operatives match this leaderboard filter yet.
            </p>
          )}
        </div>
      </section>

      {/* Squad & 1v1 Challenges */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">
                Squad & 1v1 Challenges
              </h2>
              <p className="text-xs font-mono text-zinc-500">
                Join ecosystem sprints or launch custom challenges
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Challenge
          </button>
        </div>

        {creating && (
          <form
            onSubmit={handleCreate}
            className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                type="text"
                maxLength={80}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Challenge title (e.g. 7-Day Deep Work Sprint)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as CoreAttributeKey })
                  }
                  className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-xs text-white"
                >
                  {CORE_ATTRIBUTES.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <select
                  value={form.mode}
                  onChange={(e) =>
                    setForm({ ...form, mode: e.target.value as 'Squad' | '1v1' })
                  }
                  className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-xs text-white"
                >
                  <option value="Squad">Squad</option>
                  <option value="1v1">1v1</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={form.durationDays}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      durationDays: Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 7)),
                    })
                  }
                  className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>

            <input
              type="text"
              maxLength={200}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Rules & victory condition..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  disabled={!profile.passes?.vip}
                  checked={form.isPrivate && Boolean(profile.passes?.vip)}
                  onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })}
                />
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Private Squad Challenge (Vortex VIP Perk)</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg"
              >
                Launch Challenge
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {challenges.map((ch) => {
            const joined = ch.participants.includes(profile.uid);
            return (
              <div
                key={ch.id}
                className="p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-amber-400 uppercase">{ch.mode}</span>
                    <span className="text-zinc-500 uppercase">
                      {ch.durationDays}d · {ch.category}
                    </span>
                  </div>
                  <h3 className="font-bold text-white">{ch.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{ch.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono text-zinc-400 tabular-nums">
                    <span className="text-emerald-400">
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
                    {joined ? 'Joined' : 'Join Challenge'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
