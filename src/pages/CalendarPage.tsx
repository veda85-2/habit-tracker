import { useMemo, useState } from 'react';
import { addMonths, format, isSameMonth, subMonths } from 'date-fns';
import { Award, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { HabitRow } from '../components/habits/HabitRow';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import {
  buildCompletionLookup,
  getDaySummary,
  getMonthStatistics,
  getScheduledHabitsForDate,
  isHabitCompletedOnDate,
} from '../services/analyticsService';
import { cn } from '../utils/cn';
import {
  formatReadableDate,
  getMonthCalendarGrid,
  getTodayKey,
  toDateKey,
} from '../utils/date';

const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarPage() {
  const { habits, completions, journalEntries, toggleHabitCompletion, showToast } = useApp();
  const todayKey = getTodayKey();

  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const gridDates = useMemo(() => getMonthCalendarGrid(currentMonth), [currentMonth]);
  const lookup = useMemo(() => buildCompletionLookup(completions), [completions]);
  const monthStats = useMemo(
    () => getMonthStatistics(habits, completions, currentMonth),
    [habits, completions, currentMonth]
  );

  const selectedDaySummary = useMemo(
    () => getDaySummary(habits, completions, selectedDateKey, new Date(), lookup),
    [habits, completions, selectedDateKey, lookup]
  );

  const selectedScheduledHabits = useMemo(
    () => getScheduledHabitsForDate(habits, selectedDateKey),
    [habits, selectedDateKey]
  );

  const selectedJournal = useMemo(
    () => journalEntries.find((entry) => entry.date === selectedDateKey),
    [journalEntries, selectedDateKey]
  );

  const getHeatmapStyle = (
    rate: number,
    scheduledCount: number,
    isFuture: boolean,
    inCurrentMonth: boolean
  ) => {
    if (!inCurrentMonth) {
      return 'opacity-40 bg-[var(--bg-canvas)] border-transparent';
    }
    if (isFuture) {
      return 'bg-[var(--bg-subtle)]/35 border-dashed border-[var(--border-warm)] text-[var(--text-muted)]';
    }
    if (scheduledCount === 0) {
      return 'bg-[var(--bg-card)] border-[var(--border-warm)] text-[var(--text-secondary)]';
    }
    if (rate === 0) {
      return 'bg-[var(--rose-soft)] border-[var(--rose)]/50 text-[var(--rose-deep)]';
    }
    if (rate < 50) {
      return 'bg-[var(--bg-subtle)] border-[var(--border-warm)] text-[var(--text-strong)]';
    }
    if (rate < 90) {
      return 'bg-[var(--sage-soft)] border-[var(--sage)]/60 text-[var(--text-strong)]';
    }
    return 'bg-[#A8B5A2] border-[#7E8F77] text-[#242C22] font-semibold';
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            Consistency calendar
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Inspect any day’s progress. Future dates remain open and never count as missed.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setCurrentMonth(new Date());
            setSelectedDateKey(todayKey);
          }}
        >
          Jump to today
        </Button>
      </div>

      {/* Monthly Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="sm">
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Monthly completion
          </span>
          <p className="mt-1 font-editorial text-2xl font-semibold text-[var(--text-strong)]">
            {monthStats.completionRate}%
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {monthStats.totalCompleted} of {monthStats.totalScheduled} scheduled
          </p>
        </Card>

        <Card padding="sm">
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Perfect days
          </span>
          <div className="mt-1 flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--sage-deep)]" />
            <p className="font-editorial text-2xl font-semibold text-[var(--text-strong)]">
              {monthStats.perfectDays}
            </p>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">100% scheduled done</p>
        </Card>

        <Card padding="sm">
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Active days
          </span>
          <div className="mt-1 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[var(--rose-deep)]" />
            <p className="font-editorial text-2xl font-semibold text-[var(--text-strong)]">
              {monthStats.activeDaysCount}
            </p>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">Days with 1+ ritual</p>
        </Card>

        <Card padding="sm">
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Best streak in month
          </span>
          <div className="mt-1 flex items-center gap-2">
            <Flame className="h-4 w-4 text-[var(--ochre-deep)]" />
            <p className="font-editorial text-2xl font-semibold text-[var(--text-strong)]">
              {monthStats.bestStreakInMonth}d
            </p>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">Consecutive active days</p>
        </Card>
      </div>

      {/* Calendar Grid + Selected Date Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="md" className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
                className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
            {DAY_HEADERS.map((d) => (
              <div
                key={d}
                className="py-1 text-[10px] sm:text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]"
              >
                {d.slice(0, 3)}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {gridDates.map((dateObj) => {
              const dateKey = toDateKey(dateObj);
              const inCurrentMonth = isSameMonth(dateObj, currentMonth);
              const summary = getDaySummary(habits, completions, dateKey, new Date(), lookup);
              const isSelected = dateKey === selectedDateKey;
              const isToday = dateKey === todayKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(dateKey)}
                  aria-pressed={isSelected}
                  aria-label={`${format(dateObj, 'MMMM d, yyyy')}${
                    summary.isFuture
                      ? ', upcoming'
                      : `, ${summary.completedCount} of ${summary.scheduledCount} habits completed`
                  }`}
                  className={cn(
                    'relative aspect-square rounded-xl border p-1 flex flex-col items-center justify-center transition-all cursor-pointer min-w-0',
                    getHeatmapStyle(
                      summary.completionRate,
                      summary.scheduledCount,
                      summary.isFuture,
                      inCurrentMonth
                    ),
                    isSelected && 'ring-2 ring-[var(--text-strong)] ring-offset-1',
                    isToday && !isSelected && 'ring-1 ring-[var(--sage-deep)]'
                  )}
                >
                  <span className="text-xs sm:text-sm leading-none">{format(dateObj, 'd')}</span>
                  {inCurrentMonth && !summary.isFuture && summary.scheduledCount > 0 && (
                    <span className="mt-1 hidden sm:block text-[9px] opacity-80 leading-none">
                      {summary.completedCount}/{summary.scheduledCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-warm)] text-[11px] text-[var(--text-secondary)]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded bg-[var(--rose-soft)] border border-[var(--rose)]/50" />
                0%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded bg-[var(--bg-subtle)] border border-[var(--border-warm)]" />
                1–49%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded bg-[var(--sage-soft)] border border-[var(--sage)]/60" />
                50–89%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-3 rounded bg-[#A8B5A2] border border-[#7E8F77]" />
                90–100%
              </span>
            </div>
            <span className="text-[var(--text-muted)]">Dashed = upcoming</span>
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-warm)] pb-3.5">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--sage-deep)]">
                {selectedDaySummary.isToday
                  ? 'Today'
                  : selectedDaySummary.isFuture
                    ? 'Upcoming schedule'
                    : 'Recorded day'}
              </span>
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
                {formatReadableDate(selectedDateKey)}
              </h2>
            </div>

            {!selectedDaySummary.isFuture && selectedDaySummary.scheduledCount > 0 && (
              <span className="rounded-full bg-[var(--sage-soft)] px-3 py-1 text-xs font-semibold text-[var(--sage-deep)]">
                {selectedDaySummary.completionRate}%
              </span>
            )}
          </div>

          {selectedScheduledHabits.length === 0 ? (
            <EmptyState
              title="No habits scheduled"
              description="No habits were active or scheduled on this date."
              className="py-8"
            />
          ) : (
            <div className="space-y-2">
              {selectedScheduledHabits.map((habit) => {
                const done =
                  !selectedDaySummary.isFuture &&
                  isHabitCompletedOnDate(lookup, habit.id, selectedDateKey);

                return (
                  <HabitRow
                    key={habit.id}
                    habit={habit}
                    canToggle={!selectedDaySummary.isFuture}
                    completed={done}
                    onToggle={() => {
                      const nextDone = toggleHabitCompletion(habit.id, selectedDateKey);
                      if (nextDone) {
                        showToast({
                          title: 'Recorded on calendar',
                          description: `"${habit.title}" marked done for ${selectedDateKey}.`,
                          variant: 'sage',
                        });
                      }
                    }}
                  />
                );
              })}
            </div>
          )}

          {selectedJournal && (
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-strong)]">
                  Journal note
                </span>
                <span className="rounded-full bg-[var(--rose-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--rose-deep)]">
                  {selectedJournal.mood}
                </span>
              </div>
              {selectedJournal.reflection && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {selectedJournal.reflection}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
