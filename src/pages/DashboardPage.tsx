import { useMemo, useState } from 'react';
import { addDays, format, subDays } from 'date-fns';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { MisoCompanion } from '../components/companion/MisoCompanion';
import { WeeklyStrip } from '../components/dashboard/WeeklyStrip';
import { HabitFormModal } from '../components/habits/HabitFormModal';
import { HabitRow } from '../components/habits/HabitRow';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import { useCompanionState } from '../hooks/useCompanionState';
import {
  buildCompletionLookup,
  calculateHabitStreaks,
  getDaySummary,
  getScheduledHabitsForDate,
  isHabitCompletedOnDate,
} from '../services/analyticsService';
import { TIME_OF_DAY_OPTIONS, type Habit } from '../types';
import {
  formatReadableDate,
  getTimeOfDayGreeting,
  getTodayKey,
  getWeekDays,
} from '../utils/date';

export function DashboardPage() {
  const {
    profile,
    habits,
    completions,
    companionBurst,
    triggerCompanionBurst,
    createHabit,
    editHabit,
    archiveHabit,
    deleteHabit,
    toggleHabitCompletion,
    showToast,
  } = useApp();

  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const weekDates = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);
  const completionLookup = useMemo(() => buildCompletionLookup(completions), [completions]);

  const daySummary = useMemo(
    () => getDaySummary(habits, completions, selectedDateKey, new Date(), completionLookup),
    [habits, completions, selectedDateKey, completionLookup]
  );

  const scheduledHabits = useMemo(
    () =>
      getScheduledHabitsForDate(habits, selectedDateKey).sort(
        (a, b) =>
          TIME_OF_DAY_OPTIONS.indexOf(a.timeOfDay) -
          TIME_OF_DAY_OPTIONS.indexOf(b.timeOfDay)
      ),
    [habits, selectedDateKey]
  );

  const companion = useCompanionState({
    companionName: profile.companionName,
    personality: profile.reminderPersonality,
    scheduledCount: daySummary.scheduledCount,
    completedCount: daySummary.completedCount,
    companionBurst,
    triggerPlayful: () => triggerCompanionBurst('playful'),
  });

  const greeting = getTimeOfDayGreeting();
  const { showGreeting, showCompanion, showWeeklyStrip, showProgress } =
    profile.dashboardVisibility;

  const handleToggleHabit = (habit: Habit) => {
    if (daySummary.isFuture) return;
    const nowDone = toggleHabitCompletion(habit.id, selectedDateKey);
    if (nowDone) {
      showToast({
        title: 'Checked off',
        description: `"${habit.title}" completed.`,
        variant: 'sage',
        actionLabel: 'Undo',
        onAction: () => {
          toggleHabitCompletion(habit.id, selectedDateKey);
        },
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 sm:space-y-7 min-w-0">
      {/* Greeting + Miso Companion */}
      {(showGreeting || showCompanion) && (
        <header className="flex items-center justify-between gap-4 pt-1">
          {showGreeting ? (
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {format(new Date(), 'EEEE, MMM d')}
              </p>
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-strong)]">
                {greeting}, {profile.preferredName}
              </h1>
              {showCompanion && (
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  {companion.caption}
                </p>
              )}
            </div>
          ) : (
            <div />
          )}

          {showCompanion && (
            <div className="shrink-0 flex flex-col items-center">
              <MisoCompanion
                state={companion.state}
                name={profile.companionName}
                animationsEnabled={profile.animationsEnabled}
                size="md"
                onClick={companion.onInteract}
              />
            </div>
          )}
        </header>
      )}

      {/* Compact Weekly Date Selector */}
      {showWeeklyStrip && (
        <section aria-label="Weekly date selector">
          <WeeklyStrip
            weekDates={weekDates}
            selectedDateKey={selectedDateKey}
            onSelectDate={setSelectedDateKey}
            onShiftWeek={(dir) =>
              setWeekAnchor((prev) => (dir === -1 ? subDays(prev, 7) : addDays(prev, 7)))
            }
            onJumpToday={() => {
              setWeekAnchor(new Date());
              setSelectedDateKey(todayKey);
            }}
            habits={habits}
            completions={completions}
          />
        </section>
      )}

      {/* Daily Completion Progress */}
      {showProgress && (
        <section aria-label="Daily completion progress" className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              {daySummary.isToday ? "Today's progress" : formatReadableDate(selectedDateKey)}
            </span>
            <span className="font-medium text-[var(--text-strong)]">
              {daySummary.isFuture
                ? `${daySummary.scheduledCount} upcoming`
                : `${daySummary.completedCount} of ${daySummary.scheduledCount} · ${daySummary.completionRate}%`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-sand)]/70 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-[var(--sage)]"
              initial={false}
              animate={{
                width: daySummary.isFuture ? '0%' : `${daySummary.completionRate}%`,
              }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
        </section>
      )}

      {/* Today's Habits (Minimal Expandable Rows) */}
      <section aria-label="Today's habits" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-lg font-semibold text-[var(--text-strong)]">
            {daySummary.isToday ? "Today's habits" : formatReadableDate(selectedDateKey)}
          </h2>
          {daySummary.isFuture && (
            <span className="text-xs text-[var(--text-muted)]">Upcoming</span>
          )}
        </div>

        {scheduledHabits.length === 0 ? (
          <EmptyState
            title={
              habits.filter((h) => !h.archived).length === 0
                ? 'No habits planted yet'
                : 'A calm rest day'
            }
            description={
              habits.filter((h) => !h.archived).length === 0
                ? 'Tap the + button to plant your first gentle daily ritual.'
                : 'Nothing is scheduled for this day.'
            }
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingHabit(null);
                  setHabitModalOpen(true);
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add habit
              </Button>
            }
          />
        ) : (
          <div className="space-y-2">
            {scheduledHabits.map((habit) => {
              const completed =
                !daySummary.isFuture &&
                isHabitCompletedOnDate(completionLookup, habit.id, selectedDateKey);
              const stats = calculateHabitStreaks(habit, completionLookup);

              return (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  completed={completed}
                  canToggle={!daySummary.isFuture}
                  currentStreak={stats.currentStreak}
                  completionRate={stats.completionRate}
                  onToggle={() => handleToggleHabit(habit)}
                  onEdit={() => {
                    setEditingHabit(habit);
                    setHabitModalOpen(true);
                  }}
                  onArchiveToggle={() => archiveHabit(habit.id)}
                  onDelete={() => deleteHabit(habit.id)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Floating Add Habit Button */}
      <button
        type="button"
        onClick={() => {
          setEditingHabit(null);
          setHabitModalOpen(true);
        }}
        aria-label="Add habit"
        className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-30 inline-flex h-13 w-13 sm:w-auto sm:px-5 items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] shadow-[var(--shadow-editorial)] hover:opacity-92 active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline text-sm font-medium">Add habit</span>
      </button>

      <HabitFormModal
        open={habitModalOpen}
        onClose={() => {
          setHabitModalOpen(false);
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
    </div>
  );
}
