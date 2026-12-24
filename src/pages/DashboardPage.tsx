import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { HabitFormModal } from '../components/habits/HabitFormModal';
import { HabitRow } from '../components/habits/HabitRow';
import { CompactMusicPlayer } from '../components/music/CompactMusicPlayer';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { WallpaperStage } from '../components/wallpaper/WallpaperStage';
import { useApp } from '../contexts/AppContext';
import { useCompanionState } from '../hooks/useCompanionState';
import {
  buildCompletionLookup,
  calculateHabitStreaks,
  getDaySummary,
  getScheduledHabitsForDate,
  isHabitCompletedOnDate,
} from '../services/analyticsService';
import type { Habit } from '../types';
import { cn } from '../utils/cn';
import { fromDateKey, getTimeOfDayGreeting } from '../utils/date';
import {
  compareHabitsChronologically,
  isHabitOverdueToday,
  selectDashboardHighlightTask,
} from '../utils/scheduling';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    profile,
    habits,
    completions,
    calendarEvents,
    goals,
    todayKey,
    currentTimeHHmm,
    companionProgression,
    companionBurst,
    triggerCompanionBurst,
    createHabit,
    editHabit,
    archiveHabit,
    deleteHabit,
    toggleHabitCompletion,
  } = useApp();

  const referenceDate = useMemo(() => fromDateKey(todayKey), [todayKey]);
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);

  const completionLookup = useMemo(() => buildCompletionLookup(completions), [completions]);

  const daySummary = useMemo(
    () => getDaySummary(habits, completions, todayKey, referenceDate, completionLookup),
    [habits, completions, todayKey, referenceDate, completionLookup]
  );

  const scheduledHabits = useMemo(
    () =>
      getScheduledHabitsForDate(habits, todayKey, referenceDate).sort(
        compareHabitsChronologically
      ),
    [habits, todayKey, referenceDate]
  );

  const pendingHabits = useMemo(
    () =>
      scheduledHabits.filter(
        (h) => !isHabitCompletedOnDate(completionLookup, h.id, todayKey)
      ),
    [scheduledHabits, completionLookup, todayKey]
  );

  const completedHabits = useMemo(
    () =>
      scheduledHabits.filter((h) =>
        isHabitCompletedOnDate(completionLookup, h.id, todayKey)
      ),
    [scheduledHabits, completionLookup, todayKey]
  );

  const upcomingTask = useMemo(() => {
    const todayEvents = calendarEvents.filter((e) => e.date === todayKey && !e.completed);
    return selectDashboardHighlightTask(pendingHabits, todayEvents, currentTimeHHmm);
  }, [calendarEvents, pendingHabits, todayKey, currentTimeHHmm]);

  const companion = useCompanionState({
    companionName: profile.companionName,
    personality: profile.reminderPersonality,
    scheduledCount: daySummary.scheduledCount,
    completedCount: daySummary.completedCount,
    companionBurst,
    triggerPlayful: () => triggerCompanionBurst('playful'),
  });

  const greeting = getTimeOfDayGreeting();
  const showCompanion = profile.companion.visible && profile.dashboardVisibility.showCompanion;
  const companionPos = profile.companion.position;
  const activeGoalCount = useMemo(
    () => goals.filter((g) => g.status === 'active').length,
    [goals]
  );

  const focusHref = upcomingTask
    ? `/focus?title=${encodeURIComponent(upcomingTask.title)}${upcomingTask.habitId ? `&habitId=${encodeURIComponent(upcomingTask.habitId)}` : ''}`
    : '/focus';

  return (
    <div className="space-y-5 sm:space-y-7 min-w-0 pb-20">
      {/* Large Cinematic Illustrated Wallpaper Banner + Clickable Companion -> My Room */}
      <WallpaperStage
        preferences={profile.wallpaper}
        context="home"
        className="rounded-3xl shadow-[var(--shadow-editorial)] min-h-[250px] sm:min-h-[300px]"
      >
        <div
          className={cn(
            'relative flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-6 sm:px-9 sm:py-8 min-h-[250px] sm:min-h-[300px]',
            companionPos === 'left' && 'sm:flex-row-reverse'
          )}
        >
          {/* Focused Hero Copy: Greeting + Upcoming Task + Scheduled Time + Start Focus */}
          <div className="relative z-10 w-full sm:max-w-xl space-y-4 text-[#FFF9FC]">
            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm font-medium text-[#E8D9FF]">
                {greeting}, {profile.preferredName}
              </p>
              {upcomingTask ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-xs border',
                        upcomingTask.isOverdue
                          ? 'bg-[#FF686B]/25 text-[#FFF9FC] border-[#FF686B]/45'
                          : 'bg-[#211441]/70 text-[#E8D9FF] border-[#E8D9FF]/20'
                      )}
                    >
                      {upcomingTask.isOverdue ? (
                        <AlertCircle className="h-3.5 w-3.5 text-[#FF686B]" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-[#FF686B]" />
                      )}
                      <span>
                        {upcomingTask.isOverdue ? 'Overdue' : 'Next'} · {upcomingTask.time}
                      </span>
                    </div>
                    {!upcomingTask.isOverdue && upcomingTask.overdueCount > 0 && (
                      <span className="inline-flex items-center rounded-full bg-[#FF686B]/20 border border-[#FF686B]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFE2E3]">
                        {upcomingTask.overdueCount} earlier pending
                      </span>
                    )}
                  </div>
                  <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#FFF9FC] leading-tight">
                    {upcomingTask.title}
                  </h1>
                </>
              ) : (
                <>
                  <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#FFF9FC] leading-tight">
                    {scheduledHabits.length === 0
                      ? 'Ready when you are'
                      : 'All rhythms completed'}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#E8D9FF]/90">
                    {scheduledHabits.length === 0
                      ? 'Add a habit below or open Focus mode for quiet study.'
                      : 'Enjoy your calm evening or start a free focus block.'}
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="coral"
                size="md"
                onClick={() => navigate(focusHref)}
                leftIcon={<Play className="h-4 w-4 fill-current" />}
              >
                Start Focus
              </Button>
            </div>
          </div>

          {/* Clicking Companion Opens My Room */}
          {showCompanion && companionPos !== 'floating' && (
            <div className="relative z-10 shrink-0 flex flex-col items-center">
              <AnimeCompanion
                state={companion.state}
                name={profile.companionName}
                outfitId={companionProgression.currentOutfitId}
                animationsEnabled={profile.animationsEnabled}
                size="xl"
                onClick={() => navigate('/room')}
              />
            </div>
          )}

          {showCompanion && companionPos === 'floating' && (
            <div className="sm:absolute sm:bottom-3 sm:right-6 z-10">
              <AnimeCompanion
                state={companion.state}
                name={profile.companionName}
                outfitId={companionProgression.currentOutfitId}
                animationsEnabled={profile.animationsEnabled}
                size="lg"
                onClick={() => navigate('/room')}
              />
            </div>
          )}
        </div>
      </WallpaperStage>

      {/* Below Banner: Today's Habit Checklist + Compact Music Player & Daily Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        <section aria-label="Today's habit checklist" className="lg:col-span-8 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-lg sm:text-xl font-bold text-[var(--text-strong)]">
              Today&apos;s habits
            </h2>
            <Link
              to="/habits"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--violet-deep)] hover:opacity-90 transition-opacity"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Manage</span>
            </Link>
          </div>

          {scheduledHabits.length === 0 ? (
            <EmptyState
              title="Your day is open"
              description="Tap + to add a daily habit or study routine."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditingHabit(null);
                    setHabitModalOpen(true);
                  }}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add habit
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {pendingHabits.length === 0 ? (
                <div className="bloom-surface rounded-2xl p-4 flex items-center gap-3 text-sm text-[var(--text-primary)]">
                  <CheckCircle2 className="h-5 w-5 text-[#762BEE] shrink-0" />
                  <span>All scheduled habits for today are complete.</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pendingHabits.map((habit) => {
                    const stats = calculateHabitStreaks(habit, completionLookup, referenceDate);

                    return (
                      <HabitRow
                        key={habit.id}
                        habit={habit}
                        completed={false}
                        canToggle
                        isOverdue={isHabitOverdueToday(habit, currentTimeHHmm)}
                        currentStreak={stats.currentStreak}
                        completionRate={stats.completionRate}
                        onToggle={() => toggleHabitCompletion(habit.id, todayKey)}
                        onEdit={() => {
                          setEditingHabit(habit);
                          setHabitModalOpen(true);
                        }}
                        onArchiveToggle={() => archiveHabit(habit.id)}
                        onDelete={() => void deleteHabit(habit.id)}
                      />
                    );
                  })}
                </div>
              )}

              {completedHabits.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCompleted((v) => !v)}
                    aria-expanded={showCompleted}
                    className="w-full flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 px-4 py-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-strong)] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#762BEE]" />
                      <span>Completed today ({completedHabits.length})</span>
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 transition-transform duration-200',
                        showCompleted && 'rotate-180'
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showCompleted && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2 pt-2.5">
                          {completedHabits.map((habit) => {
                            const stats = calculateHabitStreaks(habit, completionLookup, referenceDate);

                            return (
                              <HabitRow
                                key={habit.id}
                                habit={habit}
                                completed
                                canToggle
                                currentStreak={stats.currentStreak}
                                completionRate={stats.completionRate}
                                onToggle={() => toggleHabitCompletion(habit.id, todayKey)}
                                onEdit={() => {
                                  setEditingHabit(habit);
                                  setHabitModalOpen(true);
                                }}
                                onArchiveToggle={() => archiveHabit(habit.id)}
                                onDelete={() => void deleteHabit(habit.id)}
                              />
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-4 min-w-0">
          {/* Minimal Daily Progress */}
          <div className="bloom-surface rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                Daily progress
              </span>
              <span className="font-bold tabular-nums text-[var(--text-strong)]">
                {daySummary.completedCount} / {daySummary.scheduledCount} ·{' '}
                {daySummary.completionRate}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[var(--lavender-soft)] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-[#762BEE]"
                initial={false}
                animate={{ width: `${daySummary.completionRate}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
          </div>

          <CompactMusicPlayer />

          {/* Clean Journey & Room Quick Links */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/room"
              className="bloom-surface rounded-2xl p-3 flex items-center gap-2 text-xs font-bold text-[var(--text-strong)] hover:border-[#762BEE]/45 transition-colors"
            >
              <Sparkles className="h-4 w-4 text-[#762BEE] shrink-0" />
              <span className="truncate">
                My Room · Lv.{companionProgression.level}
              </span>
            </Link>
            <Link
              to="/journey"
              className="bloom-surface rounded-2xl p-3 flex items-center gap-2 text-xs font-bold text-[var(--text-strong)] hover:border-[#762BEE]/45 transition-colors"
            >
              <Compass className="h-4 w-4 text-[#FF686B] shrink-0" />
              <span className="truncate">
                Journey ({activeGoalCount})
              </span>
            </Link>
          </div>
        </aside>
      </div>

      {/* Floating Add Button (Safe-area aware, zero clipping on 320px+) */}
      <button
        type="button"
        onClick={() => {
          setEditingHabit(null);
          setHabitModalOpen(true);
        }}
        aria-label="Add habit"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-7 right-4 sm:right-7 z-30 inline-flex h-13 w-13 sm:w-auto sm:px-5 items-center justify-center gap-2 rounded-full bg-[#762BEE] text-[#FFF9FC] shadow-[0_14px_30px_-8px_rgba(118,43,238,0.65)] hover:bg-[#6420D6] active:scale-95 transition-all cursor-pointer"
      >
        <Plus className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline text-sm font-semibold">Add habit</span>
      </button>

      <HabitFormModal
        open={habitModalOpen}
        onClose={() => {
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
        initialHabit={editingHabit}
        existingHabits={habits}
        onSave={async (draft) => {
          if (editingHabit) {
            await editHabit(editingHabit.id, draft);
          } else {
            await createHabit(draft);
          }
        }}
      />
    </div>
  );
}
