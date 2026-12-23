import { motion } from 'framer-motion';
import type { HabitColor } from '../../types';
import { cn } from '../../utils/cn';
import { HABIT_COLOR_TOKENS } from '../../utils/colors';

interface HabitCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
  color?: HabitColor;
  disabled?: boolean;
}

export function HabitCheckbox({
  checked,
  onToggle,
  label,
  color = 'sage',
  disabled = false,
}: HabitCheckboxProps) {
  const token = HABIT_COLOR_TOKENS[color];

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={checked ? `Mark "${label}" incomplete` : `Mark "${label}" complete`}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'relative flex h-10 w-10 -m-1.5 shrink-0 items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed'
      )}
    >
      <span
        style={{
          backgroundColor: checked ? token.swatch : 'transparent',
          borderColor: checked ? token.text : 'var(--border-warm)',
        }}
        className={cn(
          'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors duration-200',
          !checked && 'bg-[var(--bg-card)] hover:border-[var(--sage-deep)]'
        )}
      >
        {checked && (
          <motion.svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5 text-[#FFFDF9]"
            fill="none"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
          >
            <motion.path
              d="M3.5 8.5L6.5 11.5L12.5 5"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.22 }}
            />
          </motion.svg>
        )}
      </span>
    </button>
  );
}
