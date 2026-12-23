import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, BookHeart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { JournalEntry, MoodType } from '../../types';
import { Button } from '../ui/Button';

interface QuickReflectionCardProps {
  dateKey: string;
  existingEntry?: JournalEntry;
  onSaveReflection: (reflection: string, mood: MoodType) => void;
}

export function QuickReflectionCard({
  dateKey,
  existingEntry,
  onSaveReflection,
}: QuickReflectionCardProps) {
  const [text, setText] = useState(existingEntry?.reflection ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setText(existingEntry?.reflection ?? '');
    setSavedNotice(false);
  }, [dateKey, existingEntry?.reflection]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSaveReflection(text, existingEntry?.mood ?? 'Peaceful');
    setSavedNotice(true);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookHeart className="h-4 w-4 text-[var(--rose-deep)]" />
          <h3 className="font-editorial text-base font-semibold text-[var(--text-strong)]">
            Daily reflection
          </h3>
        </div>
        <Link
          to="/journal"
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sage-deep)] hover:underline underline-offset-2"
        >
          <span>Full journal</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (savedNotice) setSavedNotice(false);
        }}
        placeholder="What felt grounding today? Capture a quick thought..."
        aria-label="Daily reflection note"
        rows={3}
        className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-strong)] placeholder:text-[var(--text-muted)] resize-none"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="font-[family-name:var(--font-hand)] text-base text-[var(--text-muted)]">
          {savedNotice ? 'Saved to your journal' : 'Synced with Journal'}
        </span>
        <Button type="submit" size="sm" variant="secondary" disabled={!text.trim()}>
          Save note
        </Button>
      </div>
    </form>
  );
}
