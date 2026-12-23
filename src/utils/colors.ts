import {
  BookOpen,
  Brain,
  Briefcase,
  Code2,
  Coffee,
  Compass,
  Dumbbell,
  HeartPulse,
  Leaf,
  MessageCircle,
  Music,
  PenTool,
  Sparkles,
  Sprout,
  Sun,
  Target,
  type LucideIcon,
} from 'lucide-react';
import type { HabitCategory, HabitColor, HabitIconName } from '../types';

export const HABIT_COLOR_TOKENS: Record<
  HabitColor,
  {
    label: string;
    swatch: string;
    softBg: string;
    border: string;
    text: string;
    chartFill: string;
  }
> = {
  sage: {
    label: 'Sage Green',
    swatch: '#A8B5A2',
    softBg: 'var(--sage-soft)',
    border: '#C8D3C3',
    text: 'var(--sage-deep)',
    chartFill: '#A8B5A2',
  },
  rose: {
    label: 'Dusty Rose',
    swatch: '#DDB7B1',
    softBg: 'var(--rose-soft)',
    border: '#E8CDC8',
    text: 'var(--rose-deep)',
    chartFill: '#DDB7B1',
  },
  lavender: {
    label: 'Soft Lavender',
    swatch: '#D8D0E4',
    softBg: 'var(--lavender-soft)',
    border: '#DFD8EA',
    text: 'var(--lavender-deep)',
    chartFill: '#B6A8CD',
  },
  ochre: {
    label: 'Sand Beige',
    swatch: '#E8DED1',
    softBg: 'var(--ochre-soft)',
    border: '#E0D2C0',
    text: 'var(--ochre-deep)',
    chartFill: '#CBB89D',
  },
  espresso: {
    label: 'Warm Espresso',
    swatch: '#8B776B',
    softBg: 'var(--bg-subtle)',
    border: 'var(--border-warm)',
    text: 'var(--text-primary)',
    chartFill: '#8B776B',
  },
};

export const HABIT_ICON_MAP: Record<HabitIconName, LucideIcon> = {
  Sprout,
  BookOpen,
  Code2,
  Sparkles,
  HeartPulse,
  Sun,
  Briefcase,
  MessageCircle,
  Compass,
  PenTool,
  Brain,
  Coffee,
  Dumbbell,
  Music,
  Target,
  Leaf,
};

export const HABIT_ICON_LIST: { name: HabitIconName; label: string }[] = [
  { name: 'Sprout', label: 'Sprout' },
  { name: 'BookOpen', label: 'Reading' },
  { name: 'Code2', label: 'Code' },
  { name: 'Sparkles', label: 'Spark' },
  { name: 'HeartPulse', label: 'Wellness' },
  { name: 'Sun', label: 'Morning' },
  { name: 'Briefcase', label: 'Work' },
  { name: 'MessageCircle', label: 'Dialogue' },
  { name: 'Compass', label: 'Curiosity' },
  { name: 'PenTool', label: 'Journal' },
  { name: 'Brain', label: 'Deep Work' },
  { name: 'Coffee', label: 'Ritual' },
  { name: 'Dumbbell', label: 'Strength' },
  { name: 'Music', label: 'Calm' },
  { name: 'Target', label: 'Focus' },
  { name: 'Leaf', label: 'Nature' },
];

export const CATEGORY_DEFAULT_COLOR: Record<HabitCategory, HabitColor> = {
  Academics: 'lavender',
  'Coding and DSA': 'sage',
  'AI Engineering': 'lavender',
  'Health and Fitness': 'sage',
  'Personal Development': 'rose',
  'Business and Finance': 'ochre',
  Communication: 'rose',
  'Daily Curiosity Lab': 'ochre',
  Custom: 'espresso',
};

export function getHabitIconComponent(iconName: HabitIconName): LucideIcon {
  return HABIT_ICON_MAP[iconName] ?? Sprout;
}
