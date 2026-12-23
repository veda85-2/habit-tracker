import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Coffee,
  Gamepad2,
  Grid2x2,
  HelpCircle,
  Palette,
  Play,
  Plus,
  Shapes,
  Sparkles,
  Trophy,
  Wind,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MemoryMatchGame } from '../components/breakroom/MemoryMatchGame';
import { NumberHuntGame } from '../components/breakroom/NumberHuntGame';
import { PatternPredictionGame } from '../components/breakroom/PatternPredictionGame';
import { StroopChallengeGame } from '../components/breakroom/StroopChallengeGame';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { CompactMusicPlayer } from '../components/music/CompactMusicPlayer';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { WallpaperStage } from '../components/wallpaper/WallpaperStage';
import { useApp } from '../contexts/AppContext';
import {
  BREAK_ROOM_CURIOSITIES,
  buildCompanionDialogue,
} from '../services/companionDialogue';
import { playAlarmSound } from '../services/soundService';
import type { BreakGameDifficulty, BreakGameId } from '../types';
import { cn } from '../utils/cn';

const GAME_CARDS: {
  id: BreakGameId;
  title: string;
  subtitle: string;
  icon: typeof Brain;
  tint: string;
}[] = [
  {
    id: 'memory',
    title: 'Memory Matching',
    subtitle: 'Flip illustrated study pairs quickly.',
    icon: Grid2x2,
    tint: 'bg-[var(--violet-soft)] text-[#762BEE]',
  },
  {
    id: 'stroop',
    title: 'Colour-Word Sprint',
    subtitle: 'Tap the ink hue, ignore the printed word.',
    icon: Palette,
    tint: 'bg-[var(--coral-soft)] text-[#D93D43]',
  },
  {
    id: 'sequence',
    title: 'Number Hunt',
    subtitle: 'Tap ascending numbers rapidly across the grid.',
    icon: Gamepad2,
    tint: 'bg-[var(--indigo-soft)] text-[var(--indigo-deep)]',
  },
  {
    id: 'pattern',
    title: 'Pattern Prediction',
    subtitle: 'Spot the missing cadence step cleanly.',
    icon: Shapes,
    tint: 'bg-[var(--violet-soft)] text-[#762BEE]',
  },
];

function formatBreakClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BreakRoomPage() {
  const navigate = useNavigate();
  const {
    profile,
    companionProgression,
    gameScores,
    activeBreak,
    extendPomodoroBreak,
    clearPomodoroBreak,
    recordBreakGameScore,
  } = useApp();

  const [selectedMode, setSelectedMode] = useState<'hub' | BreakGameId | 'calm'>('hub');
  const [difficulty, setDifficulty] = useState<BreakGameDifficulty>('medium');
  const [curiosityIdx, setCuriosityIdx] = useState(0);
  const [revealAnswer, setRevealAnswer] = useState(false);

  const [breakRemainingMs, setBreakRemainingMs] = useState<number>(() =>
    activeBreak?.active ? Math.max(0, activeBreak.endAtMs - Date.now()) : 0
  );
  const [breakEndedModal, setBreakEndedModal] = useState(false);

  useEffect(() => {
    if (!activeBreak?.active) {
      setBreakRemainingMs(0);
      setBreakEndedModal(false);
      return;
    }

    const tick = () => {
      const left = activeBreak.endAtMs - Date.now();
      if (left <= 0) {
        setBreakRemainingMs(0);
        if (!breakEndedModal) {
          setBreakEndedModal(true);
          if (profile.notifications.sound !== 'silent') {
            playAlarmSound(profile.notifications.sound);
          }
        }
      } else {
        setBreakRemainingMs(left);
        setBreakEndedModal(false);
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [activeBreak, breakEndedModal, profile.notifications.sound]);

  const handleScoreRecorded = useCallback(
    (gameId: BreakGameId) => (score: number, durationSec: number) => {
      void recordBreakGameScore({
        gameId,
        difficulty,
        score,
        durationSec,
        playedAt: new Date().toISOString(),
      });
    },
    [difficulty, recordBreakGameScore]
  );

  const highScoreByGame = useMemo(() => {
    const map: Partial<Record<BreakGameId, number>> = {};
    for (const s of gameScores) {
      if (map[s.gameId] === undefined || s.score > map[s.gameId]!) {
        map[s.gameId] = s.score;
      }
    }
    return map;
  }, [gameScores]);

  const currentCuriosity =
    BREAK_ROOM_CURIOSITIES[curiosityIdx % BREAK_ROOM_CURIOSITIES.length]!;

  const companionLine = useMemo(
    () =>
      buildCompanionDialogue({
        preferredName: profile.preferredName,
        companionName: profile.companionName,
        personality: profile.companion.personality ?? 'adaptive',
        frequency: profile.companion.interactionFrequency ?? 'balanced',
        hour: new Date().getHours(),
        breakMinutesRemaining:
          breakRemainingMs > 0 ? Math.ceil(breakRemainingMs / 60_000) : undefined,
      }),
    [
      profile.preferredName,
      profile.companionName,
      profile.companion.personality,
      profile.companion.interactionFrequency,
      breakRemainingMs,
    ]
  );

  const returnToFocusHref = activeBreak?.taskTitle
    ? `/focus?${activeBreak.habitId ? `habitId=${encodeURIComponent(activeBreak.habitId)}&` : ''}title=${encodeURIComponent(activeBreak.taskTitle)}`
    : '/focus';

  return (
    <div className="space-y-6 min-w-0">
      {/* Immersive Break Lounge Header */}
      <WallpaperStage
        preferences={profile.wallpaper}
        context="home"
        className="rounded-3xl shadow-[var(--shadow-editorial)] p-5 sm:p-7"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-[#FFF9FC]">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#211441]/75 px-3 py-1 text-xs font-bold text-[#E8D9FF]">
                <Coffee className="h-3.5 w-3.5 text-[#FF686B]" />
                <span>Break Room</span>
              </span>

              {activeBreak?.active && !breakEndedModal && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF686B] px-3 py-1 text-xs font-bold tabular-nums text-[#FFF9FC]">
                  Pomodoro break · {formatBreakClock(breakRemainingMs)}
                </span>
              )}
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#FFF9FC]">
              Rest your eyes &amp; reset gently
            </h1>
            <p className="text-xs sm:text-sm text-[#E8D9FF]/95">{companionLine}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant={selectedMode === 'calm' ? 'coral' : 'secondary'}
                size="sm"
                onClick={() => setSelectedMode('calm')}
                leftIcon={<Wind className="h-3.5 w-3.5" />}
              >
                Calm break (no game)
              </Button>
              {activeBreak?.active && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    clearPomodoroBreak();
                    navigate(returnToFocusHref);
                  }}
                  leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
                >
                  Back to Focus
                </Button>
              )}
            </div>
          </div>

          {profile.companion.visible && (
            <AnimeCompanion
              state={selectedMode === 'calm' ? 'listening' : 'waving'}
              name={profile.companionName}
              outfitId={companionProgression.currentOutfitId}
              animationsEnabled={profile.animationsEnabled}
              size="lg"
            />
          )}
        </div>
      </WallpaperStage>

      {/* Active Mini-Game Stage OR Calm Break OR Hub */}
      {selectedMode === 'calm' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card padding="lg" className="lg:col-span-7 flex flex-col items-center text-center space-y-5">
            <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
              Quiet Breathing Pause
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md">
              Inhale slowly as the violet halo expands, then exhale smoothly. Zero scorekeeping.
            </p>
            <div className="relative flex h-44 w-44 items-center justify-center">
              <span
                aria-hidden="true"
                className="wallpaper-anim absolute inset-0 rounded-full bg-[#762BEE]/20 animate-ping"
                style={{ animationDuration: '6s' }}
              />
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#762BEE] to-[#FF686B] text-[#FFF9FC] font-bold text-sm shadow-lg">
                Breathe
              </div>
            </div>
            <CompactMusicPlayer className="w-full max-w-md" />
            <Button variant="ghost" size="sm" onClick={() => setSelectedMode('hub')}>
              Back to Break Room
            </Button>
          </Card>

          <Card padding="md" className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2 text-[#762BEE] font-bold text-sm">
              <HelpCircle className="h-4 w-4" />
              <span>Companion Riddles &amp; Notes</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-strong)] font-medium">
              {currentCuriosity.prompt}
            </p>
            {currentCuriosity.answer && (
              <div>
                {revealAnswer ? (
                  <p className="rounded-xl bg-[var(--violet-soft)] px-3 py-2 text-xs font-bold text-[#762BEE]">
                    Answer: {currentCuriosity.answer}
                  </p>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRevealAnswer(true)}
                  >
                    Reveal answer
                  </Button>
                )}
              </div>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCuriosityIdx((i) => i + 1);
                setRevealAnswer(false);
              }}
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            >
              Next curiosity
            </Button>
          </Card>
        </div>
      ) : selectedMode !== 'hub' ? (
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-4">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
                {GAME_CARDS.find((g) => g.id === selectedMode)?.title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Paused automatically whenever a synced Pomodoro break ends.
              </p>
            </div>

            <div className="inline-flex rounded-full bg-[var(--bg-subtle)] p-1">
              {(['easy', 'medium', 'hard'] as BreakGameDifficulty[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold capitalize cursor-pointer',
                    difficulty === lvl
                      ? 'bg-[#762BEE] text-[#FFF9FC]'
                      : 'text-[var(--text-secondary)]'
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {selectedMode === 'memory' && (
            <MemoryMatchGame
              difficulty={difficulty}
              paused={breakEndedModal}
              onExit={() => setSelectedMode('hub')}
              onComplete={handleScoreRecorded('memory')}
            />
          )}
          {selectedMode === 'stroop' && (
            <StroopChallengeGame
              difficulty={difficulty}
              paused={breakEndedModal}
              onExit={() => setSelectedMode('hub')}
              onComplete={handleScoreRecorded('stroop')}
            />
          )}
          {selectedMode === 'sequence' && (
            <NumberHuntGame
              difficulty={difficulty}
              paused={breakEndedModal}
              onExit={() => setSelectedMode('hub')}
              onComplete={handleScoreRecorded('sequence')}
            />
          )}
          {selectedMode === 'pattern' && (
            <PatternPredictionGame
              difficulty={difficulty}
              paused={breakEndedModal}
              onExit={() => setSelectedMode('hub')}
              onComplete={handleScoreRecorded('pattern')}
            />
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 4 Mini Games */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {GAME_CARDS.map((game) => {
              const Icon = game.icon;
              const best = highScoreByGame[game.id];
              return (
                <div
                  key={game.id}
                  className="bloom-surface rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-2xl',
                          game.tint
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      {best !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-strong)]">
                          <Trophy className="h-3 w-3 text-[#FF686B]" />
                          Best {best}
                        </span>
                      )}
                    </div>
                    <h2 className="font-editorial text-lg font-bold text-[var(--text-strong)]">
                      {game.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">{game.subtitle}</p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setSelectedMode(game.id)}
                    className="w-full"
                  >
                    Play round
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Right Side: Lighthearted Riddles & Facts + Compact Music */}
          <aside className="lg:col-span-4 space-y-4">
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#762BEE]">
                  {currentCuriosity.kind === 'riddle'
                    ? 'Quick Riddle'
                    : currentCuriosity.kind === 'fact'
                      ? 'Study Science Fact'
                      : `${profile.companionName}'s Note`}
                </span>
                <Sparkles className="h-4 w-4 text-[#FF686B]" />
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-strong)]">
                {currentCuriosity.prompt}
              </p>
              {currentCuriosity.answer && (
                <div>
                  {revealAnswer ? (
                    <p className="rounded-xl bg-[var(--violet-soft)] px-3 py-2 text-xs font-bold text-[#762BEE]">
                      {currentCuriosity.answer}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRevealAnswer(true)}
                      className="text-xs font-bold text-[#762BEE] underline cursor-pointer"
                    >
                      Peek answer
                    </button>
                  )}
                </div>
              )}
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  setCuriosityIdx((i) => i + 1);
                  setRevealAnswer(false);
                }}
              >
                Next note
              </Button>
            </Card>

            <CompactMusicPlayer />
          </aside>
        </div>
      )}

      {/* Break Timer Ended Modal — Auto-pauses active game cleanly */}
      {breakEndedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="break-end-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#160D30]/70 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#762BEE]/30 bg-[var(--bg-card)] p-6 text-center space-y-4 shadow-[var(--shadow-editorial)]">
            <div className="flex justify-center">
              <AnimeCompanion
                state="pointing-watch"
                name={profile.companionName}
                outfitId={companionProgression.currentOutfitId}
                animationsEnabled={profile.animationsEnabled}
                size="md"
              />
            </div>

            <div className="space-y-1">
              <span className="rounded-full bg-[var(--coral-soft)] px-3 py-1 text-xs font-bold text-[var(--coral-deep)]">
                Break paused cleanly
              </span>
              <h2
                id="break-end-title"
                className="font-editorial text-2xl font-extrabold text-[var(--text-strong)]"
              >
                Ready to jump back in, {profile.preferredName}?
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Your Pomodoro break wrapped up smoothly. Return to Focus or add 5 quiet minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <Button
                variant="coral"
                onClick={() => {
                  clearPomodoroBreak();
                  setBreakEndedModal(false);
                  navigate(returnToFocusHref);
                }}
                leftIcon={<Play className="h-4 w-4 fill-current" />}
              >
                Return to Focus
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  extendPomodoroBreak(5);
                  setBreakEndedModal(false);
                }}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Extend +5m
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
