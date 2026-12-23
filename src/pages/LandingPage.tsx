import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookHeart,
  CalendarDays,
  Check,
  LineChart,
  Menu,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BloomLogo,
  BotanicalPressedFloral,
  BotanicalSprig,
} from '../components/botanical/BotanicalIllustrations';
import { CircularProgress } from '../components/dashboard/CircularProgress';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../utils/cn';

const PREVIEW_HABITS = [
  {
    id: 'p1',
    title: 'Morning Reflection & Tea',
    category: 'Personal Development',
    time: 'Morning',
  },
  {
    id: 'p2',
    title: 'Solve 1 Algorithm Problem',
    category: 'Coding and DSA',
    time: 'Morning',
  },
  {
    id: 'p3',
    title: '30-Min Outdoor Walk',
    category: 'Health and Fitness',
    time: 'Afternoon',
  },
  {
    id: 'p4',
    title: 'Curiosity Lab Sketch',
    category: 'Daily Curiosity Lab',
    time: 'Evening',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { enterDemoMode, supabaseConfigured, mode } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewChecked, setPreviewChecked] = useState<string[]>(['p1', 'p2']);
  const [previewTab, setPreviewTab] = useState<'today' | 'journal'>('today');

  const togglePreviewHabit = (id: string) => {
    setPreviewChecked((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const previewRate = Math.round((previewChecked.length / PREVIEW_HABITS.length) * 100);

  const handleEnterDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] paper-grain flex flex-col">
      <OfflineBanner />

      {/* Header Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[var(--bg-canvas)]/92 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Bloom Home">
            <BloomLogo size="md" />
          </Link>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7 text-sm">
            <a
              href="#preview"
              className="text-[var(--text-secondary)] hover:text-[var(--text-strong)] transition-colors"
            >
              Preview
            </a>
            <a
              href="#features"
              className="text-[var(--text-secondary)] hover:text-[var(--text-strong)] transition-colors"
            >
              Philosophy
            </a>
            {!supabaseConfigured && (
              <button
                type="button"
                onClick={handleEnterDemo}
                className="text-[var(--sage-deep)] font-medium hover:underline underline-offset-4 cursor-pointer"
              >
                Interactive Demo
              </button>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {supabaseConfigured && mode === 'authenticated' ? (
              <Link to="/dashboard">
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Open Bloom
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to={supabaseConfigured ? '/auth/signup' : '/onboarding'}>
                  <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 text-[var(--text-strong)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border-warm)] bg-[var(--bg-card)] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm">
              <a
                href="#preview"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-[var(--text-strong)] hover:bg-[var(--bg-subtle)]"
              >
                Interactive Preview
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-[var(--text-strong)] hover:bg-[var(--bg-subtle)]"
              >
                Features & Design
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {supabaseConfigured && mode === 'authenticated' ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="col-span-2"
                >
                  <Button variant="primary" className="w-full" size="sm">
                    Open Bloom
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/auth/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" className="w-full" size="sm">
                      Login
                    </Button>
                  </Link>
                  <Link
                    to={supabaseConfigured ? '/auth/signup' : '/onboarding'}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button variant="primary" className="w-full" size="sm">
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero & Interactive Product Preview */}
        <section id="preview" className="relative overflow-hidden py-10 sm:py-16 lg:py-20">
          <BotanicalSprig className="hidden lg:block absolute -left-8 top-6 h-52 w-60 opacity-45" />
          <BotanicalPressedFloral className="hidden md:block absolute right-8 top-10 h-36 w-36 opacity-50" />

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Hero Copy */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--sage-deep)] shadow-2xs">
                  <Sprout className="h-3.5 w-3.5" />
                  <span>Personal Habit Planner &amp; Journal</span>
                </div>

                <div className="space-y-3">
                  <p className="font-[family-name:var(--font-hand)] text-2xl sm:text-3xl text-[var(--rose-deep)]">
                    Small steps. Meaningful growth.
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.14] text-[var(--text-strong)]">
                    A calm paper-inspired rhythm for the life you are building.
                  </h1>
                </div>

                <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-xl">
                  Bloom brings together mindful habit rituals, honest consistency analytics, and
                  unhurried daily journaling—designed like your favorite linen notebook, never a
                  noisy dashboard.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <Link
                    to={
                      supabaseConfigured
                        ? mode === 'authenticated'
                          ? '/dashboard'
                          : '/auth/signup'
                        : '/onboarding'
                    }
                    className="w-full sm:w-auto"
                  >
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full sm:w-auto"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {supabaseConfigured && mode === 'authenticated' ? 'Open Bloom' : 'Get Started'}
                    </Button>
                  </Link>
                  {!supabaseConfigured && (
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={handleEnterDemo}
                      leftIcon={<Sparkles className="h-4 w-4 text-[var(--sage-deep)]" />}
                      className="w-full sm:w-auto"
                    >
                      Try Demo Workspace
                    </Button>
                  )}
                  {(!supabaseConfigured || mode !== 'authenticated') && (
                    <Link to="/auth/login" className="w-full sm:w-auto">
                      <Button variant="ghost" size="lg" className="w-full sm:w-auto">
                        Login
                      </Button>
                    </Link>
                  )}
                </div>

                <p className="text-xs text-[var(--text-muted)]">
                  {supabaseConfigured
                    ? 'Protected by Supabase Authentication and Postgres Row Level Security.'
                    : 'Running in Demo Mode without backend keys. Set VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY to enable cloud sync.'}
                </p>
              </motion.div>

              {/* Interactive Product Preview */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="lg:col-span-6"
              >
                <div className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 sm:p-6 shadow-[var(--shadow-editorial)] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-4">
                    <div>
                      <p className="font-[family-name:var(--font-hand)] text-lg text-[var(--sage-deep)] leading-none">
                        Interactive preview · tap to check off
                      </p>
                      <h2 className="mt-1 font-editorial text-xl font-semibold text-[var(--text-strong)]">
                        Tuesday Sanctuary
                      </h2>
                    </div>
                    <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('today')}
                        className={cn(
                          'rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                          previewTab === 'today'
                            ? 'bg-[var(--bg-card)] text-[var(--text-strong)] shadow-2xs'
                            : 'text-[var(--text-secondary)]'
                        )}
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab('journal')}
                        className={cn(
                          'rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                          previewTab === 'journal'
                            ? 'bg-[var(--bg-card)] text-[var(--text-strong)] shadow-2xs'
                            : 'text-[var(--text-secondary)]'
                        )}
                      >
                        Journal
                      </button>
                    </div>
                  </div>

                  {previewTab === 'today' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                      <div className="sm:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-subtle)]/60 p-4 border border-[var(--border-warm)]">
                        <CircularProgress
                          completed={previewChecked.length}
                          total={PREVIEW_HABITS.length}
                          percentage={previewRate}
                          size={112}
                          strokeWidth={8}
                        />
                        <span className="mt-2.5 text-xs font-medium text-[var(--text-secondary)]">
                          Daily bloom
                        </span>
                      </div>

                      <div className="sm:col-span-8 space-y-2.5">
                        {PREVIEW_HABITS.map((habit) => {
                          const done = previewChecked.includes(habit.id);
                          return (
                            <button
                              key={habit.id}
                              type="button"
                              onClick={() => togglePreviewHabit(habit.id)}
                              aria-pressed={done}
                              className={cn(
                                'w-full flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                                done
                                  ? 'border-[#C8D3C3] bg-[var(--sage-soft)]/55'
                                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]/50'
                              )}
                            >
                              <span
                                className={cn(
                                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                                  done
                                    ? 'border-[var(--sage-deep)] bg-[var(--sage)] text-[#FFFDF9]'
                                    : 'border-[var(--border-warm)] bg-white'
                                )}
                              >
                                {done && <Check className="h-3 w-3 stroke-[2.5]" />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={cn(
                                    'text-sm font-medium truncate',
                                    done
                                      ? 'line-through text-[var(--text-muted)]'
                                      : 'text-[var(--text-strong)]'
                                  )}
                                >
                                  {habit.title}
                                </p>
                                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                  {habit.category} · {habit.time}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/45 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rose-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--rose-deep)]">
                          Mood: Peaceful
                        </span>
                        <span className="font-[family-name:var(--font-hand)] text-base text-[var(--text-muted)]">
                          Evening note
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                        “Took 15 minutes before lunch for a quiet walk without headphones. Noticing
                        how much steadier afternoon deep work feels when mornings begin unhurried.”
                      </p>
                      <div className="pt-2 border-t border-[var(--border-warm)] text-xs text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text-strong)]">Grateful for:</span>{' '}
                        Warm sunlight across the desk · Unrushed focus
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section
          id="features"
          className="border-t border-[var(--border-warm)] bg-[var(--bg-card)]/65 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <p className="font-[family-name:var(--font-hand)] text-2xl text-[var(--sage-deep)]">
                Thoughtful by design
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[var(--text-strong)]">
                Built around gentle consistency, not rigid perfection.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Sprout,
                  title: 'Tailored Daily Rhythms',
                  description:
                    'Schedule daily rituals or specific weekdays across Academics, AI Engineering, Wellness, and Curiosity Lab.',
                  tint: 'bg-[var(--sage-soft)] text-[var(--sage-deep)]',
                },
                {
                  icon: CalendarDays,
                  title: 'Honest Heatmap Calendar',
                  description:
                    'Monthly completion heatmaps respect habit start dates and rest days—future days never count against you.',
                  tint: 'bg-[var(--rose-soft)] text-[var(--rose-deep)]',
                },
                {
                  icon: LineChart,
                  title: 'Real Derived Insights',
                  description:
                    'Every streak, category percentage, and consistency chart is computed live from your actual check-ins.',
                  tint: 'bg-[var(--lavender-soft)] text-[var(--lavender-deep)]',
                },
                {
                  icon: BookHeart,
                  title: 'Mood & Gratitude Journal',
                  description:
                    'Check in with your mood, capture daily reflections, and search past gratitude notes in one peaceful space.',
                  tint: 'bg-[var(--ochre-soft)] text-[var(--ochre-deep)]',
                },
              ].map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-3"
                  >
                    <div
                      className={cn(
                        'inline-flex h-10 w-10 items-center justify-center rounded-xl',
                        feature.tint
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-editorial text-lg font-semibold text-[var(--text-strong)]">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-warm)] bg-[var(--bg-canvas)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2.5">
            <BloomLogo size="sm" />
            <span>· Small steps. Meaningful growth.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/auth/login" className="hover:text-[var(--text-strong)]">
              Sign in
            </Link>
            <Link to="/auth/signup" className="hover:text-[var(--text-strong)]">
              Create account
            </Link>
            {!supabaseConfigured && (
              <button
                type="button"
                onClick={handleEnterDemo}
                className="text-[var(--sage-deep)] font-medium hover:underline cursor-pointer"
              >
                Demo Mode
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
