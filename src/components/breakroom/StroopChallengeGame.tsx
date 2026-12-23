import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { BreakGameDifficulty } from '../../types';
import { Button } from '../ui/Button';

interface StroopChallengeGameProps {
  difficulty: BreakGameDifficulty;
  paused: boolean;
  onExit: () => void;
  onComplete: (score: number, durationSec: number) => void;
}

const COLOR_OPTIONS = [
  { id: 'violet', label: 'VIOLET', hex: '#762BEE' },
  { id: 'coral', label: 'CORAL', hex: '#FF686B' },
  { id: 'sky', label: 'INDIGO', hex: '#3B5BFF' },
  { id: 'amber', label: 'AMBER', hex: '#F59E0B' },
];

function generateRound() {
  const wordItem = COLOR_OPTIONS[Math.floor(Math.random() * COLOR_OPTIONS.length)]!;
  let inkItem = COLOR_OPTIONS[Math.floor(Math.random() * COLOR_OPTIONS.length)]!;
  if (COLOR_OPTIONS.length > 1 && Math.random() > 0.22) {
    while (inkItem.id === wordItem.id) {
      inkItem = COLOR_OPTIONS[Math.floor(Math.random() * COLOR_OPTIONS.length)]!;
    }
  }
  return { wordLabel: wordItem.label, inkId: inkItem.id, inkHex: inkItem.hex };
}

export function StroopChallengeGame({
  difficulty,
  paused,
  onExit,
  onComplete,
}: StroopChallengeGameProps) {
  const totalSeconds = difficulty === 'easy' ? 40 : difficulty === 'medium' ? 30 : 22;

  const [round, setRound] = useState(generateRound);
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetGame = useCallback(() => {
    setRound(generateRound());
    setTimeLeft(totalSeconds);
    setScore(0);
    setStreak(0);
    setFinished(false);
  }, [totalSeconds]);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  useEffect(() => {
    if (paused || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          onComplete(score, totalSeconds);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, finished, score, totalSeconds, onComplete]);

  const handleAnswer = (chosenId: string) => {
    if (paused || finished) return;
    if (chosenId === round.inkId) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((s) => s + 15 + Math.min(15, nextStreak * 2));
    } else {
      setStreak(0);
      setScore((s) => Math.max(0, s - 5));
    }
    setRound(generateRound());
  };

  return (
    <div className="space-y-5 max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
        <span>Tap the INK color, ignoring the word spelled out.</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>Score: {score}</span>
          <span className="text-[#FF686B] font-bold">{timeLeft}s</span>
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--bg-subtle)]/75 py-10 px-6 text-center space-y-2 border border-[var(--border-warm)]">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
          Identify the ink color
        </p>
        <p
          style={{ color: round.inkHex }}
          className="font-editorial text-4xl sm:text-5xl font-extrabold tracking-wide select-none"
        >
          {round.wordLabel}
        </p>
        {streak >= 2 && (
          <p className="text-xs font-bold text-[#762BEE]">{streak}x focus streak</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {COLOR_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={paused || finished}
            onClick={() => handleAnswer(opt.id)}
            className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] py-3.5 text-sm font-bold text-[var(--text-strong)] hover:border-[#762BEE] active:scale-95 transition-all cursor-pointer"
          >
            <span
              style={{ backgroundColor: opt.hex }}
              className="h-4 w-4 rounded-full shrink-0"
            />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      {finished && (
        <div className="rounded-2xl bg-[var(--violet-soft)] p-4 text-center text-sm font-bold text-[var(--text-strong)]">
          Time up! Final score: {score}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={resetGame}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
        >
          Restart
        </Button>
        <Button variant="ghost" size="sm" onClick={onExit}>
          Exit game
        </Button>
      </div>
    </div>
  );
}
