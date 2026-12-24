import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Coffee,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { CompactMusicPlayer } from '../components/music/CompactMusicPlayer';
import { WallpaperStage } from '../components/wallpaper/WallpaperStage';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { showBrowserNotification } from '../services/pushService';
import { playAlarmSound } from '../services/soundService';
import { cn } from '../utils/cn';
import { toDateKey } from '../utils/date';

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
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface PersistedFocusTimerState {
  phase: TimerPhase;
  customMinutes: number;
  durationMs: number;
  remainingMs: number;
  status: 'running' | 'paused';
  endAtMs: number | null;
  startedAt: string | null;
  selectedHabitId: string;
  customTaskName: string;
}

const FOCUS_TIMER_STORAGE_PREFIX = 'bloom_focus_timer_v1_';

function readPersistedFocusTimer(scope: string): PersistedFocusTimerState | null {
  try {
    const raw = window.localStorage.getItem(`${FOCUS_TIMER_STORAGE_PREFIX}${scope}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedFocusTimerState>;
    if (
      (parsed.phase !== 'focus' && parsed.phase !== 'short-break' && parsed.phase !== 'long-break') ||
      (parsed.status !== 'running' && parsed.status !== 'paused') ||
      typeof parsed.durationMs !== 'number' ||
      parsed.durationMs <= 0
    ) {
      return null;
    }
    return {
      phase: parsed.phase,
      customMinutes: typeof parsed.customMinutes === 'number' ? parsed.customMinutes : 25,
      durationMs: parsed.durationMs,
      remainingMs: typeof parsed.remainingMs === 'number' ? parsed.remainingMs : parsed.durationMs,
      status: parsed.status,
      endAtMs: typeof parsed.endAtMs === 'number' ? parsed.endAtMs : null,
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : null,
      selectedHabitId: typeof parsed.selectedHabitId === 'string' ? parsed.selectedHabitId : '',
      customTaskName: typeof parsed.customTaskName === 'string' ? parsed.customTaskName : '',
    };
  } catch {
    return null;
  }
}

function writePersistedFocusTimer(scope: string, state: PersistedFocusTimerState | null): void {
  try {
    const key = `${FOCUS_TIMER_STORAGE_PREFIX}${scope}`;
    if (!state) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function FocusPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { supabaseConfigured, user } = useAuth();
  const {
    profile,
    habits,
    completions,
    focusSessions,
    companionProgression,
    todayKey,
    toggleHabitCompletion,
    recordFocusSession,
    startPomodoroBreak,
    showToast,
  } = useApp();

  const timerScope = supabaseConfigured && user?.id ? user.id : 'demo-local';
  const initialHabitParam = searchParams.get('habitId') ?? '';
  const initialTitleParam = searchParams.get('title') ?? '';

  const [savedSnapshot] = useState<PersistedFocusTimerState | null>(() =>
    readPersistedFocusTimer(timerScope)
  );

  const [phase, setPhase] = useState<TimerPhase>(() => savedSnapshot?.phase ?? 'focus');
  const [customMinutes, setCustomMinutes] = useState<number>(() => savedSnapshot?.customMinutes ?? 25);
  const [durationMs, setDurationMs] = useState<number>(() => savedSnapshot?.durationMs ?? 25 * 60_000);
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!savedSnapshot) return 25 * 60_000;
    if (savedSnapshot.status === 'running' && savedSnapshot.endAtMs) {
      return Math.max(0, savedSnapshot.endAtMs - Date.now());
    }
    return Math.max(0, savedSnapshot.remainingMs);
  });
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>(() => {
    if (!savedSnapshot) return 'idle';
    if (savedSnapshot.status === 'running' && savedSnapshot.endAtMs) {
      return savedSnapshot.endAtMs > Date.now() ? 'running' : 'running';
    }
    return savedSnapshot.status;
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedHabitId, setSelectedHabitId] = useState<string>(
    () => (savedSnapshot ? savedSnapshot.selectedHabitId : initialHabitParam)
  );
  const [customTaskName, setCustomTaskName] = useState<string>(
    () => (savedSnapshot ? savedSnapshot.customTaskName : initialTitleParam)
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hideDistractions, setHideDistractions] = useState<boolean>(false);

  const endAtRef = useRef<number | null>(
    savedSnapshot?.status === 'running' ? savedSnapshot.endAtMs : null
  );
  const startedAtRef = useRef<string | null>(savedSnapshot?.startedAt ?? null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const todayCompletedCount = useMemo(
    () =>
      focusSessions.filter(
        (s) => s.phase === 'focus' && toDateKey(new Date(s.completedAt)) === todayKey
      ).length,
    [focusSessions, todayKey]
  );

  const selectedHabit = useMemo(
    () => activeHabits.find((h) => h.id === selectedHabitId) ?? null,
    [activeHabits, selectedHabitId]
  );

  const activeTaskLabel =
    selectedHabit?.title ?? (customTaskName.trim() || 'Quiet Study Session');

  const isSelectedHabitDone = useMemo(
    () =>
      selectedHabit
        ? completions.some((c) => c.habitId === selectedHabit.id && c.date === todayKey)
        : false,
    [selectedHabit, completions, todayKey]
  );

  const finishSession = useCallback(
    (logToHistory = true) => {
      endAtRef.current = null;
      writePersistedFocusTimer(timerScope, null);
      setRemainingMs(0);
      setStatus('completed');

      if (logToHistory) {
        const mins = Math.max(1, Math.round(durationMs / 60_000));
        void recordFocusSession({
          habitId: selectedHabitId || undefined,
          phase,
          durationMinutes: mins,
          startedAt: startedAtRef.current ?? new Date(Date.now() - durationMs).toISOString(),
          completedAt: new Date().toISOString(),
        });

        if (soundEnabled) {
          const sound =
            profile.notifications.sound === 'silent' ? 'chime' : profile.notifications.sound;
          playAlarmSound(sound);
        }
        showBrowserNotification(
          `${profile.companionName} · ${PHASE_LABELS[phase]} complete`,
          phase === 'focus'
            ? 'Steady focus complete! Step into Break Room for a gentle reset.'
            : 'Break complete. Ready whenever you want to focus.'
        );
      }

      startedAtRef.current = null;
    },
    [
      timerScope,
      phase,
      durationMs,
      selectedHabitId,
      recordFocusSession,
      soundEnabled,
      profile.notifications.sound,
      profile.companionName,
    ]
  );

  useEffect(() => {
    if (status === 'running' || status === 'paused') {
      writePersistedFocusTimer(timerScope, {
        phase,
        customMinutes,
        durationMs,
        remainingMs,
        status,
        endAtMs: endAtRef.current,
        startedAt: startedAtRef.current,
        selectedHabitId,
        customTaskName,
      });
    } else {
      writePersistedFocusTimer(timerScope, null);
    }
  }, [
    timerScope,
    phase,
    customMinutes,
    durationMs,
    remainingMs,
    status,
    selectedHabitId,
    customTaskName,
  ]);

  useEffect(() => {
    if (status !== 'running') return;

    const tick = () => {
      if (endAtRef.current === null) return;
      const left = endAtRef.current - Date.now();
      if (left <= 0) {
        finishSession(true);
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

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const switchPhase = (nextPhase: TimerPhase) => {
    endAtRef.current = null;
    startedAtRef.current = null;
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
    const nextEndAt = Date.now() + baseMs;
    endAtRef.current = nextEndAt;
    writePersistedFocusTimer(timerScope, {
      phase,
      customMinutes,
      durationMs,
      remainingMs: baseMs,
      status: 'running',
      endAtMs: nextEndAt,
      startedAt: startedAtRef.current,
      selectedHabitId,
      customTaskName,
    });
    setRemainingMs(baseMs);
    setStatus('running');
  };

  const handlePause = () => {
    const nextRemaining =
      endAtRef.current !== null ? Math.max(0, endAtRef.current - Date.now()) : remainingMs;
    endAtRef.current = null;
    writePersistedFocusTimer(timerScope, {
      phase,
      customMinutes,
      durationMs,
      remainingMs: nextRemaining,
      status: 'paused',
      endAtMs: null,
      startedAt: startedAtRef.current,
      selectedHabitId,
      customTaskName,
    });
    setRemainingMs(nextRemaining);
    setStatus('paused');
  };

  const handleEndOrReset = () => {
    endAtRef.current = null;
    startedAtRef.current = null;
    writePersistedFocusTimer(timerScope, null);
    setRemainingMs(durationMs);
    setStatus('idle');
  };

  const handleEnterBreakRoom = () => {
    const mins =
      phase === 'short-break' || phase === 'long-break'
        ? Math.max(1, Math.ceil(remainingMs / 60_000))
        : 5;
    const breakPhase = phase === 'long-break' ? 'long-break' : 'short-break';
    startPomodoroBreak(mins, breakPhase, selectedHabitId || undefined, activeTaskLabel);
    navigate('/break-room');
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
        description: 'Your browser blocked fullscreen mode here.',
        variant: 'neutral',
      });
    }
  };

  const companionState =
    status === 'completed'
      ? 'celebrating'
      : status === 'running'
        ? phase === 'focus'
          ? 'studying'
          : 'resting'
        : status === 'paused'
          ? 'encouraging'
          : 'idle';

  const progressRatio = durationMs > 0 ? Math.max(0, Math.min(1, 1 - remainingMs / durationMs)) : 0;

  return (
    <div ref={containerRef} className="w-full min-w-0">
      <WallpaperStage
        preferences={profile.wallpaper}
        context="focus"
        className={cn(
          'w-full flex flex-col justify-between px-4 sm:px-8 lg:px-12 py-5 sm:py-7',
          isFullscreen
            ? 'h-dvh'
            : 'min-h-[calc(100dvh-3.5rem)] sm:min-h-[calc(100dvh-4rem)]'
        )}
      >
        {/* Top Utility Bar */}
        <div className="w-full flex items-center justify-between gap-2 text-[#FFF9FC]">
          <span className="rounded-full bg-[#211441]/65 px-3 py-1 text-xs font-semibold text-[#E8D9FF] backdrop-blur-xs border border-[#E8D9FF]/20">
            {todayCompletedCount > 0
              ? `${todayCompletedCount} focus session${todayCompletedCount === 1 ? '' : 's'} today`
              : 'Focus Space'}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHideDistractions((v) => !v)}
              aria-label={hideDistractions ? 'Show options' : 'Hide distractions'}
              className="rounded-full bg-[#211441]/65 p-2 text-[#E8D9FF] hover:bg-[#762BEE] hover:text-[#FFF9FC] backdrop-blur-xs border border-[#E8D9FF]/20 transition-colors cursor-pointer"
            >
              {hideDistractions ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? 'Mute finish chime' : 'Unmute finish chime'}
              className="rounded-full bg-[#211441]/65 p-2 text-[#E8D9FF] hover:bg-[#762BEE] hover:text-[#FFF9FC] backdrop-blur-xs border border-[#E8D9FF]/20 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen focus'}
              className="rounded-full bg-[#211441]/65 p-2 text-[#E8D9FF] hover:bg-[#762BEE] hover:text-[#FFF9FC] backdrop-blur-xs border border-[#E8D9FF]/20 transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Centerpiece: Companion Studying + Timer + Controls */}
        <motion.div
          layout
          transition={{ duration: 0.25 }}
          className="mx-auto w-full max-w-lg flex flex-col items-center text-center space-y-5 py-4"
        >
          {!hideDistractions && (
            <div className="inline-flex rounded-full bg-[#211441]/70 p-1 backdrop-blur-md border border-[#E8D9FF]/20">
              {(['focus', 'short-break', 'long-break'] as TimerPhase[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => switchPhase(p)}
                  className={cn(
                    'rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                    phase === p
                      ? 'bg-[#762BEE] text-[#FFF9FC]'
                      : 'text-[#E8D9FF]/80 hover:text-[#FFF9FC]'
                  )}
                >
                  {PHASE_LABELS[p]}
                </button>
              ))}
            </div>
          )}

          {profile.companion.visible && (
            <AnimeCompanion
              state={companionState}
              name={profile.companionName}
              outfitId={companionProgression.currentOutfitId}
              animationsEnabled={profile.animationsEnabled}
              size="lg"
            />
          )}

          <div className="space-y-1.5 w-full">
            <p className="font-editorial text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums text-[#FFF9FC] drop-shadow-[0_6px_18px_rgba(22,13,48,0.55)]">
              {formatClock(remainingMs)}
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-[#FFF9FC] truncate px-2">
              {activeTaskLabel}
            </h1>
            <p className="text-xs font-medium text-[#E8D9FF]/85">
              {status === 'running'
                ? 'Distractions paused · +20 XP on focus completion'
                : status === 'completed'
                  ? 'Session complete!'
                  : status === 'paused'
                    ? 'Paused — resume when ready'
                    : `${PHASE_LABELS[phase]} · ${Math.round(durationMs / 60_000)} min`}
            </p>

            <div className="mx-auto mt-2 h-1.5 w-48 rounded-full bg-[#FFF9FC]/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF686B] transition-all duration-300"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col items-center gap-2.5 w-full max-w-[280px]">
            {status === 'running' ? (
              <button
                type="button"
                onClick={handlePause}
                className="w-full h-12 rounded-full bg-[#FF686B] text-[#FFF9FC] font-bold text-base shadow-[0_10px_28px_-6px_rgba(255,104,107,0.65)] hover:bg-[#F25357] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Pause className="h-4.5 w-4.5 fill-current" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartOrResume}
                className="w-full h-12 rounded-full bg-[#FF686B] text-[#FFF9FC] font-bold text-base shadow-[0_10px_28px_-6px_rgba(255,104,107,0.65)] hover:bg-[#F25357] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="h-4.5 w-4.5 fill-current" />
                <span>{status === 'paused' ? 'Resume' : 'Start Focus'}</span>
              </button>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleEndOrReset}
                className="rounded-full border border-[#E8D9FF]/35 bg-[#211441]/55 px-4 py-1.5 text-xs font-semibold text-[#FFF9FC] hover:bg-[#211441]/80 backdrop-blur-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>End</span>
              </button>

              {(phase !== 'focus' || status === 'completed') && (
                <button
                  type="button"
                  onClick={handleEnterBreakRoom}
                  className="rounded-full bg-[#762BEE] px-4 py-1.5 text-xs font-semibold text-[#FFF9FC] hover:bg-[#6220CB] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Coffee className="h-3.5 w-3.5" />
                  <span>Break Room</span>
                </button>
              )}

              {selectedHabit && status === 'completed' && !isSelectedHabitDone && (
                <button
                  type="button"
                  onClick={() => toggleHabitCompletion(selectedHabit.id, todayKey)}
                  className="rounded-full bg-[#762BEE] px-4 py-1.5 text-xs font-semibold text-[#FFF9FC] hover:bg-[#6220CB] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="h-3 w-3" />
                  <span>Check off habit</span>
                </button>
              )}
            </div>
          </div>

          {!hideDistractions && (
            <div className="w-full rounded-2xl bg-[#211441]/65 border border-[#E8D9FF]/20 backdrop-blur-md p-3.5 space-y-3 text-left text-[#FFF9FC]">
              {phase === 'focus' && status === 'idle' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E8D9FF]">Duration</span>
                  <div className="flex items-center gap-1.5">
                    {[15, 25, 45, 60].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => applyCustomMinutes(m)}
                        className={cn(
                          'rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                          customMinutes === m
                            ? 'bg-[#762BEE] text-[#FFF9FC]'
                            : 'bg-[#FFF9FC]/10 text-[#E8D9FF] hover:bg-[#FFF9FC]/20'
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={customMinutes}
                      onChange={(e) => applyCustomMinutes(Number(e.target.value))}
                      aria-label="Custom minutes"
                      className="w-14 rounded-full bg-[#FFF9FC]/12 border border-[#E8D9FF]/25 px-2 py-1 text-center text-xs font-semibold text-[#FFF9FC] tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeHabits.length > 0 && (
                  <select
                    value={selectedHabitId}
                    onChange={(e) => {
                      setSelectedHabitId(e.target.value);
                      if (e.target.value) setCustomTaskName('');
                    }}
                    aria-label="Focus on scheduled habit"
                    className="w-full rounded-xl bg-[#160D30]/75 border border-[#E8D9FF]/25 px-3 py-2 text-xs text-[#FFF9FC]"
                  >
                    <option value="">Custom focus task</option>
                    {activeHabits.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title}
                      </option>
                    ))}
                  </select>
                )}

                {!selectedHabitId && (
                  <input
                    type="text"
                    value={customTaskName}
                    onChange={(e) => setCustomTaskName(e.target.value)}
                    placeholder="What are you focusing on?"
                    aria-label="Custom focus task name"
                    className={cn(
                      'w-full rounded-xl bg-[#160D30]/75 border border-[#E8D9FF]/25 px-3 py-2 text-xs text-[#FFF9FC] placeholder:text-[#E8D9FF]/55',
                      activeHabits.length === 0 && 'sm:col-span-2'
                    )}
                  />
                )}
              </div>
            </div>
          )}
        </motion.div>

        <div className="mx-auto w-full max-w-md pt-2">
          <CompactMusicPlayer variant="overlay" />
        </div>
      </WallpaperStage>
    </div>
  );
}
