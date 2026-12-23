import { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Flag,
  Gift,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { GoalFormModal } from '../components/journey/GoalFormModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { WallpaperStage } from '../components/wallpaper/WallpaperStage';
import { useApp } from '../contexts/AppContext';
import {
  calculateGoalProgressStats,
  calculateLevelProgress,
} from '../services/progressionEngine';
import type { Goal, GoalStatus } from '../types';
import { cn } from '../utils/cn';
import { formatReadableDate } from '../utils/date';

type JourneyFilterTab = 'active' | 'completed' | 'archived';

export function JourneyPage() {
  const {
    profile,
    goals,
    habits,
    companionProgression,
    createGoal,
    editGoal,
    logGoalProgress,
    setGoalStatus,
    toggleGoalMilestone,
    deleteGoal,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const domainFilter = searchParams.get('domain');
  const [filterTab, setFilterTab] = useState<JourneyFilterTab>('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});
  const [progressInputs, setProgressInputs] = useState<Record<string, { delta: string; note: string }>>({});

  const levelInfo = useMemo(
    () => calculateLevelProgress(companionProgression.totalXp),
    [companionProgression.totalXp]
  );

  const domainFilteredGoals = useMemo(() => {
    if (!domainFilter) return goals;
    if (domainFilter === 'Academics') {
      return goals.filter(
        (g) =>
          g.skillDomain === 'Academics' ||
          g.skillDomain === 'Technology' ||
          g.skillDomain === 'Creativity' ||
          g.category === 'Academics' ||
          g.category === 'AI Engineering' ||
          g.category === 'Daily Curiosity Lab'
      );
    }
    if (domainFilter === 'Engineering') {
      return goals.filter(
        (g) => g.skillDomain === 'Engineering' || g.category === 'Coding and DSA'
      );
    }
    return goals.filter((g) => g.skillDomain === domainFilter);
  }, [goals, domainFilter]);

  const activeGoals = useMemo(
    () => domainFilteredGoals.filter((g) => g.status === 'active'),
    [domainFilteredGoals]
  );
  const completedGoals = useMemo(
    () => domainFilteredGoals.filter((g) => g.status === 'completed'),
    [domainFilteredGoals]
  );
  const pausedOrArchived = useMemo(
    () => domainFilteredGoals.filter((g) => g.status === 'paused' || g.status === 'archived'),
    [domainFilteredGoals]
  );

  const visibleGoals =
    filterTab === 'active'
      ? activeGoals
      : filterTab === 'completed'
        ? completedGoals
        : pausedOrArchived;

  const toggleHistory = (id: string) => {
    setExpandedHistoryIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogSubmit = async (goal: Goal) => {
    const input = progressInputs[goal.id];
    const parsed = Number(input?.delta || 1);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    await logGoalProgress(goal.id, parsed, input?.note);
    setProgressInputs((prev) => ({ ...prev, [goal.id]: { delta: '', note: '' } }));
  };

  return (
    <div className="space-y-6 min-w-0 pb-20 md:pb-0">
      {/* Immersive Sunset Anime Study Atmosphere Banner */}
      <WallpaperStage
        preferences={profile.wallpaper}
        context="home"
        className="rounded-3xl shadow-[var(--shadow-editorial)] p-5 sm:p-8"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-[#FFF9FC]">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#211441]/70 px-3 py-1 text-xs font-bold text-[#E8D9FF] backdrop-blur-xs">
              <Compass className="h-3.5 w-3.5 text-[#FF686B]" />
              <span>My Journey · Level {levelInfo.level}</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold text-[#FFF9FC]">
              Your milestones &amp; personal horizons
            </h1>
            <p className="text-xs sm:text-sm text-[#E8D9FF]/90">
              {activeGoals.length} active · {completedGoals.length} completed · Milestones award +50 XP and major goals award +100 XP.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                variant="coral"
                size="sm"
                onClick={() => {
                  setEditingGoal(null);
                  setModalOpen(true);
                }}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                New goal
              </Button>
              <Link to="/room">
                <Button variant="secondary" size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#762BEE]" />}>
                  Visit {profile.companionName}&apos;s Room
                </Button>
              </Link>
            </div>
          </div>

          {profile.companion.visible && (
            <Link to="/room" className="shrink-0 self-end md:self-center">
              <AnimeCompanion
                state={completedGoals.length > 0 ? 'celebrating' : 'encouraging'}
                name={profile.companionName}
                outfitId={companionProgression.currentOutfitId}
                animationsEnabled={profile.animationsEnabled}
                size="lg"
              />
            </Link>
          )}
        </div>
      </WallpaperStage>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1">
          {(
            [
              { id: 'active', label: `Active (${activeGoals.length})` },
              { id: 'completed', label: `Completed (${completedGoals.length})` },
              { id: 'archived', label: `Paused & Archived (${pausedOrArchived.length})` },
            ] as { id: JourneyFilterTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                filterTab === t.id
                  ? 'bg-[#762BEE] text-[#FFF9FC]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {domainFilter && (
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('domain');
              setSearchParams(next, { replace: true });
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#762BEE]/30 bg-[var(--violet-soft)] px-3 py-1 text-xs font-semibold text-[var(--violet-deep)] cursor-pointer hover:opacity-90"
          >
            <span>Filtered: {domainFilter}</span>
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      {/* Goals Grid */}
      {visibleGoals.length === 0 ? (
        <EmptyState
          title={
            filterTab === 'active'
              ? 'Ready for your next chapter'
              : filterTab === 'completed'
                ? 'No completed goals yet'
                : 'No paused or archived goals'
          }
          description="Set clear short-term targets or long-term milestones, link supporting habits, and track daily required pacing."
          action={
            filterTab === 'active' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingGoal(null);
                  setModalOpen(true);
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Create your first goal
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {visibleGoals.map((goal) => {
            const stats = calculateGoalProgressStats(goal);
            const linkedHabits = habits.filter((h) => goal.linkedHabitIds.includes(h.id));
            const historyOpen = Boolean(expandedHistoryIds[goal.id]);
            const draftInput = progressInputs[goal.id] ?? { delta: '', note: '' };

            return (
              <article
                key={goal.id}
                className="bloom-surface rounded-3xl p-5 sm:p-6 space-y-4 min-w-0"
              >
                {/* Header: Horizon, Priority, Category + Edit/Actions */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge color={goal.horizon === 'long-term' ? 'indigo' : 'violet'}>
                        {goal.horizon === 'long-term' ? 'Long-term' : 'Short-term'}
                      </Badge>
                      <Badge color={goal.priority === 'high' ? 'coral' : 'lavender'}>
                        {goal.priority === 'high'
                          ? 'High priority'
                          : goal.priority === 'medium'
                            ? 'Medium priority'
                            : 'Low priority'}
                      </Badge>
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                        {goal.category}
                      </span>
                    </div>

                    <h2 className="font-editorial text-lg sm:text-xl font-bold text-[var(--text-strong)]">
                      {goal.title}
                    </h2>
                    {goal.description && (
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                        {goal.description}
                      </p>
                    )}
                  </div>

                  {/* Progress Ring Summary */}
                  <div className="shrink-0 flex flex-col items-center justify-center rounded-2xl bg-[var(--violet-soft)]/55 px-3.5 py-2 text-center">
                    <span className="font-editorial text-xl font-extrabold tabular-nums text-[#762BEE]">
                      {stats.percent}%
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                      {goal.currentValue}/{goal.targetValue} {goal.unit}
                    </span>
                  </div>
                </div>

                {/* Progress Bar + Deadline / Daily Pace */}
                <div className="space-y-2">
                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        goal.status === 'completed' ? 'bg-[#762BEE]' : 'bg-[#FF686B]'
                      )}
                      style={{ width: `${stats.percent}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    {goal.deadline ? (
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="h-3.5 w-3.5 text-[#762BEE]" />
                        {stats.isOverdue
                          ? `Target passed (${formatReadableDate(goal.deadline)})`
                          : stats.daysLeft === 0
                            ? 'Due today'
                            : `${stats.daysLeft} days remaining (${formatReadableDate(goal.deadline)})`}
                      </span>
                    ) : (
                      <span>Open pacing</span>
                    )}

                    {stats.requiredDailyLabel && (
                      <span className="rounded-full bg-[var(--coral-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--coral-deep)]">
                        Suggested pace: {stats.requiredDailyLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Milestones */}
                {goal.milestones.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <span className="block text-xs font-bold text-[var(--text-strong)]">
                      Milestones ({stats.milestonesCompleted}/{stats.milestonesTotal})
                    </span>
                    <div className="space-y-1.5">
                      {goal.milestones.map((ms) => (
                        <label
                          key={ms.id}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors',
                            ms.completed
                              ? 'bg-[var(--violet-soft)]/50 text-[var(--text-muted)] line-through'
                              : 'bg-[var(--bg-subtle)]/45 text-[var(--text-strong)]'
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={ms.completed}
                            onChange={() => void toggleGoalMilestone(goal.id, ms.id)}
                            className="h-4 w-4 accent-[#762BEE] cursor-pointer"
                          />
                          <span className="flex-1 min-w-0 font-medium">{ms.title}</span>
                          {ms.completed && (
                            <span className="text-[10px] font-bold text-[#762BEE] no-underline">
                              +50 XP
                            </span>
                          )}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked Habits & Personal Reward */}
                {(linkedHabits.length > 0 || goal.personalReward) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                    {linkedHabits.map((h) => (
                      <span
                        key={h.id}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                      >
                        <Flag className="h-3 w-3 text-[#762BEE]" />
                        {h.title}
                      </span>
                    ))}
                    {goal.personalReward && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--coral-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--coral-deep)]">
                        <Gift className="h-3 w-3" />
                        Reward: {goal.personalReward}
                      </span>
                    )}
                  </div>
                )}

                {/* Quick Log Numeric Progress when Active */}
                {goal.status === 'active' && (
                  <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--bg-subtle)]/50 p-2.5">
                    <input
                      type="number"
                      min={0.5}
                      step="any"
                      placeholder={`+${goal.unit}`}
                      value={draftInput.delta}
                      onChange={(e) =>
                        setProgressInputs((prev) => ({
                          ...prev,
                          [goal.id]: { ...draftInput, delta: e.target.value },
                        }))
                      }
                      aria-label={`Log progress for ${goal.title}`}
                      className="w-24 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-strong)]"
                    />
                    <input
                      type="text"
                      placeholder="Progress note (optional)"
                      value={draftInput.note}
                      onChange={(e) =>
                        setProgressInputs((prev) => ({
                          ...prev,
                          [goal.id]: { ...draftInput, note: e.target.value },
                        }))
                      }
                      className="flex-1 min-w-[140px] rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-strong)]"
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleLogSubmit(goal)}
                    >
                      Log
                    </Button>
                  </div>
                )}

                {/* Footer Controls + Collapsible Progress History */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-warm)]">
                  <button
                    type="button"
                    onClick={() => toggleHistory(goal.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-strong)] cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>History ({goal.progressHistory.length})</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform',
                        historyOpen && 'rotate-180'
                      )}
                    />
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {goal.status !== 'completed' && (
                      <Button
                        variant="coral"
                        size="sm"
                        onClick={() => void setGoalStatus(goal.id, 'completed')}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        Complete
                      </Button>
                    )}

                    {goal.status === 'active' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void setGoalStatus(goal.id, 'paused')}
                        leftIcon={<Pause className="h-3.5 w-3.5" />}
                      >
                        Pause
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void setGoalStatus(goal.id, 'active')}
                        leftIcon={<Play className="h-3.5 w-3.5" />}
                      >
                        Resume
                      </Button>
                    )}

                    {goal.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => void setGoalStatus(goal.id, 'archived' as GoalStatus)}
                        aria-label={`Archive ${goal.title}`}
                        className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(goal);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${goal.title}`}
                      className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingGoal(goal)}
                      aria-label={`Delete ${goal.title}`}
                      className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--coral-soft)] hover:text-[#D93D43] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {historyOpen && (
                  <div className="rounded-2xl bg-[var(--bg-subtle)]/40 p-3 space-y-1.5 text-xs">
                    {goal.progressHistory.length === 0 ? (
                      <p className="text-[var(--text-muted)]">No updates logged yet.</p>
                    ) : (
                      goal.progressHistory.map((log) => (
                        <div
                          key={log.id}
                          className="flex flex-wrap items-center justify-between gap-2"
                        >
                          <span className="font-medium text-[var(--text-strong)]">
                            +{log.delta} {goal.unit} (total {log.totalAfter})
                            {log.note ? ` · ${log.note}` : ''}
                          </span>
                          <span className="text-[var(--text-muted)]">{log.date}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Add Goal Button on mobile (Hero banner provides + New goal on tablet/desktop without obscuring cards) */}
      <button
        type="button"
        onClick={() => {
          setEditingGoal(null);
          setModalOpen(true);
        }}
        aria-label="Add goal"
        className="md:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-13 w-13 items-center justify-center rounded-full bg-[#762BEE] text-[#FFF9FC] shadow-[0_14px_30px_-8px_rgba(118,43,238,0.65)] hover:bg-[#6420D6] active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="h-5 w-5 shrink-0" />
      </button>

      <GoalFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingGoal(null);
        }}
        initialGoal={editingGoal}
        habits={habits}
        onSave={async (draft) => {
          if (editingGoal) {
            await editGoal(editingGoal.id, draft);
          } else {
            await createGoal(draft);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        title="Delete goal?"
        description={
          deletingGoal
            ? `Permanently delete "${deletingGoal.title}" and its milestones?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingGoal) void deleteGoal(deletingGoal.id);
        }}
      />
    </div>
  );
}
