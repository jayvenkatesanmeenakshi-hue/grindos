import * as React from 'react';
import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Shield, User as UserIcon } from 'lucide-react';
import { EcosystemUserDoc, GrindOSPreferences } from '../types/ecosystem';
import {
  ACHIEVEMENT_CATALOG,
  VORTEX_RANKS,
  computeNextRankProgress,
  getSectorTierForLevel,
} from '../services/progressionEngine';

interface ProfileRanksTabProps {
  profile: EcosystemUserDoc;
  preferences: GrindOSPreferences;
  questsCompletedCount: number;
  onSavePreferences: (next: GrindOSPreferences) => Promise<{ syncedToCloud: boolean }>;
}

export function ProfileRanksTab({
  profile,
  preferences,
  questsCompletedCount,
  onSavePreferences,
}: ProfileRanksTabProps) {
  const [form, setForm] = useState<GrindOSPreferences>(preferences);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm(preferences);
  }, [preferences]);

  const unlockedTitles = Array.from(
    new Set([...(profile.titles || []), profile.rank].filter(Boolean))
  );

  const rankProgress = computeNextRankProgress(profile.level, profile.xp, profile.rank);
  const currentSector = getSectorTierForLevel(profile.level);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await onSavePreferences({
        ...preferences,
        bio: form.bio,
        focusMode: form.focusMode,
        activeTitle: form.activeTitle,
        dailyFocusTarget: form.dailyFocusTarget,
      });
      setSaveMessage(
        res.syncedToCloud
          ? 'Profile preferences synced.'
          : 'Preferences saved locally on this device.'
      );
    } finally {
      setSaving(false);
    }
  };

  const initials = (profile.displayName || profile.email || 'SV')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-8">
      {/* Identity + Preferences */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden space-y-5">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
          <div className="flex items-center gap-4">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName || 'Passport Avatar'}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-zinc-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-lg font-black text-blue-400">
                {initials || <UserIcon className="w-6 h-6" />}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-widest text-blue-500">
                {profile.rank} // Level {profile.level} · {currentSector.multiplier}x XP
              </p>
              <h2 className="text-lg font-bold tracking-tight text-white truncate">
                {profile.displayName || 'Operative'}
              </h2>
              <p className="text-xs text-zinc-500 truncate">{profile.email}</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-zinc-900 text-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase text-zinc-500">Passport UID</span>
              <span className="font-mono text-zinc-300 truncate max-w-[170px]">
                {profile.uid}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase text-zinc-500">Active Title</span>
              <span className="font-bold text-white">
                {preferences.activeTitle || profile.rank}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase text-zinc-500">Active Sector</span>
              <span className="font-mono font-bold text-blue-400">
                {currentSector.sector} ({currentSector.multiplier}x)
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase text-zinc-500">Titles</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {unlockedTitles.length}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase text-zinc-500">Achievements</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {profile.achievements}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono uppercase text-zinc-500">Streak Shields</span>
              <span className="font-mono font-bold text-amber-400 tabular-nums">
                {preferences.streakShields} / 3
              </span>
            </div>
          </div>

          <p className="text-[11px] text-zinc-500 pt-2 border-t border-zinc-900 leading-relaxed">
            Identity is anchored to{' '}
            <a
              href="https://passport.starvortexai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              passport.starvortexai.com
            </a>
            .
          </p>
        </div>

        <div className="lg:col-span-2 bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">
              Profile Preferences
            </h3>
            <div className="h-[1px] flex-1 ml-4 bg-zinc-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                  Active Title
                </label>
                <select
                  value={
                    unlockedTitles.includes(form.activeTitle)
                      ? form.activeTitle
                      : unlockedTitles[0] || 'Novice'
                  }
                  onChange={(e) => setForm({ ...form, activeTitle: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {unlockedTitles.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                  Focus Mode
                </label>
                <select
                  value={form.focusMode}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      focusMode: e.target.value as GrindOSPreferences['focusMode'],
                    })
                  }
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Deep Work">Deep Work</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Sprint">Sprint</option>
                  <option value="Recovery">Recovery</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                  Daily Focus Goal
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={form.dailyFocusTarget}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      dailyFocusTarget: Math.min(
                        12,
                        Math.max(1, parseInt(e.target.value, 10) || 2)
                      ),
                    })
                  }
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                Bio / Mission Note
              </label>
              <textarea
                rows={3}
                maxLength={280}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="What are you grinding toward right now?"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs font-mono text-emerald-400">
                {saveMessage || ''}
              </span>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all shadow-[0_0_20px_rgba(59,130,246,0.25)] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Vortex Rank Ladder */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden space-y-5">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-500" />
            <h2 className="text-lg font-bold tracking-tight text-white">
              Vortex Sector Progression
            </h2>
          </div>
          {rankProgress.isSpecialRank && (
            <span className="text-[10px] font-mono px-2.5 py-1 rounded border border-amber-500/40 bg-amber-950/30 text-amber-400 uppercase">
              Special Rank: {profile.rank}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {VORTEX_RANKS.map((tier) => {
            const isCurrent =
              profile.rank === tier.name ||
              (rankProgress.isSpecialRank && currentSector.name === tier.name);
            const unlocked = profile.level >= tier.minLevel;
            const levelRange = tier.maxLevel
              ? `LV ${tier.minLevel}–${tier.maxLevel}`
              : `LV ${tier.minLevel}+`;

            return (
              <div
                key={tier.name}
                className={`p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-blue-950/20 border-blue-500/60 shadow-[0_0_20px_rgba(59,130,246,0.12)]'
                    : unlocked
                      ? 'bg-zinc-900/50 border-zinc-700'
                      : 'bg-zinc-900/20 border-zinc-800/80 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-white uppercase tracking-tight">
                    {tier.name}
                  </span>
                  <span className="text-[10px] font-mono text-blue-400 border border-blue-500/30 bg-blue-950/30 px-2 py-0.5 rounded tabular-nums">
                    {tier.multiplier}x XP
                  </span>
                </div>
                <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-2">
                  {tier.sector} · {levelRange}
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">{tier.summary}</p>
                <p
                  className={`text-[10px] font-mono uppercase tracking-widest mt-3 ${
                    isCurrent
                      ? 'text-blue-400'
                      : unlocked
                        ? 'text-emerald-400'
                        : 'text-zinc-600'
                  }`}
                >
                  {isCurrent ? 'Current Sector' : unlocked ? 'Unlocked' : 'Locked'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements & Titles */}
      <section className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 relative overflow-hidden space-y-5">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent opacity-50" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            <h2 className="text-lg font-bold tracking-tight text-white">
              Achievements & Titles
            </h2>
          </div>
          <span className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded text-zinc-400 tabular-nums">
            {profile.achievements} UNLOCKED
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENT_CATALOG.map((ach) => {
            const unlocked = ach.check({
              xp: profile.xp,
              level: profile.level,
              streak: profile.streak,
              stats: profile.stats,
              appsUsed: profile.appsUsed || ['GrindOS'],
              questsCompleted: questsCompletedCount,
              bossQuestsCompleted: preferences.bossQuestsCompleted,
              focusCyclesCompleted: preferences.focusCyclesCompleted,
            });
            return (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border ${
                  unlocked
                    ? 'bg-zinc-900/40 border-emerald-900/60'
                    : 'bg-zinc-950/60 border-zinc-900 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="font-bold text-sm text-white">{ach.title}</h4>
                  {unlocked && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{ach.description}</p>
                {ach.rewardTitle && (
                  <p className="text-[10px] font-mono uppercase tracking-wider text-blue-400 mt-3">
                    Title: {ach.rewardTitle}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
