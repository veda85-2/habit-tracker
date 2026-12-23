import { Archive, ArchiveRestore, Clock, Flame, Pencil, Trash2 } from 'lucide-react';
import type { Habit } from '../../types';
import { cn } from '../../utils/cn';
import { HABIT_COLOR_TOKENS, getHabitIconComponent } from '../../utils/colors';
import { formatScheduleSummary } from '../../utils/date';
import { Badge } from '../ui/Badge';
import { HabitCheckbox } from './HabitCheckbox';

interface HabitCardProps {
  habit: Habit;
  completed?: boolean;
  canToggle?: boolean;
  currentStreak?: number;
  completionRate?: number;
  onToggle?: () => void;
  onEdit?: () => void;
  onArchiveToggle?: () => void;
  onDelete?: () => void;
  compact?: boolean;
}

export function HabitCard({
  habit,
  completed = false,
  canToggle = false,
  currentStreak,
  completionRate,
  onToggle,
  onEdit,
  onArchiveToggle,
  onDelete,
  compact = false,
}: HabitCardProps) {
  const Icon = getHabitIconComponent(habit.icon);
  const colorToken = HABIT_COLOR_TOKENS[habit.color];

  return (
    <div
      className={cn(
        'group rounded-2xl border transition-all duration-200',
        completed
          ? 'border-[#CFD9CB] bg-[var(--sage-soft)]/50'
          : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:border-[#D4C5B4]',
        compact ? 'px-3.5 py-3' : 'p-4 sm:p-5'
      )}
    >
      <div className="flex items-start gap-3 sm:gap-3.5">
        {canToggle && onToggle ? (
          <div className="pt-0.5">
            <HabitCheckbox
              checked={completed}
              onToggle={onToggle}
              label={habit.title}
              color={habit.color}
            />
          </div>
        ) : (
          <div
            style={{
              backgroundColor: colorToken.softBg,
              color: colorToken.text,
              borderColor: colorToken.border,
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {canToggle && (
                  <span
                    style={{
                      backgroundColor: colorToken.softBg,
                      color: colorToken.text,
                    }}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                )}
                <h3
                  className={cn(
                    'font-sans text-sm sm:text-[15px] font-medium leading-snug break-words transition-colors',
                    completed
                      ? 'line-through text-[var(--text-muted)]'
                      : 'text-[var(--text-strong)]'
                  )}
                >
                  {habit.title}
                </h3>
              </div>
              {habit.description && !compact && (
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  {habit.description}
                </p>
              )}
            </div>

            {(onEdit || onArchiveToggle || onDelete) && (
              <div className="flex shrink-0 items-center gap-1">
                {onEdit && (
                  <button
                    type="button"
                    onClick={onEdit}
                    aria-label={`Edit ${habit.title}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                {onArchiveToggle && (
                  <button
                    type="button"
                    onClick={onArchiveToggle}
                    aria-label={
                      habit.archived ? `Restore ${habit.title}` : `Archive ${habit.title}`
                    }
                    title={habit.archived ? 'Restore habit' : 'Archive habit'}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
                  >
                    {habit.archived ? (
                      <ArchiveRestore className="h-3.5 w-3.5" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={onDelete}
                    aria-label={`Delete ${habit.title}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--rose-soft)] hover:text-[var(--rose-deep)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge color={habit.color}>{habit.category}</Badge>

            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
              <Clock className="h-3 w-3" />
              {habit.timeOfDay}
            </span>

            {!compact && (
              <span className="text-[11px] text-[var(--text-muted)]">
                {formatScheduleSummary(habit)} · Since {habit.startDate}
              </span>
            )}

            {typeof currentStreak === 'number' && currentStreak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ochre-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--ochre-deep)]">
                <Flame className="h-3 w-3" />
                {currentStreak}d
              </span>
            )}

            {typeof completionRate === 'number' && !compact && (
              <span className="ml-auto text-[11px] font-medium text-[var(--text-secondary)]">
                {completionRate}% consistency
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
