import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenText,
  CalendarDays,
  Check,
  Image as ImageIcon,
  Menu,
  Play,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BloomLogo } from '../components/botanical/BotanicalIllustrations';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { OfflineBanner } from '../components/pwa/OfflineBanner';
import { Button } from '../components/ui/Button';
import { WallpaperStage } from '../components/wallpaper/WallpaperStage';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_WALLPAPER_PREFERENCES } from '../services/wallpaperCatalog';
import { parseOAuthCallbackParams } from '../utils/authCallback';
import { cn } from '../utils/cn';

const PREVIEW_HABITS = [
  { id: 'p1', title: 'Morning Reflection & Tea', time: '8:00 AM' },
  { id: 'p2', title: 'Network Analysis Revision', time: '4:00 PM' },
  { id: 'p3', title: '30-Min Evening Walk', time: '7:15 PM' },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { enterDemoMode, supabaseConfigured, mode } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewChecked, setPreviewChecked] = useState<string[]>(['p1']);
  const [previewTab, setPreviewTab] = useState<'today' | 'journal'>('today');

  useEffect(() => {
    if (!supabaseConfigured || typeof window === 'undefined') return;
    const parsed = parseOAuthCallbackParams(window.location.href);
    if (!parsed.hasOAuthPayload) return;

    const search = window.location.search;
    const hash = window.location.hash;
    if (parsed.type === 'recovery') {
      navigate(`/auth/reset-password${search}${hash}`, { replace: true });
      return;
    }
    navigate(`/auth/callback${search}${hash}`, { replace: true });
  }, [supabaseConfigured, navigate]);

  const togglePreviewHabit = (id: string) => {
    setPreviewChecked((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleEnterDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col">
      <OfflineBanner />

      {/* Header Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[var(--glass-surface)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Bloom Home">
            <BloomLogo size="md" />
          </Link>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7 text-sm font-semibold">
            <a
              href="#preview"
              className="text-[var(--text-secondary)] hover:text-[#762BEE] transition-colors"
            >
              World Preview
            </a>
            <a
              href="#features"
              className="text-[var(--text-secondary)] hover:text-[#762BEE] transition-colors"
            >
              Experience
            </a>
            {!supabaseConfigured && (
              <button
                type="button"
                onClick={handleEnterDemo}
                className="text-[#762BEE] hover:underline underline-offset-4 cursor-pointer"
              >
                Try Interactive Demo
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
            className="md:hidden rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 text-[var(--text-strong)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border-warm)] bg-[var(--bg-card)] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-semibold">
              <a
                href="#preview"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-[var(--text-strong)] hover:bg-[var(--bg-subtle)]"
              >
                World Preview
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-[var(--text-strong)] hover:bg-[var(--bg-subtle)]"
              >
                Experience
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
        {/* Hero & Interactive Companion World Preview */}
        <section id="preview" className="relative overflow-hidden py-10 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Hero Copy */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full bg-[var(--violet-soft)] px-3.5 py-1.5 text-xs font-bold text-[#762BEE]">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF686B]" />
                  <span>Anime Productivity Companion &amp; Diary</span>
                </div>

                <div className="space-y-3">
                  <h1 className="font-editorial text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[var(--text-strong)]">
                    Enter your peaceful{' '}
                    <span className="text-[#762BEE]">focus world</span> every day.
                  </h1>
                  <p className="text-sm sm:text-base font-bold text-[#FF686B]">
                    Small steps. Meaningful growth.
                  </p>
                </div>

                <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-xl">
                  Animated worlds, an attentive study companion, distraction-free focus blocks,
                  clean schedules, and a private mood diary built to feel calm on both mobile
                  and desktop.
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
                      variant="coral"
                      size="lg"
                      onClick={handleEnterDemo}
                      leftIcon={<Play className="h-4 w-4 fill-current" />}
                      className="w-full sm:w-auto"
                    >
                      Preview Workspace
                    </Button>
                  )}

                  {(!supabaseConfigured || mode !== 'authenticated') && (
                    <Link to="/auth/login" className="w-full sm:w-auto">
                      <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                        Login
                      </Button>
                    </Link>
                  )}
                </div>
              </motion.div>

              {/* Interactive Scene Preview */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="lg:col-span-6 space-y-4"
              >
                <WallpaperStage
                  preferences={DEFAULT_WALLPAPER_PREFERENCES}
                  context="home"
                  className="rounded-3xl shadow-[var(--shadow-editorial)] p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-4 text-[#FFF9FC]">
                    <div className="space-y-2">
                      <span className="inline-block rounded-full bg-[#211441]/70 px-3 py-1 text-[11px] font-semibold text-[#E8D9FF] backdrop-blur-xs">
                        4:00 PM · Next session
                      </span>
                      <p className="font-editorial text-xl sm:text-2xl font-extrabold">
                        Network Analysis
                      </p>
                      <Button
                        variant="coral"
                        size="sm"
                        onClick={() =>
                          navigate(supabaseConfigured ? '/auth/login' : '/dashboard')
                        }
                        leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
                      >
                        Start Focus
                      </Button>
                    </div>
                    <AnimeCompanion state="waving" size="lg" />
                  </div>
                </WallpaperStage>

                {/* Interactive Checklist / Journal Preview */}
                <div className="bloom-surface rounded-3xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#762BEE]">
                      Interactive preview
                    </span>
                    <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('today')}
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                          previewTab === 'today'
                            ? 'bg-[#762BEE] text-[#FFF9FC]'
                            : 'text-[var(--text-secondary)]'
                        )}
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab('journal')}
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                          previewTab === 'journal'
                            ? 'bg-[#762BEE] text-[#FFF9FC]'
                            : 'text-[var(--text-secondary)]'
                        )}
                      >
                        Journal
                      </button>
                    </div>
                  </div>

                  {previewTab === 'today' ? (
                    <div className="space-y-2">
                      {PREVIEW_HABITS.map((habit) => {
                        const done = previewChecked.includes(habit.id);
                        return (
                          <button
                            key={habit.id}
                            type="button"
                            onClick={() => togglePreviewHabit(habit.id)}
                            aria-pressed={done}
                            className={cn(
                              'w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                              done
                                ? 'bg-[var(--violet-soft)]/65'
                                : 'bg-[var(--bg-subtle)]/45 hover:bg-[var(--bg-subtle)]'
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={cn(
                                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                                  done
                                    ? 'border-[#762BEE] bg-[#762BEE] text-[#FFF9FC]'
                                    : 'border-[var(--border-warm)] bg-[var(--bg-card)]'
                                )}
                              >
                                {done && <Check className="h-3 w-3 stroke-[2.5]" />}
                              </span>
                              <span
                                className={cn(
                                  'text-sm font-semibold truncate',
                                  done
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-strong)]'
                                )}
                              >
                                {habit.title}
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-[var(--text-muted)]">
                              {habit.time}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[var(--bg-subtle)]/55 p-4 space-y-2">
                      <span className="inline-block rounded-full bg-[var(--violet-soft)] px-2.5 py-0.5 text-xs font-bold text-[#762BEE]">
                        Calm · Wednesday
                      </span>
                      <p className="text-sm font-bold text-[var(--text-strong)]">
                        A little win
                      </p>
                      <p className="text-xs italic leading-relaxed text-[var(--text-secondary)]">
                        I finally explained Thevenin&apos;s theorem without looking at my notes.
                      </p>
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
          className="border-t border-[var(--border-warm)] bg-[var(--bg-card)]/75 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-sm font-bold text-[#762BEE]">Designed to feel alive</p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-extrabold text-[var(--text-strong)]">
                Warm anime worlds paired with focused daily clarity.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: ImageIcon,
                  title: 'Living Wallpapers',
                  description:
                    'Switch between Sunset Dreams, Rainy Tokyo, Midnight Galaxy, Winter Cabin, or upload your own study scene.',
                  tint: 'bg-[var(--violet-soft)] text-[#762BEE]',
                },
                {
                  icon: Timer,
                  title: 'Fullscreen Focus Mode',
                  description:
                    'Your companion studies right beside a crisp countdown timer, Pomodoro breaks, and ambient lo-fi chimes.',
                  tint: 'bg-[var(--coral-soft)] text-[#D93D43]',
                },
                {
                  icon: CalendarDays,
                  title: 'Vertical Daily Timeline',
                  description:
                    'Plan habits, timed blocks, deadlines, and events cleanly across weekly and monthly views.',
                  tint: 'bg-[var(--indigo-soft)] text-[var(--indigo-deep)]',
                },
                {
                  icon: BookOpenText,
                  title: 'Auto-Saving Diary',
                  description:
                    'Mood-matched illustrations, daily achievements, gratitude notes, and optional PIN privacy lock.',
                  tint: 'bg-[var(--violet-soft)] text-[#762BEE]',
                },
              ].map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="bloom-surface rounded-3xl p-5 sm:p-6 space-y-3"
                  >
                    <div
                      className={cn(
                        'inline-flex h-10 w-10 items-center justify-center rounded-2xl',
                        feature.tint
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-editorial text-lg font-bold text-[var(--text-strong)]">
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
            <Link to="/auth/login" className="hover:text-[#762BEE]">
              Sign in
            </Link>
            <Link to="/auth/signup" className="hover:text-[#762BEE]">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
