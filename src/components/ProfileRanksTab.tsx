import * as React from 'react';
import { useEffect, useState } from 'react';
import { Award, Check, Shield, User as UserIcon } from 'lucide-react';
import { EcosystemUserDoc, GrindOSPreferences } from '../types/ecosystem';
import {
  ACHIEVEMENT_CATALOG,
  VORTEX_RANKS,
  computeNextRankProgress,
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

  const rankProgress = computeNextRankProgress(profile.xp, profile.rank);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await onSavePreferences(form);
      setSaveMessage(
        res.syncedToCloud
          ? 'Preferences saved to your profile.'
          : 'Preferences saved locally for this browser.'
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
      {/* Unified StarVortexAI Identity & Safe Preferences */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName || 'Passport profile avatar'}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg font-bold text-slate-200">
                {initials || <UserIcon className="w-6 h-6" />}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-white truncate">
                {profile.displayName || 'StarVortex Operative'}
              </h2>
              <p className="text-xs text-slate-400 truncate">{profile.email}</p>
              <p className="text-xs font-medium text-blue-400 mt-1">
                {profile.rank} · Level {profile.level}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800/80 border-t border-slate-800 pt-2 text-xs">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-400">Passport UID</span>
              <span className="font-mono text-slate-200 truncate max-w-[180px]">
                {profile.uid}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-400">Active Title</span>
              <span className="text-slate-200 font-medium">
                {preferences.activeTitle || profile.rank}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-400">Unlocked Titles</span>
              <span className="font-mono text-slate-200 tabular-nums">
                {unlockedTitles.length}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-slate-400">Connected Nodes</span>
              <span className="font-mono text-slate-200 tabular-nums">
                {(profile.appsUsed || ['GrindOS']).length}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <p className="text-xs text-slate-400 leading-relaxed">
              Identity credentials are managed centrally by{' '}
              <a
                href="https://passport.starvortexai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline"
              >
                StarVortex Passport
              </a>
              .
            </p>
          </div>
        </div>

        {/* Editable Safe Preferences */}
        <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-xl p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">Profile Preferences</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize your active display title, focus cadence, and personal profile note.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Active Title
                </label>
                <select
                  value={
                    unlockedTitles.includes(form.activeTitle)
                      ? form.activeTitle
                      : unlockedTitles[0] || 'Novice'
                  }
                  onChange={(e) => setForm({ ...form, activeTitle: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {unlockedTitles.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Deep Work">Deep Work</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Sprint">Sprint</option>
                  <option value="Recovery">Recovery</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Daily Focus Target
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Profile Bio / Current Objective
              </label>
              <textarea
                rows={3}
                maxLength={280}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Describe your current focus, learning track, or weekly goal..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
              />
              <p className="text-xs text-slate-500 text-right tabular-nums">
                {form.bio.length}/280
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-emerald-400">
                {saveMessage && <span>{saveMessage}</span>}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Vortex Rank Progression Ladder */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-400" />
              Vortex Rank Progression
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Your Vortex Rank syncs across StarVortexAI Mainframe and Passport as you earn XP and level up.
            </p>
          </div>
          {rankProgress.isSpecialRank && (
            <span className="text-xs font-medium text-amber-300">
              Special Ecosystem Rank Active: {profile.rank}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {VORTEX_RANKS.map((tier) => {
            const isCurrent = profile.rank === tier.name;
            const reached =
              profile.xp >= tier.minXp && profile.level >= tier.minLevel;
            return (
              <div
                key={tier.name}
                className={`p-4 rounded-lg border transition-colors ${
                  isCurrent
                    ? 'bg-blue-950/30 border-blue-500/60'
                    : reached
                      ? 'bg-slate-950/60 border-slate-700'
                      : 'bg-slate-950/30 border-slate-800/80 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold text-white">{tier.name}</span>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    Lv {tier.minLevel}+ · {tier.minXp.toLocaleString()} XP
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{tier.summary}</p>
                <p className="text-xs font-medium mt-3 text-blue-400">
                  {isCurrent ? 'Current Rank' : reached ? 'Unlocked' : 'Locked'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements & Titles */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Achievements & Unlocked Titles
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Completed milestones unlock new titles while preserving any custom ecosystem titles on your account.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-300 tabular-nums">
            {profile.achievements} Unlocked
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
            });
            return (
              <div
                key={ach.id}
                className={`p-4 rounded-lg border ${
                  unlocked
                    ? 'bg-slate-950/70 border-emerald-500/40'
                    : 'bg-slate-950/30 border-slate-800/80 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-white">{ach.title}</span>
                  {unlocked && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{ach.description}</p>
                {ach.rewardTitle && (
                  <p className="text-xs text-slate-300 mt-3">
                    Title: <span className="font-medium text-blue-400">{ach.rewardTitle}</span>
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
