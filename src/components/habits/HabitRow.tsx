import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  ArchiveRestore,
  Bell,
  ChevronDown,
  Flame,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { Habit } from '../../types';
import { cn } from '../../utils/cn';
import { HABIT_COLOR_TOKENS, getHabitIconComponent } from '../../utils/colors';
import { formatScheduleSummary } from '../../utils/date';
import { Badge } from '../ui/Badge';
import { HabitCheckbox } from './HabitCheckbox';

interface HabitRowProps {
  habit: Habit;
  completed?: boolean;
  canToggle?: boolean;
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

  const hasReminder = Boolean(habit.reminder?.enabled && !habit.archived);
  const timeLabel = hasReminder ? habit.reminder!.time : habit.timeOfDay;

  return (
    <div
      className={cn(
        'rounded-2xl border transition-colors duration-200',
        completed
          ? 'border-[var(--sage)]/45 bg-[var(--sage-soft)]/45'
          : 'border-[var(--border-warm)]/80 bg-[var(--bg-card)]/90 hover:bg-[var(--bg-card)]'
      )}
    >
      <div className="flex items-center gap-3 px-3.5 py-2.5 sm:px-4 sm:py-3">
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
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex flex-1 min-w-0 items-center justify-between gap-2.5 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {canToggle && (
              <span
                style={{
                  backgroundColor: colorToken.softBg,
                  color: colorToken.text,
                }}
                className="hidden xs:inline-flex sm:inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            )}
            <span
              className={cn(
                'truncate text-sm font-medium transition-colors',
                completed
                  ? 'line-through text-[var(--text-muted)]'
                  : 'text-[var(--text-strong)]'
              )}
            >
              {habit.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasReminder && (
              <span
                title={`Reminder at ${habit.reminder!.time}`}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--rose-soft)]/80 px-2 py-0.5 text-[11px] font-medium text-[var(--rose-deep)]"
              >
                <Bell className="h-2.5 w-2.5" />
                <span>{habit.reminder!.time}</span>
              </span>
            )}
            {!hasReminder && (
              <span className="text-[11px] text-[var(--text-muted)]">{timeLabel}</span>
            )}
            <ChevronDown
              className={cn(
                'h-4 w-4 text-[var(--text-muted)] transition-transform duration-200',
                expanded && 'rotate-180'
              )}
            />
          </div>
        </button>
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
            <div className="border-t border-[var(--border-warm)]/60 px-4 py-3 space-y-3 bg-[var(--bg-subtle)]/35 rounded-b-2xl">
              {habit.description && (
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  {habit.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge color={habit.color}>{habit.category}</Badge>
                <span className="text-[var(--text-secondary)]">
                  {habit.timeOfDay} · {formatScheduleSummary(habit)}
                </span>
                <span className="text-[var(--text-muted)]">Since {habit.startDate}</span>

                {typeof currentStreak === 'number' && currentStreak > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ochre-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--ochre-deep)]">
                    <Flame className="h-3 w-3" />
                    {currentStreak}d
                  </span>
                )}
                {typeof completionRate === 'number' && (
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {completionRate}% consistency
                  </span>
                )}
              </div>

              {(onEdit || onArchiveToggle || onDelete) && (
                <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={onEdit}
                      className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-strong)] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  {onArchiveToggle && (
                    <button
                      type="button"
                      onClick={onArchiveToggle}
                      className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-strong)] cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--rose-deep)] hover:bg-[var(--rose-soft)] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
