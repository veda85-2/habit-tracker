import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MisoCompanion } from '../components/companion/MisoCompanion';
import { Button } from '../components/ui/Button';
import { useApp } from '../contexts/AppContext';
import { showBrowserNotification } from '../services/pushService';
import { playAlarmSound } from '../services/soundService';
import { cn } from '../utils/cn';
import { getTodayKey } from '../utils/date';

type TimerPhase = 'focus' | 'short-break' | 'long-break';

const PHASE_DEFAULTS_MIN: Record<TimerPhase, number> = {
  focus: 25,
  'short-break': 5,
  'long-break': 15,
};

const PHASE_LABELS: Record<TimerPhase, string> = {
  focus: 'Focus',
  'short-break': 'Short break',
  'long-break': 'Long break',
};

function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusPage() {
  const {
    profile,
    habits,
    completions,
    toggleHabitCompletion,
    recordFocusSession,
    showToast,
  } = useApp();

  const [phase, setPhase] = useState<TimerPhase>('focus');
  const [customMinutes, setCustomMinutes] = useState<number>(25);
  const [durationMs, setDurationMs] = useState<number>(25 * 60_000);
  const [remainingMs, setRemainingMs] = useState<number>(25 * 60_000);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedHabitId, setSelectedHabitId] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [completedSessions, setCompletedSessions] = useState<number>(0);

  const endAtRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const todayKey = getTodayKey();
  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived),
    [habits]
  );

  const selectedHabit = useMemo(
    () => activeHabits.find((h) => h.id === selectedHabitId) ?? null,
    [activeHabits, selectedHabitId]
  );

  const isSelectedHabitDone = useMemo(
    () =>
      selectedHabit
        ? completions.some((c) => c.habitId === selectedHabit.id && c.date === todayKey)
        : false,
    [selectedHabit, completions, todayKey]
  );

  const finishSession = useCallback(() => {
    endAtRef.current = null;
    setRemainingMs(0);
    setStatus('completed');
    if (phase === 'focus') {
      setCompletedSessions((c) => c + 1);
    }
    const mins = Math.max(1, Math.round(durationMs / 60_000));
    void recordFocusSession({
      habitId: selectedHabitId || undefined,
      phase,
      durationMinutes: mins,
      startedAt: startedAtRef.current ?? new Date(Date.now() - durationMs).toISOString(),
      completedAt: new Date().toISOString(),
    });
    startedAtRef.current = null;
    if (soundEnabled) {
      const sound =
        profile.notifications.sound === 'silent' ? 'chime' : profile.notifications.sound;
      playAlarmSound(sound);
    }
    showBrowserNotification(
      `${profile.companionName} · ${PHASE_LABELS[phase]} complete`,
      phase === 'focus'
        ? 'Nice steady focus. Time for a gentle breather.'
        : 'Break finished. Ready when you are.'
    );
  }, [
    phase,
    durationMs,
    selectedHabitId,
    recordFocusSession,
    soundEnabled,
    profile.notifications.sound,
    profile.companionName,
  ]);

  // Timestamp-accurate timer loop
  useEffect(() => {
    if (status !== 'running') return;

    const tick = () => {
      if (endAtRef.current === null) return;
      const left = endAtRef.current - Date.now();
      if (left <= 0) {
        finishSession();
      } else {
        setRemainingMs(left);
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [status, finishSession]);

  // Fullscreen sync
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const switchPhase = (nextPhase: TimerPhase) => {
    endAtRef.current = null;
    const mins = nextPhase === 'focus' ? customMinutes : PHASE_DEFAULTS_MIN[nextPhase];
    const nextDuration = mins * 60_000;
    setPhase(nextPhase);
    setDurationMs(nextDuration);
    setRemainingMs(nextDuration);
    setStatus('idle');
  };

  const applyCustomMinutes = (mins: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins) || 25));
    setCustomMinutes(clamped);
    if (phase === 'focus' && status === 'idle') {
      const nextDuration = clamped * 60_000;
      setDurationMs(nextDuration);
      setRemainingMs(nextDuration);
    }
  };

  const handleStartOrResume = () => {
    const baseMs = status === 'completed' || remainingMs <= 0 ? durationMs : remainingMs;
    if (!startedAtRef.current || status === 'completed' || status === 'idle') {
      startedAtRef.current = new Date().toISOString();
    }
    endAtRef.current = Date.now() + baseMs;
    setRemainingMs(baseMs);
    setStatus('running');
  };

  const handlePause = () => {
    if (endAtRef.current !== null) {
      setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    }
    endAtRef.current = null;
    setStatus('paused');
  };

  const handleReset = () => {
    endAtRef.current = null;
    setRemainingMs(durationMs);
    setStatus('idle');
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const target = containerRef.current ?? document.documentElement;
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast({
        title: 'Fullscreen unavailable',
        description: 'Your browser declined fullscreen mode in this context.',
        variant: 'neutral',
      });
    }
  };

  const progressRatio = durationMs > 0 ? 1 - remainingMs / durationMs : 0;
  const ringSize = 230;
  const strokeWidth = 8;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.max(0, Math.min(1, progressRatio)));

  const companionState =
    status === 'completed'
      ? 'flower-celebration'
      : status === 'running'
        ? 'reading'
        : status === 'paused'
          ? 'encouraging'
          : 'idle';

  return (
    <div
      ref={containerRef}
      className={cn(
        'mx-auto max-w-xl flex flex-col items-center justify-center space-y-6 py-4 sm:py-8 min-w-0',
        isFullscreen && 'min-h-dvh w-full max-w-none bg-[var(--bg-canvas)] px-4'
      )}
    >
      {/* Top quiet utility bar */}
      <div className="w-full max-w-md flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {completedSessions > 0
            ? `${completedSessions} focus session${completedSessions === 1 ? '' : 's'} today`
            : 'Quiet focus space'}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute completion chime' : 'Unmute completion chime'}
            className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-strong)] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-strong)] cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Phase selector */}
      <div className="inline-flex rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-1">
        {(['focus', 'short-break', 'long-break'] as TimerPhase[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => switchPhase(p)}
            className={cn(
              'rounded-xl px-3 sm:px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              phase === p
                ? 'bg-[var(--bg-card)] text-[var(--text-strong)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-strong)]'
            )}
          >
            {PHASE_LABELS[p]}
          </button>
        ))}
      </div>

      {/* Studying Companion + Timer Ring */}
      <div className="flex flex-col items-center gap-3">
        <MisoCompanion
          state={companionState}
          name={profile.companionName}
          animationsEnabled={profile.animationsEnabled}
          size="md"
        />
        <p className="text-xs text-[var(--text-secondary)] text-center">
          {status === 'running'
            ? `${profile.companionName} is studying quietly alongside you.`
            : status === 'completed'
              ? `${profile.companionName} celebrates a completed ${PHASE_LABELS[phase].toLowerCase()}.`
              : `${profile.companionName} is ready whenever you begin.`}
        </p>

        <div
          className="relative inline-flex items-center justify-center mt-1"
          style={{ width: ringSize, height: ringSize }}
        >
          <svg width={ringSize} height={ringSize} className="-rotate-90">
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="var(--bg-sand)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke={phase === 'focus' ? 'var(--sage-deep)' : 'var(--rose-deep)'}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-200 ease-linear"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-editorial text-5xl font-semibold tracking-tight text-[var(--text-strong)] tabular-nums">
              {formatClock(remainingMs)}
            </span>
            <span className="mt-1.5 text-xs uppercase tracking-widest text-[var(--text-muted)]">
              {status === 'completed' ? 'Finished' : PHASE_LABELS[phase]}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {status === 'running' ? (
          <Button
            variant="secondary"
            size="lg"
            onClick={handlePause}
            leftIcon={<Pause className="h-4 w-4" />}
          >
            Pause
          </Button>
        ) : (
          <Button
            variant="primary"
            size="lg"
            onClick={handleStartOrResume}
            leftIcon={<Play className="h-4 w-4" />}
          >
            {status === 'paused' ? 'Resume' : status === 'completed' ? 'Start again' : 'Start'}
          </Button>
        )}

        <Button
          variant="ghost"
          size="lg"
          onClick={handleReset}
          leftIcon={<RotateCcw className="h-4 w-4" />}
        >
          Reset
        </Button>
      </div>

      {/* Custom duration presets when focusing & idle */}
      {phase === 'focus' && status === 'idle' && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          {[15, 25, 45, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => applyCustomMinutes(m)}
              className={cn(
                'rounded-full border px-3 py-1 font-medium cursor-pointer transition-colors',
                customMinutes === m
                  ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
              )}
            >
              {m}m
            </button>
          ))}
          <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1 text-[var(--text-secondary)]">
            <span>Custom</span>
            <input
              type="number"
              min={1}
              max={180}
              value={customMinutes}
              onChange={(e) => applyCustomMinutes(Number(e.target.value))}
              aria-label="Custom focus minutes"
              className="w-11 bg-transparent text-center font-medium text-[var(--text-strong)] outline-none"
            />
            <span>m</span>
          </label>
        </div>
      )}

      {/* Optional Habit Link */}
      {activeHabits.length > 0 && (
        <div className="w-full max-w-md space-y-2.5 pt-2">
          <label
            htmlFor="focus-habit-select"
            className="block text-center text-xs text-[var(--text-muted)]"
          >
            Focus alongside a habit (optional)
          </label>
          <select
            id="focus-habit-select"
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-4 py-2.5 text-sm text-[var(--text-strong)]"
          >
            <option value="">Open quiet study session</option>
            {activeHabits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.title}
              </option>
            ))}
          </select>

          {status === 'completed' && selectedHabit && !isSelectedHabitDone && (
            <div className="flex items-center justify-center">
              <Button
                variant="rose"
                size="sm"
                leftIcon={<Check className="h-3.5 w-3.5" />}
                onClick={() => {
                  toggleHabitCompletion(selectedHabit.id, todayKey);
                  showToast({
                    title: 'Habit completed',
                    description: `"${selectedHabit.title}" marked complete after focus.`,
                    variant: 'sage',
                  });
                }}
              >
                Mark “{selectedHabit.title}” complete
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
