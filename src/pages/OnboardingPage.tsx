import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BloomLogo,
  BotanicalPressedFloral,
} from '../components/botanical/BotanicalIllustrations';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/Input';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import {
  HABIT_CATEGORIES,
  type HabitCategory,
  type HabitDraft,
  type ProfileGender,
  type ProgressiveRoomTheme,
} from '../types';
import { PROGRESSIVE_ROOM_THEMES } from '../services/roomProgression';
import { buildOnboardingHabitClientKey } from '../services/habitService';
import { resolveDefaultRoomThemeForGender } from '../services/workspaceDefaults';
import { cn } from '../utils/cn';
import { CATEGORY_DEFAULT_COLOR } from '../utils/colors';
import { getTodayKey } from '../utils/date';

const GOAL_SUGGESTIONS = [
  'Build deep daily study focus',
  'Move gently every day',
  'Learn AI engineering consistently',
  'Keep a peaceful evening wind-down',
  'Write daily gratitude reflections',
  'Track coding & problem-solving practice',
];

const STARTER_HABITS: Array<Omit<HabitDraft, 'startDate'> & { id: string }> = [
  {
    id: 'starter-1',
    title: 'Morning Pages & Warm Tea',
    description: 'Start softly before checking messages.',
    category: 'Personal Development',
    icon: 'Coffee',
    color: 'coral',
    frequency: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    timeOfDay: 'Morning',
  },
  {
    id: 'starter-2',
    title: '30-Min Coding / DSA Practice',
    description: 'One focused problem or clean concept review.',
    category: 'Coding and DSA',
    icon: 'Code2',
    color: 'violet',
    frequency: 'weekdays',
    weekdays: [1, 2, 3, 4, 5],
    timeOfDay: 'Morning',
  },
  {
    id: 'starter-3',
    title: 'AI Engineering Reading',
    description: 'Read 10 pages or experiment in a notebook.',
    category: 'AI Engineering',
    icon: 'Sparkles',
    color: 'lavender',
    frequency: 'weekdays',
    weekdays: [1, 3, 5],
    timeOfDay: 'Afternoon',
  },
  {
    id: 'starter-4',
    title: '20-Min Mindful Walk or Stretch',
    description: 'Step outside for fresh air and movement.',
    category: 'Health and Fitness',
    icon: 'HeartPulse',
    color: 'violet',
    frequency: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    timeOfDay: 'Afternoon',
  },
  {
    id: 'starter-5',
    title: 'Daily Curiosity Lab Note',
    description: 'Jot down one fascinating idea learned today.',
    category: 'Daily Curiosity Lab',
    icon: 'Compass',
    color: 'indigo',
    frequency: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    timeOfDay: 'Evening',
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { completeOnboarding, profile, showToast } = useApp();
  const { enterDemoMode, supabaseConfigured } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const nameEditedRef = useRef(false);
  const [preferredName, setPreferredName] = useState(() =>
    profile.preferredName && profile.preferredName !== 'Friend' ? profile.preferredName : ''
  );
  const [profileGender, setProfileGender] = useState<ProfileGender>(
    profile.profileGender ?? 'unspecified'
  );
  const [roomTheme, setRoomTheme] = useState<ProgressiveRoomTheme>(
    profile.roomTheme ?? 'floral'
  );
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const finishLockRef = useRef(false);

  useEffect(() => {
    if (nameEditedRef.current) return;
    if (profile.preferredName && profile.preferredName !== 'Friend') {
      setPreferredName((prev) => (prev.trim() ? prev : profile.preferredName));
    }
  }, [profile.preferredName]);

  const [selectedGoals, setSelectedGoals] = useState<string[]>([
    'Build deep daily study focus',
    'Move gently every day',
  ]);
  const [customGoal, setCustomGoal] = useState('');

  const [selectedCategories, setSelectedCategories] = useState<HabitCategory[]>([
    'Personal Development',
    'Coding and DSA',
    'Health and Fitness',
  ]);

  const [selectedStarterIds, setSelectedStarterIds] = useState<string[]>([
    'starter-1',
    'starter-4',
  ]);
  const [customHabits, setCustomHabits] = useState<HabitDraft[]>([]);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState<HabitCategory>('Personal Development');
  const [includeSampleHistory, setIncludeSampleHistory] = useState(true);

  const toggleGoal = (goal: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const handleAddCustomGoal = () => {
    const trimmed = customGoal.trim();
    if (!trimmed) return;
    if (!selectedGoals.includes(trimmed)) {
      setSelectedGoals((prev) => [...prev, trimmed]);
    }
    setCustomGoal('');
  };

  const toggleCategory = (category: HabitCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const toggleStarterHabit = (id: string) => {
    setSelectedStarterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCustomHabit = () => {
    const trimmed = newHabitTitle.trim();
    if (!trimmed) return;
    setCustomHabits((prev) => [
      ...prev,
      {
        title: trimmed,
        category: newHabitCategory,
        icon: 'Sprout',
        color: CATEGORY_DEFAULT_COLOR[newHabitCategory],
        frequency: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        timeOfDay: 'Anytime',
        startDate: getTodayKey(),
      },
    ]);
    setNewHabitTitle('');
  };

  const handleNext = () => {
    if (step === 1 && !preferredName.trim()) {
      setNameError('Tell us what name you would like Bloom to greet you with.');
      return;
    }
    setNameError('');
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleFinish = async () => {
    if (finishLockRef.current) return;
    if (supabaseConfigured && profile.onboardingCompleted) {
      navigate('/dashboard', { replace: true });
      return;
    }
    finishLockRef.current = true;

    const freshStartDate = getTodayKey();
    const seen = new Set<string>();
    const chosenStarters: HabitDraft[] = STARTER_HABITS.filter((h) =>
      selectedStarterIds.includes(h.id)
    ).map(({ id: _id, ...rest }) => ({
      ...rest,
      startDate: freshStartDate,
      clientKey: buildOnboardingHabitClientKey(rest.title),
    }));

    const uniqueDrafts = [...customHabits, ...chosenStarters]
      .filter((draft) => {
        const normalized = draft.title.trim().replace(/\s+/g, ' ').toLowerCase();
        if (!normalized || seen.has(normalized)) return false;
        seen.add(normalized);
        return true;
      })
      .map((draft) => ({
        ...draft,
        clientKey: draft.clientKey ?? buildOnboardingHabitClientKey(draft.title),
      }));

    setSaving(true);
    try {
      await completeOnboarding({
        preferredName: preferredName.trim() || 'Friend',
        personalGoals: selectedGoals,
        focusCategories: selectedCategories,
        initialHabits: uniqueDrafts,
        includeSampleHistory: supabaseConfigured ? false : includeSampleHistory,
        profileGender,
        roomTheme,
      });
      if (!supabaseConfigured) {
        enterDemoMode();
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      finishLockRef.current = false;
      showToast({
        title: 'Could not complete onboarding',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'rose',
      });
    } finally {
      setSaving(false);
    }
  };

  const progressPercent = (step / 4) * 100;

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] paper-grain flex flex-col">
      <OfflineBanner />

      <header className="border-b border-[var(--border-warm)] bg-[var(--bg-card)]/90">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Bloom Home">
            <BloomLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Step {step} of 4
            </span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 w-full bg-[var(--bg-sand)]">
          <div
            className="h-full bg-[var(--sage-deep)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-2xl rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-5 sm:p-8 shadow-[var(--shadow-editorial)] space-y-6 relative overflow-hidden">
          <BotanicalPressedFloral className="hidden sm:block absolute -right-6 -top-6 h-28 w-28 opacity-45" />

          {/* Step 1: Preferred Name */}
          {step === 1 && (
            <div className="space-y-5 relative z-10">
              <div className="space-y-2">
                <p className="font-[family-name:var(--font-hand)] text-2xl text-[var(--sage-deep)]">
                  Welcome to your planner
                </p>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
                  What should Bloom call you?
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  Personalizes your daily greeting and reflection journal.
                </p>
              </div>

              <InputField
                label="Preferred name"
                placeholder="e.g., Clara, Maya, Elena..."
                value={preferredName}
                onChange={(e) => {
                  nameEditedRef.current = true;
                  setPreferredName(e.target.value);
                  if (nameError) setNameError('');
                }}
                error={nameError}
                autoFocus
              />

              {preferredName.trim() && (
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/65 p-4 text-sm text-[var(--text-primary)]">
                  Preview: <span className="font-editorial font-semibold">Good morning, {preferredName.trim()}.</span>
                </div>
              )}

              {/* Progressive Room Sanctuary Selection */}
              <div className="space-y-3 pt-2 border-t border-[var(--border-warm)]">
                <div className="space-y-1">
                  <span className="block text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
                    Profile &amp; My Room companion
                  </span>
                  <p className="text-xs text-[var(--text-muted)]">
                    Your room evolves across 3 stages as you complete habits. You can change this anytime in Settings.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'female', label: 'Female', hint: 'Floral room' },
                      { id: 'male', label: 'Male', hint: 'Astronomy room' },
                      { id: 'unspecified', label: 'Prefer not to say', hint: 'Choose either room' },
                    ] as Array<{ id: ProfileGender; label: string; hint: string }>
                  ).map((opt) => {
                    const selected = profileGender === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setProfileGender(opt.id);
                          if (opt.id !== 'unspecified') {
                            setRoomTheme(resolveDefaultRoomThemeForGender(opt.id));
                          }
                        }}
                        className={cn(
                          'rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                          selected
                            ? 'border-[#762BEE] bg-[var(--violet-soft)]/70 ring-1 ring-[#762BEE]/40'
                            : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50'
                        )}
                      >
                        <p className="text-xs sm:text-sm font-bold text-[var(--text-strong)]">
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>

                {profileGender === 'unspecified' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {(['floral', 'astronomy'] as ProgressiveRoomTheme[]).map((themeId) => {
                      const def = PROGRESSIVE_ROOM_THEMES[themeId];
                      const active = roomTheme === themeId;
                      return (
                        <button
                          key={themeId}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setRoomTheme(themeId)}
                          className={cn(
                            'group overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                            active
                              ? 'border-[#762BEE] ring-2 ring-[#762BEE]/45 bg-[var(--violet-soft)]/50'
                              : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:border-[#762BEE]/35'
                          )}
                        >
                          <div className="aspect-[16/9] w-full overflow-hidden bg-[#160D30]">
                            <img
                              src={def.stageImages[1]}
                              alt={def.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="p-3 space-y-0.5">
                            <p className="text-xs font-bold text-[var(--text-strong)]">{def.name}</p>
                            <p className="text-[11px] text-[var(--text-secondary)]">{def.companionSummary}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Personal Goals */}
          {step === 2 && (
            <div className="space-y-5 relative z-10">
              <div className="space-y-2">
                <p className="font-[family-name:var(--font-hand)] text-2xl text-[var(--rose-deep)]">
                  Quiet intentions
                </p>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
                  What kind of growth feels meaningful right now?
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  Choose any intentions that resonate, or write your own.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {GOAL_SUGGESTIONS.map((goal) => {
                  const selected = selectedGoals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      aria-pressed={selected}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs sm:text-sm transition-all cursor-pointer text-left',
                        selected
                          ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)] font-medium'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      )}
                    >
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      <span>{goal}</span>
                    </button>
                  );
                })}
                {selectedGoals
                  .filter((g) => !GOAL_SUGGESTIONS.includes(g))
                  .map((custom) => (
                    <span
                      key={custom}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rose-deep)] bg-[var(--rose-soft)] px-3.5 py-2 text-xs sm:text-sm font-medium text-[var(--rose-deep)]"
                    >
                      <span>{custom}</span>
                      <button
                        type="button"
                        onClick={() => toggleGoal(custom)}
                        aria-label={`Remove ${custom}`}
                        className="cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customGoal}
                  onChange={(e) => setCustomGoal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomGoal();
                    }
                  }}
                  placeholder="Add a personal intention..."
                  aria-label="Add custom personal goal"
                  className="flex-1 min-w-0 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-strong)]"
                />
                <Button variant="secondary" onClick={handleAddCustomGoal} leftIcon={<Plus className="h-4 w-4" />}>
                  Add
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Habit Categories */}
          {step === 3 && (
            <div className="space-y-5 relative z-10">
              <div className="space-y-2">
                <p className="font-[family-name:var(--font-hand)] text-2xl text-[var(--lavender-deep)]">
                  Areas of focus
                </p>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
                  Select your favorite categories
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  Pick the areas you want to nurture—you can always use any category later.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {HABIT_CATEGORIES.map((category) => {
                  const selected = selectedCategories.includes(category);
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => toggleCategory(category)}
                      aria-pressed={selected}
                      className={cn(
                        'flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition-all cursor-pointer',
                        selected
                          ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)] font-medium'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                      )}
                    >
                      <span>{category}</span>
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border',
                          selected
                            ? 'border-[var(--sage-deep)] bg-[var(--sage-deep)] text-[#FFFDF9]'
                            : 'border-[var(--border-warm)]'
                        )}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Initial Habits */}
          {step === 4 && (
            <div className="space-y-5 relative z-10">
              <div className="space-y-2">
                <p className="font-[family-name:var(--font-hand)] text-2xl text-[var(--sage-deep)]">
                  First seeds
                </p>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
                  Choose initial habits to begin with
                </h1>
                <p className="text-sm text-[var(--text-secondary)]">
                  Select any gentle starter rituals or add your own below.
                </p>
              </div>

              <div className="space-y-2">
                {STARTER_HABITS.map((item) => {
                  const active = selectedStarterIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleStarterHabit(item.id)}
                      aria-pressed={active}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer',
                        active
                          ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)]/70'
                          : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-strong)]">{item.title}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {item.category} · {item.timeOfDay}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                          active
                            ? 'border-[var(--sage-deep)] bg-[var(--sage-deep)] text-[#FFFDF9]'
                            : 'border-[var(--border-warm)]'
                        )}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}

                {customHabits.map((habit, index) => (
                  <div
                    key={`${habit.title}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5C9C4] bg-[var(--rose-soft)]/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-strong)]">{habit.title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{habit.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomHabits((prev) => prev.filter((_, idx) => idx !== index))
                      }
                      aria-label={`Remove ${habit.title}`}
                      className="rounded-lg p-1 text-[var(--rose-deep)] hover:bg-white/60 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add custom initial habit */}
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/55 p-3.5 space-y-2.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Add a custom habit
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newHabitTitle}
                    onChange={(e) => setNewHabitTitle(e.target.value)}
                    placeholder="e.g., Read 15 pages before sleep"
                    className="flex-1 min-w-0 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-strong)]"
                  />
                  <select
                    value={newHabitCategory}
                    onChange={(e) => setNewHabitCategory(e.target.value as HabitCategory)}
                    aria-label="Custom habit category"
                    className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-strong)]"
                  >
                    {HABIT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleAddCustomHabit}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Demo History Choice (only shown when Supabase is unconfigured) */}
              {!supabaseConfigured && (
                <label className="flex items-start gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSampleHistory}
                    onChange={(e) => setIncludeSampleHistory(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--sage-deep)] rounded cursor-pointer"
                  />
                  <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-strong)]">
                      Include 30 days of sample Demo Mode history
                    </strong>{' '}
                    so Calendar heatmaps, streaks, and Insights charts are populated immediately (you can
                    reset or clear this anytime in Settings).
                  </span>
                </label>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border-warm)] pt-5">
            {step > 1 ? (
              <Button
                variant="secondary"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Back
              </Button>
            ) : (
              <Link to="/">
                <Button variant="ghost">Cancel</Button>
              </Link>
            )}

            {step < 4 ? (
              <Button
                variant="primary"
                onClick={handleNext}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                loading={saving}
                onClick={handleFinish}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Open Bloom Workspace
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
