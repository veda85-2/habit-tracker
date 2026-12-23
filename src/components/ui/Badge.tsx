import type { ReactNode } from 'react';
import type { HabitColor } from '../../types';
import { cn } from '../../utils/cn';
import { HABIT_COLOR_TOKENS } from '../../utils/colors';

interface BadgeProps {
  children: ReactNode;
  color?: HabitColor;
  className?: string;
}

export function Badge({ children, color = 'sage', className }: BadgeProps) {
  const token = HABIT_COLOR_TOKENS[color];
  return (
    <span
      style={{
        backgroundColor: token.softBg,
        color: token.text,
        borderColor: token.border,
      }}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-wide',
        className
      )}
    >
      {children}
    </span>
  );
}
