import type { JournalEntry, MoodType } from '../types';

export interface JournalDraft {
  date: string;
  mood: MoodType;
  reflection: string;
  gratitude: string[];
}

export function createOrUpdateJournalEntry(
  entries: JournalEntry[],
  draft: JournalDraft,
  editingId?: string
): { nextEntries: JournalEntry[]; savedEntry: JournalEntry } {
  const now = new Date().toISOString();
  const cleanedGratitude = draft.gratitude.map((g) => g.trim()).filter(Boolean);

  if (editingId) {
    let savedEntry: JournalEntry | null = null;
    const nextEntries = entries.map((entry) => {
      if (entry.id !== editingId) return entry;
      savedEntry = {
        ...entry,
        date: draft.date,
        mood: draft.mood,
        reflection: draft.reflection.trim(),
        gratitude: cleanedGratitude,
        updatedAt: now,
      };
      return savedEntry;
    });
    if (savedEntry) {
      return { nextEntries, savedEntry };
    }
  }

  // If an entry already exists for the same date when saving from dashboard quick-mood/reflection, merge cleanly
  const sameDateEntry = entries.find((e) => e.date === draft.date);
  if (sameDateEntry && !editingId) {
    const updated: JournalEntry = {
      ...sameDateEntry,
      mood: draft.mood,
      reflection: draft.reflection.trim(),
      gratitude: cleanedGratitude.length > 0 ? cleanedGratitude : sameDateEntry.gratitude,
      updatedAt: now,
    };
    return {
      nextEntries: entries.map((e) => (e.id === sameDateEntry.id ? updated : e)),
      savedEntry: updated,
    };
  }

  const created: JournalEntry = {
    id: `jour-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: draft.date,
    mood: draft.mood,
    reflection: draft.reflection.trim(),
    gratitude: cleanedGratitude,
    createdAt: now,
    updatedAt: now,
  };

  return {
    nextEntries: [created, ...entries].sort((a, b) => b.date.localeCompare(a.date)),
    savedEntry: created,
  };
}

export function filterJournalEntries(
  entries: JournalEntry[],
  query: string,
  moodFilter: MoodType | 'All'
): JournalEntry[] {
  const normalized = query.trim().toLowerCase();
  return entries
    .filter((entry) => {
      if (moodFilter !== 'All' && entry.mood !== moodFilter) return false;
      if (!normalized) return true;
      const inReflection = entry.reflection.toLowerCase().includes(normalized);
      const inGratitude = entry.gratitude.some((g) => g.toLowerCase().includes(normalized));
      const inDate = entry.date.includes(normalized);
      const inMood = entry.mood.toLowerCase().includes(normalized);
      return inReflection || inGratitude || inDate || inMood;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
