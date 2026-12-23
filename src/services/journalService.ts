import type { JournalEntry, MoodType } from '../types';

export interface JournalDraft {
  date: string;
  title?: string;
  mood: MoodType;
  reflection: string;
  gratitude: string[];
  achievements?: string[];
}

export function createOrUpdateJournalEntry(
  entries: JournalEntry[],
  draft: JournalDraft,
  editingId?: string
): { nextEntries: JournalEntry[]; savedEntry: JournalEntry } {
  const now = new Date().toISOString();
  const cleanedGratitude = draft.gratitude.map((g) => g.trim()).filter(Boolean);
  const cleanedAchievements = (draft.achievements ?? []).map((a) => a.trim()).filter(Boolean);
  const cleanedTitle = (draft.title ?? '').trim().slice(0, 160);

  if (editingId) {
    let savedEntry: JournalEntry | null = null;
    const nextEntries = entries.map((entry) => {
      if (entry.id !== editingId) return entry;
      savedEntry = {
        ...entry,
        date: draft.date,
        title: cleanedTitle,
        mood: draft.mood,
        reflection: draft.reflection.trim(),
        gratitude: cleanedGratitude,
        achievements: cleanedAchievements,
        updatedAt: now,
      };
      return savedEntry;
    });
    if (savedEntry) {
      return { nextEntries, savedEntry };
    }
  }

  // Merge cleanly when saving quick mood/reflection for the same calendar date
  const sameDateEntry = entries.find((e) => e.date === draft.date);
  if (sameDateEntry && !editingId) {
    const updated: JournalEntry = {
      ...sameDateEntry,
      title: cleanedTitle || sameDateEntry.title || '',
      mood: draft.mood,
      reflection: draft.reflection.trim(),
      gratitude: cleanedGratitude.length > 0 ? cleanedGratitude : sameDateEntry.gratitude,
      achievements:
        cleanedAchievements.length > 0
          ? cleanedAchievements
          : sameDateEntry.achievements ?? [],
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
    title: cleanedTitle,
    mood: draft.mood,
    reflection: draft.reflection.trim(),
    gratitude: cleanedGratitude,
    achievements: cleanedAchievements,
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
      const inTitle = (entry.title ?? '').toLowerCase().includes(normalized);
      const inReflection = entry.reflection.toLowerCase().includes(normalized);
      const inGratitude = entry.gratitude.some((g) => g.toLowerCase().includes(normalized));
      const inAchievements = (entry.achievements ?? []).some((a) =>
        a.toLowerCase().includes(normalized)
      );
      const inDate = entry.date.includes(normalized);
      const inMood = entry.mood.toLowerCase().includes(normalized);
      return inTitle || inReflection || inGratitude || inAchievements || inDate || inMood;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
