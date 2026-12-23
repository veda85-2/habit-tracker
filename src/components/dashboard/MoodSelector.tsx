import { CloudRain, Coffee, Heart, Moon, Sparkles, Sun } from 'lucide-react';
import { MOOD_OPTIONS, type MoodType } from '../../types';
import { cn } from '../../utils/cn';
import { HABIT_COLOR_TOKENS } from '../../utils/colors';

const MOOD_ICONS: Record<MoodType, typeof Sun> = {
  Peaceful: Sun,
  Grateful: Heart,
  Energized: Sparkles,
  Reflective: Coffee,
  Tired: Moon,
  Overwhelmed: CloudRain,
};

interface MoodSelectorProps {
  selectedMood?: MoodType;
  onSelect: (mood: MoodType) => void;
  compact?: boolean;
}

export function MoodSelector({
  selectedMood,
  onSelect,
  compact = false,
}: MoodSelectorProps) {
  return (
    <div className={cn('grid gap-2', compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3')}>
      {MOOD_OPTIONS.map((item) => {
        const Icon = MOOD_ICONS[item.value];
        const active = selectedMood === item.value;
        const token = HABIT_COLOR_TOKENS[item.accent];
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onSelect(item.value)}
            aria-pressed={active}
            style={
              active
                ? {
                    backgroundColor: token.softBg,
                    borderColor: token.text,
                    color: token.text,
                  }
                : undefined
            }
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer min-w-0',
              active
                ? 'shadow-xs font-medium'
                : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate text-xs">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
