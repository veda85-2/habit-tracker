import { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, addMonths, format, isSameMonth, subDays, subMonths } from 'date-fns';
import {
  AlertCircle,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Lock,
  Pencil,
  Play,
  Plus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CalendarEventModal } from '../components/calendar/CalendarEventModal';
import { formatClockLabel } from '../components/habits/HabitRow';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import {
  buildCompletionLookup,
  getDaySummary,
  getHabitsForDateWithHistory,
  getMonthStatistics,
  isHabitCompletedOnDate,
} from '../services/analyticsService';
import type { CalendarEvent, CalendarEventColor, Habit } from '../types';
import { cn } from '../utils/cn';
import {
  formatReadableDate,
  fromDateKey,
  getMonthCalendarGrid,
  getWeekDays,
  toDateKey,
} from '../utils/date';
import {
  getCalendarEventSortKey,
  getHabitChronologicalKey,
  getHabitReminderTimeLabel,
  getHabitScheduleLabel,
  getTimelinePeriodBucket,
  type TimelinePeriod,
} from '../utils/scheduling';

const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIMELINE_PERIOD_ORDER: Array<{ id: TimelinePeriod; label: string }> = [
  { id: 'Morning', label: 'Morning' },
  { id: 'Afternoon', label: 'Afternoon' },
  { id: 'Evening', label: 'Evening' },
  { id: 'Anytime', label: 'Anytime & All-Day' },
];

const TIMELINE_DOT_HEX: Record<CalendarEventColor, string> = {
  violet: '#762BEE',
  coral: '#FF686B',
  lavender: '#B794FF',
  indigo: '#4B3294',
  mint: '#8B79F2',
};

function habitColorToDotHex(color: Habit['color']): string {
  if (color === 'coral' || color === 'rose') return '#FF686B';
  if (color === 'lavender') return '#B794FF';
  if (color === 'indigo' || color === 'espresso') return '#4B3294';
  if (color === 'ochre') return '#FF9776';
  return '#762BEE';
}

interface TimelineEntry {
  id: string;
  sortTime: string;
  isUntimed: boolean;
  period: TimelinePeriod;
  displayTime: string;
  reminderTime?: string | null;
  title: string;
  subtitle?: string;
  dotColor: string;
  source: 'habit' | 'event';
  kind: 'habit' | 'task' | 'deadline' | 'event';
  completed: boolean;
  canToggle: boolean;
  overdue: boolean;
  habit?: Habit;
  event?: CalendarEvent;
}

export function CalendarPage() {
  const {
    habits,
    completions,
    calendarEvents,
    journalEntries,
    security,
    isJournalUnlocked,
    todayKey,
    calendarEventsSchemaMissing,
    toggleHabitCompletion,
    createCalendarEvent,
    editCalendarEvent,
    toggleCalendarEvent,
    deleteCalendarEvent,
  } = useApp();

  const referenceDate = useMemo(() => fromDateKey(todayKey), [todayKey]);
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [currentMonth, setCurrentMonth] = useState<Date>(() => fromDateKey(todayKey));
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const previousTodayKeyRef = useRef<string>(todayKey);

  // Advance selected date at local midnight ONLY if user was viewing today; preserve historical/future inspections
  useEffect(() => {
    if (previousTodayKeyRef.current !== todayKey) {
      if (selectedDateKey === previousTodayKeyRef.current) {
        const nextToday = fromDateKey(todayKey);
        setSelectedDateKey(todayKey);
        setCurrentMonth(nextToday);
      }
      previousTodayKeyRef.current = todayKey;
    }
  }, [todayKey, selectedDateKey]);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const selectedDateObj = useMemo(() => fromDateKey(selectedDateKey), [selectedDateKey]);
  const weekDates = useMemo(() => getWeekDays(selectedDateObj), [selectedDateObj]);
  const gridDates = useMemo(() => getMonthCalendarGrid(currentMonth), [currentMonth]);
  const lookup = useMemo(() => buildCompletionLookup(completions), [completions]);

  const monthStats = useMemo(
    () => getMonthStatistics(habits, completions, currentMonth, referenceDate),
    [habits, completions, currentMonth, referenceDate]
  );

  // Memoize monthly heatmap cells so selecting a date preserves responsiveness
  const monthCellSummaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getDaySummary>>();
    for (const d of gridDates) {
      const key = toDateKey(d);
      map.set(key, getDaySummary(habits, completions, key, referenceDate, lookup));
    }
    return map;
  }, [gridDates, habits, completions, referenceDate, lookup]);

  // Overdue items (incomplete events/deadlines strictly before todayKey)
  const overdueEvents = useMemo(
    () => calendarEvents.filter((e) => !e.completed && e.date < todayKey),
    [calendarEvents, todayKey]
  );

  const selectedDaySummary = useMemo(
    () => getDaySummary(habits, completions, selectedDateKey, referenceDate, lookup),
    [habits, completions, selectedDateKey, referenceDate, lookup]
  );

  const selectedJournal = useMemo(() => {
    if (security.journalPinHash && !isJournalUnlocked) return null;
    return journalEntries.find((entry) => entry.date === selectedDateKey) ?? null;
  }, [journalEntries, selectedDateKey, security.journalPinHash, isJournalUnlocked]);

  // Build unified Daily Vertical Timeline combining timed events, deadlines & scheduled habits
  const timelineItems = useMemo<TimelineEntry[]>(() => {
    const isPastDay = selectedDateKey < todayKey;
    const isFutureDay = selectedDateKey > todayKey;

    const scheduledHabits = getHabitsForDateWithHistory(
      habits,
      lookup,
      selectedDateKey,
      referenceDate
    ).map((habit): TimelineEntry => {
      const done =
        !isFutureDay && isHabitCompletedOnDate(lookup, habit.id, selectedDateKey);
      const sortTime = getHabitChronologicalKey(habit);
      const isUntimed = !habit.scheduledTime;
      return {
        id: `hab-${habit.id}`,
        sortTime,
        isUntimed,
        period: getTimelinePeriodBucket(sortTime, habit.timeOfDay, isUntimed),
        displayTime: getHabitScheduleLabel(habit),
        reminderTime: getHabitReminderTimeLabel(habit),
        title: habit.title,
        subtitle: habit.archived ? `${habit.category} · Archived` : habit.category,
        dotColor: habitColorToDotHex(habit.color),
        source: 'habit',
        kind: 'habit',
        completed: done,
        canToggle: !isFutureDay,
        overdue: false,
        habit,
      };
    });

    const dayEvents = calendarEvents
      .filter((e) => e.date === selectedDateKey)
      .map((ev): TimelineEntry => {
        const isOverdue = !ev.completed && isPastDay;
        const sortTime = getCalendarEventSortKey(ev);
        const isUntimed = !ev.startTime;
        return {
          id: `evt-${ev.id}`,
          sortTime,
          isUntimed,
          period: getTimelinePeriodBucket(sortTime, undefined, isUntimed),
          displayTime: ev.startTime
            ? formatClockLabel(ev.startTime)
            : ev.kind === 'deadline'
              ? 'Deadline'
              : 'All day',
          reminderTime: null,
          title: ev.title,
          subtitle: ev.notes,
          dotColor: TIMELINE_DOT_HEX[ev.color] ?? '#762BEE',
          source: 'event',
          kind: ev.kind,
          completed: ev.completed,
          canToggle: true,
          overdue: isOverdue,
          event: ev,
        };
      });

    return [...scheduledHabits, ...dayEvents].sort((a, b) => {
      const cmp = a.sortTime.localeCompare(b.sortTime);
      if (cmp !== 0) return cmp;
      if (a.isUntimed !== b.isUntimed) return a.isUntimed ? 1 : -1;
      return a.title.localeCompare(b.title);
    });
  }, [habits, calendarEvents, selectedDateKey, todayKey, referenceDate, lookup]);

  const groupedTimeline = useMemo(
    () =>
      TIMELINE_PERIOD_ORDER.map((group) => ({
        ...group,
        items: timelineItems.filter((item) => item.period === group.id),
      })).filter((group) => group.items.length > 0),
    [timelineItems]
  );

  const handleSelectDate = (dateObj: Date) => {
    setSelectedDateKey(toDateKey(dateObj));
    setCurrentMonth(dateObj);
  };

  const handleSwitchView = (nextView: 'week' | 'month') => {
    setViewMode(nextView);
    // Preserve selectedDateKey across view switches and keep month header synced cleanly
    setCurrentMonth(fromDateKey(selectedDateKey));
  };

  return (
    <div className="space-y-5 min-w-0 pb-20">
      {/* Header + Week/Month Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[var(--text-strong)]">
            Calendar
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
            {format(currentMonth, 'MMMM yyyy')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => handleSwitchView('week')}
              className={cn(
                'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                viewMode === 'week'
                  ? 'bg-[#762BEE] text-[#FFF9FC]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => handleSwitchView('month')}
              className={cn(
                'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                viewMode === 'month'
                  ? 'bg-[#762BEE] text-[#FFF9FC]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Month
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const now = fromDateKey(todayKey);
              setCurrentMonth(now);
              setSelectedDateKey(todayKey);
            }}
          >
            Today
          </Button>
        </div>
      </div>

      {calendarEventsSchemaMissing && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/75 px-4 py-2.5 text-xs text-[var(--text-secondary)]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#762BEE] mt-0.5" />
          <span>
            Custom calendar events are stored locally on this device until the{' '}
            <code className="font-mono text-[11px]">calendar_events</code> SQL migration is applied in Supabase.
          </span>
        </div>
      )}

      {/* Overdue Task / Deadline Indicator Strip */}
      {overdueEvents.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--coral-soft)] border border-[#FF686B]/30 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[var(--coral-deep)] font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              {overdueEvents.length} overdue item{overdueEvents.length === 1 ? '' : 's'}:{' '}
              {overdueEvents[0]!.title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleSelectDate(fromDateKey(overdueEvents[0]!.date))}
            className="font-bold text-[var(--coral-deep)] underline underline-offset-2 cursor-pointer"
          >
            View
          </button>
        </div>
      )}

      {/* Horizontal Weekly Date Selector (Visible across both views for fast jumping) */}
      <div className="bloom-surface rounded-3xl p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleSelectDate(subDays(selectedDateObj, 7))}
            aria-label="Previous week"
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 flex-1 min-w-0">
            {weekDates.map((d) => {
              const key = toDateKey(d);
              const selected = key === selectedDateKey;
              const isToday = key === todayKey;
              const hasEvents = calendarEvents.some((e) => e.date === key);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectDate(d)}
                  aria-pressed={selected}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-2xl py-2 transition-all cursor-pointer min-w-0',
                    selected
                      ? 'bg-[#762BEE] text-[#FFF9FC] shadow-[0_8px_18px_-6px_rgba(118,43,238,0.55)]'
                      : 'hover:bg-[var(--bg-subtle)] text-[var(--text-strong)]'
                  )}
                >
                  <span
                    className={cn(
                      'text-[10px] font-semibold uppercase tracking-wide',
                      selected ? 'text-[#E8D9FF]' : 'text-[var(--text-muted)]'
                    )}
                  >
                    {format(d, 'EEE')}
                  </span>
                  <span className="mt-0.5 text-sm sm:text-base font-bold tabular-nums">
                    {format(d, 'd')}
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 h-1 w-1 rounded-full',
                      selected
                        ? 'bg-[#FF686B]'
                        : hasEvents || isToday
                          ? 'bg-[#762BEE]'
                          : 'bg-transparent'
                    )}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSelectDate(addDays(selectedDateObj, 7))}
            aria-label="Next week"
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Month Heatmap View (Compact, Responsive Purple & Lavender Productivity Heatmap) */}
      {viewMode === 'month' && (
        <div className="bloom-surface rounded-3xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-bold text-[var(--text-strong)]">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {monthStats.completionRate}% monthly consistency · {monthStats.perfectDays}{' '}
                complete day{monthStats.perfectDays === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
                className="rounded-full bg-[var(--bg-subtle)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className="rounded-full bg-[var(--bg-subtle)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-xl space-y-1.5">
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
              {DAY_HEADERS.map((d) => (
                <div
                  key={d}
                  className="py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {gridDates.map((dateObj) => {
                const dateKey = toDateKey(dateObj);
                const inCurrentMonth = isSameMonth(dateObj, currentMonth);
                const summary = monthCellSummaries.get(dateKey);
                const isSelected = dateKey === selectedDateKey;
                const isToday = dateKey === todayKey;
                const hasDeadline = calendarEvents.some(
                  (e) => e.date === dateKey && e.kind === 'deadline'
                );
                const hasOverdue = calendarEvents.some(
                  (e) => e.date === dateKey && !e.completed && dateKey < todayKey
                );
                const hasPastScheduled = Boolean(
                  inCurrentMonth && summary && summary.scheduledCount > 0 && !summary.isFuture
                );

                let cellClass = 'bg-[var(--bg-subtle)]/35 text-[var(--text-secondary)]';
                if (!inCurrentMonth) {
                  cellClass = 'opacity-30 bg-transparent text-[var(--text-muted)]';
                } else if (summary?.isFuture) {
                  cellClass = 'bg-transparent text-[var(--text-muted)]/75';
                } else if (hasPastScheduled && summary) {
                  if (summary.completionRate >= 90) {
                    cellClass = 'bg-[#762BEE] text-[#FFF9FC] font-bold shadow-xs';
                  } else if (summary.completionRate >= 50) {
                    cellClass = 'bg-[#9F6DF7]/35 text-[var(--text-strong)] font-bold';
                  } else if (summary.completionRate > 0) {
                    cellClass = 'bg-[#E8D9FF] text-[#4E16AE] font-semibold';
                  } else {
                    cellClass = 'bg-[var(--bg-subtle)]/80 text-[var(--text-muted)]';
                  }
                }

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => handleSelectDate(dateObj)}
                    aria-label={
                      hasPastScheduled && summary
                        ? `${formatReadableDate(dateKey)}, ${summary.completionRate}% completed`
                        : formatReadableDate(dateKey)
                    }
                    className={cn(
                      'relative h-11 sm:h-12 w-full rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer select-none',
                      cellClass,
                      isSelected && 'ring-2 ring-[#FF686B] ring-offset-1 ring-offset-[var(--bg-card)]',
                      isToday && !isSelected && 'ring-1 ring-[#762BEE]'
                    )}
                  >
                    <span className="text-xs sm:text-sm leading-none tabular-nums">
                      {format(dateObj, 'd')}
                    </span>
                    {hasPastScheduled && summary && (
                      <span
                        className={cn(
                          'mt-0.5 text-[9px] leading-none font-bold tabular-nums',
                          summary.completionRate >= 90
                            ? 'text-[#E8D9FF]'
                            : summary.completionRate > 0
                              ? 'text-[#5A21C2]'
                              : 'text-[var(--text-muted)]'
                        )}
                      >
                        {summary.completionRate}%
                      </span>
                    )}
                    {inCurrentMonth && (hasDeadline || hasOverdue) && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute top-1 right-1 h-1.5 w-1.5 rounded-full',
                          hasOverdue ? 'bg-[#FF686B]' : 'bg-[#B794FF]'
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Minimal Purple & Lavender Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[10px] font-medium text-[var(--text-muted)]">
              <span>Future dates excluded from averages</span>
              <div className="flex items-center gap-1.5">
                <span>0%</span>
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--bg-subtle)]/80" />
                <span className="h-2.5 w-2.5 rounded-sm bg-[#E8D9FF]" />
                <span className="h-2.5 w-2.5 rounded-sm bg-[#9F6DF7]/45" />
                <span className="h-2.5 w-2.5 rounded-sm bg-[#762BEE]" />
                <span>100%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selected Day Vertical Timeline (Grouped by Time of Day) */}
      <section aria-label="Daily timeline" className="bloom-surface rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
              {formatReadableDate(selectedDateKey)}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {selectedDaySummary.isFuture
                ? 'Upcoming schedule'
                : `${selectedDaySummary.completedCount} of ${selectedDaySummary.scheduledCount} habits completed · ${selectedDaySummary.completionRate}%`}
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingEvent(null);
              setEventModalOpen(true);
            }}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Add event
          </Button>
        </div>

        {groupedTimeline.length === 0 ? (
          <EmptyState
            title="Nothing scheduled yet"
            description="Tap + to add a task, deadline, or study block for this date."
            className="py-8"
          />
        ) : (
          <div className="space-y-6">
            {groupedTimeline.map((group) => (
              <div key={group.id} className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[#762BEE]" />
                  <span>{group.label}</span>
                  <span className="text-[10px] font-semibold">({group.items.length})</span>
                </div>

                <div className="relative pl-6 space-y-4">
                  {/* Vertical Connecting Line */}
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-3 bottom-3 w-[2px] rounded-full bg-[var(--lavender)]/60"
                  />

                  {group.items.map((item) => (
                    <div key={item.id} className="relative flex items-start justify-between gap-3">
                      {/* Timeline Colored Dot */}
                      <button
                        type="button"
                        disabled={!item.canToggle}
                        onClick={() => {
                          if (item.source === 'habit' && item.habit) {
                            toggleHabitCompletion(item.habit.id, selectedDateKey);
                          } else if (item.source === 'event' && item.event) {
                            void toggleCalendarEvent(item.event.id);
                          }
                        }}
                        aria-label={
                          item.completed ? `Uncheck ${item.title}` : `Complete ${item.title}`
                        }
                        style={{
                          backgroundColor: item.completed ? item.dotColor : 'var(--bg-card)',
                          borderColor: item.dotColor,
                        }}
                        className={cn(
                          'absolute -left-6 top-1 flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 transition-transform cursor-pointer',
                          item.completed && 'text-[#FFF9FC]',
                          !item.canToggle && 'opacity-50 cursor-not-allowed'
                        )}
                      >
                        {item.completed && <Check className="h-3 w-3" />}
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                            {item.displayTime}
                          </span>
                          {item.reminderTime && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--coral-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--coral-deep)]">
                              <Bell className="h-2.5 w-2.5" />
                              Reminder · {item.reminderTime}
                            </span>
                          )}
                          {item.kind === 'deadline' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--coral-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--coral-deep)]">
                              <Flag className="h-2.5 w-2.5" />
                              Deadline
                            </span>
                          )}
                          {item.overdue && (
                            <span className="rounded-full bg-[#FF686B] px-2 py-0.5 text-[10px] font-bold text-[#FFF9FC]">
                              Overdue
                            </span>
                          )}
                        </div>

                        <p
                          className={cn(
                            'text-sm sm:text-base font-bold text-[var(--text-strong)]',
                            item.completed && 'line-through text-[var(--text-muted)]'
                          )}
                        >
                          {item.title}
                        </p>

                        {item.subtitle && (
                          <p className="text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {!item.completed && (
                          <Link
                            to={`/focus?title=${encodeURIComponent(item.title)}${
                              item.habit ? `&habitId=${encodeURIComponent(item.habit.id)}` : ''
                            }`}
                            aria-label={`Focus on ${item.title}`}
                            className="rounded-full p-1.5 text-[#762BEE] hover:bg-[var(--violet-soft)] transition-colors"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </Link>
                        )}
                        {item.source === 'event' && item.event && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(item.event!);
                              setEventModalOpen(true);
                            }}
                            aria-label={`Edit ${item.title}`}
                            className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Privacy-respecting Journal Preview on Calendar */}
        {security.journalPinHash && !isJournalUnlocked ? (
          <Link
            to="/journal"
            className="flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)]/65 px-4 py-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-strong)]"
          >
            <span className="inline-flex items-center gap-2 font-semibold">
              <Lock className="h-3.5 w-3.5 text-[#762BEE]" />
              Journal note protected by your private lock
            </span>
            <span className="font-semibold text-[#762BEE]">Unlock</span>
          </Link>
        ) : (
          selectedJournal && (
            <div className="rounded-2xl bg-[var(--bg-subtle)]/60 p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-strong)]">
                  {selectedJournal.title || 'Journal reflection'}
                </span>
                <span className="rounded-full bg-[var(--violet-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--violet-deep)]">
                  {selectedJournal.mood}
                </span>
              </div>
              {selectedJournal.reflection && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {selectedJournal.reflection}
                </p>
              )}
            </div>
          )
        )}
      </section>

      {/* Floating Add Button */}
      <button
        type="button"
        onClick={() => {
          setEditingEvent(null);
          setEventModalOpen(true);
        }}
        aria-label="Add task, deadline, or event"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-7 right-4 sm:right-7 z-30 inline-flex h-13 w-13 sm:w-auto sm:px-5 items-center justify-center gap-2 rounded-full bg-[#762BEE] text-[#FFF9FC] shadow-[0_14px_30px_-8px_rgba(118,43,238,0.65)] hover:bg-[#6420D6] active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline text-sm font-semibold">Add event</span>
      </button>

      <CalendarEventModal
        open={eventModalOpen}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        defaultDate={selectedDateKey}
        initialEvent={editingEvent}
        habits={habits}
        onSave={async (draft) => {
          if (editingEvent) {
            await editCalendarEvent(editingEvent.id, draft);
          } else {
            await createCalendarEvent(draft);
          }
        }}
        onDelete={
          editingEvent
            ? async () => {
                await deleteCalendarEvent(editingEvent.id);
              }
            : undefined
        }
      />
    </div>
  );
}
