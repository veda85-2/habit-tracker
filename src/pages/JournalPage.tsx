import { useMemo, useState, type FormEvent } from 'react';
import { BookHeart, BookLock, Lock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { MoodSelector } from '../components/dashboard/MoodSelector';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import { filterJournalEntries } from '../services/journalService';
import { isValidSixDigitPin } from '../services/securityService';
import { MOOD_OPTIONS, type JournalEntry, type MoodType } from '../types';
import { cn } from '../utils/cn';
import { formatReadableDate, getTodayKey } from '../utils/date';

export function JournalPage() {
  const {
    journalEntries,
    saveJournalEntry,
    deleteJournalEntry,
    security,
    isJournalUnlocked,
    unlockJournalWithPin,
    lockJournalNow,
  } = useApp();

  const [unlockPin, setUnlockPin] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [date, setDate] = useState<string>(getTodayKey());
  const [mood, setMood] = useState<MoodType>('Peaceful');
  const [reflection, setReflection] = useState('');
  const [gratitudeDraft, setGratitudeDraft] = useState('');
  const [gratitudeList, setGratitudeList] = useState<string[]>([]);
  const [formError, setFormError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodType | 'All'>('All');
  const [deletingEntry, setDeletingEntry] = useState<JournalEntry | null>(null);

  const filteredEntries = useMemo(
    () => filterJournalEntries(journalEntries, searchQuery, moodFilter),
    [journalEntries, searchQuery, moodFilter]
  );

  // Separate Journal Privacy Lock Gate
  if (security.journalPinHash && !isJournalUnlocked) {
    const handleJournalUnlock = async (e: FormEvent) => {
      e.preventDefault();
      if (!isValidSixDigitPin(unlockPin)) {
        setUnlockError('Enter your 6-digit journal PIN.');
        return;
      }
      setUnlocking(true);
      const ok = await unlockJournalWithPin(unlockPin);
      setUnlocking(false);
      if (!ok) {
        setUnlockError('Incorrect journal PIN.');
        setUnlockPin('');
      } else {
        setUnlockError('');
        setUnlockPin('');
      }
    };

    return (
      <div className="mx-auto max-w-sm py-10">
        <Card elevated padding="lg" className="text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--rose-soft)] text-[var(--rose-deep)]">
            <BookLock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-editorial text-2xl font-semibold text-[var(--text-strong)]">
              Private journal
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter your separate 6-digit journal PIN to read or add reflections.
            </p>
          </div>
          <form onSubmit={handleJournalUnlock} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={unlockPin}
              onChange={(e) => {
                setUnlockPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                if (unlockError) setUnlockError('');
              }}
              placeholder="••••••"
              aria-label="6-digit journal PIN"
              autoFocus
              className="w-full rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 px-4 py-3 text-center text-xl tracking-[0.45em] text-[var(--text-strong)] placeholder:tracking-normal"
            />
            {unlockError && <p className="text-xs text-[#9E4F47]">{unlockError}</p>}
            <Button type="submit" variant="primary" className="w-full" loading={unlocking}>
              Unlock journal
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  const resetComposer = () => {
    setEditingEntry(null);
    setDate(getTodayKey());
    setMood('Peaceful');
    setReflection('');
    setGratitudeDraft('');
    setGratitudeList([]);
    setFormError('');
  };

  const loadEntryForEdit = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setDate(entry.date);
    setMood(entry.mood);
    setReflection(entry.reflection);
    setGratitudeList(entry.gratitude);
    setGratitudeDraft('');
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addGratitudeItem = () => {
    const trimmed = gratitudeDraft.trim();
    if (!trimmed) return;
    setGratitudeList((prev) => [...prev, trimmed]);
    setGratitudeDraft('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const pendingGratitude = gratitudeDraft.trim()
      ? [...gratitudeList, gratitudeDraft.trim()]
      : gratitudeList;

    if (!reflection.trim() && pendingGratitude.length === 0) {
      setFormError('Write a reflection or at least one gratitude note before saving.');
      return;
    }

    setFormError('');
    saveJournalEntry(
      {
        date,
        mood,
        reflection,
        gratitude: pendingGratitude,
      },
      editingEntry?.id
    );
    resetComposer();
  };

  const getMoodAccent = (m: MoodType) =>
    MOOD_OPTIONS.find((item) => item.value === m)?.accent ?? 'sage';

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-strong)]">
            Reflection &amp; mood journal
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Track how your days feel, capture gratitude, and revisit earlier pages.
          </p>
        </div>

        {security.journalPinHash && (
          <Button
            variant="secondary"
            size="sm"
            onClick={lockJournalNow}
            leftIcon={<Lock className="h-3.5 w-3.5" />}
          >
            Lock journal
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="md" className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-warm)] pb-3.5">
            <div className="flex items-center gap-2">
              <BookHeart className="h-4.5 w-4.5 text-[var(--rose-deep)]" />
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-strong)]">
                {editingEntry ? 'Edit entry' : 'New journal entry'}
              </h2>
            </div>
            {editingEntry && (
              <button
                type="button"
                onClick={resetComposer}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-strong)] cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="journal-date"
                className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Date
              </label>
              <input
                id="journal-date"
                type="date"
                max={getTodayKey()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3.5 py-2 text-sm text-[var(--text-strong)]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Mood
              </span>
              <MoodSelector selectedMood={mood} onSelect={setMood} />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="journal-reflection"
                className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Daily reflection
              </label>
              <textarea
                id="journal-reflection"
                rows={4}
                value={reflection}
                onChange={(e) => {
                  setReflection(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="How did today move? What gave you energy or calm?"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/35 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-strong)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Gratitude list
              </span>

              {gratitudeList.length > 0 && (
                <ul className="space-y-1.5">
                  {gratitudeList.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--sage-soft)]/50 px-3 py-1.5 text-xs sm:text-sm text-[var(--text-strong)]"
                    >
                      <span className="min-w-0 break-words">{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setGratitudeList((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove gratitude item ${item}`}
                        className="shrink-0 text-[var(--text-muted)] hover:text-[var(--rose-deep)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={gratitudeDraft}
                  onChange={(e) => setGratitudeDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addGratitudeItem();
                    }
                  }}
                  placeholder="Add something you are grateful for..."
                  aria-label="Gratitude note"
                  className="flex-1 min-w-0 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-strong)]"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={addGratitudeItem}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add
                </Button>
              </div>
            </div>

            {formError && <p className="text-xs text-[#9E4F47]">{formError}</p>}

            <Button type="submit" variant="primary" className="w-full">
              {editingEntry ? 'Save changes' : 'Save journal entry'}
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-4 min-w-0">
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reflections, gratitude, or dates..."
                aria-label="Search journal entries"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] pl-9 pr-3 py-2 text-sm text-[var(--text-strong)]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setMoodFilter('All')}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                  moodFilter === 'All'
                    ? 'border-transparent bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)]'
                    : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                )}
              >
                All moods
              </button>
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setMoodFilter(m.value)}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors',
                    moodFilter === m.value
                      ? 'border-[var(--sage-deep)] bg-[var(--sage-soft)] text-[var(--sage-deep)]'
                      : 'border-[var(--border-warm)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <EmptyState
              title={
                journalEntries.length === 0
                  ? 'Your journal awaits its first page'
                  : 'No entries match your search'
              }
              description={
                journalEntries.length === 0
                  ? 'Log today’s mood, reflection, or a gratitude note on the left.'
                  : 'Clear the search text or mood filter to see all saved entries.'
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredEntries.map((entry) => (
                <Card key={entry.id} padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-editorial text-lg font-semibold text-[var(--text-strong)]">
                          {formatReadableDate(entry.date)}
                        </h3>
                        <Badge color={getMoodAccent(entry.mood)}>{entry.mood}</Badge>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">{entry.date}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadEntryForEdit(entry)}
                        aria-label={`Edit entry from ${entry.date}`}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEntry(entry)}
                        aria-label={`Delete entry from ${entry.date}`}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--rose-soft)] hover:text-[var(--rose-deep)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {entry.reflection && (
                    <p className="text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                      {entry.reflection}
                    </p>
                  )}

                  {entry.gratitude.length > 0 && (
                    <div className="rounded-xl bg-[var(--bg-subtle)]/55 px-3.5 py-2.5 space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sage-deep)]">
                        Grateful for
                      </span>
                      <ul className="space-y-1">
                        {entry.gratitude.map((g, idx) => (
                          <li
                            key={`${entry.id}-g-${idx}`}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[var(--text-primary)]"
                          >
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--rose-deep)]" />
                            <span>{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        onClose={() => setDeletingEntry(null)}
        title="Delete journal entry?"
        description={
          deletingEntry
            ? `Are you sure you want to delete your journal entry from ${formatReadableDate(
                deletingEntry.date
              )}?`
            : ''
        }
        confirmLabel="Delete entry"
        onConfirm={() => {
          if (deletingEntry) {
            deleteJournalEntry(deletingEntry.id);
            if (editingEntry?.id === deletingEntry.id) {
              resetComposer();
            }
          }
        }}
      />
    </div>
  );
}
