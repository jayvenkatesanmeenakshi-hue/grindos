import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Timer,
  TrendingUp,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import {
  ActivityLog,
  CoreAttributeKey,
  EcosystemUserDoc,
  GrindOSPreferences,
  Habit,
  Quest,
} from '../types/ecosystem';
import {
  CORE_ATTRIBUTES,
  computeLevelProgress,
  computeNextRankProgress,
  getTodayIsoDate,
} from '../services/progressionEngine';

interface OverviewTabProps {
  profile: EcosystemUserDoc;
  preferences: GrindOSPreferences;
  quests: Quest[];
  habits: Habit[];
  activities: ActivityLog[];
  onCompleteQuest: (quest: Quest, bonus?: boolean) => Promise<void>;
  onCheckInHabit: (habit: Habit) => Promise<void>;
  onCompleteFocusCycle: (minutes: number, attribute: CoreAttributeKey) => Promise<void>;
  onNavigateTab: (tab: 'overview' | 'quests' | 'profile' | 'ecosystem') => void;
}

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

export function OverviewTab({
  profile,
  preferences,
  quests,
  habits,
  activities,
  onCompleteQuest,
  onCheckInHabit,
  onCompleteFocusCycle,
  onNavigateTab,
}: OverviewTabProps) {
  const [presetMinutes, setPresetMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [focusAttribute, setFocusAttribute] = useState<CoreAttributeKey>('discipline');
  const [submittingFocus, setSubmittingFocus] = useState<boolean>(false);

  const today = getTodayIsoDate();
  const levelProg = useMemo(() => computeLevelProgress(profile.xp), [profile.xp]);
  const rankProg = useMemo(
    () => computeNextRankProgress(profile.xp, profile.rank),
    [profile.xp, profile.rank]
  );

  const radarData = useMemo(
    () =>
      CORE_ATTRIBUTES.map((attr) => ({
        subject: attr.label,
        value: profile.stats[attr.key] || 0,
      })),
    [profile.stats]
  );

  const activeQuests = useMemo(
    () => quests.filter((q) => !q.completed).slice(0, 5),
    [quests]
  );

  const pendingHabits = useMemo(
    () => habits.filter((h) => h.lastCompletedDate !== today).slice(0, 4),
    [habits, today]
  );

  const xpToday = useMemo(() => {
    const todayStr = new Date().toDateString();
    return activities.reduce((sum, item) => {
      let itemDate: Date | null = null;
      if (typeof item.timestamp === 'number') {
        itemDate = new Date(item.timestamp);
      } else if (
        item.timestamp &&
        typeof (item.timestamp as { toDate?: () => Date }).toDate === 'function'
      ) {
        itemDate = (item.timestamp as { toDate: () => Date }).toDate();
      }
      if (itemDate && itemDate.toDateString() === todayStr && item.xpGained > 0) {
        return sum + item.xpGained;
      }
      return sum;
    }, 0);
  }, [activities]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setTimerRunning(false);
          onCompleteFocusCycle(presetMinutes, focusAttribute);
          return presetMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, presetMinutes, focusAttribute, onCompleteFocusCycle]);

  const handleSelectPreset = (mins: number) => {
    setTimerRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleManualLogFocus = async () => {
    if (submittingFocus) return;
    setSubmittingFocus(true);
    try {
      setTimerRunning(false);
      await onCompleteFocusCycle(presetMinutes, focusAttribute);
      setSecondsLeft(presetMinutes * 60);
    } finally {
      setSubmittingFocus(false);
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-8">
      {/* Primary Progression Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-400 mb-1">
                {preferences.activeTitle || profile.rank} · {preferences.focusMode} Mode
              </p>
              <div className="flex items-baseline gap-4">
                <span className="text-5xl font-bold tracking-tight text-white tabular-nums">
                  Level {levelProg.level}
                </span>
                <span className="text-lg font-semibold text-blue-400">{profile.rank}</span>
              </div>
            </div>

            <div className="flex items-center gap-6 text-right">
              <div>
                <p className="text-xs text-slate-400">Total XP</p>
                <p className="text-xl font-semibold text-white font-mono tabular-nums">
                  {profile.xp.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Streak</p>
                <p className="text-xl font-semibold text-amber-400 font-mono tabular-nums flex items-center justify-end gap-1.5">
                  <Flame className="w-4 h-4" />
                  {profile.streak}d
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-800/80">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Next Level</span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {levelProg.xpInLevel} / {levelProg.xpForNextLevel} XP
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${levelProg.percent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">
                  {rankProg.isSpecialRank
                    ? `Special Rank (${rankProg.currentRank})`
                    : rankProg.nextRank
                      ? `Next Rank: ${rankProg.nextRank.name}`
                      : 'Maximum Standard Rank'}
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {rankProg.nextRank ? `${rankProg.xpToNext} XP remaining` : 'Achieved'}
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${rankProg.percent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Daily Summary */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-200 mb-4">Today's Output</h2>
            <div className="grid grid-cols-2 gap-y-5 gap-x-4">
              <div>
                <p className="text-xs text-slate-400">XP Earned Today</p>
                <p className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
                  +{xpToday}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Quests Completed</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1">
                  {quests.filter((q) => q.completed).length}/{quests.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Daily Habits</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1">
                  {habits.filter((h) => h.lastCompletedDate === today).length}/{habits.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Achievements</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1">
                  {profile.achievements}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>Active Nodes: {(profile.appsUsed || ['GrindOS']).length}</span>
            <button
              onClick={() => onNavigateTab('ecosystem')}
              className="text-blue-400 hover:text-blue-300 font-medium transition-colors whitespace-nowrap shrink-0"
            >
              View Ecosystem
            </button>
          </div>
        </div>
      </section>

      {/* Main Workspace Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Focus Timer + Active Quests & Habits */}
        <div className="lg:col-span-2 space-y-6">
          {/* Focus Cycle Runner */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Timer className="w-4 h-4 text-blue-400" />
                  Focus Cycle
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Complete a timed work block to earn +{Math.max(15, presetMinutes)} XP for your chosen attribute.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                {[15, 25, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSelectPreset(mins)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      presetMinutes === mins
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="text-5xl font-bold font-mono tabular-nums tracking-tight text-white">
                {mm}:{ss}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Target Attribute"
                  value={focusAttribute}
                  onChange={(e) => setFocusAttribute(e.target.value as CoreAttributeKey)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-blue-500"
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
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {timerRunning ? 'Pause' : 'Start Timer'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(presetMinutes * 60);
                  }}
                  aria-label="Reset Timer"
                  className="p-2 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={submittingFocus}
                  onClick={handleManualLogFocus}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {submittingFocus ? 'Logging...' : 'Log Completed Session'}
                </button>
              </div>
            </div>
          </div>

          {/* Priority Quests & Habits */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Priority Quests & Daily Habits</h2>
              <button
                type="button"
                onClick={() => onNavigateTab('quests')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
              >
                Manage All
              </button>
            </div>

            {pendingHabits.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-400">Due Today</p>
                <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg">
                  {pendingHabits.map((habit) => (
                    <div
                      key={habit.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 truncate">{habit.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                          Habit · {habit.attribute} · +{habit.xpReward} XP · {habit.streak}d streak
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCheckInHabit(habit)}
                        className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        Check In
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Active Quests</p>
              {activeQuests.length === 0 ? (
                <div className="border border-dashed border-slate-800 rounded-lg p-6 text-center space-y-3">
                  <p className="text-sm text-slate-400">
                    No active quests queued right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('quests')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    Create Your First Quest
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg">
                  {activeQuests.map((quest) => (
                    <div
                      key={quest.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 truncate">{quest.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                          {quest.type === 'main' ? 'Main Quest' : 'Side Quest'} · {quest.attribute} · +{quest.xpReward} XP
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCompleteQuest(quest)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: 5 Core Attributes + Recent Activity */}
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                Core Attributes
              </h2>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {Object.values(profile.stats).reduce((a, b) => a + b, 0)} pts
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                  <PolarGrid stroke="#1e293b" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <Radar
                    name="Attributes"
                    dataKey="value"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-slate-800/80 mt-2">
              {CORE_ATTRIBUTES.map((attr) => (
                <div key={attr.key} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="text-slate-300">{attr.label}</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {profile.stats[attr.key] || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-6">
            <h2 className="text-base font-semibold text-white mb-4">Recent XP Log</h2>
            {activities.length === 0 ? (
              <p className="text-sm text-slate-400">
                Complete a quest, habit, or focus session to record XP activity.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {activities.slice(0, 6).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-slate-200 truncate">{item.action}</p>
                      <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                        {item.attribute || item.source} · {formatActivityTime(item.timestamp)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        item.xpGained >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {item.xpGained >= 0 ? `+${item.xpGained}` : item.xpGained} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
