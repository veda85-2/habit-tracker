import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  ArchiveRestore,
  Bell,
  ChevronDown,
  Flame,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Habit } from '../../types';
import { cn } from '../../utils/cn';
import { HABIT_COLOR_TOKENS, getHabitIconComponent } from '../../utils/colors';
import { formatScheduleSummary } from '../../utils/date';
import {
  formatClockLabel,
  getHabitReminderTimeLabel,
  getHabitScheduleLabel,
} from '../../utils/scheduling';
import { Badge } from '../ui/Badge';
import { HabitCheckbox } from './HabitCheckbox';

export { formatClockLabel };

interface HabitRowProps {
  habit: Habit;
  completed?: boolean;
  canToggle?: boolean;
  isOverdue?: boolean;
  showQuickArchiveAction?: boolean;
  currentStreak?: number;
  completionRate?: number;
  onToggle?: () => void;
  onEdit?: () => void;
  onArchiveToggle?: () => void;
  onDelete?: () => void;
}

export function HabitRow({
  habit,
  completed = false,
  canToggle = false,
  isOverdue = false,
  showQuickArchiveAction = false,
  currentStreak,
  completionRate,
  onToggle,
  onEdit,
  onArchiveToggle,
  onDelete,
}: HabitRowProps) {
  const [expanded, setExpanded] = useState(false);
  const Icon = getHabitIconComponent(habit.icon);
  const colorToken = HABIT_COLOR_TOKENS[habit.color];

  const scheduleLabel = getHabitScheduleLabel(habit);
  const reminderLabel = getHabitReminderTimeLabel(habit);

  return (
    <div
      className={cn(
        'rounded-2xl transition-all duration-200',
        completed
          ? 'bg-[var(--violet-soft)]/55 border border-[#762BEE]/20'
          : 'bloom-surface hover:border-[#762BEE]/30'
      )}
    >
      <div className="flex items-center gap-3 px-3.5 py-3 sm:px-4">
        {canToggle && onToggle ? (
          <HabitCheckbox
            checked={completed}
            onToggle={onToggle}
            label={habit.title}
            color={habit.color}
          />
        ) : (
          <span
            style={{
              backgroundColor: colorToken.softBg,
              color: colorToken.text,
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          >
            <Icon className="h-4 w-4" />
          </span>
        )}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex flex-1 min-w-0 items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="flex flex-1 min-w-0 flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {canToggle && (
                <span
                  style={{
                    backgroundColor: colorToken.softBg,
                    color: colorToken.text,
                  }}
                  className="hidden sm:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              )}
              <span
                className={cn(
                  'truncate text-sm font-semibold transition-colors',
                  completed
                    ? 'line-through text-[var(--text-muted)]'
                    : 'text-[var(--text-strong)]'
                )}
              >
                {habit.title}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2 shrink-0">
              {isOverdue && !completed && canToggle && (
                <span className="inline-flex items-center rounded-full bg-[#FF686B]/18 px-2 py-0.5 text-[10px] font-bold text-[#D93D43]">
                  Overdue
                </span>
              )}
              <span className="text-[11px] sm:text-xs font-medium text-[var(--text-muted)]">
                {scheduleLabel}
              </span>
              {reminderLabel && (
                <span
                  title={`Reminder at ${reminderLabel}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--coral-soft)] px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[var(--coral-deep)]"
                >
                  <Bell className="h-2.5 w-2.5 shrink-0" />
                  <span>Reminder · {reminderLabel}</span>
                </span>
              )}
            </div>
          </div>

          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200',
              expanded && 'rotate-180'
            )}
          />
        </button>

        {showQuickArchiveAction && onArchiveToggle && (
          <button
            type="button"
            onClick={onArchiveToggle}
            aria-label={habit.archived ? `Restore ${habit.title}` : `Archive ${habit.title}`}
            title={habit.archived ? 'Restore habit' : 'Archive habit'}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)]/70 px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--violet-soft)] hover:text-[var(--violet-deep)] transition-colors cursor-pointer"
          >
            {habit.archived ? (
              <>
                <ArchiveRestore className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">Restore</span>
              </>
            ) : (
              <>
                <Archive className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">Archive</span>
              </>
            )}
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-[var(--border-warm)] px-4 py-3 space-y-3 bg-[var(--bg-subtle)]/40 rounded-b-2xl">
              {habit.description && (
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  {habit.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge color={habit.color}>{habit.category}</Badge>
                <span className="text-[var(--text-secondary)]">
                  Scheduled: {scheduleLabel} · {formatScheduleSummary(habit)}
                  {reminderLabel ? ` · Reminder: ${reminderLabel}` : ''}
                </span>

                {typeof currentStreak === 'number' && currentStreak > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--coral-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--coral-deep)]">
                    <Flame className="h-3 w-3" />
                    {currentStreak}d streak
                  </span>
                )}
                {typeof completionRate === 'number' && (
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    {completionRate}% consistency
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {!habit.archived && (
                  <Link
                    to={`/focus?habitId=${encodeURIComponent(habit.id)}&title=${encodeURIComponent(habit.title)}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#762BEE] px-3 py-1 text-xs font-semibold text-[#FFF9FC] hover:bg-[#6220CB] transition-colors"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Focus on this</span>
                  </Link>
                )}

                {(onEdit || onArchiveToggle || onDelete) && (
                  <div className="flex flex-wrap items-center justify-end gap-1.5 ml-auto">
                    {onEdit && (
                      <button
                        type="button"
                        onClick={onEdit}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-strong)] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                    )}
                    {onArchiveToggle && (
                      <button
                        type="button"
                        onClick={onArchiveToggle}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-strong)] cursor-pointer"
                      >
                        {habit.archived ? (
                          <>
                            <ArchiveRestore className="h-3 w-3" />
                            <span>Restore</span>
                          </>
                        ) : (
                          <>
                            <Archive className="h-3 w-3" />
                            <span>Archive</span>
                          </>
                        )}
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={onDelete}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--coral-deep)] hover:bg-[var(--coral-soft)] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
