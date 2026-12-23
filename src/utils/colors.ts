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
  violet: {
    label: 'Electric Violet',
    swatch: '#762BEE',
    softBg: 'var(--violet-soft)',
    border: 'rgba(118, 43, 238, 0.28)',
    text: 'var(--violet-deep)',
    chartFill: '#762BEE',
  },
  coral: {
    label: 'Sunset Coral',
    swatch: '#FF686B',
    softBg: 'var(--coral-soft)',
    border: 'rgba(255, 104, 107, 0.34)',
    text: 'var(--coral-deep)',
    chartFill: '#FF686B',
  },
  lavender: {
    label: 'Soft Lavender',
    swatch: '#C8AEFF',
    softBg: 'var(--lavender-soft)',
    border: 'rgba(155, 120, 232, 0.34)',
    text: 'var(--lavender-deep)',
    chartFill: '#B393FF',
  },
  indigo: {
    label: 'Deep Indigo',
    swatch: '#46328A',
    softBg: 'var(--indigo-soft)',
    border: 'rgba(70, 50, 138, 0.26)',
    text: 'var(--indigo-deep)',
    chartFill: '#533B9E',
  },
  mint: {
    label: 'Iris Periwinkle',
    swatch: '#8B79F2',
    softBg: 'rgba(139, 121, 242, 0.16)',
    border: 'rgba(139, 121, 242, 0.32)',
    text: 'var(--violet-deep)',
    chartFill: '#8B79F2',
  },
  // Backwards-compatible aliases mapped seamlessly onto the anime palette
  sage: {
    label: 'Electric Violet',
    swatch: '#762BEE',
    softBg: 'var(--violet-soft)',
    border: 'rgba(118, 43, 238, 0.28)',
    text: 'var(--violet-deep)',
    chartFill: '#762BEE',
  },
  rose: {
    label: 'Sunset Coral',
    swatch: '#FF686B',
    softBg: 'var(--coral-soft)',
    border: 'rgba(255, 104, 107, 0.34)',
    text: 'var(--coral-deep)',
    chartFill: '#FF686B',
  },
  ochre: {
    label: 'Warm Peach',
    swatch: '#FF9776',
    softBg: 'var(--ochre-soft)',
    border: 'rgba(255, 151, 118, 0.35)',
    text: 'var(--ochre-deep)',
    chartFill: '#FF9776',
  },
  espresso: {
    label: 'Twilight Plum',
    swatch: '#4F3A7A',
    softBg: 'var(--indigo-soft)',
    border: 'rgba(79, 58, 122, 0.28)',
    text: 'var(--indigo-deep)',
    chartFill: '#6A4DA3',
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
  { name: 'Sparkles', label: 'Spark' },
  { name: 'BookOpen', label: 'Study' },
  { name: 'Code2', label: 'Code' },
  { name: 'Brain', label: 'Deep Work' },
  { name: 'Coffee', label: 'Ritual' },
  { name: 'Music', label: 'Lo-Fi' },
  { name: 'PenTool', label: 'Journal' },
  { name: 'Target', label: 'Goal' },
  { name: 'HeartPulse', label: 'Wellness' },
  { name: 'Sun', label: 'Morning' },
  { name: 'Briefcase', label: 'Work' },
  { name: 'MessageCircle', label: 'Connect' },
  { name: 'Compass', label: 'Curiosity' },
  { name: 'Dumbbell', label: 'Strength' },
  { name: 'Sprout', label: 'Grow' },
  { name: 'Leaf', label: 'Calm' },
];

export const CATEGORY_DEFAULT_COLOR: Record<HabitCategory, HabitColor> = {
  Academics: 'violet',
  'Coding and DSA': 'indigo',
  'AI Engineering': 'lavender',
  'Health and Fitness': 'coral',
  'Personal Development': 'violet',
  'Business and Finance': 'indigo',
  Communication: 'coral',
  'Daily Curiosity Lab': 'lavender',
  Custom: 'mint',
};

export function getHabitIconComponent(iconName: HabitIconName): LucideIcon {
  return HABIT_ICON_MAP[iconName] ?? Sparkles;
}
