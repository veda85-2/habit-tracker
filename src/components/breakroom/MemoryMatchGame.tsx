import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Coffee,
  Compass,
  Headphones,
  Moon,
  Music,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import type { BreakGameDifficulty } from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';

interface MemoryMatchGameProps {
  difficulty: BreakGameDifficulty;
  paused: boolean;
  onExit: () => void;
  onComplete: (score: number, durationSec: number) => void;
}

const CARD_SYMBOLS = [
  { id: 'star', label: 'Star Clip', Icon: Star, color: '#FF8A3D' },
  { id: 'tea', label: 'Study Tea', Icon: Coffee, color: '#FF686B' },
  { id: 'book', label: 'Notebook', Icon: BookOpen, color: '#762BEE' },
  { id: 'audio', label: 'Headphones', Icon: Headphones, color: '#9D7CFF' },
  { id: 'moon', label: 'Crescent', Icon: Moon, color: '#5B1BC4' },
  { id: 'spark', label: 'Blossom Spark', Icon: Sparkles, color: '#FF686B' },
  { id: 'music', label: 'Lo-Fi Note', Icon: Music, color: '#762BEE' },
  { id: 'compass', label: 'Horizon', Icon: Compass, color: '#4B3294' },
];

interface CardNode {
  uid: string;
  symbolId: string;
  matched: boolean;
}

function buildDeck(difficulty: BreakGameDifficulty): CardNode[] {
  const pairCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const chosen = CARD_SYMBOLS.slice(0, pairCount);
  const doubled = [...chosen, ...chosen].map((s, idx) => ({
    uid: `${s.id}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    symbolId: s.id,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j]!, doubled[i]!];
  }
  return doubled;
}

export function MemoryMatchGame({
  difficulty,
  paused,
  onExit,
  onComplete,
}: MemoryMatchGameProps) {
  const [cards, setCards] = useState<CardNode[]>(() => buildDeck(difficulty));
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetGame = useCallback(() => {
    setCards(buildDeck(difficulty));
    setFlippedIndices([]);
    setMoves(0);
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

  const handleFlip = (index: number) => {
    if (paused || finished) return;
    if (flippedIndices.includes(index) || cards[index]?.matched) return;
    if (flippedIndices.length >= 2) return;

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const [aIdx, bIdx] = nextFlipped as [number, number];
      setMoves((m) => m + 1);
      if (cards[aIdx]!.symbolId === cards[bIdx]!.symbolId) {
        const nextCards = cards.map((c, i) =>
          i === aIdx || i === bIdx ? { ...c, matched: true } : c
        );
        setCards(nextCards);
        setFlippedIndices([]);

        if (nextCards.every((c) => c.matched)) {
          setFinished(true);
          const base = difficulty === 'hard' ? 400 : difficulty === 'medium' ? 280 : 180;
          const score = Math.max(40, base - moves * 6 - elapsedSec * 2);
          onComplete(score, elapsedSec);
        }
      } else {
        window.setTimeout(() => setFlippedIndices([]), 680);
      }
    }
  };

  const finalScore = Math.max(
    40,
    (difficulty === 'hard' ? 400 : difficulty === 'medium' ? 280 : 180) -
      Math.max(0, moves - cards.length / 2) * 8 -
      elapsedSec * 2
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
        <span>Match every illustrated study pair in as few flips as possible.</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span>Moves: {moves}</span>
          <span>Time: {elapsedSec}s</span>
        </div>
      </div>

      <div
        className={cn(
          'grid gap-2.5 sm:gap-3',
          difficulty === 'easy'
            ? 'grid-cols-4 max-w-md mx-auto'
            : difficulty === 'medium'
              ? 'grid-cols-4 max-w-lg mx-auto'
              : 'grid-cols-4 max-w-lg mx-auto'
        )}
      >
        {cards.map((card, idx) => {
          const isRevealed = card.matched || flippedIndices.includes(idx);
          const symbol = CARD_SYMBOLS.find((s) => s.id === card.symbolId) ?? CARD_SYMBOLS[0]!;
          const Icon = symbol.Icon;
          return (
            <button
              key={card.uid}
              type="button"
              disabled={paused || card.matched}
              onClick={() => handleFlip(idx)}
              aria-label={isRevealed ? symbol.label : `Hidden card ${idx + 1}`}
              className={cn(
                'aspect-square min-h-[62px] rounded-2xl border-2 flex items-center justify-center transition-all cursor-pointer select-none',
                card.matched
                  ? 'border-[#762BEE]/40 bg-[var(--violet-soft)]/70 scale-[0.98]'
                  : isRevealed
                    ? 'border-[#762BEE] bg-[var(--bg-card)]'
                    : 'border-[var(--border-warm)] bg-[#211441] hover:border-[#FF686B]'
              )}
            >
              {isRevealed ? (
                <Icon className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: symbol.color }} />
              ) : (
                <Sparkles className="h-5 w-5 text-[#E8D9FF]/45" />
              )}
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="rounded-2xl bg-[var(--violet-soft)] p-4 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--text-strong)]">
            All pairs matched in {moves} moves ({elapsedSec}s) · Score: {finalScore}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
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
