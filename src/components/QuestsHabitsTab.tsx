import * as React from 'react';
import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { CoreAttributeKey, Habit, Quest } from '../types/ecosystem';
import { CORE_ATTRIBUTES, getTodayIsoDate } from '../services/progressionEngine';

interface QuestsHabitsTabProps {
  quests: Quest[];
  habits: Habit[];
  usingLocalSubcollections: boolean;
  onCreateQuest: (input: {
    title: string;
    type: 'main' | 'side';
    category: string;
    attribute: CoreAttributeKey;
    xpReward: number;
  }) => Promise<void>;
  onCompleteQuest: (quest: Quest, bonus?: boolean) => Promise<void>;
  onResetQuest: (quest: Quest) => Promise<void>;
  onDeleteQuest: (questId: string) => Promise<void>;
  onCreateHabit: (input: {
    title: string;
    attribute: CoreAttributeKey;
    xpReward: number;
    frequency: 'daily' | 'weekly';
  }) => Promise<void>;
  onCheckInHabit: (habit: Habit) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
  onLogSetback: (amount: number, reason: string) => Promise<void>;
}

export function QuestsHabitsTab({
  quests,
  habits,
  usingLocalSubcollections,
  onCreateQuest,
  onCompleteQuest,
  onResetQuest,
  onDeleteQuest,
  onCreateHabit,
  onCheckInHabit,
  onDeleteHabit,
  onLogSetback,
}: QuestsHabitsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [attributeFilter, setAttributeFilter] = useState<string>('all');

  const [showQuestModal, setShowQuestModal] = useState(false);
  const [questForm, setQuestForm] = useState({
    title: '',
    type: 'main' as 'main' | 'side',
    attribute: 'knowledge' as CoreAttributeKey,
    xpReward: 25,
  });

  const [showHabitForm, setShowHabitForm] = useState(false);
  const [habitForm, setHabitForm] = useState({
    title: '',
    attribute: 'discipline' as CoreAttributeKey,
    xpReward: 20,
    frequency: 'daily' as 'daily' | 'weekly',
  });

  const today = getTodayIsoDate();

  const filteredQuests = useMemo(() => {
    return quests
      .filter((q) => {
        if (statusFilter === 'active' && q.completed) return false;
        if (statusFilter === 'completed' && !q.completed) return false;
        if (attributeFilter !== 'all' && q.attribute !== attributeFilter) return false;
        if (
          searchQuery.trim() &&
          !q.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [quests, statusFilter, attributeFilter, searchQuery]);

  const handleQuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questForm.title.trim()) return;
    await onCreateQuest({
      title: questForm.title.trim(),
      type: questForm.type,
      category: questForm.attribute,
      attribute: questForm.attribute,
      xpReward: Math.max(5, Math.min(500, Number(questForm.xpReward) || 25)),
    });
    setQuestForm({ title: '', type: 'main', attribute: 'knowledge', xpReward: 25 });
    setShowQuestModal(false);
  };

  const handleHabitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitForm.title.trim()) return;
    await onCreateHabit({
      title: habitForm.title.trim(),
      attribute: habitForm.attribute,
      xpReward: Math.max(5, Math.min(200, Number(habitForm.xpReward) || 20)),
      frequency: habitForm.frequency,
    });
    setHabitForm({ title: '', attribute: 'discipline', xpReward: 20, frequency: 'daily' });
    setShowHabitForm(false);
  };

  return (
    <div className="space-y-8">
      {usingLocalSubcollections && (
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-amber-200">
          Quest and habit item lists are cached locally on this browser while your XP, Level, Vortex Rank, Titles, and Core Attributes stay synced to your StarVortexAI profile in Firestore.
        </div>
      )}

      {/* Daily Habits Section */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Recurring Habits</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Daily check-ins build your consistency streak and award attribute XP directly to your ecosystem profile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHabitForm((prev) => !prev)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Habit
          </button>
        </div>

        {showHabitForm && (
          <form
            onSubmit={handleHabitSubmit}
            className="p-4 bg-slate-950 border border-slate-800 rounded-lg grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Habit Name</label>
              <input
                type="text"
                required
                value={habitForm.title}
                onChange={(e) => setHabitForm({ ...habitForm, title: e.target.value })}
                placeholder="e.g. 45m Deep Reading"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Attribute</label>
              <select
                value={habitForm.attribute}
                onChange={(e) =>
                  setHabitForm({ ...habitForm, attribute: e.target.value as CoreAttributeKey })
                }
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {CORE_ATTRIBUTES.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">XP Reward</label>
              <input
                type="number"
                min={5}
                max={200}
                value={habitForm.xpReward}
                onChange={(e) =>
                  setHabitForm({ ...habitForm, xpReward: parseInt(e.target.value, 10) || 15 })
                }
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                Save Habit
              </button>
              <button
                type="button"
                onClick={() => setShowHabitForm(false)}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {habits.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-lg p-6 text-center space-y-2">
            <p className="text-sm text-slate-400">No habits configured yet.</p>
            <button
              type="button"
              onClick={() => setShowHabitForm(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Add First Habit
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg">
            {habits.map((habit) => {
              const doneToday = habit.lastCompletedDate === today;
              return (
                <div
                  key={habit.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">{habit.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {habit.frequency === 'daily' ? 'Daily' : 'Weekly'} · {habit.attribute} · +{habit.xpReward} XP · {habit.streak}d streak
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={doneToday}
                      onClick={() => onCheckInHabit(habit)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        doneToday
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 cursor-default'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {doneToday ? 'Completed Today' : 'Check In'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label={`Delete ${habit.title}`}
                      className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quests Section */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Quests & Tasks</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Organize milestones across your 5 Core Attributes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowQuestModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Quest
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quests..."
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
              {(['all', 'active', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === status
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by attribute"
              value={attributeFilter}
              onChange={(e) => setAttributeFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Attributes</option>
              {CORE_ATTRIBUTES.map((attr) => (
                <option key={attr.key} value={attr.key}>
                  {attr.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quest List */}
        {filteredQuests.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-lg p-8 text-center space-y-3">
            <p className="text-sm text-slate-400">
              {quests.length === 0
                ? 'No quests created yet. Add your first quest to start earning attribute XP.'
                : 'No quests match your current filter.'}
            </p>
            {quests.length === 0 && (
              <button
                type="button"
                onClick={() => setShowQuestModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                Create Quest
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg">
            {filteredQuests.map((quest) => (
              <div
                key={quest.id}
                className={`flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 transition-colors ${
                  quest.completed ? 'bg-slate-950/40 opacity-75' : 'hover:bg-slate-800/30'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      quest.completed ? 'line-through text-slate-400' : 'text-white'
                    }`}
                  >
                    {quest.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    {quest.type === 'main' ? 'Main Quest' : 'Side Quest'} · {quest.attribute} · +{quest.xpReward} XP
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!quest.completed ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onCompleteQuest(quest, false)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => onCompleteQuest(quest, true)}
                        title="Complete with Discipline Bonus (+15 XP)"
                        className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        +15 Bonus
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onResetQuest(quest)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reopen
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteQuest(quest.id)}
                    aria-label={`Delete ${quest.title}`}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Accountability Adjustments */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Accountability Adjustments</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Optional self-reported XP deductions if you miss a planned commitment.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onLogSetback(20, 'Missed Planned Focus Block')}
            className="px-4 py-2 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-800/50 text-rose-300 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            Missed Focus Block (-20 XP)
          </button>
          <button
            type="button"
            onClick={() => onLogSetback(30, 'Skipped Daily Commitment')}
            className="px-4 py-2 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-800/50 text-rose-300 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            Skipped Commitment (-30 XP)
          </button>
        </div>
      </section>

      {/* Create Quest Modal */}
      {showQuestModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
            <h3 className="text-lg font-semibold text-white">New Quest</h3>
            <form onSubmit={handleQuestSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Quest Title</label>
                <input
                  autoFocus
                  required
                  type="text"
                  value={questForm.title}
                  onChange={(e) => setQuestForm({ ...questForm, title: e.target.value })}
                  placeholder="e.g. Complete System Architecture Draft"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Core Attribute</label>
                  <select
                    value={questForm.attribute}
                    onChange={(e) =>
                      setQuestForm({
                        ...questForm,
                        attribute: e.target.value as CoreAttributeKey,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    {CORE_ATTRIBUTES.map((attr) => (
                      <option key={attr.key} value={attr.key}>
                        {attr.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">XP Reward</label>
                  <input
                    required
                    type="number"
                    min={5}
                    max={500}
                    value={questForm.xpReward}
                    onChange={(e) =>
                      setQuestForm({
                        ...questForm,
                        xpReward: parseInt(e.target.value, 10) || 20,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Quest Priority</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQuestForm({ ...questForm, type: 'main' })}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      questForm.type === 'main'
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Main Quest
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestForm({ ...questForm, type: 'side' })}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      questForm.type === 'side'
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Side Quest
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuestModal(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  Save Quest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
