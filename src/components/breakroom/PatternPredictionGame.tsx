import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { BreakGameDifficulty } from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';

interface PatternPredictionGameProps {
  difficulty: BreakGameDifficulty;
  paused: boolean;
  onExit: () => void;
  onComplete: (score: number, durationSec: number) => void;
}

interface PatternQuestion {
  sequence: string[];
  answer: string;
  choices: string[];
  ruleHint: string;
}

function generateQuestion(difficulty: BreakGameDifficulty): PatternQuestion {
  const mode = Math.floor(Math.random() * 3);

  if (mode === 0) {
    // Arithmetic / increasing gap sequence
    const start = Math.floor(Math.random() * 6) + 2;
    const step = difficulty === 'hard' ? Math.floor(Math.random() * 4) + 3 : Math.floor(Math.random() * 3) + 2;
    const growth = difficulty === 'easy' ? 0 : Math.floor(Math.random() * 2) + 1;

    const seq: number[] = [start];
    for (let i = 1; i < 5; i += 1) {
      seq.push(seq[i - 1]! + step + (i - 1) * growth);
    }
    const ans = seq[4]!;
    const choices = Array.from(
      new Set([ans, ans + 2, ans - 2, ans + step + 1])
    )
      .slice(0, 4)
      .sort(() => Math.random() - 0.5)
      .map(String);

    return {
      sequence: [...seq.slice(0, 4).map(String), '?'],
      answer: String(ans),
      choices: choices.includes(String(ans)) ? choices : [...choices.slice(0, 3), String(ans)],
      ruleHint: growth === 0 ? 'Constant step pattern' : 'Steadily increasing step',
    };
  }

  if (mode === 1) {
    // Geometric / doubling cadence
    const start = Math.floor(Math.random() * 3) + 2;
    const mult = difficulty === 'hard' ? 3 : 2;
    const seq = [start, start * mult, start * mult ** 2, start * mult ** 3];
    const ans = start * mult ** 4;
    const rawChoices = [ans, ans - mult, ans + mult * 2, Math.max(4, Math.floor(ans / 2))];
    return {
      sequence: [...seq.map(String), '?'],
      answer: String(ans),
      choices: Array.from(new Set(rawChoices))
        .sort(() => Math.random() - 0.5)
        .map(String),
      ruleHint: `Multiply by ${mult}`,
    };
  }

  // Alternating geometric token pattern
  const motifs = ['▲', '●', '◆', '★'];
  const offset = Math.floor(Math.random() * 4);
  const seq = [0, 1, 2, 3].map((i) => motifs[(i + offset) % 4]!);
  const ans = motifs[(4 + offset) % 4]!;
  return {
    sequence: [...seq, '?'],
    answer: ans,
    choices: [...motifs].sort(() => Math.random() - 0.5),
    ruleHint: 'Cyclic symbol rotation',
  };
}

export function PatternPredictionGame({
  difficulty,
  paused,
  onExit,
  onComplete,
}: PatternPredictionGameProps) {
  const totalRounds = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;

  const [roundIdx, setRoundIdx] = useState(0);
  const [question, setQuestion] = useState<PatternQuestion>(() =>
    generateQuestion(difficulty)
  );
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetGame = useCallback(() => {
    setRoundIdx(0);
    setQuestion(generateQuestion(difficulty));
    setScore(0);
    setCorrectCount(0);
    setElapsedSec(0);
    setFinished(false);
  }, [difficulty]);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  useEffect(() => {
    if (paused || finished) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, finished]);

  const handleSelect = (choice: string) => {
    if (paused || finished) return;
    const isRight = choice === question.answer;
    const nextScore = isRight ? score + 30 : Math.max(0, score);
    const nextCorrect = isRight ? correctCount + 1 : correctCount;

    setScore(nextScore);
    setCorrectCount(nextCorrect);

    if (roundIdx + 1 >= totalRounds) {
      setFinished(true);
      onComplete(nextScore, elapsedSec);
    } else {
      setRoundIdx((r) => r + 1);
      setQuestion(generateQuestion(difficulty));
    }
  };

  return (
    <div className="space-y-5 max-w-md mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
        <span>Predict the next step in the sequence.</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            Round {Math.min(roundIdx + 1, totalRounds)}/{totalRounds}
          </span>
          <span>Score: {score}</span>
          <span>{elapsedSec}s</span>
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--bg-subtle)]/70 border border-[var(--border-warm)] py-7 px-4 flex flex-wrap items-center justify-center gap-2.5">
        {question.sequence.map((token, idx) => (
          <span
            key={idx}
            className={cn(
              'flex h-12 min-w-[48px] px-3 items-center justify-center rounded-2xl font-editorial text-lg font-extrabold tabular-nums',
              token === '?'
                ? 'bg-[#762BEE] text-[#FFF9FC] shadow-sm'
                : 'bg-[var(--bg-card)] text-[var(--text-strong)] border border-[var(--border-warm)]'
            )}
          >
            {token}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {question.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            disabled={paused || finished}
            onClick={() => handleSelect(choice)}
            className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] py-3.5 font-editorial text-lg font-bold text-[var(--text-strong)] hover:border-[#762BEE] active:scale-95 transition-all cursor-pointer"
          >
            {choice}
          </button>
        ))}
      </div>

      {finished && (
        <div className="rounded-2xl bg-[var(--violet-soft)] p-3.5 text-center text-sm font-bold text-[var(--text-strong)]">
          Accuracy: {correctCount}/{totalRounds} · Final score: {score} ({elapsedSec}s)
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
