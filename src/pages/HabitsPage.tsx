import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, Info, Plus, Search } from 'lucide-react';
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
import { fromDateKey, isHabitScheduledOnDate } from '../utils/date';
import {
  compareHabitsChronologically,
  normalizeHabitTitle,
} from '../utils/scheduling';

export function HabitsPage() {
  const {
    habits,
    completions,
    todayKey,
    createHabit,
    editHabit,
    deleteHabit,
    archiveHabit,
    restoreHabit,
    toggleHabitCompletion,
  } = useApp();

  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<HabitCategory | 'All'>('All');
  const [timeFilter, setTimeFilter] = useState<TimeOfDay | 'All'>('All');
  const [showCompletedToday, setShowCompletedToday] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);
  const [archiveConfirm, setArchiveConfirm] = useState<{
    habit: Habit;
    action: 'archive' | 'restore';
  } | null>(null);

  const referenceDate = useMemo(() => fromDateKey(todayKey), [todayKey]);
  const lookup = useMemo(() => buildCompletionLookup(completions), [completions]);

  const activeCount = useMemo(() => habits.filter((h) => !h.archived).length, [habits]);
  const archivedCount = useMemo(() => habits.filter((h) => h.archived).length, [habits]);

  const duplicateTitleCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of habits) {
      if (h.archived) continue;
      const key = normalizeHabitTitle(h.title);
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let dupRows = 0;
    for (const count of counts.values()) {
      if (count > 1) dupRows += count - 1;
    }
    return dupRows;
  }, [habits]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return habits
      .filter((habit) => {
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
      })
      .sort(compareHabitsChronologically);
  }, [habits, tab, categoryFilter, timeFilter, searchQuery]);

  const activeCompletedToday = useMemo(
    () =>
      tab === 'active'
        ? filteredHabits.filter(
            (h) =>
              isHabitScheduledOnDate(h, todayKey, referenceDate) &&
              isHabitCompletedOnDate(lookup, h.id, todayKey)
          )
        : [],
    [tab, filteredHabits, todayKey, referenceDate, lookup]
  );

  const visibleMainHabits = useMemo(() => {
    if (tab !== 'active' || activeCompletedToday.length === 0) return filteredHabits;
    const completedIds = new Set(activeCompletedToday.map((h) => h.id));
    return filteredHabits.filter((h) => !completedIds.has(h.id));
  }, [tab, filteredHabits, activeCompletedToday]);

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[var(--text-strong)]">
            Habits
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Organize daily rituals, schedules, and reminders.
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

      {/* Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1 self-start">
            <button
              type="button"
              onClick={() => setTab('active')}
              className={cn(
                'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                tab === 'active'
                  ? 'bg-[var(--bg-card)] text-[#762BEE] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('archived')}
              className={cn(
                'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                tab === 'archived'
                  ? 'bg-[var(--bg-card)] text-[#762BEE] shadow-xs'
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
                className="w-full rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] pl-8 pr-3.5 py-1.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as TimeOfDay | 'All')}
              aria-label="Filter by time of day"
              className="rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs sm:text-sm text-[var(--text-strong)]"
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

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
              categoryFilter === 'All'
                ? 'border-transparent bg-[#762BEE] text-[#FFF9FC]'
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
                'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                categoryFilter === category
                  ? 'border-[#762BEE] bg-[var(--violet-soft)] text-[var(--violet-deep)]'
                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {duplicateTitleCount > 0 && tab === 'active' && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/65 px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          <Info className="h-4 w-4 shrink-0 text-[#762BEE] mt-0.5" />
          <span>
            You have {duplicateTitleCount} repeated habit entr{duplicateTitleCount === 1 ? 'y' : 'ies'} from an earlier setup. Existing items were kept safe — you can archive or remove extras anytime using each habit&apos;s menu.
          </span>
        </div>
      )}

      {filteredHabits.length === 0 ? (
        <EmptyState
          title={tab === 'archived' ? 'No archived habits' : 'No habits found'}
          description={
            tab === 'archived'
              ? 'Archived habits preserve your past history without crowding daily views.'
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
        <div className="space-y-4">
          {visibleMainHabits.length > 0 && (
            <div className="space-y-2.5">
              {visibleMainHabits.map((habit) => {
                const stats = calculateHabitStreaks(habit, lookup, referenceDate);
                const scheduledToday =
                  !habit.archived && isHabitScheduledOnDate(habit, todayKey, referenceDate);
                const doneToday =
                  scheduledToday && isHabitCompletedOnDate(lookup, habit.id, todayKey);

                return (
                    <HabitRow
                    key={habit.id}
                    habit={habit}
                    canToggle={scheduledToday}
                    completed={doneToday}
                    showQuickArchiveAction
                    currentStreak={stats.currentStreak}
                    completionRate={stats.completionRate}
                    onToggle={
                      scheduledToday ? () => toggleHabitCompletion(habit.id, todayKey) : undefined
                    }
                    onEdit={() => {
                      setEditingHabit(habit);
                      setModalOpen(true);
                    }}
                    onArchiveToggle={() =>
                      setArchiveConfirm({
                        habit,
                        action: habit.archived ? 'restore' : 'archive',
                      })
                    }
                    onDelete={() => setDeletingHabit(habit)}
                  />
                );
              })}
            </div>
          )}

          {activeCompletedToday.length > 0 && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowCompletedToday((v) => !v)}
                aria-expanded={showCompletedToday}
                className="w-full flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#762BEE]" />
                  <span>Completed today ({activeCompletedToday.length})</span>
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform duration-200',
                    showCompletedToday && 'rotate-180'
                  )}
                />
              </button>

              {showCompletedToday && (
                <div className="space-y-2.5">
                  {activeCompletedToday.map((habit) => {
                    const stats = calculateHabitStreaks(habit, lookup, referenceDate);
                    return (
                      <HabitRow
                        key={habit.id}
                        habit={habit}
                        canToggle
                        completed
                        showQuickArchiveAction
                        currentStreak={stats.currentStreak}
                        completionRate={stats.completionRate}
                        onToggle={() => toggleHabitCompletion(habit.id, todayKey)}
                        onEdit={() => {
                          setEditingHabit(habit);
                          setModalOpen(true);
                        }}
                        onArchiveToggle={() =>
                          setArchiveConfirm({
                            habit,
                            action: 'archive',
                          })
                        }
                        onDelete={() => setDeletingHabit(habit)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <HabitFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingHabit(null);
        }}
        initialHabit={editingHabit}
        existingHabits={habits}
        onSave={async (draft) => {
          if (editingHabit) {
            await editHabit(editingHabit.id, draft);
          } else {
            await createHabit(draft);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(archiveConfirm)}
        onClose={() => setArchiveConfirm(null)}
        title={archiveConfirm?.action === 'restore' ? 'Restore habit?' : 'Archive habit?'}
        description={
          archiveConfirm
            ? archiveConfirm.action === 'restore'
              ? `Restore "${archiveConfirm.habit.title}" to your active habits, today's checklist, and upcoming schedule?`
              : `Archive "${archiveConfirm.habit.title}"? It will be hidden from today's checklist, upcoming reminders, and future dates while preserving past completion history.`
            : ''
        }
        confirmLabel={archiveConfirm?.action === 'restore' ? 'Restore habit' : 'Archive habit'}
        danger={false}
        onConfirm={() => {
          if (!archiveConfirm) return;
          if (archiveConfirm.action === 'restore') {
            void restoreHabit(archiveConfirm.habit.id);
          } else {
            void archiveHabit(archiveConfirm.habit.id);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingHabit)}
        onClose={() => setDeletingHabit(null)}
        title="Delete habit?"
        description={
          deletingHabit
            ? `Permanently delete "${deletingHabit.title}" and its completion history? Archiving keeps past insights intact.`
            : ''
        }
        confirmLabel="Delete permanently"
        onConfirm={() => {
          if (deletingHabit) {
            void deleteHabit(deletingHabit.id);
          }
        }}
      />
    </div>
  );
}
