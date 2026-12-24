import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { format } from 'date-fns';
import {
  Award,
  BookLock,
  Check,
  ChevronDown,
  Heart,
  Lock,
  Moon,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AnimeCompanion } from '../components/companion/AnimeCompanion';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { useApp } from '../contexts/AppContext';
import { getJournalMoodVisual } from '../services/journalIllustrations';
import { filterJournalEntries } from '../services/journalService';
import { isValidSixDigitPin } from '../services/securityService';
import { MOOD_OPTIONS, type JournalEntry, type MoodType } from '../types';
import { cn } from '../utils/cn';
import { formatReadableDate, fromDateKey } from '../utils/date';

export function JournalPage() {
  const {
    profile,
    journalEntries,
    todayKey,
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
  const [date, setDate] = useState<string>(todayKey);
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState<MoodType>('Calm');
  const [reflection, setReflection] = useState('');
  const [gratitudeDraft, setGratitudeDraft] = useState('');
  const [gratitudeList, setGratitudeList] = useState<string[]>([]);
  const [achievementDraft, setAchievementDraft] = useState('');
  const [achievementList, setAchievementList] = useState<string[]>([]);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const hydratedEntryIdRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodType | 'All'>('All');
  const [deletingEntry, setDeletingEntry] = useState<JournalEntry | null>(null);

  // Hydrate today's existing entry automatically once remote entries arrive, unless user already started typing
  useEffect(() => {
    if (dirtyRef.current) return;
    const todayEntry = journalEntries.find((e) => e.date === todayKey);
    if (todayEntry && hydratedEntryIdRef.current !== todayEntry.id) {
      setEditingEntry(todayEntry);
      setDate(todayEntry.date);
      setTitle(todayEntry.title ?? '');
      setMood(todayEntry.mood);
      setReflection(todayEntry.reflection);
      setGratitudeList(todayEntry.gratitude ?? []);
      setAchievementList(todayEntry.achievements ?? []);
      setSaveState('saved');
      hydratedEntryIdRef.current = todayEntry.id;
    }
  }, [journalEntries, todayKey]);

  // Debounced automatic saving while writing
  useEffect(() => {
    if (!dirtyRef.current) return;
    if (
      !title.trim() &&
      !reflection.trim() &&
      gratitudeList.length === 0 &&
      achievementList.length === 0
    ) {
      return;
    }

    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void saveJournalEntry(
        {
          date,
          title,
          mood,
          reflection,
          gratitude: gratitudeList,
          achievements: achievementList,
        },
        editingEntry?.id
      ).then((saved) => {
        if (saved) {
          setEditingEntry(saved);
          dirtyRef.current = false;
          setSaveState('saved');
        }
      });
    }, 850);

    return () => window.clearTimeout(timer);
  }, [date, title, mood, reflection, gratitudeList, achievementList, editingEntry?.id, saveJournalEntry]);

  const filteredEntries = useMemo(
    () => filterJournalEntries(journalEntries, searchQuery, moodFilter),
    [journalEntries, searchQuery, moodFilter]
  );

  // Separate Private Journal PIN Gate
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
        <Card elevated padding="lg" className="text-center space-y-5 rounded-3xl">
          <div className="flex justify-center">
            <AnimeCompanion
              state="sleeping"
              name={profile.companionName}
              animationsEnabled={profile.animationsEnabled}
              size="sm"
            />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--violet-soft)] px-3 py-1 text-xs font-semibold text-[var(--violet-deep)]">
              <BookLock className="h-3.5 w-3.5" />
              Private Diary
            </span>
            <h1 className="font-editorial text-2xl font-bold text-[var(--text-strong)]">
              Journal locked
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter your 6-digit journal PIN to read or write your private pages.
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
            {unlockError && <p className="text-xs text-[#D93D43]">{unlockError}</p>}
            <Button type="submit" variant="primary" className="w-full" loading={unlocking}>
              Unlock diary
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  const markDirty = () => {
    dirtyRef.current = true;
    setSaveState('saving');
  };

  const loadEntryForEdit = (entry: JournalEntry) => {
    dirtyRef.current = false;
    setEditingEntry(entry);
    setDate(entry.date);
    setTitle(entry.title ?? '');
    setMood(entry.mood);
    setReflection(entry.reflection);
    setGratitudeList(entry.gratitude ?? []);
    setAchievementList(entry.achievements ?? []);
    setGratitudeDraft('');
    setAchievementDraft('');
    setSaveState('saved');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startFreshEntry = () => {
    dirtyRef.current = false;
    setEditingEntry(null);
    setDate(todayKey);
    setTitle('');
    setMood('Calm');
    setReflection('');
    setGratitudeList([]);
    setAchievementList([]);
    setGratitudeDraft('');
    setAchievementDraft('');
    setSaveState('idle');
  };

  const addGratitudeItem = () => {
    const trimmed = gratitudeDraft.trim();
    if (!trimmed) return;
    setGratitudeList((prev) => [...prev, trimmed]);
    setGratitudeDraft('');
    markDirty();
  };

  const addAchievementItem = () => {
    const trimmed = achievementDraft.trim();
    if (!trimmed) return;
    setAchievementList((prev) => [...prev, trimmed]);
    setAchievementDraft('');
    markDirty();
  };

  const handleDateChange = (nextDate: string) => {
    dirtyRef.current = false;
    setDate(nextDate);
    const match = journalEntries.find((e) => e.date === nextDate);
    if (match) {
      setEditingEntry(match);
      setTitle(match.title ?? '');
      setMood(match.mood);
      setReflection(match.reflection);
      setGratitudeList(match.gratitude ?? []);
      setAchievementList(match.achievements ?? []);
      setSaveState('saved');
    } else {
      setEditingEntry(null);
      setTitle('');
      setReflection('');
      setGratitudeList([]);
      setAchievementList([]);
      setSaveState('idle');
    }
  };

  const moodVisual = getJournalMoodVisual(mood);
  const handleFlushSave = async () => {
    if (
      !title.trim() &&
      !reflection.trim() &&
      gratitudeList.length === 0 &&
      achievementList.length === 0
    ) {
      return;
    }
    setSaveState('saving');
    const saved = await saveJournalEntry(
      {
        date,
        title,
        mood,
        reflection,
        gratitude: gratitudeList,
        achievements: achievementList,
      },
      editingEntry?.id
    );
    if (saved) {
      setEditingEntry(saved);
      hydratedEntryIdRef.current = saved.id;
      dirtyRef.current = false;
      setSaveState('saved');
    }
  };

  const formattedTopDate = format(fromDateKey(date), 'EEEE, d MMM');

  const getMoodAccent = (m: MoodType) =>
    MOOD_OPTIONS.find((item) => item.value === m)?.accent ?? 'violet';

  return (
    <div className="space-y-6 min-w-0">
      {/* Header: Journal + Formatted Date + Automatic Save Indicator + Private Lock */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[var(--text-strong)]">
            Journal
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
            {formattedTopDate}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {saveState !== 'idle' && (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                saveState === 'saving'
                  ? 'bg-[var(--lavender-soft)] text-[var(--violet-deep)]'
                  : 'bg-[var(--violet-soft)] text-[var(--violet-deep)]'
              )}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{saveState === 'saving' ? 'Saving...' : 'Saved'}</span>
            </span>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleFlushSave()}
            disabled={saveState === 'saved'}
          >
            Save
          </Button>

          {security.journalPinHash && (
            <Button
              variant="secondary"
              size="sm"
              onClick={lockJournalNow}
              leftIcon={<Lock className="h-3.5 w-3.5" />}
            >
              Lock
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Personal Diary Canvas (7 cols) */}
        <div className="lg:col-span-7 bloom-surface rounded-3xl overflow-hidden">
          {/* Mood-Based Header Illustration */}
          <div className="relative h-44 sm:h-52 w-full overflow-hidden">
            <img
              src={moodVisual.imageUrl}
              alt={`${mood} journal scene`}
              className="h-full w-full object-cover object-center transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#160D30]/80 via-[#160D30]/15 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[#FFF9FC]">
              <p className="text-xs font-medium text-[#E8D9FF]">{moodVisual.caption}</p>
              <input
                type="date"
                max={todayKey}
                value={date}
                aria-label="Journal entry date"
                onChange={(e) => handleDateChange(e.target.value)}
                className="rounded-full bg-[#211441]/75 border border-[#E8D9FF]/25 px-3 py-1 text-xs font-semibold text-[#FFF9FC] backdrop-blur-xs"
              />
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Mood Selector Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative inline-flex items-center">
                <span className="pointer-events-none absolute left-3 text-[#762BEE]">
                  <Moon className="h-4 w-4" />
                </span>
                <select
                  value={mood}
                  aria-label="Current mood"
                  onChange={(e) => {
                    setMood(e.target.value as MoodType);
                    markDirty();
                  }}
                  className="appearance-none rounded-full bg-[var(--violet-soft)] pl-9 pr-9 py-2 text-xs sm:text-sm font-bold text-[var(--violet-deep)] cursor-pointer border border-[#762BEE]/20"
                >
                  {MOOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[var(--violet-deep)]" />
              </div>

              {editingEntry && (
                <button
                  type="button"
                  onClick={startFreshEntry}
                  className="text-xs font-semibold text-[#762BEE] hover:underline cursor-pointer"
                >
                  + New page
                </button>
              )}
            </div>

            {/* Diary Entry Title */}
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                markDirty();
              }}
              placeholder="Give today a quiet headline... (e.g., A little win)"
              aria-label="Entry title"
              maxLength={160}
              className="w-full bg-transparent text-lg sm:text-xl font-bold text-[var(--text-strong)] placeholder:text-[var(--text-muted)] focus:outline-none border-b border-[var(--border-warm)] pb-2"
            />

            {/* Free Writing Ruled Surface (keeps readable ~68ch line measure) */}
            <div className="bloom-journal-measure">
              <textarea
                rows={6}
                value={reflection}
                onChange={(e) => {
                  setReflection(e.target.value);
                  markDirty();
                }}
                placeholder="Write freely — how your day felt, small breakthroughs, quiet thoughts..."
                aria-label="Free writing diary"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(transparent, transparent 31px, rgba(118, 43, 238, 0.12) 31px, rgba(118, 43, 238, 0.12) 32px)',
                  lineHeight: '32px',
                }}
                className="w-full bg-transparent text-sm sm:text-base italic text-[var(--text-strong)] placeholder:not-italic placeholder:text-[var(--text-muted)] focus:outline-none resize-y min-h-[160px]"
              />
            </div>

            {/* Daily Achievements & Gratitude Sections */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-warm)]">
              {/* Daily Achievements */}
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-strong)]">
                  <Award className="h-3.5 w-3.5 text-[#762BEE]" />
                  Daily achievements
                </span>

                {achievementList.length > 0 && (
                  <ul className="space-y-1.5">
                    {achievementList.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[var(--violet-soft)]/70 px-3 py-1.5 text-xs font-medium text-[var(--text-strong)]"
                      >
                        <span className="min-w-0 break-words">{item}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAchievementList((prev) => prev.filter((_, i) => i !== idx));
                            markDirty();
                          }}
                          aria-label={`Remove achievement ${item}`}
                          className="shrink-0 text-[var(--text-muted)] hover:text-[#FF686B] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={achievementDraft}
                    onChange={(e) => setAchievementDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addAchievementItem();
                      }
                    }}
                    placeholder="Add a win..."
                    aria-label="Add daily achievement"
                    className="flex-1 min-w-0 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-strong)]"
                  />
                  <button
                    type="button"
                    onClick={addAchievementItem}
                    aria-label="Add achievement button"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#762BEE] text-[#FFF9FC] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Gratitude List */}
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-strong)]">
                  <Heart className="h-3.5 w-3.5 text-[#FF686B]" />
                  Gratitude
                </span>

                {gratitudeList.length > 0 && (
                  <ul className="space-y-1.5">
                    {gratitudeList.map((item, idx) => (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[var(--coral-soft)]/70 px-3 py-1.5 text-xs font-medium text-[var(--text-strong)]"
                      >
                        <span className="min-w-0 break-words">{item}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setGratitudeList((prev) => prev.filter((_, i) => i !== idx));
                            markDirty();
                          }}
                          aria-label={`Remove gratitude ${item}`}
                          className="shrink-0 text-[var(--text-muted)] hover:text-[#D93D43] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex gap-1.5">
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
                    placeholder="Something warm today..."
                    aria-label="Add gratitude note"
                    className="flex-1 min-w-0 rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-strong)]"
                  />
                  <button
                    type="button"
                    onClick={addGratitudeItem}
                    aria-label="Add gratitude button"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF686B] text-[#FFF9FC] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Previous Entries & Search (5 cols) */}
        <aside className="lg:col-span-5 space-y-4 min-w-0">
          <div className="bloom-surface rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-bold text-[var(--text-strong)]">
                Previous pages
              </h2>
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                {journalEntries.length} total
              </span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search memories, wins, moods..."
                aria-label="Search journal entries"
                className="w-full rounded-full border border-[var(--border-warm)] bg-[var(--bg-card)] pl-8 pr-3.5 py-2 text-xs text-[var(--text-strong)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMoodFilter('All')}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer',
                  moodFilter === 'All'
                    ? 'bg-[#762BEE] text-[#FFF9FC]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                )}
              >
                All
              </button>
              {MOOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMoodFilter(opt.value)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer',
                    moodFilter === opt.value
                      ? 'bg-[#FF686B] text-[#FFF9FC]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <EmptyState
              title="No matching pages"
              description="Write a line in your notebook on the left and it saves automatically."
              className="py-10"
            />
          ) : (
            <div className="space-y-2.5">
              {filteredEntries.map((entry) => {
                const isSelected = editingEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      'bloom-surface rounded-2xl p-4 space-y-2 transition-all',
                      isSelected && 'ring-2 ring-[#762BEE]/45'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => loadEntryForEdit(entry)}
                        className="text-left min-w-0 flex-1 cursor-pointer space-y-0.5"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            {formatReadableDate(entry.date)}
                          </span>
                          <Badge color={getMoodAccent(entry.mood)}>{entry.mood}</Badge>
                        </div>
                        {entry.title && (
                          <p className="text-sm font-bold text-[var(--text-strong)] truncate">
                            {entry.title}
                          </p>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingEntry(entry)}
                        aria-label={`Delete entry from ${entry.date}`}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--coral-soft)] hover:text-[#D93D43] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {entry.reflection && (
                      <button
                        type="button"
                        onClick={() => loadEntryForEdit(entry)}
                        className="block w-full text-left text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2 cursor-pointer"
                      >
                        {entry.reflection}
                      </button>
                    )}

                    {(entry.achievements?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {entry.achievements!.slice(0, 2).map((ach, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--violet-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--violet-deep)]"
                          >
                            <Sparkles className="h-2.5 w-2.5" />
                            {ach}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        onClose={() => setDeletingEntry(null)}
        title="Delete journal page?"
        description={
          deletingEntry
            ? `Remove the reflection from ${formatReadableDate(deletingEntry.date)}?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (deletingEntry) {
            if (editingEntry?.id === deletingEntry.id) {
              startFreshEntry();
            }
            void deleteJournalEntry(deletingEntry.id);
          }
        }}
      />
    </div>
  );
}
