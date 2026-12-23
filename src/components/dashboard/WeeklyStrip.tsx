import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, format } from 'date-fns';
import type { Habit, HabitCompletion } from '../../types';
import { buildCompletionLookup, getDaySummary } from '../../services/analyticsService';
import { cn } from '../../utils/cn';
import { getTodayKey, toDateKey } from '../../utils/date';

interface WeeklyStripProps {
  weekDates: Date[];
  selectedDateKey: string;
  onSelectDate: (dateKey: string) => void;
  onShiftWeek: (direction: -1 | 1) => void;
  onJumpToday: () => void;
  habits: Habit[];
  completions: HabitCompletion[];
}

export function WeeklyStrip({
  weekDates,
  selectedDateKey,
  onSelectDate,
  onShiftWeek,
  onJumpToday,
  habits,
  completions,
}: WeeklyStripProps) {
  const todayKey = getTodayKey();
  const lookup = buildCompletionLookup(completions);
  const firstDay = weekDates[0];
  const lastDay = weekDates[weekDates.length - 1] ?? addDays(firstDay ?? new Date(), 6);
  const rangeLabel = firstDay
    ? `${format(firstDay, 'MMM d')} – ${format(lastDay, 'MMM d')}`
    : '';
  const includesToday = weekDates.some((d) => toDateKey(d) === todayKey);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
            {rangeLabel}
          </span>
          {!includesToday && (
            <button
              type="button"
              onClick={onJumpToday}
              className="rounded-full bg-[var(--sage-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--sage-deep)] hover:opacity-85 cursor-pointer"
            >
              Today
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShiftWeek(-1)}
            aria-label="Previous week"
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onShiftWeek(1)}
            aria-label="Next week"
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {weekDates.map((dateObj) => {
          const dateKey = toDateKey(dateObj);
          const summary = getDaySummary(habits, completions, dateKey, new Date(), lookup);
          const isSelected = dateKey === selectedDateKey;
          const isToday = dateKey === todayKey;

          let dotClass = 'bg-transparent';
          if (!summary.isFuture && summary.scheduledCount > 0) {
            if (summary.completionRate === 100) {
              dotClass = 'bg-[var(--sage-deep)]';
            } else if (summary.completedCount > 0) {
              dotClass = 'bg-[var(--rose)]';
            } else {
              dotClass = 'bg-[var(--border-warm)]';
            }
          }

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              aria-pressed={isSelected}
              aria-label={format(dateObj, 'EEEE, MMMM d')}
              className={cn(
                'flex flex-col items-center justify-center rounded-2xl py-2 px-0.5 sm:py-2.5 sm:px-2 transition-all cursor-pointer min-w-0',
                isSelected
                  ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                  : isToday
                    ? 'bg-[var(--sage-soft)]/80 text-[var(--text-strong)]'
                    : 'bg-[var(--bg-card)]/60 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              )}
            >
              <span
                className={cn(
                  'text-[10px] font-medium uppercase tracking-wide',
                  isSelected ? 'opacity-80' : 'text-[var(--text-muted)]'
                )}
              >
                {format(dateObj, 'EEEEE')}
                <span className="hidden sm:inline">{format(dateObj, 'EE').slice(1)}</span>
              </span>
              <span className="mt-0.5 font-editorial text-sm sm:text-base font-semibold leading-tight">
                {format(dateObj, 'd')}
              </span>
              <span
                className={cn(
                  'mt-1 h-1.5 w-1.5 rounded-full',
                  isSelected ? 'bg-current opacity-85' : dotClass
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
