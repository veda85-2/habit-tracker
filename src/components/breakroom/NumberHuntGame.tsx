import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { BreakGameDifficulty } from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';

interface NumberHuntGameProps {
  difficulty: BreakGameDifficulty;
  paused: boolean;
  onExit: () => void;
  onComplete: (score: number, durationSec: number) => void;
}

function createShuffledGrid(maxNum: number): number[] {
  const arr = Array.from({ length: maxNum }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function NumberHuntGame({
  difficulty,
  paused,
  onExit,
  onComplete,
}: NumberHuntGameProps) {
  const maxNum = difficulty === 'easy' ? 9 : difficulty === 'medium' ? 16 : 25;

  const [grid, setGrid] = useState<number[]>(() => createShuffledGrid(maxNum));
  const [nextExpected, setNextExpected] = useState(1);
  const [mistakes, setMistakes] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetGame = useCallback(() => {
    setGrid(createShuffledGrid(maxNum));
    setNextExpected(1);
    setMistakes(0);
    setElapsedSec(0);
    setFinished(false);
  }, [maxNum]);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  useEffect(() => {
    if (paused || finished) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, finished]);

  const handleTap = (num: number) => {
    if (paused || finished) return;
    if (num === nextExpected) {
      if (num === maxNum) {
        setFinished(true);
        const finalScore = Math.max(50, maxNum * 18 - elapsedSec * 3 - mistakes * 10);
        onComplete(finalScore, elapsedSec);
      } else {
        setNextExpected(num + 1);
      }
    } else if (num > nextExpected) {
      setMistakes((m) => m + 1);
    }
  };

  const finalScore = Math.max(50, maxNum * 18 - elapsedSec * 3 - mistakes * 10);

  return (
    <div className="space-y-4 max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
        <span>
          Tap ascending numbers starting from <strong className="text-[#762BEE]">1</strong>.
        </span>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="rounded-full bg-[#762BEE] px-2.5 py-0.5 text-[#FFF9FC]">
            Find: {finished ? 'Done' : nextExpected}
          </span>
          <span>{elapsedSec}s</span>
        </div>
      </div>

      <div
        className={cn(
          'grid gap-2',
          difficulty === 'easy'
            ? 'grid-cols-3'
            : difficulty === 'medium'
              ? 'grid-cols-4'
              : 'grid-cols-5'
        )}
      >
        {grid.map((num) => {
          const cleared = num < nextExpected || (finished && num <= maxNum);
          return (
            <button
              key={num}
              type="button"
              disabled={paused || cleared}
              onClick={() => handleTap(num)}
              className={cn(
                'aspect-square min-h-[48px] rounded-2xl border font-editorial text-base sm:text-lg font-extrabold tabular-nums transition-all cursor-pointer select-none',
                cleared
                  ? 'border-[#762BEE]/25 bg-[var(--violet-soft)]/55 text-[#762BEE]/45 scale-95'
                  : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-strong)] hover:border-[#762BEE] active:scale-95'
              )}
            >
              {num}
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="rounded-2xl bg-[var(--violet-soft)] p-3.5 text-center text-sm font-bold text-[var(--text-strong)]">
          Sequence cleared in {elapsedSec}s · Mistakes: {mistakes} · Score: {finalScore}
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
