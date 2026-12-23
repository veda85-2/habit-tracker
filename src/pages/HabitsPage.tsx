import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { HabitFormModal } from '../components/habits/HabitFormModal';
import { HabitRow } from '../components/habits/HabitRow';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import {
  buildCompletionLookup,
  calculateHabitStreaks,
  isHabitCompletedOnDate,
} from '../services/analyticsService';
import {
  HABIT_CATEGORIES,
  TIME_OF_DAY_OPTIONS,
  type Habit,
  type HabitCategory,
  type TimeOfDay,
} from '../types';
import { cn } from '../utils/cn';
import { getTodayKey, isHabitScheduledOnDate } from '../utils/date';

export function HabitsPage() {
  const {
    habits,
    completions,
    createHabit,
    editHabit,
    deleteHabit,
    archiveHabit,
    restoreHabit,
    toggleHabitCompletion,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<HabitCategory | 'All'>('All');
  const [timeFilter, setTimeFilter] = useState<TimeOfDay | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);

  const todayKey = getTodayKey();
  const lookup = useMemo(() => buildCompletionLookup(completions), [completions]);

  const activeCount = useMemo(() => habits.filter((h) => !h.archived).length, [habits]);
  const archivedCount = useMemo(() => habits.filter((h) => h.archived).length, [habits]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return habits.filter((habit) => {
      if (tab === 'active' && habit.archived) return false;
      if (tab === 'archived' && !habit.archived) return false;
      if (categoryFilter !== 'All' && habit.category !== categoryFilter) return false;
      if (timeFilter !== 'All' && habit.timeOfDay !== timeFilter) return false;
      if (q) {
        const matchTitle = habit.title.toLowerCase().includes(q);
        const matchDesc = (habit.description ?? '').toLowerCase().includes(q);
        const matchCat = habit.category.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchCat) return false;
      }
      return true;
    });
  }, [habits, tab, categoryFilter, timeFilter, searchQuery]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            Habits
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Manage rituals, reminders, schedules, and archived habits.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setEditingHabit(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" />}
          className="w-full sm:w-auto"
        >
          New habit
        </Button>
      </div>

      {/* Lightweight Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1 self-start">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                tab === 'active'
                  ? 'bg-[var(--bg-card)] text-[var(--text-strong)]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('archived')}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                tab === 'archived'
                  ? 'bg-[var(--bg-card)] text-[var(--text-strong)]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Archived ({archivedCount})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 flex-1 sm:max-w-md">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search habits..."
                aria-label="Search habits"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] pl-8 pr-3 py-1.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as TimeOfDay | 'All')}
              aria-label="Filter by time of day"
              className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs sm:text-sm text-[var(--text-strong)]"
            >
              <option value="All">Any time</option>
              {TIME_OF_DAY_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
              categoryFilter === 'All'
                ? 'border-transparent bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
            )}
          >
            All
          </button>
          {HABIT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setCategoryFilter(category)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                categoryFilter === category
                  ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {filteredHabits.length === 0 ? (
        <EmptyState
          title={tab === 'archived' ? 'No archived habits' : 'No habits found'}
          description={
            tab === 'archived'
              ? 'Archived habits preserve your past consistency without crowding daily lists.'
              : 'Create a new habit or adjust your filters.'
          }
          action={
            tab === 'active' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setCategoryFilter('All');
                  setTimeFilter('All');
                  setSearchQuery('');
                  setEditingHabit(null);
                  setModalOpen(true);
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Create habit
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-2">
          {filteredHabits.map((habit) => {
            const stats = calculateHabitStreaks(habit, lookup);
            const scheduledToday = !habit.archived && isHabitScheduledOnDate(habit, todayKey);
            const doneToday = scheduledToday && isHabitCompletedOnDate(lookup, habit.id, todayKey);

            return (
              <HabitRow
                key={habit.id}
                habit={habit}
                canToggle={scheduledToday}
                completed={doneToday}
                currentStreak={stats.currentStreak}
                completionRate={stats.completionRate}
                onToggle={
                  scheduledToday
                    ? () => {
                        const completed = toggleHabitCompletion(habit.id, todayKey);
                        if (completed) {
                          showToast({
                            title: 'Completed today',
                            description: `"${habit.title}" marked done.`,
                            variant: 'sage',
                            actionLabel: 'Undo',
                            onAction: () => toggleHabitCompletion(habit.id, todayKey),
                          });
                        }
                      }
                    : undefined
                }
                onEdit={() => {
                  setEditingHabit(habit);
                  setModalOpen(true);
                }}
                onArchiveToggle={() =>
                  habit.archived ? restoreHabit(habit.id) : archiveHabit(habit.id)
                }
                onDelete={() => setDeletingHabit(habit)}
              />
            );
          })}
        </div>
      )}

      <HabitFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingHabit(null);
        }}
        initialHabit={editingHabit}
        onSave={(draft) => {
          if (editingHabit) {
            editHabit(editingHabit.id, draft);
          } else {
            createHabit(draft);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingHabit)}
        onClose={() => setDeletingHabit(null)}
        title="Delete habit?"
        description={
          deletingHabit
            ? `Permanently delete "${deletingHabit.title}" and its completion history? Archiving preserves past analytics.`
            : ''
        }
        confirmLabel="Delete permanently"
        onConfirm={() => {
          if (deletingHabit) {
            deleteHabit(deletingHabit.id);
          }
        }}
      />
    </div>
  );
}
