export interface EditorialQuote {
  text: string;
  author: string;
}

export const EDITORIAL_QUOTES: EditorialQuote[] = [
  {
    text: 'How we spend our days is, of course, how we spend our lives.',
    author: 'Annie Dillard',
  },
  {
    text: 'Small steps taken with quiet consistency rearrange an entire life.',
    author: 'Bloom Journal',
  },
  {
    text: 'Nature does not hurry, yet everything is accomplished.',
    author: 'Lao Tzu',
  },
  {
    text: 'You do not rise to the level of your goals. You fall to the level of your systems.',
    author: 'James Clear',
  },
  {
    text: 'Rest is not idleness; sometimes it is the soil where clarity takes root.',
    author: 'Bloom Journal',
  },
  {
    text: 'Little by little, one travels far.',
    author: 'J.R.R. Tolkien',
  },
  {
    text: 'Discipline is remembering what you want most when the day feels ordinary.',
    author: 'Bloom Journal',
  },
  {
    text: 'Every page of progress begins with a single honest check-in.',
    author: 'Bloom Journal',
  },
];

export function getDailyQuote(date: Date = new Date()): EditorialQuote {
  const daySeed =
    date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  const index = Math.abs(daySeed) % EDITORIAL_QUOTES.length;
  return EDITORIAL_QUOTES[index] ?? EDITORIAL_QUOTES[0]!;
}
